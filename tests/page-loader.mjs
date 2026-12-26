import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const root=process.cwd();
const pages=[...fs.readdirSync(root).filter(n=>n.endsWith('.html')&&n!=='landing.html'&&n!=='start-here.html'&&n!=='career-setup.html'&&n!=='studio.html'&&n!=='career-paths.html'&&n!=='free-lesson.html').map(n=>path.join(root,n)),...fs.readdirSync(path.join(root,'courses')).filter(n=>n.endsWith('.html')&&n!=='landing.html'&&n!=='start-here.html').map(n=>path.join(root,'courses',n))];
const privatePages=pages.filter(file=>fs.readFileSync(file,'utf8').includes('data-private-workspace="true"'));
assert.equal(pages.length,36,'Retained routes after removing two unpublished extension sources');
for(const slug of ['ai','python'])assert(!fs.existsSync('courses/'+slug+'-extension.html'),'Retired extension must stay removed');
assert.equal(privatePages.length,8,'Eight protected workspaces');
const extract=(markup)=>markup.slice(markup.indexOf('<div id="dlxPageLoader"'),markup.indexOf('</div><script src=',markup.indexOf('<div id="dlxPageLoader"'))+6);
const shared=extract(fs.readFileSync('index.html','utf8'));
assert(fs.readFileSync('auth.html','utf8').includes('auth-entry-premium.css'),'Sign-in uses its own responsive design');
assert(shared.includes('dlx-loader-wordmark')&&shared.includes('dlx-loader-orbit'));
for(const file of pages.filter(file=>path.basename(file)!=='auth.html')){
 const html=fs.readFileSync(file,'utf8');
 const prefix=file.includes(`${path.sep}courses${path.sep}`)?'../':'';
 for(const text of [`${prefix}assets/styles/page-loader.css?v=unified-20261110-r2`,`${prefix}assets/scripts/page-loader.js?v=unified-20261110-r2`,"classList.add('dlx-loader-pending')",'id="dlxPageLoader"','Preparing your next insight'])assert.ok(html.includes(text),`${path.relative(root,file)} missing ${text}`);
 assert.equal((html.match(/id="dlxPageLoader"/g)||[]).length,1,`${path.relative(root,file)}: exactly one loader`);
 assert.equal(extract(html),shared,`${path.relative(root,file)}: same actual loader markup`);
 assert(!html.includes('dlpPageLoader')&&!html.includes('dlp-loader-pending')&&!html.includes('dlp-loader-emblem'),`${path.relative(root,file)}: retired loader removed`);
}
const css=fs.readFileSync('assets/styles/page-loader.css','utf8');
const js=fs.readFileSync('assets/scripts/page-loader.js','utf8');
const guard=fs.readFileSync('assets/styles/access-guard.css','utf8');
const auth=fs.readFileSync('assets/scripts/auth-gate.js','utf8');
assert.match(css,/prefers-reduced-motion:reduce/);
assert.match(css,/html\.dalp-auth-checking\.dlx-loader-pending body>#dlxPageLoader/);
assert.match(js,/DOMContentLoaded/);
assert.match(js,/dalp:auth-ready/);
assert.match(js,/dalp:auth-gate-state/);
assert.match(js,/MAX_PUBLIC_WAIT=2800/);
assert.match(js,/root\.classList\.contains\('dalp-auth-checking'\)/);
assert.match(guard,/body > \*:not\(#dalp-auth-gate\):not\(#dlxPageLoader\)/);
assert.match(guard,/\.dalp-gate-loading\{display:none!important\}/);
assert.match(auth,/dalp-gate-loading/);
assert.match(auth,/dalp:auth-gate-state/);
assert(!auth.includes('dalp-gate-spin'),'Retired auth spinner removed from runtime');
for(const f of fs.readdirSync('assets/styles').filter(f=>f.endsWith('.css')))assert(!fs.readFileSync(path.join('assets/styles',f),'utf8').includes('dalp-gate-spin'),`Old auth spinner style remains in ${f}`);
console.log(`PASS unified branded loader on ${pages.length} routes, ${privatePages.length} protected routes, secure auth handoff, no obsolete spinner, reduced-motion`);

const runtime=fs.readFileSync('assets/scripts/brand-runtime.js','utf8');
assert(css.includes('@layer dl-loader-identity')&&css.includes('.dlx-loader-art>svg')&&css.includes('.dlx-loader-brand-logo[hidden]'),'Old loader art is always hidden, even before branding');
assert(runtime.includes('publishedBrandConfirmed=false')&&runtime.includes('!publishedBrandConfirmed||!current')&&runtime.includes('img.decode().then'),'Only the decoded published logo may appear');
console.log('PASS loader no-flash identity contract');

 // Exercise the actual runtime against delayed, unavailable and undecodable
 // branding. The VM fixture does not depend on network or browser timing.
 async function exerciseLoader(fetchResponse,decodeSucceeds){
  let finishRequest,finishDecode,failDecode,decodeCalls=0;const events={};const classes=new Set();let image;
  const style={getPropertyValue:()=>'',getPropertyPriority:()=>'',setProperty(){}};
  const root={dataset:{},style};
  const art={classList:{add:k=>classes.add(k),remove:k=>classes.delete(k)},querySelector:()=>image||null,append(el){image=el;el.isConnected=true}};
  const doc={documentElement:root,readyState:'loading',hidden:true,title:'DataLearning',body:{style},head:{},addEventListener(k,fn){events[k]=fn},querySelectorAll:()=>[],querySelector:s=>s==='#dlxPageLoader .dlx-loader-art'?art:null,getElementById:()=>({}),createElement(){
   return {hidden:true,naturalWidth:0,isConnected:false,getAttribute(k){return this[k]??null},decode(){decodeCalls++;return new Promise((resolve,reject)=>{finishDecode=()=>{this.naturalWidth=76;resolve()};failDecode=reject})}};
  }};
  const win={matchMedia:()=>({matches:false,addEventListener(){}}),addEventListener(){},dispatchEvent(){}};
  const request=new Promise(resolve=>{finishRequest=resolve});
  new Function('window','document','fetch','setInterval','AbortSignal','CustomEvent','Event',runtime)(win,doc,()=>request,()=>{}, {timeout:()=>undefined},class{},class{});
  const refresh=win.DataLearningBrand.refresh();
  doc.readyState='interactive';events.DOMContentLoaded();
  assert.equal(image,undefined,'Fallback paint must never create a loader image');
  assert(!classes.has('has-brand-logo'));
  const published={...win.DataLearningBrand.defaults,version:99,logo:'data:image/png;base64,fixture'};
  finishRequest(fetchResponse==='ok'?{ok:true,json:async()=>published}:fetchResponse==='invalid'?{ok:true,json:async()=>({primary:'invalid'})}:{ok:false,status:503});
  await refresh;
  if(fetchResponse!=='ok'){assert.equal(image,undefined,'Failed or malformed branding must leave a neutral loader');return}
  assert.equal(image.src,published.logo);assert.equal(decodeCalls,1);assert(image.hidden&&!classes.has('has-brand-logo'),'A downloaded but undecoded image must remain hidden');
  if(decodeSucceeds)finishDecode();else failDecode(new Error('Invalid image'));
  await Promise.resolve();await Promise.resolve();
  assert.equal(image.hidden,!decodeSucceeds);assert.equal(classes.has('has-brand-logo'),decodeSucceeds);
 }
 await exerciseLoader('ok',true);
 await exerciseLoader('ok',false);
 await exerciseLoader('unavailable',false);
 await exerciseLoader('invalid',false);
 console.log('PASS loader runtime: delayed publication, successful decode, invalid image, unavailable and malformed branding');
