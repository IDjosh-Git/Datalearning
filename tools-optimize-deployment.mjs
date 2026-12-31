
import fs from 'node:fs';import path from 'node:path';import postcss from 'postcss';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
const walk=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>{const f=path.join(dir,e.name);return e.isDirectory()?walk(f):[f]});
export function compactCss(source,from){
 const root=postcss.parse(source,{from});
 root.walkComments(c=>{if(!/^(?:!|.*(?:license|copyright|SPDX))/i.test(c.text))c.remove()});
 root.walk(n=>{n.raws.before='';if(n.nodes){n.raws.after='';n.raws.semicolon=false}if(n.type==='decl'){n.raws.between=':';if(n.important)n.raws.important='!important'}if(n.type==='rule'||n.type==='atrule'&&n.nodes)n.raws.between='';});
 root.raws.after='';return root.toString();
}
export function prepareSharedAssets(output){
 let pages=0,shared=0;
 // Only lesson metadata is indexed. This asset remains behind app-asset auth.
 const ctx={window:{}};vm.runInNewContext(fs.readFileSync(path.join(output,'assets/scripts/academy-curriculum.js'),'utf8'),ctx,{timeout:1000});
 vm.runInNewContext(fs.readFileSync(path.join(output,'assets/scripts/specialist-course-data.js'),'utf8'),ctx,{timeout:1000});
 const lessonIndex=ctx.window.DALP_ACADEMY.flatMap(c=>c.weeks.map(w=>[c.slug,w.week,c.title,w.title,w.outcome]));
 fs.writeFileSync(path.join(output,'assets/scripts/lesson-search-index.json'),JSON.stringify(lessonIndex));
 // Defer the optional command extension until the search dialog is opened.
 const searchFile=path.join(output,'assets/scripts/premium-search.js');
 const source=fs.readFileSync(searchFile,'utf8'),start=source.indexOf('const signedIn='),end=source.indexOf('const searchIcon=',start);
 if(start<0||end<=start)throw Error('Command palette extension boundaries missing');
 const extension=source.slice(start,end);
 fs.writeFileSync(path.join(output,'assets/scripts/command-extensions.js'),"(()=>{'use strict';"+extension+"window.DLCommandExtensions={signedIn,loadLessonIndex,commandRecords};})();");
 const bridge="const signedIn=()=>!!window.DALP_AUTH_USER?.id||document.querySelector('[data-academy-navigation]')?.dataset.academySignedIn==='true';const commandRecords=()=>window.DLCommandExtensions?.commandRecords()||[];let extensionRequest;function loadExtensions(){if(window.DLCommandExtensions)return Promise.resolve(window.DLCommandExtensions);return extensionRequest||=(new Promise(resolve=>{const s=document.createElement('script');s.src='/assets/scripts/command-extensions.js?v=workspace-53';s.onload=()=>resolve(window.DLCommandExtensions);s.onerror=()=>{extensionRequest=null;s.remove();resolve(null)};document.head.append(s)}))}";
 const core=(source.slice(0,start)+bridge+'\n'+source.slice(end)).replace("if(signedIn()&&!indexed.length)void loadLessonIndex().then(()=>{if(dlg.open)render()})","void loadExtensions().then(async api=>{if(!api)return;if(dlg.open)render();if(api.signedIn()){await api.loadLessonIndex();if(dlg.open)render()}})");
 if(core.includes('!indexed.length'))throw Error('Command bridge rewrite failed');
 fs.writeFileSync(searchFile,core);
 // Weekly diagrams and coaching are deferred together on course readers.
 const weeklyNames=['lesson-coaching','lesson-diagrams'];
 const weeklyContent=weeklyNames.map(name=>fs.readFileSync(path.join(output,'assets/scripts',name+'.js'),'utf8')).join(';\n');
 const weeklyBundle='weekly-lesson-'+createHash('sha256').update(weeklyContent).digest('hex').slice(0,16)+'.js';
 fs.writeFileSync(path.join(output,'assets/scripts',weeklyBundle),weeklyContent);
 // Protected pages already get their session from the auth gate. Keep the
 // public-page status lookup out of their navigation asset.
 const navigationSource=fs.readFileSync(path.join(output,'assets/scripts/academy-navigation.js'),'utf8');
 const publicSessionStart=navigationSource.indexOf('  if (isPublic) {\n    async function readPublicSession()');
 const protectedSessionStart=navigationSource.indexOf('  } else if (window.DALP_AUTH_GATE) {',publicSessionStart);
 if(publicSessionStart<0||protectedSessionStart<=publicSessionStart)throw Error('Academy navigation session boundaries missing');
 const protectedNavigation=navigationSource.slice(0,publicSessionStart)+navigationSource.slice(protectedSessionStart).replace('  } else if (window.DALP_AUTH_GATE) {','  if (window.DALP_AUTH_GATE) {');
 const navigationBundle='academy-private-'+createHash('sha256').update(protectedNavigation).digest('hex').slice(0,16)+'.js';
 fs.writeFileSync(path.join(output,'assets/scripts',navigationBundle),protectedNavigation);
 for(const f of walk(output).filter(f=>f.endsWith('.html')&&!f.includes(path.sep+'downloads'+path.sep))){
  let html=fs.readFileSync(f,'utf8');
  if(!/data-academy-audience=["']visitor["']/.test(html)){
   html=html.replace(/(src=["'][^"']*\/)academy-navigation\.js(?:\?[^"']*)?(?=["'])/gi,'$1'+navigationBundle);
  }
  if(html.includes('brand-runtime.js')&&!/<script\b[^>]*\bsrc=["'][^"']*(?:\/|^)icon-system\.js(?:\?[^"']*)?["']/i.test(html)){html=html.replace('</body>','<script src="/assets/scripts/icon-system.js" defer></script>\n</body>');pages++;}
  // The runtime was both inside route bundles and appended after load. Publish
  // one final render-blocking link with the runtime's existing id instead.
  if(html.includes('brand-runtime.js')){
   html=html.replace(/<link\b[^>]*>/gi,tag=>/\brel=["']stylesheet["']/i.test(tag)&&/\bhref=["'][^"']*\/brand-runtime\.css(?:\?[^"']*)?["']/i.test(tag)?'':tag);
   html=html.replace('</head>','<link id="dl-published-appearance" rel="stylesheet" href="/assets/styles/brand-runtime.css?v=workspace-53">\n</head>');shared++;
  }
  // Shared feedback and floating controls on each branded, deployed route.
  if(html.includes('brand-runtime.js')&&!html.includes('notification-policy.js'))html=html.replace('</body>','<script defer src="/assets/scripts/notification-policy.js?v=floating-51"></script>\n</body>');
  // Remove only the obsolete authored loader SVG; do not modify course artwork.
  if(html.includes('id="dlxPageLoader"')){
   html=html.replace(/<svg\b[^>]*>[\s\S]*?<\/svg>/gi,svg=>svg.includes('id="dlxInsightLine"')?'':svg);
   html=html.replace(/(<script\b[^>]*\bsrc=["'][^"']*\/brand-runtime\.js)(?:\?[^"']*)?(?=["'])/gi,'$1?v=loader-identity-48');
  }
  html=html.replace(/(<script\b[^>]*\bsrc=["'][^"']*\/(?:notification-policy|floating-learning-ai|learner-companion|ai-response-format|tutor-ai)\.js)(?:\?[^"']*)?(?=["'])/gi,'$1?v=tutor-55');
  if(html.includes('lesson-diagrams.js')){
   const tags=[...html.matchAll(/<script\b[^>]*\bsrc=["'][^"']*\/(lesson-coaching|lesson-diagrams)\.js(?:\?[^"']*)?["'][^>]*><\/script>/gi)];
   if(tags.length!==weeklyNames.length||tags.some((tag,i)=>tag[1]!==weeklyNames[i]||!/\bdefer\b/.test(tag[0])))throw Error('Unexpected weekly lesson script order in '+f);
   for(const [i,tag] of tags.entries())html=html.replace(tag[0],i===0?'<script defer src="/assets/scripts/'+weeklyBundle+'"></script>':'');
  }
  // Account has four related deferred controllers. Bundle only these IIFEs,
  // retaining their execution order and protected app-asset boundary.
  if(path.relative(output,f)==='account.html'){
   const names=['ai-response-format','learner-companion','floating-learning-ai','notification-policy'];
   const tags=[...html.matchAll(/<script\b[^>]*\bsrc=["'][^"']*\/(ai-response-format|learner-companion|floating-learning-ai|notification-policy)\.js(?:\?[^"']*)?["'][^>]*><\/script>/gi)];
   if(tags.length!==4||!names.every(name=>tags.some(tag=>tag[1]===name))||tags.some(tag=>!/\bdefer\b/.test(tag[0])))throw Error('Unexpected account floating controller markup');
   const content=names.map(name=>fs.readFileSync(path.join(output,'assets/scripts',name+'.js'),'utf8')
    // These controllers use standalone // implementation notes and optional opening docblocks.
    // Retain their line breaks and all inline text, including template literal content.
    .replace(/^([ \t]*)\/\/ (?:Links, bold|Study Pulse uses|The footer and coach|Switching between accounts|Course studio exposes|Tutor Studio already|Shared renderer is loaded|Only monitor insertions)[^\n]*/gm,'$1')
    .replace(/^\/\*\* (?:Shared, text-node-only AI response formatter|DataLearning site-wide assistant)[\s\S]*?\*\//,'')).join(';\n');
   const filename='account-floating-'+createHash('sha256').update(content).digest('hex').slice(0,16)+'.js';
   fs.writeFileSync(path.join(output,'assets/scripts',filename),content);
   for(const [i,tag] of tags.entries())html=html.replace(tag[0],i===0?'<script defer src="/assets/scripts/'+filename+'"></script>':'');
  }
  // These entry points use both default local typefaces above the fold.
  if (['public-pages/landing.html','public-pages/free-lesson.html','preview.html','reference.html','practice.html','tutor.html','learning-lab.html','study-tools.html','profile.html'].includes(path.relative(output,f))) {
   const fonts=['dm-sans','plus-jakarta-sans'].map(font=>'<link rel="preload" href="/assets/fonts/'+font+'-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>');
   html=html.replace('<head>','<head>'+fonts.join(''));
  }
  // Keep authored loading priority for hero images. Mark only known below-fold assets.
  html=html.replace(/<img\b[^>]*>/gi,tag=>/\bclass=["'][^"']*(?:dl-course-logo|dl-compact-course-logo|dl-course-card-image)[^"']*["']/i.test(tag)&&!/\bloading=|\bfetchpriority=/i.test(tag)?tag.replace(/<img\b/i,'<img loading="lazy" decoding="async"'):tag);
  fs.writeFileSync(f,html);
 }
 console.log('Shared icon registry added to '+pages+' additional generated routes. Published appearance CSS deduplicated on '+shared+' routes.');
}
export function optimizeDeployment(output){
 let before=0,after=0,files=0;
 for(const f of walk(path.join(output,'assets','styles')).filter(f=>f.endsWith('.css')&&!/^route-(public|app|admin)-[a-f0-9]{16}\.css$/.test(path.basename(f)))){
  const raw=fs.readFileSync(f,'utf8'),next=compactCss(raw,f);before+=Buffer.byteLength(raw);after+=Buffer.byteLength(next);files++;fs.writeFileSync(f,next);
 }
 const report=walk(output).filter(f=>f.endsWith('.html')&&!f.includes(path.sep+'downloads'+path.sep)).map(f=>{
  const page=path.relative(output,f).split(path.sep).join('/'),html=fs.readFileSync(f,'utf8'),base=new URL(page,'https://local.invalid/'),files=new Set();
  for(const m of html.matchAll(/(?:src|href)=["']([^"']+\.(?:css|js)(?:\?[^"']*)?)["']/gi)){const u=new URL(m[1],base);if(u.origin===base.origin){const file=path.join(output,u.pathname.slice(1));if(fs.existsSync(file))files.add(file)}}
  // Include the dynamic published stylesheet, not just link elements.
  if(html.includes('brand-runtime.js'))files.add(path.join(output,'assets/styles/brand-runtime.css'));
  let bytes=0,gzip=0,css=0;for(const f of files){const raw=fs.readFileSync(f);bytes+=raw.length;gzip+=gzipSync(raw).length;if(f.endsWith('.css'))css+=raw.length;}
  return {page,assets:files.size,bytes,gzip,css};
 });
 fs.mkdirSync('reports',{recursive:true});fs.writeFileSync('reports/premium-performance.json',JSON.stringify({note:'Static unique referenced CSS/JS only; gzip estimate, not network measurement or Core Web Vitals.',standaloneCss:{files,before,after},pages:report},null,2));
 console.log('Minified '+files+' standalone CSS files, '+(before-after)+' raw bytes saved. Performance budget recorded for '+report.length+' pages.');
}
