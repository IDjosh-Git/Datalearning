// Local browser fixtures only. No credentials, no production preview, no user data.
import fs from 'node:fs';import path from 'node:path';import http from 'node:http';import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {iconPng,publishedManifest} from '../lib/brand-assets.js';
const dist=path.resolve('dist'),output=path.resolve('visual-artifacts');fs.mkdirSync(output,{recursive:true});
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2','.webmanifest':'application/manifest+json'};
const routes={'/':'/public-pages/landing.html','/courses':'/course-info/catalog.html','/career-paths':'/public-pages/career-paths.html','/start-here':'/public-pages/start-here.html','/free-lesson':'/public-pages/free-lesson.html'};
let mode='light',palette='ocean',revision=1;
const config=()=>({name:'DataLearning',...(palette==='wood'?{primary:'#770101',secondary:'#023048',accent:'#C58A69',background:'#F0EDDE'}:{primary:'#123B4A',secondary:'#183047',accent:'#B66B42',background:'#F8FAFC'}),logo:null,version:revision,settings:{mode}});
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
 const pages=[['landing','/'],['catalogue','/courses'],['career','/career-paths'],['course','/course-info/excel.html'],['discover','/index.html'],['account','/account.html'],['practice','/practice.html'],['practice-hub','/practice-hub.html'],['questions','/questions.html'],['quiz','/quiz.html'],['capstone','/capstone.html'],['study-tools','/study-tools.html'],['learning-coach','/learning-coach.html'],['reference','/reference.html'],['prompt-library','/prompt-library.html'],['profile','/profile.html'],['tutor','/tutor.html'],['appearance','/admin.html#admin-appearance']];
 for(const theme of ['light','dark','system'])for(const viewport of [{width:1366,height:900},{width:390,height:844},{width:320,height:700}]){
  mode=theme;palette=theme==='system'?'wood':'ocean';
  const context=await browser.newContext({viewport,colorScheme:theme==='system'?'dark':'light',serviceWorkers:'block'});
  for(const [name,route] of pages){
   if(viewport.width===320&&name!=='appearance')continue;revision=1;palette=theme==='system'?'wood':'ocean';
   const page=await context.newPage();
   await page.route('**/assets/scripts/auth-gate.js*',r=>r.fulfill({contentType:'text/javascript',body:"document.documentElement.classList.remove('dalp-auth-checking');window.DALP_AUTH_READY=Promise.resolve({id:'visual-fixture'});"}));
   await page.route('**/*',r=>r.request().url().startsWith(origin)?r.fallback():r.abort());
   await page.goto(origin+route,{waitUntil:'domcontentloaded',timeout:30000});
   await page.waitForFunction(()=>document.documentElement.dataset.brandReady==='true',{timeout:10000});
   // Fixture clears only visual gate/loader, not the application's production authorization.
   await page.evaluate(()=>{document.documentElement.classList.remove('dalp-auth-checking');document.getElementById('dlxPageLoader')?.remove();if(location.hash==='#admin-appearance')document.getElementById('brandSettings')?.setAttribute('data-active','');});
   const resolved=theme==='light'?'light':'dark';
   assert.equal(await page.locator('html').getAttribute('data-brand-mode'),resolved,name+' mode');
   if(name!=='questions')assert(await page.locator('main').count()>0,name+' main missing');
   const sizes=await page.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}));
   if(sizes.scroll>sizes.width+8)console.warn('Visual overflow candidate',name,theme,viewport.width,sizes);
   await page.waitForFunction(()=>document.getElementById('dl-published-appearance')?.sheet);
   if(['landing','practice-hub','appearance'].includes(name)){
    const scroll=await page.evaluate(()=>{
     const root=document.documentElement;
     const probe=document.createElement('div');probe.style.cssText='position:fixed;top:0;left:0;width:100px;height:40px;overflow:auto;';probe.innerHTML='<div style="width:200px;height:200px"></div>';document.body.append(probe);
     const result={root:getComputedStyle(root).scrollbarWidth,body:getComputedStyle(document.body).scrollbarWidth,inner:getComputedStyle(probe).scrollbarWidth,innerScrollable:probe.scrollHeight>probe.clientHeight};
     probe.scrollTop=30;result.innerScrollTop=probe.scrollTop;probe.remove();return result;
    });
    assert.equal(scroll.root,'none',name+' root scrollbar');assert.equal(scroll.body,'none',name+' body scrollbar');assert.notEqual(scroll.inner,'none','functional nested scrollbars stay visible');assert(scroll.innerScrollable&&scroll.innerScrollTop>0,'nested scrolling works');
    if(name==='practice-hub'||name==='landing'){
     const pageScroll=await page.evaluate(async()=>{
      const el=document.scrollingElement;
      const spacer=document.createElement('div');spacer.style.cssText='height:1600px;min-height:1600px;flex:none;';document.body.append(spacer);
      const before=el.scrollTop;el.scrollTop=before+100;
      await new Promise(r=>requestAnimationFrame(r));const after=el.scrollTop;el.scrollTop=before;spacer.remove();return {before,after};
     });
     assert(pageScroll.after>pageScroll.before,name+' page must remain scrollable');
    }
   }
   await page.screenshot({path:path.join(output,name+'-'+theme+'-'+viewport.width+'.png'),animations:'disabled',timeout:10000});
   if(viewport.width===390&&['landing','discover'].includes(name)){
    const toggle=page.locator('.academy-menu-button').first();await toggle.click({timeout:10000});
    const dialog=page.locator('dialog.academy-menu');await dialog.waitFor({state:'visible'});
    const widths=await dialog.evaluate(el=>{const nav=el.querySelector('nav'),row=nav.querySelector('.academy-mobile-group');return {dialog:el.getBoundingClientRect().width,nav:nav.getBoundingClientRect().width,row:row.getBoundingClientRect().width,scroll:el.scrollWidth,client:el.clientWidth}});
    assert(widths.row/widths.nav>.85,'Mobile rows must span available width');assert(widths.scroll<=widths.client+2,'Mobile menu overflow');
    const disclosure=dialog.locator('details summary').first();await disclosure.click();assert(await disclosure.locator('..').getAttribute('open')!==null);
    const navScroll=await dialog.locator('nav').evaluate(el=>({width:getComputedStyle(el).scrollbarWidth,overflow:getComputedStyle(el).overflowY}));assert.equal(navScroll.width,'none');assert(['auto','scroll'].includes(navScroll.overflow),'mobile nav remains scrollable');
    await page.screenshot({path:path.join(output,name+'-mobile-navigation-'+theme+'.png'),animations:'disabled'});
    await dialog.locator('.academy-menu-close').click();assert.equal(await dialog.count(),1);assert.equal(await dialog.evaluate(el=>el.open),false);
   }
   if(name==='practice-hub'){
    await page.waitForFunction(()=>getComputedStyle(document.documentElement).getPropertyValue('--dl-hero-bg').trim()!=='');
    await page.waitForFunction(()=>document.getElementById('dl-published-appearance')?.sheet);
    const checks=await page.evaluate(()=>{
     const lum=c=>{const v=c.match(/[\d.]+/g).slice(0,3).map(x=>Number(x)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return v[0]*.2126+v[1]*.7152+v[2]*.0722};
     const ratio=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
     const color=el=>getComputedStyle(el).webkitTextFillColor;
     const bg=el=>{for(let n=el;n;n=n.parentElement){const c=getComputedStyle(n).backgroundColor;if(c!=='rgba(0, 0, 0, 0)'&&c!=='transparent')return c}return 'rgb(255,255,255)'};
     const selectors=['.dlx-hub-hero h1','.dlx-hub-hero p','.dlx-hub-primary','.dlx-hub-hero .dlx-hub-secondary','.dlx-hub-card strong','.dlx-hub-card-cta'];
     if(innerWidth>1180)selectors.push('.academy-nav-group[data-current-group]>.academy-group-link');
     return selectors.map(s=>{const el=document.querySelector(s);if(!el)return [s,0];return [s,ratio(color(el),bg(el))]});
    });
    for(const [label,contrast] of checks)assert(contrast>=4.45,label+' text contrast '+contrast.toFixed(2));
   }
   if(name==='practice-hub'&&viewport.width===390){
    await page.evaluate(()=>{const mount=document.querySelector('[data-academy-navigation]');mount.dataset.academySignedIn='true';window.dispatchEvent(new Event('datalearning:navigation-session'))});
    const bottom=page.locator('.ds-bottom-nav');await bottom.waitFor({state:'visible'});assert.equal(await bottom.locator('a,button').count(),5);
    assert.equal(await bottom.locator('a[aria-current=page]').innerText(),'Practice');
    await page.screenshot({path:path.join(output,'mobile-bottom-nav-'+theme+'.png'),animations:'disabled'});
   }
   if(name==='appearance'){
    const studio=page.locator('#brandSettings');await studio.waitFor({state:'visible'});
    await page.waitForFunction(()=>document.getElementById('brandDraftState').textContent!=='Loading published theme');
    assert.equal(await studio.locator('#brand-preset option').count(),33);
    await studio.locator('#brand-setting-iconSize').selectOption('large');await studio.locator('#brand-setting-iconStroke').selectOption('bold');
    const icon=await studio.locator('.ds-preview-icon svg').evaluate(el=>({stroke:getComputedStyle(el).strokeWidth,width:getComputedStyle(el).width}));
    assert.equal(icon.width,'24px');assert(parseFloat(icon.stroke)>=2.2);
    const idle=await page.evaluate(async()=>{
     const runtime=window.DataLearningBrand,link=document.getElementById('dl-published-appearance'),parent=link.parentNode;
     let events=0,moves=0;const onBrand=()=>events++;window.addEventListener('datalearning:brand',onBrand);
     const observer=new MutationObserver(records=>{for(const r of records)if([...r.addedNodes,...r.removedNodes].includes(link))moves++});observer.observe(parent,{childList:true});
     await runtime.refresh();await runtime.refresh();await Promise.resolve();
     observer.disconnect();window.removeEventListener('datalearning:brand',onBrand);return {events,moves,same:link===document.getElementById('dl-published-appearance')};
    });assert.deepEqual(idle,{events:0,moves:0,same:true},'unchanged background refresh is silent');
    if(viewport.width<=760){
     const layout=await studio.evaluate(el=>{const layout=el.querySelector('.studio-layout'),bar=el.querySelector('.studio-publish-bar');return {columns:getComputedStyle(layout).gridTemplateColumns.split(' ').length,width:el.clientWidth,scroll:el.scrollWidth,barWidth:bar.clientWidth,barScroll:bar.scrollWidth}});
     assert.equal(layout.columns,1);assert(layout.scroll<=layout.width+4,'mobile Appearance has no horizontal overflow');assert(layout.barScroll<=layout.barWidth+4,'mobile publish row fits');
    }
    assert.equal(await studio.locator('.studio-preset-gallery,#brandReset,#brandDiscard').count(),0);
    const row=await studio.locator('.studio-publish-bar').evaluate(el=>{const a=el.querySelector('#brandSettingsMessage').getBoundingClientRect(),b=el.querySelector('#brandPublish').getBoundingClientRect();return {vertical:Math.abs((a.top+a.bottom-b.top-b.bottom)/2),gap:b.left-a.right}});
    assert(row.vertical<3&&row.gap>=0,'status and publish share a row');
    await studio.locator('#brand-preset').selectOption('midnight');assert.equal((await studio.locator('#brand-primary').inputValue()).toUpperCase(),'#203D75');assert.equal((await studio.locator('#brand-background').inputValue()).toUpperCase(),'#F2F6FC');assert(await studio.locator('#brandPublish').isEnabled());
    // A remote publish updates the shared theme but must not overwrite this administrator's draft.
    revision=2;palette=palette==='wood'?'ocean':'wood';
    const silent=await page.evaluate(async()=>{const runtime=window.DataLearningBrand,link=document.getElementById('dl-published-appearance'),input=document.getElementById('brand-name');input.focus();const url=location.href;await runtime.refresh();return {version:runtime.current.version,link:link===document.getElementById('dl-published-appearance'),focus:document.activeElement===input,url:location.href===url,draft:document.getElementById('brand-primary').value}});
    assert.equal(silent.version,2);assert(silent.link&&silent.focus&&silent.url);assert.equal(silent.draft.toUpperCase(),'#203D75','remote refresh preserves unsaved draft');
    assert.equal(await studio.locator('#brand-history').count(),0);
    const gap=await studio.locator('.studio-hero').evaluate(el=>el.getBoundingClientRect().top-el.closest('#brandSettings').getBoundingClientRect().top);assert(gap>=18,'appearance hero clearance');
    const swatch=await studio.locator('#brand-primary').evaluate(el=>({w:el.clientWidth,h:el.clientHeight}));assert(swatch.w>=70&&swatch.h>=60,'full size swatch');
    await studio.locator('#brand-setting-font').selectOption('inter');await studio.locator('#brand-setting-heading').selectOption('lora');
    await page.evaluate(async()=>{await document.fonts.load('400 16px "Inter Variable"');await document.fonts.load('600 16px "Lora Variable"')});
    const font=await studio.locator('#brandPreviewCopy').evaluate(el=>getComputedStyle(el).fontFamily);assert(font.includes('Inter Variable'),'draft body font');
    const heading=await studio.locator('#brandPreviewTitle').evaluate(el=>getComputedStyle(el).fontFamily);assert(heading.includes('Lora Variable'),'draft heading font');
    await studio.locator('[data-brand-device=mobile]').click();assert.equal(await studio.locator('#brandPreviewFrame').getAttribute('data-device'),'mobile');
    const original=await studio.locator('#brandAppIcon').getAttribute('src');const currentBackground=await studio.locator('#brand-background').inputValue();await studio.locator('#brand-background').fill(currentBackground.toUpperCase()==='#F0EDDE'?'#F8FAFC':'#F0EDDE');await studio.locator('#brand-background').dispatchEvent('input');
    assert.notEqual(await studio.locator('#brandAppIcon').getAttribute('src'),original,'draft icon follows background');
    await page.screenshot({path:path.join(output,'appearance-mobile-preview-'+theme+'-'+viewport.width+'.png'),animations:'disabled'});
   }
   await page.close();
  }
  await context.close();
 }
 console.log('PASS browser appearance snapshots: public and private fixtures, three modes, desktop and mobile');
}finally{await browser.close();await new Promise(resolve=>server.close(resolve))}
