import fs from 'node:fs';
import path from 'node:path';
import postcss from 'postcss';
// Convert legacy palette declarations before hashing route bundles. Keep source
// fallbacks, status colors, product artwork, code editors and CSS URLs intact.
const colors=new Map(Object.entries({
 '023048':'secondary','183047':'secondary','123b4a':'primary','770101':'primary','0b0909':'secondary','c58a69':'accent','b66b42':'accent','d9bfa4':'accent',
 'f0edde':'canvas','f8fafc':'canvas','f7f3ea':'canvas','f6f0e8':'canvas','f8efe4':'surface','f1e3d0':'surface','f7f2ea':'surface','ead7c0':'surface','ffffff':'surface',
 '172b3a':'ink','526475':'muted','675d58':'muted','afa39a':'border','e2dcd3':'border','d8e1e8':'border','e9ddd0':'border','e8e1d8':'border','eee7dd':'border',
 '35251e':'secondary','30241e':'ink','563e32':'secondary','faf7f2':'canvas','dfd2c6':'border','9c6543':'accent','734628':'primary','725e51':'muted','176b89':'primary','f5eee6':'surface'
}));
const excluded=/(?:danger|error|invalid|warning|success|status|alert|syntax|highlight|token\b|monaco|codemirror|sql-editor|excel-grid|worksheet|formula-bar|practiceAnswer|product-icon|vendor|chart|sparkline|data-series|certificate-seal)/i;
const colorProp=/^(?:color|background(?:-color|-image)?|border(?:-.+)?|outline(?:-.+)?|box-shadow|text-shadow|fill|stroke|caret-color|accent-color|text-decoration-color|-webkit-text-fill-color)$/i;
function roleFor(hex,prop,selector){
 let role=colors.get(hex);
 if(!role)return null;
 if(/shadow/i.test(prop))return 'shadow';
 if(/^(border|outline)/i.test(prop)&&['surface','canvas','border','muted'].includes(role))return 'border';
 if(/^(color|-webkit-text-fill-color|fill|stroke|text-decoration-color)$/i.test(prop)){
  if(['surface','canvas'].includes(role)){
   // Explicitly themed text surfaces must keep their foreground contract.
   if(/(?:dlx-hub-hero|academy-header|academy-menu-head)/i.test(selector))return null;
   return 'on-brand';
  }
  if(['primary','secondary'].includes(role))return /(?:nav|header|footer|hero|badge|chip)/i.test(selector)?null:'ink';
 }
 if(/background/i.test(prop)&&role==='ink')return 'secondary';
 return role;
}
function replaceValue(value,prop,selector){
 let count=0;
 // A var() fallback is intentionally static; URLs and strings may contain
 // fragments that look like colors but are not UI declarations.
 const pattern=/(?:url|var)\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{4}|[0-9a-f]{3})(?![0-9a-f])|rgba?\(\s*\d+\s*,\s*\d+\s*,\s*\d+(?:\s*,\s*(?:\d*\.?\d+))?\s*\)|\bwhite\b/gi;
 const result=value.replace(pattern,raw=>{
  if(/^(url|var)\(|^['"]/i.test(raw))return raw;
  let hex,alpha=1;
  if(/^white$/i.test(raw))hex='ffffff';
  else if(raw[0]==='#'){hex=raw.slice(1).toLowerCase();if(hex.length===3||hex.length===4)hex=hex.split('').map(x=>x+x).join('');if(hex.length===8){alpha=parseInt(hex.slice(6),16)/255;hex=hex.slice(0,6)}}
  else{const m=raw.match(/[\d.]+/g).map(Number);if(m.slice(0,3).some(x=>x>255))return raw;hex=m.slice(0,3).map(x=>x.toString(16).padStart(2,'0')).join('');alpha=m[3]??1;}
  const role=roleFor(hex,prop,selector);if(!role||alpha===0)return raw;
  // Translucent white overlays should stay white, not become opaque surfaces.
  if(alpha<1&&hex==='ffffff')return raw;
  count++;const token='var(--dl-compiled-'+role+', #'+hex+')';
  return alpha<1?'color-mix(in srgb, '+token+' '+Math.round(alpha*10000)/100+'%, transparent)':token;
 });
 return {value:result,count};
}
export function compileStylesheet(source,from='inline.css'){
 const root=postcss.parse(source,{from});let count=0,skipped=0;
 root.walkDecls(d=>{
  const selector=d.parent?.selector||'';
  if(d.prop.startsWith('--')||!colorProp.test(d.prop)||excluded.test(selector)){if(/#[0-9a-f]{3,8}\b/i.test(d.value))skipped++;return}
  const result=replaceValue(d.value,d.prop,selector);d.value=result.value;count+=result.count;
 });
 return {css:root.toString(),count,skipped};
}
function walk(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>{const f=path.join(dir,e.name);return e.isDirectory()?walk(f):[f]})}
export function compileDeploymentTokens(output){
 let count=0,skipped=0,files=0;
 // Brand runtime defines the contract itself; avoid a circular token definition.
 for(const file of walk(output).filter(f=>f.endsWith('.css')&&(f.endsWith('public-course-guide.css')||f.includes(path.join('assets','styles')+path.sep))&&!f.endsWith('brand-runtime.css'))){
  const source=fs.readFileSync(file,'utf8'),result=compileStylesheet(source,file);
  fs.writeFileSync(file,result.css);count+=result.count;skipped+=result.skipped;files++;
 }
 for(const file of walk(output).filter(f=>f.endsWith('.html'))){
  let html=fs.readFileSync(file,'utf8');
  html=html.replace(/<style\b([^>]*)>([\s\S]*?)<\/style>/gi,(all,attrs,source)=>{try{const r=compileStylesheet(source,file);count+=r.count;skipped+=r.skipped;return '<style'+attrs+'>'+r.css+'</style>'}catch{return all}});
  // Inline styles are parsed as declarations rather than rewriting raw HTML.
  html=html.replace(/\bstyle=(["'])([^"']*)\1/gi,(all,q,source)=>{if(source.includes('&'))return all;try{const r=compileStylesheet('x{'+source+'}',file);count+=r.count;skipped+=r.skipped;return 'style='+q+r.css.slice(2,-1)+q}catch{return all}});
  fs.writeFileSync(file,html);
 }
 console.log('Design token compilation: '+count+' legacy color references converted across '+files+' stylesheets and HTML; '+skipped+' protected/custom declarations retained.');
 return {count,files,skipped};
}
