// Local browser fixtures only. No credentials, no production preview, no user data.
import fs from 'node:fs';import path from 'node:path';import http from 'node:http';import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {iconPng,publishedManifest} from '../lib/brand-assets.js';
const dist=path.resolve('dist'),output=path.resolve('visual-artifacts');fs.mkdirSync(output,{recursive:true});
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2','.webmanifest':'application/manifest+json'};
const routes={'/':'/public-pages/landing.html','/courses':'/course-info/catalog.html','/career-paths':'/public-pages/career-paths.html','/start-here':'/public-pages/start-here.html','/free-lesson':'/public-pages/free-lesson.html'};
let mode='light';
const config=()=>({name:'DataLearning',primary:'#123B4A',secondary:'#183047',accent:'#B66B42',background:'#F8FAFC',logo:null,version:1,settings:{mode}});
const server=http.createServer(async (req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname==='/api/branding'||url.pathname==='/manifest.webmanifest'){
 if(url.searchParams.has('icon')){res.setHeader('content-type','image/png');return res.end(await iconPng(config(),Number(url.searchParams.get('icon')),url.searchParams.get('maskable')==='1'))}
 if(url.searchParams.get('manifest')==='1'||url.pathname==='/manifest.webmanifest'){res.setHeader('content-type','application/manifest+json');return res.end(JSON.stringify(publishedManifest(config())))}
 res.setHeader('content-type','application/json');return res.end(JSON.stringify(url.searchParams.has('history')?{versions:[]} : config()))
 }
 if(url.pathname.startsWith('/api/')){res.writeHead(200,{'content-type':'application/json'});return res.end('{}')}
 const file=path.resolve(dist,'.'+(routes[url.pathname]||url.pathname));
 if(!file.startsWith(dist+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end('not found')}
 res.setHeader('content-type',mime[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res);
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true});
try{
 const pages=[['landing','/'],['catalogue','/courses'],['career','/career-paths'],['course','/course-info/excel.html'],['discover','/index.html'],['account','/account.html'],['practice','/practice.html'],['tutor','/tutor.html'],['appearance','/admin.html#admin-appearance']];
 for(const theme of ['light','dark','system'])for(const viewport of [{width:1366,height:900},{width:390,height:844}]){
  mode=theme;
  const context=await browser.newContext({viewport,colorScheme:theme==='system'?'dark':'light',serviceWorkers:'block'});
  for(const [name,route] of pages){
   const page=await context.newPage();
   await page.route('**/assets/scripts/auth-gate.js*',r=>r.fulfill({contentType:'text/javascript',body:"document.documentElement.classList.remove('dalp-auth-checking');window.DALP_AUTH_READY=Promise.resolve({id:'visual-fixture'});"}));
   await page.route('**/*',r=>r.request().url().startsWith(origin)?r.fallback():r.abort());
   await page.goto(origin+route,{waitUntil:'domcontentloaded',timeout:30000});
   await page.waitForFunction(()=>document.documentElement.dataset.brandReady==='true',{timeout:10000});
   // Fixture clears only visual gate/loader, not the application's production authorization.
   await page.evaluate(()=>{document.documentElement.classList.remove('dalp-auth-checking');document.getElementById('dlxPageLoader')?.remove();if(location.hash==='#admin-appearance')document.getElementById('brandSettings')?.setAttribute('data-active','');});
   const resolved=theme==='light'?'light':'dark';
   assert.equal(await page.locator('html').getAttribute('data-brand-mode'),resolved,name+' mode');
   assert(await page.locator('main').count()>0,name+' main missing');
   const sizes=await page.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}));
   if(sizes.scroll>sizes.width+8)console.warn('Visual overflow candidate',name,theme,viewport.width,sizes);
   await page.screenshot({path:path.join(output,name+'-'+theme+'-'+viewport.width+'.png'),animations:'disabled',timeout:10000});
   if(viewport.width===390&&['landing','discover'].includes(name)){
    const toggle=page.locator('.academy-menu-button').first();await toggle.click({timeout:10000});
    const dialog=page.locator('dialog.academy-menu');await dialog.waitFor({state:'visible'});
    const widths=await dialog.evaluate(el=>{const nav=el.querySelector('nav'),row=nav.querySelector('.academy-mobile-group');return {dialog:el.getBoundingClientRect().width,nav:nav.getBoundingClientRect().width,row:row.getBoundingClientRect().width,scroll:el.scrollWidth,client:el.clientWidth}});
    assert(widths.row/widths.nav>.85,'Mobile rows must span available width');assert(widths.scroll<=widths.client+2,'Mobile menu overflow');
    const disclosure=dialog.locator('details summary').first();await disclosure.click();assert(await disclosure.locator('..').getAttribute('open')!==null);
    await page.screenshot({path:path.join(output,name+'-mobile-navigation-'+theme+'.png'),animations:'disabled'});
    await dialog.locator('.academy-menu-close').click();assert.equal(await dialog.count(),1);assert.equal(await dialog.evaluate(el=>el.open),false);
   }
   if(name==='appearance'){
    const studio=page.locator('#brandSettings');await studio.waitFor({state:'visible'});
    await studio.locator('[data-brand-device=mobile]').click();assert.equal(await studio.locator('#brandPreviewFrame').getAttribute('data-device'),'mobile');
    const original=await studio.locator('#brandAppIcon').getAttribute('src');await studio.locator('#brand-background').fill('#F0EDDE');await studio.locator('#brand-background').dispatchEvent('input');
    assert.notEqual(await studio.locator('#brandAppIcon').getAttribute('src'),original,'draft icon follows background');
    await page.screenshot({path:path.join(output,'appearance-mobile-preview-'+theme+'-'+viewport.width+'.png'),animations:'disabled'});
   }
   await page.close();
  }
  await context.close();
 }
 console.log('PASS browser appearance snapshots: public and private fixtures, three modes, desktop and mobile');
}finally{await browser.close();await new Promise(resolve=>server.close(resolve))}
