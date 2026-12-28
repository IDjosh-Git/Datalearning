import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {DEFAULT_APPEARANCE,normalizeAppearance,validateAppearance} from '../lib/appearance-settings.js';
import {compileStylesheet} from '../tools-compile-design-tokens.mjs';
assert(validateAppearance({mode:'dark',radius:'rounded'}));
assert(!validateAppearance({mode:'<script>'}));
assert(!validateAppearance({font:'url(evil)'}));
assert.equal(normalizeAppearance({mode:'bad'}).mode,DEFAULT_APPEARANCE.mode);
const test=compileStylesheet('.card{background:#fff;color:#023048;border:1px solid #e2dcd3;box-shadow:0 2px 8px rgba(2,48,72,.2)}.error{color:#770101}.x{background:var(--x,#fff);background-image:url(#abcdef)}');
assert(test.count>=4);assert(test.css.includes('--dl-compiled-surface'));assert(test.css.includes('--dl-compiled-ink'));assert(test.css.includes('.error{color:#770101}'));assert(test.css.includes('url(#abcdef)'));assert(test.css.includes('var(--x,#fff)'));
const root={dataset:{},style:{setProperty(){}}},window={matchMedia:()=>({matches:false,addEventListener(){}}),addEventListener(){},dispatchEvent(){}};
const document={documentElement:root,addEventListener(){},readyState:'loading',hidden:true};
vm.runInNewContext(fs.readFileSync('assets/scripts/brand-runtime.js','utf8'),{window,document,setInterval(){},fetch:()=>new Promise(()=>{}),AbortSignal,CustomEvent:class{}});
const brand=window.DataLearningBrand,b=brand.defaults;
const light=brand.resolve({...b,settings:{mode:'light'}}),dark=brand.resolve({...b,settings:{mode:'dark'}});
assert(!light.dark&&dark.dark);assert.notEqual(light.values['--dl-card-bg'],dark.values['--dl-card-bg']);
assert(brand.resolve({...b,settings:{mode:'system'}},true).dark);
assert(!brand.resolve({...b,settings:{mode:'system'}},false).dark);
assert.equal(brand.resolve({...b,settings:{radius:'rounded',width:'wide'}},false).values['--dl-layout-width'],'1600px');
const luminance=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4).reduce((s,c,i)=>s+c*[.2126,.7152,.0722][i],0);
for(const theme of [light,dark])for(const [fg,bg] of [['--dl-text','--dl-brand-background'],['--dl-card-text','--dl-card-bg'],['--dl-action-text','--dl-action-bg'],['--dl-nav-active-text','--dl-nav-active-bg'],['--dl-nav-selected-text','--dl-nav-selected-bg'],['--dl-hero-text','--dl-hero-bg']]){const a=luminance(theme.values[fg]),b=luminance(theme.values[bg]);assert((Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5,fg);}
const api=fs.readFileSync('api/branding.js','utf8');assert(api.includes('adminAccess(req)')&&api.includes('expectedVersion')&&!api.includes('/rest/v1/app_branding_history'));assert(api.includes('Theme history has been retired'));
const html=fs.readFileSync('admin.html','utf8');assert(!html.includes('id="brand-history"'));
const adminJs=fs.readFileSync('assets/scripts/admin-brand-settings.js','utf8');const presetMatch=adminJs.match(/const presets=(\{[^\n]+\});/);const presets=JSON.parse(presetMatch[1]);assert.equal(Object.keys(presets).length,32);
for(const [key,p] of Object.entries(presets)){for(const [a,b] of [[p.primary,'#FFFFFF'],[p.secondary,'#FFFFFF'],[p.background,p.secondary]]){const x=luminance(a),y=luminance(b);assert((Math.max(x,y)+.05)/(Math.min(x,y)+.05)>=4.5,key+' contrast')}assert(html.includes('<option value="'+key+'">'),key+' dropdown option')}
const select=html.match(/<select id="brand-preset">([\s\S]*?)<\/select>/)[1];assert.equal((select.match(/<option\b/g)||[]).length,33);
for(const id of ['brandReset','brandDiscard','brand-history'])assert(!html.includes('id="'+id+'"')&&!adminJs.includes("get('"+id+"')"),id+' removed');
assert(!html.includes('studio-preset-gallery')&&!adminJs.includes('[data-theme-preset]'));
assert(html.includes('id="brandPublish"'));
for(const key of ["dm","jakarta","inter","manrope","outfit","sora","space","source","work","lora","system"]){assert(validateAppearance({font:key,heading:key}));assert.notEqual(brand.resolve({...b,settings:{font:key,heading:key}}).values['--dl-font-body'],'');assert(html.includes('value="'+key+'"'))}
for(const name of ['inter','manrope','outfit','sora','space-grotesk','source-sans-3','work-sans','lora']){assert(fs.existsSync('assets/fonts/'+name+'-latin-wght-normal.woff2'));assert(fs.existsSync('assets/fonts/'+name+'-OFL.txt'))}
assert(fs.readFileSync('database/SINGLE_PUBLISHED_APPEARANCE_MIGRATION.sql','utf8').includes('DROP TABLE IF EXISTS public.app_branding_history'));
const runtime=fs.readFileSync('assets/scripts/brand-runtime.js','utf8');
assert(runtime.includes('if(unchanged)return false;'));
assert(runtime.includes("if(!link){link=document.createElement('link')"));
assert(adminJs.includes("dataset.dirty==='true')return;"));
console.log('PASS appearance enums, CSS token compiler, light/dark/system palettes, contrast, layout, single published theme and silent refresh wiring');

for(const [key,value,token,expected] of [['tableDensity','compact','--dl-table-padding','6px 8px'],['dialogRadius','rounded','--dl-dialog-radius','24px'],['focusRing','strong','--dl-focus-width','3px']]){assert(validateAppearance({[key]:value}));assert(!validateAppearance({[key]:'arbitrary'}));assert(html.includes('id="brand-setting-'+key+'"'));assert.equal(brand.resolve({...b,settings:{[key]:value}}).values[token],expected)}
