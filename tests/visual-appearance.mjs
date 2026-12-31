// Local browser fixtures only. No credentials, no production preview, no user data.
import fs from 'node:fs';import path from 'node:path';import http from 'node:http';import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import axe from 'axe-core';
import {verifyOfflinePractice} from './offline-practice-browser.mjs';
import {pathToFileURL} from 'node:url';
import {iconPng,publishedManifest} from '../lib/brand-assets.js';
const dist=path.resolve('dist'),output=path.resolve(process.env.DL_AUDIT_OUTPUT||'visual-artifacts');fs.mkdirSync(output,{recursive:true});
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
const browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try{
 await verifyOfflinePractice(browser,dist);
 // Hold the existing private auth gate while branding is delayed. Observe the
 // initial loader instead of removing it as the general visual fixture does.
 const loaderContext=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
 try{
  const page=await loaderContext.newPage();let release;
  const gate=new Promise(resolve=>{release=resolve});
  const expected='data:image/png;base64,'+(await iconPng({...config(),background:'#F0EDDE'},32)).toString('base64');
  await page.route('**/*',r=>r.request().url().startsWith(origin)?r.fallback():r.abort());
  await page.route('**/assets/scripts/auth-gate.js*',r=>r.fulfill({contentType:'text/javascript',body:'window.DALP_AUTH_READY=new Promise(()=>{});'}));
  await page.route('**/api/branding',async r=>{await gate;await r.fulfill({contentType:'application/json',body:JSON.stringify({...config(),logo:expected,version:99})})});
  try{
   await page.goto(origin+'/courses/excel.html',{waitUntil:'domcontentloaded',timeout:30000});
   await page.locator('#dlxPageLoader').waitFor({state:'visible'});
   assert.equal(await page.locator('#dlxPageLoader .dlx-loader-art>svg').count(),0,'No old mark in initial DOM');
   assert.equal(await page.locator('#dlxPageLoader .dlx-loader-brand-logo').count(),0,'No default logo while published branding is pending');
   const before=await page.locator('#dlxPageLoader .dlx-loader-art').boundingBox();
   await page.screenshot({path:path.join(output,'loader-pending-neutral.png'),animations:'disabled'});
   release();
   await page.waitForFunction(()=>{const i=document.querySelector('#dlxPageLoader .dlx-loader-brand-logo');return i&&!i.hidden&&i.naturalWidth>0},null,{timeout:12000});
   assert.equal(await page.locator('#dlxPageLoader .dlx-loader-brand-logo').getAttribute('src'),expected,'Only the published custom logo is revealed');
   const after=await page.locator('#dlxPageLoader .dlx-loader-art').boundingBox();assert.equal(after.width,before.width);assert.equal(after.height,before.height);
   await page.screenshot({path:path.join(output,'loader-published-logo.png'),animations:'disabled'});
   console.log('PASS delayed published branding: neutral initial loader, decoded custom logo, stable logo slot');
  }finally{release()}
 }finally{await loaderContext.close()}
 // Also check failure behaviour with a private loader held visible.
 for(const scenario of ['unavailable','invalid-logo']){
  const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
  try{
   const page=await context.newPage();
   await page.route('**/*',r=>r.request().url().startsWith(origin)?r.fallback():r.abort());
   await page.route('**/assets/scripts/auth-gate.js*',r=>r.fulfill({contentType:'text/javascript',body:'window.DALP_AUTH_READY=new Promise(()=>{});'}));
   await page.route('**/api/branding',r=>r.fulfill({status:scenario==='unavailable'?503:200,contentType:'application/json',body:JSON.stringify(scenario==='unavailable'?{error:'Fixture outage'}:{...config(),logo:'data:image/png;base64,AAAA',version:100})}));
   await page.goto(origin+'/courses/excel.html',{waitUntil:'domcontentloaded',timeout:30000});
   await page.waitForFunction(()=>document.documentElement.dataset.brandPending===undefined);
   await page.locator('#dlxPageLoader').waitFor({state:'visible'});
   assert.equal(await page.locator('#dlxPageLoader .dlx-loader-art>svg').count(),0);
   if(scenario==='invalid-logo'){
    await page.waitForFunction(()=>{const i=document.querySelector('#dlxPageLoader .dlx-loader-brand-logo');return i?.complete&&i.naturalWidth===0});
    assert.equal(await page.locator('#dlxPageLoader .dlx-loader-brand-logo').isVisible(),false);
   }else assert.equal(await page.locator('#dlxPageLoader .dlx-loader-brand-logo').count(),0);
   assert.equal(await page.locator('#dlxPageLoader .dlx-loader-art.has-brand-logo').count(),0);
   await page.screenshot({path:path.join(output,'loader-'+scenario+'.png'),animations:'disabled'});
   console.log('PASS neutral loader on '+scenario);
  }finally{await context.close()}
 }
 const slugs=['introduction','excel','sql','powerbi','tableau','powerquery','statistics','python','ai'];
 const pages=[['landing','/'],['catalogue','/courses'],['career','/career-paths'],['start-here','/start-here'],['free-lesson','/free-lesson'],['course','/course-info/excel.html'],...slugs.filter(s=>s!=='excel').map(s=>['outline-'+s,'/course-info/'+s+'.html']),...slugs.map(s=>['reader-'+s,'/courses/'+s+'.html']),['auth','/auth.html'],['certificate','/certificate.html'],['career-setup','/career-setup.html'],['career-path','/career-path.html'],['capstone-guide','/capstone-guide.html'],['learning-lab','/learning-lab.html'],['preview','/preview.html'],['verify','/verify.html'],['reviewer','/reviewer.html'],['connection','/connection-test.html'],['sync','/sync-test.html'],['admin-overview','/admin.html'],['admin-courses','/admin.html#admin-courses'],['admin-learners','/admin.html#admin-learners'],['discover','/index.html'],['account','/account.html'],['practice','/practice.html'],['practice-hub','/practice-hub.html'],['questions','/questions.html'],['quiz','/quiz.html'],['capstone','/capstone.html'],['study-tools','/study-tools.html'],['learning-coach','/learning-coach.html'],['reference','/reference.html'],['prompt-library','/prompt-library.html'],['profile','/profile.html'],['tutor','/tutor.html'],['appearance','/admin.html#admin-appearance']];
 const audit=[],failures=[],accessibility=[],attemptedRoutes=new Set();
 const requestedRoutes=process.env.DL_AUDIT_ROUTES?.split(',');
 const requestedWidths=process.env.DL_AUDIT_WIDTHS?.split(',').map(Number);
 const requestedThemes=process.env.DL_AUDIT_THEMES?.split(',');
 const runAxe=async page=>{
  await page.addScriptTag({content:axe.source});
  return page.evaluate(async()=>{
   const {violations,incomplete}=await axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22a','wcag22aa']}});
   const simplify=items=>items.map(({id,impact,helpUrl,nodes})=>({id,impact,helpUrl,nodes:nodes.map(({target,failureSummary})=>({target,failureSummary}))}));
   return {violations:simplify(violations),manualReview:simplify(incomplete)};
  });
 };
 const setKeyboardViewport = (page,height) => page.evaluate(visibleHeight=>{
  const viewport=window.visualViewport;
  if(visibleHeight===null)delete viewport.height;
  else Object.defineProperty(viewport,'height',{value:visibleHeight,configurable:true});
  viewport.dispatchEvent(new Event('resize'));
 },height);
 const verifyCourseDrawer = async (dialog, keyboard = false) => {
  const disclosure=dialog.locator('details.academy-mobile-group > summary').filter({hasText:'Explore Courses'});
  const geometry=()=>dialog.evaluate(element=>{
   const nav=element.querySelector('nav');
   const group=[...nav.querySelectorAll('details')].find(item=>item.querySelector('summary').textContent.includes('Explore Courses'));
   const bounds=group.getBoundingClientRect();
   return {left:bounds.left,width:bounds.width,drawerWidth:element.clientWidth,navWidth:nav.clientWidth,scrollWidth:nav.scrollWidth,scrollHeight:nav.scrollHeight,navHeight:nav.clientHeight};
  });
  const before=await geometry();
  if(keyboard){await disclosure.focus();await disclosure.press('Enter')}else await disclosure.click();
  assert(await disclosure.locator('..').getAttribute('open')!==null);
  const after=await geometry();
  assert.equal(after.left,before.left,'Expanded course links stay in the same column');
  assert.equal(after.width,before.width,'Expanded course group keeps its original width');
  assert.equal(after.drawerWidth,before.drawerWidth,'Opening courses keeps the drawer width');
  assert(after.scrollWidth<=after.navWidth+1,'Course links cause no horizontal overflow inside navigation');
  assert(after.scrollHeight>after.navHeight,'Expanded course links remain vertically scrollable');
 };
 for(const theme of ['light','dark','system'])for(const viewport of [{width:1366,height:900},{width:1024,height:768},{width:768,height:1024},{width:390,height:844},{width:320,height:700},{width:844,height:390},{width:1920,height:1080}]){
  if((requestedThemes&&!requestedThemes.includes(theme))||(requestedWidths&&!requestedWidths.includes(viewport.width)))continue;
  mode=theme;palette=theme==='system'?'wood':'ocean';
  const context=await browser.newContext({viewport,colorScheme:theme==='system'?'dark':'light',serviceWorkers:'block'});
  for(const [name,route] of pages){
   if(requestedRoutes&&!requestedRoutes.includes(name))continue;
   if(theme!=='light'&&[844,1920].includes(viewport.width))continue;
   if(theme!=='light'&&viewport.width===320&&!['appearance','tutor','practice-hub','landing','quiz','account','admin-learners'].includes(name))continue;
   if(theme==='system'&&![390,1366].includes(viewport.width))continue;
   attemptedRoutes.add(name);
   revision=1;palette=theme==='system'?'wood':'ocean';
   const page=await context.newPage();
   let releaseNavigation;
   try{
   // Synthetic local-only records for actual populated dashboard layout checks.
   const offlineTest=name==='reader-excel'&&viewport.width===390&&theme==='light';
   const populated=name.startsWith('admin-')||['account','reviewer','profile','certificate'].includes(name)||offlineTest;
   const who={id:'visual-fixture',email:'learner@example.invalid',user_metadata:{full_name:'Fixture Learner'},is_anonymous:false};
   const role=name.startsWith('admin-')||name==='reviewer'?'admin':'learner';
   const records={learner_profiles:[{user_id:who.id,full_name:'Fixture Learner',email:who.email,role,joined_at:'2026-12-01T00:00:00Z'}],site_admins:role==='admin'?[{user_id:who.id}]:[],course_enrollments:[{user_id:who.id,course_slug:'excel'}],course_progress:[{user_id:who.id,course_slug:'excel',week_no:1,completed:true,updated_at:'2026-12-20T10:00:00Z'}],quiz_results:[{user_id:who.id,course_slug:'excel',week_no:1,score:3,total:5,percentage:60,submitted_at:'2026-12-20T10:00:00Z'}],capstone_reviewers:name==='reviewer'?[{user_id:who.id}]:[],capstone_submissions:name==='reviewer'?[{id:'fixture-submission',user_id:'fixture-learner',learner_name:'Sample Learner',project_title:'Retail sales summary',course_slug:'excel',status:'submitted',project_summary:'Synthetic project for the browser audit.',attachments:[],created_at:'2026-12-20T10:00:00Z'}]:[],certificates:[],datalearning_app_users:[{user_id:who.id,first_used_at:'2026-12-01T00:00:00Z',last_used_at:'2026-12-20T10:00:00Z'}]};
   const dueReview=name==='account'&&viewport.width===390&&theme==='light';
   if(dueReview)records.learner_workspace_state=[{
    user_id:who.id,state_key:'dalp-companion-v1:'+who.id,revision:1,
    state_value:JSON.stringify({sessions:{},notes:{},saved:{},goal:3,review:{
     'sql:0':{level:1,next:Date.now()-60000},'sql:1':{level:2,next:Date.now()+86400000}
    }})
   }];
   const mockClient=({who,records})=>{const from=table=>{let rows=[...(records[table]||[])];let single=false;const q={select(){return q},eq(k,v){rows=rows.filter(r=>r[k]===v);return q},in(k,v){rows=rows.filter(r=>v.includes(r[k]));return q},order(){return q},range(a,b){rows=rows.slice(a,b+1);return q},limit(n){rows=rows.slice(0,n);return q},maybeSingle(){single=true;return q},single(){single=true;return q},upsert(){return q},insert(){return q},update(){return q},delete(){return q},then(resolve,reject){return Promise.resolve({data:single?rows[0]||null:rows,count:rows.length,error:null}).then(resolve,reject)}};return q};return {configured:true,client:{from,rpc:async()=>({data:true,error:null}),auth:{getUser:async()=>({data:{user:who},error:null}),getSession:async()=>({data:{session:{user:who}},error:null}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})}},user:async()=>who}};
   if(populated)await page.route('**/assets/scripts/supabase-client.js*',r=>r.fulfill({contentType:'text/javascript',body:'window.ZAH_DB=('+mockClient.toString()+')('+JSON.stringify({who,records})+');window.DALP_AUTH_RESTORE=Promise.resolve(true);'}));
   if(populated)await page.route('**/assets/scripts/auth-gate.js*',r=>r.fulfill({contentType:'text/javascript',body:'document.documentElement.classList.remove("dalp-auth-checking");window.DALP_AUTH_USER='+JSON.stringify(who)+';window.DALP_ROLE='+JSON.stringify(role)+';window.DALP_AUTH_READY=Promise.resolve(window.DALP_AUTH_USER);window.DALP_AUTH_GATE={whenReady:window.DALP_AUTH_READY};document.addEventListener("DOMContentLoaded",()=>window.dispatchEvent(new CustomEvent("dalp:auth-ready",{detail:{role:window.DALP_ROLE}})),{once:true});'}));
   else await page.route('**/assets/scripts/auth-gate.js*',r=>r.fulfill({contentType:'text/javascript',body:"document.documentElement.classList.remove('dalp-auth-checking');window.DALP_AUTH_READY=Promise.resolve({id:'visual-fixture'});"}));
   await page.route('**/*',r=>r.request().url().startsWith(origin)?r.fallback():r.abort());
   await page.addInitScript(()=>{
    const audit=window.__dlAudit={lcp:0,cls:0,clsSession:null,shiftSources:[]};
    let start=0,last=0,session=0;
    try{new PerformanceObserver(list=>{for(const e of list.getEntries())audit.lcp=e.startTime}).observe({type:'largest-contentful-paint',buffered:true});
    new PerformanceObserver(list=>{for(const e of list.getEntries()){if(e.hadRecentInput)continue;
     audit.cls+=e.value; // retain comparable historical cumulative sum
     if(!session||e.startTime-last>=1000||e.startTime-start>=5000){start=e.startTime;session=0}
     session+=e.value;last=e.startTime;audit.clsSession=Math.max(audit.clsSession,session);
     if(e.value>.015&&audit.shiftSources.length<20)audit.shiftSources.push({at:Math.round(e.startTime),value:e.value,nodes:e.sources.map(s=>({node:s.node?.id?'#'+s.node.id:s.node?.tagName?.toLowerCase()+(typeof s.node?.className==='string'&&s.node.className?' '+s.node.className.split(/\s+/).slice(0,2).join('.'):'')||'unknown',before:{x:s.previousRect.x,y:s.previousRect.y,w:s.previousRect.width,h:s.previousRect.height},after:{x:s.currentRect.x,y:s.currentRect.y,w:s.currentRect.width,h:s.currentRect.height}}))});
    }}).observe({type:'layout-shift',buffered:true});
    if(PerformanceObserver.supportedEntryTypes.includes('layout-shift'))audit.clsSession=0;
    }catch{}
   });
   if(name==='practice'&&theme==='dark'&&viewport.width===1366){
    // Hold the desktop header script until the first-paint slot can be measured.
    const gate=new Promise(resolve=>{releaseNavigation=resolve});
    await page.route('**/assets/scripts/academy-navigation.js*',async request=>{await gate;await request.fallback()});
    await page.goto(origin+route,{waitUntil:'commit',timeout:30000});
    await page.waitForFunction(()=>document.getElementById('dl-published-appearance')?.sheet&&document.querySelector('#main-content'));
    await page.evaluate(()=>document.documentElement.classList.remove('dalp-auth-checking'));
    const main=page.locator('#main-content');
    const top=await main.evaluate(element=>element.getBoundingClientRect().top);
    releaseNavigation();
    await page.waitForLoadState('domcontentloaded');
    await page.locator('[data-academy-navigation] > .academy-header').waitFor({state:'visible'});
    assert.equal(await main.evaluate(element=>element.getBoundingClientRect().top),top,'Practice main keeps its first-paint position when navigation mounts');
   }else if(name==='practice'&&theme==='light'&&viewport.width===768){
    // Recreate the startup window where the course context and tools arrive late.
    const gate=new Promise(resolve=>{releaseNavigation=resolve});
    await page.route('**/assets/scripts/arena-product.js*',async request=>{await gate;await request.fallback()});
    await page.goto(origin+route,{waitUntil:'commit',timeout:30000});
    await page.waitForFunction(()=>document.getElementById('dl-published-appearance')?.sheet&&document.querySelector('.hub-tools')&&document.querySelector('script[src*="arena-product.js"]'));
    await page.evaluate(()=>document.documentElement.classList.remove('dalp-auth-checking'));
    const geometry=()=>page.evaluate(()=>{
     const bridge=document.querySelector('.arena-course-bridge').getBoundingClientRect();
     const tools=document.querySelector('.hub-tools').getBoundingClientRect();
     return {bridgeHeight:bridge.height,toolsHeight:tools.height,toolsWidth:tools.width};
    });
    const before=await geometry();
    assert(before.bridgeHeight>0&&before.toolsWidth>=104&&before.toolsHeight>=48,'Practice reserves space for context and both controls before startup');
    releaseNavigation();
    await page.waitForLoadState('domcontentloaded');
    await page.waitForFunction(()=>document.querySelector('.hub-tools #dl-float-coach')&&document.querySelector('.hub-tools .lc-pulse-trigger')&&document.querySelector('.arena-course-bridge a').getAttribute('href')!=='index.html#zaDiscoverCards');
    assert.deepEqual(await geometry(),before,'Practice context and tool sizes are stable after startup');
   }else await page.goto(origin+route,{waitUntil:'domcontentloaded',timeout:30000});
   await page.waitForFunction(()=>document.documentElement.dataset.brandReady==='true',{timeout:10000});
   // Fixture clears only visual gate/loader, not the application's production authorization.
   await page.evaluate(()=>{document.documentElement.classList.remove('dalp-auth-checking');document.getElementById('dlxPageLoader')?.remove();if(location.hash==='#admin-appearance')document.getElementById('brandSettings')?.setAttribute('data-active','');});
   const resolved=theme==='light'?'light':'dark';
   assert.equal(await page.locator('html').getAttribute('data-brand-mode'),resolved,name+' mode');
   if(!['questions','verify','connection','sync','career-path'].includes(name))assert(await page.locator('main').count()>0,name+' main missing');
   const sizes=await page.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}));
   if(sizes.scroll>sizes.width+8)console.warn('Visual overflow candidate',name,theme,viewport.width,sizes);
   await page.waitForFunction(()=>document.getElementById('dl-published-appearance')?.sheet);
   await page.waitForFunction(()=>document.documentElement.dataset.brandPending===undefined);
   if(name==='reviewer'){
    await page.locator('#reviewApp').waitFor({state:'visible'});
    await page.locator('#reviewList').getByRole('button',{name:/Retail sales summary/}).waitFor();
    if(viewport.width===390&&theme==='light'){
     await page.locator('#reviewList').getByRole('button',{name:/Retail sales summary/}).click();
     assert(await page.locator('#reviewSelected').isVisible(),'Mobile Review Desk opens a selected submission');
     assert(await page.locator('#detailTitle').evaluate(element=>element===document.activeElement),'Selecting a submission moves focus into its details');
     await page.evaluate(()=>window.scrollTo(0,0));
    }
   }
   if(name==='admin-overview'&&viewport.width===390){
    const toggle=page.locator('.ac-mobile-menu');
    const sidebar=page.locator('#acSidebar');
    await toggle.focus();
    await toggle.press('Enter');
    const close=sidebar.getByRole('button',{name:'Close workspace navigation'});
    assert(await close.evaluate(element=>element===document.activeElement),'Admin navigation focuses its close control');
    assert.equal(await sidebar.getByRole('link',{name:'Public website'}).getAttribute('href'),'/');
    assert.equal(await sidebar.getByRole('link',{name:'My Learning',exact:true}).getAttribute('href'),'/account.html');
    const directoryLink=sidebar.getByRole('link',{name:'Learners & Progress'});
    assert.equal(await directoryLink.getAttribute('href'),'admin.html#admin-learners');
    assert.equal(await sidebar.locator('[aria-current="page"]').innerText(),'Admin overview');
    const diagnostics=sidebar.getByText('Diagnostics',{exact:true});
    await diagnostics.click();
    assert(await sidebar.getByRole('link',{name:'Connection check'}).isVisible(),'Diagnostics are available on demand');
    await page.keyboard.press('Escape');
    assert(await toggle.evaluate(element=>element===document.activeElement),'Closing the admin sidebar restores focus');
    await toggle.click();
    await directoryLink.click();
    await page.getByRole('heading',{name:'Account directory'}).waitFor();
    assert.equal(await page.locator('#acSidebar [aria-current="page"]').textContent(),'Learners & Progress');
    await page.goBack();
    await page.waitForFunction(()=>document.body.dataset.adminView==='overview');
   }
   if(name==='admin-learners'&&viewport.width===390&&theme==='light'){
    const row=page.locator('#adminLearnerRows tr').first();
    await row.getByRole('button',{name:'View details'}).waitFor();
    const fits=await row.evaluate(el=>{
     const box=el.closest('.dalp-admin-table-wrap');
     return getComputedStyle(el).display==='grid'&&box.scrollWidth<=box.clientWidth+1;
    });
    assert(fits,'Mobile learner details are reachable without horizontal scrolling');
   }
   if(name==='account')await page.waitForFunction(()=>document.getElementById('learningInsightsCards')?.getAttribute('aria-busy')==='false'&&document.getElementById('learningInsightsCards')?.children.length>=2,null,{timeout:12000});
   if(name.startsWith('admin-'))await page.waitForFunction(()=>document.getElementById('adminTotal')?.textContent.trim()==='1',null,{timeout:12000});
   if((name==='practice-hub'||name==='account')&&[390,1366].includes(viewport.width)){
    await page.waitForFunction(()=>document.body.classList.contains('ds-has-ai'));
    const geometry=await page.evaluate(()=>{const ai=document.querySelector('.dl-float-launcher').getBoundingClientRect(),pulse=document.querySelector('.lc-pulse-trigger').getBoundingClientRect();return {ai:{x:ai.x,y:ai.y,w:ai.width,h:ai.height},pulse:{x:pulse.x,y:pulse.y,w:pulse.width,h:pulse.height}}});
    assert.equal(geometry.ai.w,48);assert.equal(geometry.pulse.w,48);
    if(viewport.width===390){assert(Math.abs(geometry.ai.y-geometry.pulse.y)<=2);assert(geometry.pulse.x+48<=geometry.ai.x)}else{assert(Math.abs(geometry.ai.x-geometry.pulse.x)<=2);assert(geometry.pulse.y+48<=geometry.ai.y)}
    await page.evaluate(()=>{const n=window.DALP_NOTIFICATION_POLICY;n.notify('Fixture saved','success');n.notify('Fixture saved','success');n.notify('Fixture notice','info');n.notify('Fixture warning','warning')});
    const count=await page.locator('#dl-toast-stack .ds-toast').count();assert.equal(count,viewport.width===390?1:3);
    const toast=await page.locator('#dl-toast-stack').boundingBox();assert(toast.y<geometry.ai.y);
    await page.screenshot({path:path.join(output,'floating-'+name+'-'+theme+'-'+viewport.width+'.png'),animations:'disabled'});
    await page.locator('#dl-toast-stack .ds-toast-close').first().click();
    if(viewport.width===390){await page.evaluate(()=>window.DALP_NOTIFICATION_POLICY.notify('Fixture critical','critical'));assert.equal(await page.locator('#dl-toast-stack .ds-toast[data-kind=critical]').count(),1);await page.locator('#dl-toast-stack .ds-toast-close').click();}
    await page.evaluate(()=>{document.querySelectorAll('#dl-toast-stack .ds-toast-close').forEach(b=>b.click())});
   }
   if(name==='practice'&&[390,1366].includes(viewport.width)){await page.waitForFunction(()=>document.querySelector('.hub-actions #dl-float-coach')&&document.querySelector('.hub-actions .lc-pulse-trigger'));}
   if(name==='practice'&&theme==='light'&&viewport.width===768){
    const launcher=page.getByRole('button',{name:'Challenges',exact:true});
    const library=page.getByRole('dialog');
    await launcher.focus();
    await page.keyboard.press('Control+k');
    await library.waitFor({state:'visible'});
    assert.equal(await library.getAttribute('id'),await launcher.getAttribute('aria-controls'));
    assert(await library.getByRole('searchbox',{name:'Search challenges'}).evaluate(element=>element===document.activeElement),'Practice shortcut focuses the challenge search');
    await page.keyboard.press('Escape');
    await library.waitFor({state:'hidden'});
    assert(await launcher.evaluate(element=>element===document.activeElement),'Closing the Practice library returns focus');
    const startingUrl = page.url();
    await page.locator('[data-arena-subject="Python"]').click();
    assert.equal(await page.locator('#practiceDetail').getAttribute('data-active-editor'), 'Python');
    assert(await page.locator('#arenaChallengeTitle').evaluate(element => element === document.activeElement));
    const pythonTitle = await page.locator('#arenaChallengeTitle').textContent();
    await launcher.click();
    await library.waitFor({state:'visible'});
    await library.locator('#practiceKind').selectOption('Excel');
    assert.equal(await library.getByRole('heading').textContent(), 'Excel challenges');
    assert.equal(await page.locator('#arenaChallengeTitle').textContent(), pythonTitle);
    await library.locator('#practiceKind').selectOption('Python');
    await library.getByRole('searchbox').fill('zzzz no matching challenge');
    await library.getByRole('button', {name:'clear filters'}).click();
    await library.locator('[data-id]').first().click();
    assert.equal(await page.locator('#practiceDetail').getAttribute('data-active-editor'), 'Python');
    await page.locator('#practiceNext').click();
    assert.equal(await page.locator('#practiceDetail').getAttribute('data-active-editor'), 'Python');
    await page.goto(startingUrl, {waitUntil:'domcontentloaded'});
    await page.waitForFunction(() => document.documentElement.dataset.brandReady === 'true');
    await page.evaluate(() => document.getElementById('dlxPageLoader')?.remove());
    await page.keyboard.press('/');
    const siteSearch=page.getByRole('dialog',{name:'Search the DataLearning platform'});
    await siteSearch.waitFor({state:'visible'});
    await page.keyboard.press('Escape');
    await siteSearch.waitFor({state:'hidden'});

   }
   if(theme==='light'&&viewport.width===390&&['account','discover','reader-excel'].includes(name)){
    const brandName = page.locator('.academy-header [data-academy-name]');
    assert(await brandName.evaluate(el => el.scrollWidth <= el.clientWidth + 1), 'Mobile header shows the full DataLearning name');
   }
   if(name==='practice'&&theme==='dark'&&viewport.width===390){
    const contrast = await page.evaluate(() => {
     function luminance(rgb) {
      const values = rgb.match(/[\d.]+/g).slice(0, 3).map(value => Number(value) / 255);
      return values.reduce((sum, value, index) => {
       const linear = value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4;
       return sum + linear * [.2126, .7152, .0722][index];
      }, 0);
     }
     const keyword = document.querySelector('#arenaHighlight .arena-kw');
     const foreground = luminance(getComputedStyle(keyword).webkitTextFillColor);
     const background = luminance(getComputedStyle(keyword.closest('.arena-code')).backgroundColor);
     return (Math.max(foreground, background) + .05) / (Math.min(foreground, background) + .05);
    });
    assert(contrast >= 4.5, 'Dark mode SQL also shows the starter query at readable contrast');
   }
   if(name==='practice'&&theme==='light'&&viewport.width===390){
    const editor = page.locator('#practiceDetail');
    await page.locator('[data-arena-subject="SQL"]').click();
    assert.equal(await editor.getAttribute('data-active-editor'), 'SQL');
    assert.equal(await page.locator('[data-arena-subject]').count(), 3);
    assert.equal(await editor.locator('.ide-modes,[data-arena-subject],#idePythonMode').count(), 0);
    assert.equal(await page.locator('#hubOpen kbd').isVisible(), false);
    assert(await page.evaluate(() => {
     const top = selector => document.querySelector(selector).getBoundingClientRect().top;
     const input = getComputedStyle(document.querySelector('#practiceAnswer'));
     const showsQuery = input.webkitTextFillColor !== 'rgba(0, 0, 0, 0)' ||
      (input.backgroundColor === 'rgba(0, 0, 0, 0)' &&
       document.querySelector('#arenaHighlight').textContent.includes('SELECT'));
     return showsQuery && top('#practiceAnswer') < top('#practiceHint') &&
      top('#practiceAnswer') < top('.ds-editor-settings') &&
      getComputedStyle(document.querySelector('.arena-command-bar')).borderTopWidth === '1px';
    }), 'Mobile shows SQL text and places the editor before optional actions and settings');
    await page.getByRole('button',{name:'Get hint',exact:true}).click();
    assert(await editor.locator('#practiceSupport').isVisible());
    await editor.getByRole('button',{name:'Close hint'}).click();
    assert(await page.locator('#practiceHint').evaluate(el => el === document.activeElement));
    await page.evaluate(() => window.scrollTo(0, 0));
   }
   if(name==='landing')assert.equal(await page.locator('#dl-public-ai').count(),1,'Public AI entry point');
   if(name==='quiz')assert.equal(await page.locator('.dl-float-launcher,.lc-pulse-trigger').count(),0,'Assessment tools must not initialize');
   if(offlineTest){
    await page.locator('#ds-lesson-notebook summary').waitFor({state:'visible'});const focus=page.locator('#ds-reading-toggle');await focus.click();assert.equal(await focus.getAttribute('aria-pressed'),'true');await focus.click();assert.equal(await focus.getAttribute('aria-pressed'),'false');
    const downloadPromise=page.waitForEvent('download');
    await page.getByRole('button',{name:'Download offline lesson'}).click();
    const download=await downloadPromise;
    assert.equal(download.suggestedFilename(),'DataLearning-excel-week-1.html');
    const file=path.join(output,'fixture-offline-excel.html');
    await download.saveAs(file);
    const offline=await browser.newContext({offline:true,viewport});
    try {
      const sheet=await offline.newPage();
      const external=[];
      sheet.on('request',request=>{if(!request.url().startsWith('file:'))external.push(request.url())});
      await sheet.goto(pathToFileURL(file).href);
      await sheet.getByRole('button',{name:'Check answers'}).click();
      assert.equal(await sheet.locator('#score').textContent(),'');
      for(const input of await sheet.locator('input[data-correct]').all())await input.check();
      await sheet.getByRole('button',{name:'Check answers'}).click();
      assert.equal(await sheet.locator('#score').textContent(),'4 of 4 correct.');
      await sheet.getByRole('button',{name:'Try again'}).click();
      assert.equal(await sheet.locator('input:checked').count(),0);
      assert.equal(await sheet.locator('#score').textContent(),'');
      assert.deepEqual(external,[]);
      const scan=await runAxe(sheet);
      assert.deepEqual(scan.violations,[],'Offline lesson automated accessibility');
      accessibility.push({name:'offline-excel',theme,viewport:viewport.width,...scan});
    } finally {
      await offline.close();
      fs.unlinkSync(file);
    }
   }
   if(name==='account'&&viewport.width===390&&theme==='light'){
    const evidence=page.locator('#learningEvidence summary');
    await evidence.focus();
    await page.keyboard.press('Enter');
    assert(await page.locator('#learningEvidenceRows tr').count()>=1);
    await page.keyboard.press('Enter');
    const courses=page.getByRole('navigation',{name:'My Learning sections'}).getByRole('link',{name:'My Courses'});
    await courses.focus();
    await page.keyboard.press('Enter');
    await page.waitForFunction(()=>document.activeElement?.id==='my-learning-courses'&&
     document.querySelector('.my-learning-tabs a[href="#my-learning-courses"]')?.getAttribute('aria-current')==='location');
    await page.evaluate(()=>{history.replaceState(null,'',location.pathname);window.dispatchEvent(new Event('hashchange'));document.activeElement?.blur();scrollTo(0,0);});
   }
   if(name==='admin-learners'&&viewport.width===390&&theme==='light'){
    await page.locator('#adminFrom').evaluate(input=>{
     input.value='2026-12-01';
     input.dispatchEvent(new Event('change',{bubbles:true}));
    });
    const period=page.locator('#adminRosterPeriod');
    assert(await period.isVisible(),'The directory discloses the activity date filter from Course Analysis');
    const search=page.getByRole('searchbox',{name:'Find an account'});
    await search.focus();
    await page.keyboard.type('no matching account');
    await page.getByText('No accounts match your filters.',{exact:false}).waitFor({state:'visible'});
    assert.match(await page.locator('#adminRowCount').textContent(),/0 matching accounts/);
    const reset=page.getByRole('button',{name:'Clear filters'});
    await reset.click();
    assert.equal(await search.inputValue(),'');
    assert(await period.isHidden(),'Clearing filters also clears the inherited activity period');
    assert(await search.evaluate(element=>element===document.activeElement),'Clearing filters returns focus to account search');
    assert(await reset.isDisabled());
    const view=page.getByRole('button',{name:'View details'});
    await view.focus();
    await page.keyboard.press('Enter');
    const sheet=page.getByRole('dialog',{name:'Fixture Learner'});
    await sheet.waitFor({state:'visible'});
    await page.waitForFunction(()=>document.activeElement?.id==='adminLearnerDetail');
    await page.keyboard.press('Shift+Tab');
    assert(await sheet.locator('details summary').last().evaluate(element=>element===document.activeElement),'Reverse Tab from the sheet reaches its last course disclosure');
    await page.keyboard.press('Tab');
    const close=sheet.getByRole('button',{name:'Close learner record'});
    assert(await close.evaluate(element=>element===document.activeElement),'Tab wraps from the last disclosure to the close control');
    await page.keyboard.press('/');
    assert.equal(await page.locator('#premiumSearchDialog[open]').count(),0,'Site search stays closed while a learner record is open');
    await page.keyboard.press('Escape');
    await sheet.waitFor({state:'hidden'});
    assert(await view.evaluate(element=>element===document.activeElement),'Closing a learner record returns focus to its trigger');
   }
   const findings=await page.evaluate(()=>{
    const root=document.documentElement,rect=el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,bottom:r.bottom}};
    const main=document.querySelector('main:not([hidden])');const visible=el=>{if(!el)return false;const s=getComputedStyle(el),r=el.getBoundingClientRect();return s.display!=='none'&&s.visibility!=='hidden'&&r.width>0&&r.height>0};
    const broken=[...document.querySelectorAll('img')].filter(e=>visible(e)&&e.complete&&e.naturalWidth===0&&e.getBoundingClientRect().top<innerHeight).length;
    const unlabeled=[...document.querySelectorAll('button:not([disabled])')].filter(e=>visible(e)&&!e.textContent.trim()&&!e.getAttribute('aria-label')&&!e.getAttribute('aria-labelledby')&&!e.getAttribute('title')&&!e.querySelector('img[alt]:not([alt=""])')).length;
    return {width:root.clientWidth,scrollWidth:root.scrollWidth,main:main?rect(main):null,brokenImages:broken,unlabeledButtons:unlabeled,metrics:{...window.__dlAudit},localResources:performance.getEntriesByType('resource').filter(e=>e.name.startsWith(location.origin)).length};
   });
   audit.push({page:name,route,theme,viewport:viewport.width,...findings});
   if(viewport.width===390){
    if(name==='course'||name.startsWith('outline-')){
     const plan=page.getByRole('region',{name:'Weekly learning plan'});
     await plan.focus();
     await page.keyboard.press('ArrowRight');
     await page.waitForFunction(()=>document.activeElement?.classList.contains('table-scroll')&&document.activeElement.scrollLeft>0);
     await plan.evaluate(element=>{element.scrollLeft=0;element.blur()});
    }
    if(name==='discover'&&theme==='light'){
     await page.keyboard.press('Control+k');
     const search=page.getByRole('dialog',{name:'Search the DataLearning platform'});
     const searchBox=search.getByRole('searchbox');
     await search.waitFor({state:'visible'});
     assert(await searchBox.evaluate(element=>element===document.activeElement),'Search opens with keyboard focus in the labelled field');
     await page.keyboard.type('SQL');
     const result=search.locator('.ps-result-grid a').first();
     await result.waitFor({state:'visible'});
     await page.keyboard.press('ArrowDown');
     // The lesson index can reorder results while the focused destination is retained.
     assert.equal(await search.locator('.ps-result-grid a:focus').count(),1,'Arrow Down places focus on a search result');
     await page.keyboard.press('Escape');
     await search.waitFor({state:'hidden'});
     const trigger=page.getByRole('button',{name:'Search courses and learning tools'});
     assert(await trigger.evaluate(element=>element===document.activeElement),'Search restores focus on Escape');
     assert.equal(await trigger.getAttribute('aria-expanded'),'false');
    }
    accessibility.push({name,route,theme,viewport:viewport.width,...await runAxe(page)});
   }
   if(name==='account'&&[320,390,1366].includes(viewport.width)){
    const launch=page.locator('button.lc-pulse-trigger[aria-label="Open Study Pulse"]');
    const panel=page.getByRole('dialog',{name:'Study Pulse'});
    const close=panel.getByRole('button',{name:'Close Study Pulse'});
    await launch.focus();
    await page.keyboard.press('Enter');
    await close.waitFor({state:'visible'});
    await panel.getByRole('heading',{name:'Today’s plan'}).waitFor();
    assert.equal(await launch.getAttribute('aria-expanded'),'true');
    await page.waitForFunction(()=>document.activeElement?.classList.contains('lc-close'));
    const focus=await close.evaluate(element=>{
     const rect=element.getBoundingClientRect();
     const top=document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2);
     return {uncovered:element.contains(top),outline:getComputedStyle(element).outlineStyle};
    });
    assert(focus.uncovered&&focus.outline!=='none','The Study Pulse close control shows unobscured keyboard focus');
    const layout=await panel.evaluate(element=>{
     const root=getComputedStyle(document.documentElement);
     const surface=document.createElement('span');element.append(surface);
     surface.style.backgroundColor=root.getPropertyValue('--dl-card-bg');
     const matches=getComputedStyle(element).backgroundColor===getComputedStyle(surface).backgroundColor;
     surface.remove();
     const footer=element.querySelector('.pulse-footer').getBoundingClientRect();
     return {matches,fit:element.scrollWidth<=element.clientWidth+2,height:element.clientHeight,viewport:window.innerHeight,footer:footer.bottom};
    });
    assert(layout.matches&&layout.fit,'Study Pulse uses the published surface and fits the screen');
    const metrics=panel.locator('.pulse-body > .pulse-metrics');
    assert.equal(await metrics.locator('[data-dl-icon] svg').count(),3,'Study progress icons render');
    assert.equal(await panel.locator('.pulse-sync').isVisible(),false,'A healthy sync stays quiet');
    assert.equal(await panel.getByText(/connected to your secure supabase/i).count(),0);
    const activity=panel.getByText('Activity and settings',{exact:true});
    await activity.click();
    await panel.locator('.pulse-history-metrics [data-dl-icon="flame"] svg').waitFor({state:'visible'});
    assert.equal(await panel.locator('.pulse-history-metrics [data-dl-icon] svg').count(),3);
    await activity.click();

    if(viewport.width<=767)assert(layout.height>=layout.viewport-4&&layout.footer<=layout.viewport+1,'Mobile Study Pulse fills the screen and keeps its action in view');
    if(dueReview){
     await panel.getByRole('button',{name:'Start review'}).click();
     assert(await panel.locator('#lc-current-review').evaluate(element=>element.open&&element.contains(document.activeElement)));
     await panel.getByRole('button',{name:'Good',exact:true}).click();
     assert.match(await panel.getByRole('link',{name:'Continue learning'}).getAttribute('href'),/courses\/excel\.html\?week=2$/);
     assert.equal(await panel.getByText('Review scheduled again.').count(),1);
    }
    if(process.env.DL_AUDIT_SCREENSHOTS!=='0')await page.screenshot({path:path.join(output,'study-pulse-'+theme+'-'+viewport.width+'.png'),animations:'disabled'});
    accessibility.push({name:'study-pulse',route,theme,viewport:viewport.width,...await runAxe(page)});
    await page.keyboard.press('Escape');
    await panel.waitFor({state:'hidden'});
    assert(await launch.evaluate(element=>element===document.activeElement),'Study Pulse returns focus to its launcher');
   }
   if(findings.metrics.clsSession>.1)console.warn('Layout stability candidate',name,theme,viewport.width,findings.metrics.clsSession.toFixed(3),JSON.stringify(findings.metrics.shiftSources.slice(0,3)));
   assert(findings.scrollWidth<=findings.width+2,'Page has horizontal overflow of '+(findings.scrollWidth-findings.width)+' CSS pixels');
   if(name==='tutor'&&viewport.width<=900){
    const composer=page.locator('#chatQuestion');await composer.waitFor({state:'visible'});
    const geometry=await page.evaluate(()=>{const input=document.getElementById('chatQuestion').getBoundingClientRect(),chat=document.querySelector('.tutor-chat').getBoundingClientRect();return {inputTop:input.top,inputBottom:input.bottom,chatHeight:chat.height,viewport:innerHeight,scrim:getComputedStyle(document.getElementById('tutorToolsScrim')).display}});
    assert(geometry.chatHeight>250&&geometry.inputTop>=0&&geometry.inputBottom<=geometry.viewport+4&&geometry.scrim==='none','mobile Tutor composer is inside viewport');
    const tools=page.locator('#tutorToolsToggle');await tools.click();await page.locator('#tutorToolsPanel.tutor-drawer-open').waitFor({state:'visible'});await page.locator('#tutorCloseSettings').click();
    assert.equal(await tools.getAttribute('aria-expanded'),'false');
   }
   if(theme==='light'&&name==='tutor'&&[390,844].includes(viewport.width)){
    const composer=page.locator('#chatQuestion');
    const visibleHeight=viewport.width===844?240:440;
    await composer.focus();
    try{
     await setKeyboardViewport(page,visibleHeight);
     await page.waitForFunction(()=>document.body.classList.contains('dl-tutor-keyboard'));
     const bounds=await page.evaluate(()=>{
      const form=document.getElementById('chatForm').getBoundingClientRect();
      const send=document.getElementById('sendQuestion').getBoundingClientRect();
      return {input:form.bottom,send:send.bottom,messages:document.getElementById('chatMessages').clientHeight};
     });
     assert(bounds.input<=visibleHeight+2&&bounds.send<=visibleHeight+2&&bounds.messages>0,'Tutor composer and messages fit above the simulated keyboard');
    }finally{await setKeyboardViewport(page,null);await composer.blur()}
    await page.waitForFunction(()=>!document.body.classList.contains('dl-tutor-keyboard'));
   }
   if(name==='practice'&&theme==='light'&&[320,844].includes(viewport.width)){
    const editor=page.locator('#practiceAnswer');
    await editor.focus();
    try{
     await setKeyboardViewport(page,viewport.height-150);
     await page.waitForFunction(()=>document.body.classList.contains('ds-keyboard-open'));
     const state=await page.evaluate(()=>({
      scrollPadding:getComputedStyle(document.documentElement).scrollPaddingBlockEnd,
      editorVisible:document.activeElement?.id==='practiceAnswer',
      launcher:getComputedStyle(document.querySelector('.hub-tools .lc-pulse-trigger')).visibility
     }));
     assert(state.editorVisible&&parseFloat(state.scrollPadding)>=150&&state.launcher==='hidden','Practice keeps the active editor free of floating controls on a reduced viewport');
    }finally{await setKeyboardViewport(page,null);await editor.blur()}
   }
   if(name==='admin-learners'){
    const fit=await page.locator('.ac-roster-panel').evaluate(panel=>{
     const edge=panel.getBoundingClientRect();
     const filters=[...panel.querySelectorAll('.ac-roster-filters :is(input,select)')];
     const table=panel.querySelector('.dalp-admin-table-wrap');
     return filters.length>0&&[...filters,table].every(control=>{
      const bounds=control.getBoundingClientRect();
      return bounds.left>=edge.left-1&&bounds.right<=edge.right+1;
     });
    });
    assert(fit,'Administrator filters and table fit within their panel');
   }
   const pairs= name==='account'?['.mld-hero .mld-btn-outline']:name==='preview'?['.sample-hero h1','.sample-hero p']:name==='career-path'?['.career-page-heading h1','.career-page-heading p','.career-page-heading .za-btn-primary']:name==='learning-coach'?['.dlst-hero .dlst-btn-primary']:['reference','prompt-library'].includes(name)?['.dlst-hero .dl-lib-btn-primary','.dlst-hero .dl-lib-btn-ghost','.dl-lib-hero-preview strong']:['quiz','questions'].includes(name)?['.za-mastery-launch-stats>span>b']:[];
   if(pairs.length){
    const contrast=await page.evaluate(selectors=>{const lum=c=>{const a=c.match(/[\d.]+/g);if(!a||a.length<3)return null;return a.slice(0,3).map(x=>Number(x)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((s,x,i)=>s+x*[.2126,.7152,.0722][i],0)};return selectors.map(s=>{const el=document.querySelector(s);if(!el)return [s,null];let bg=null;for(let p=el;p;p=p.parentElement){const c=getComputedStyle(p).backgroundColor;if(c!=='rgba(0, 0, 0, 0)'&&c!=='transparent'){bg=lum(c);break}}const fg=lum(getComputedStyle(el).webkitTextFillColor);return [s,fg!==null&&bg!==null?(Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05):null,getComputedStyle(el).webkitTextFillColor,getComputedStyle(el).backgroundColor,getComputedStyle(el).backgroundImage]})},pairs);
    for(const [label,value,ink,surface,image] of contrast){if(value===null){if(name==='quiz'||name==='questions')continue;assert.fail(name+' missing contrast target '+label)}assert(value>=4.45,name+' '+label+' contrast '+value.toFixed(2)+' ink='+ink+' surface='+surface+' image='+image);}
   }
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
   if(process.env.DL_AUDIT_SCREENSHOTS!=='0')await page.screenshot({path:path.join(output,name+'-'+theme+'-'+viewport.width+'.png'),animations:'disabled',timeout:10000});
   if((viewport.width===390&&['landing','discover','catalogue','start-here','course'].includes(name))||(viewport.width===768&&name==='catalogue'&&theme==='light')){
    const toggle=page.locator('.academy-menu-button').first();await toggle.click({timeout:10000});
    const dialog=page.locator('dialog.academy-menu');await dialog.waitFor({state:'visible'});
    const widths=await dialog.evaluate(el=>{const nav=el.querySelector('nav'),row=nav.querySelector('.academy-mobile-group');return {dialog:el.getBoundingClientRect().width,nav:nav.getBoundingClientRect().width,row:row.getBoundingClientRect().width,scroll:el.scrollWidth,client:el.clientWidth}});
    assert(widths.row/widths.nav>.85,'Mobile rows must span available width');assert(widths.scroll<=widths.client+2,'Mobile menu overflow');
    await verifyCourseDrawer(dialog);
    const navScroll=await dialog.locator('nav').evaluate(el=>({width:getComputedStyle(el).scrollbarWidth,overflow:getComputedStyle(el).overflowY}));assert.equal(navScroll.width,'none');assert(['auto','scroll'].includes(navScroll.overflow),'mobile nav remains scrollable');
    await page.screenshot({path:path.join(output,name+'-mobile-navigation-'+theme+'.png'),animations:'disabled'});
    await dialog.locator('.academy-menu-close').click();assert.equal(await dialog.count(),1);assert.equal(await dialog.evaluate(el=>el.open),false);
   }
   if(viewport.width===1366&&theme==='light'&&['landing','catalogue','course'].includes(name)){
    const trigger=page.getByRole('button',{name:'Explore Courses options'});
    const header=page.locator('.academy-header-row');
    const before=await header.boundingBox();
    await trigger.focus();
    await page.keyboard.press('ArrowDown');
    const panel=page.locator('.academy-dropdown-courses');
    const open=await panel.boundingBox();
    assert(open&&open.x>=0&&open.x+open.width<=viewport.width,'Desktop course panel stays within the viewport');
    assert.deepEqual(await header.boundingBox(),before,'Opening desktop courses keeps the header geometry');
    assert(await panel.getByRole('link').first().evaluate(element=>element===document.activeElement),'Desktop course links support arrow focus');
    await page.keyboard.press('Escape');
    assert(await trigger.evaluate(element=>element===document.activeElement),'Closing desktop courses returns focus');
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
   if(name==='discover'&&viewport.width===390&&theme==='light'){
    await page.getByRole('button',{name:'Open navigation'}).click();
    const drawer=page.getByRole('dialog',{name:'Academy navigation'});
    await drawer.getByRole('button',{name:'Install app'}).click();
    const instructions=drawer.getByRole('status').filter({hasText:'Add to Home Screen'});
    assert(await instructions.isVisible(),'Browser installation guidance is available in the mobile drawer');
    await drawer.getByRole('button',{name:'Close navigation'}).click();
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
   if(name==='landing'&&theme==='light'&&viewport.width===320){
    await page.keyboard.press('Tab');
    const skip=page.getByRole('link',{name:'Skip to content'});
    assert(await skip.evaluate(element=>document.activeElement===element),'The public skip link is first in the keyboard order');
    await page.keyboard.press('Enter');
    await page.waitForFunction(()=>document.activeElement===document.querySelector('main#main'),null,{timeout:5000});
    await page.emulateMedia({forcedColors:'active'});
    const menu=page.getByRole('button',{name:'Open navigation'});
    await menu.focus();
    await page.keyboard.press('Enter');
    const close=page.getByRole('button',{name:'Close navigation'});
    await close.waitFor({state:'visible'});
    const visibleIcon=await close.evaluate(button=>{
     const path=button.querySelector('svg path');
     return document.activeElement===button&&getComputedStyle(path).stroke===getComputedStyle(button).color;
    });
    assert(visibleIcon,'The focused mobile close icon remains visible in forced colours');
    await verifyCourseDrawer(page.locator('dialog.academy-menu'),true);
    await page.keyboard.press('Escape');
    assert(await menu.evaluate(element=>document.activeElement===element),'The mobile menu returns keyboard focus');

   }
   if(theme==='light'&&viewport.width===390&&['tutor','practice'].includes(name)){
    const studio=name==='tutor',requests=[];
    const question='Help me identify the columns.';
    const longAnswer='Begin with the requested columns. '.repeat(35);
    const stream=(answer,provider='groq')=>'event: delta\ndata: '+JSON.stringify({text:answer})+'\n\nevent: done\ndata: '+JSON.stringify({provider})+'\n\n';
    await page.route('**/api/ai-history',route=>route.fulfill({json:{messages:[]}}));
    await page.route('**/api/tutor',route=>{
     if(route.request().method()==='GET')return route.fulfill({json:{aiEnabled:true,provider:'groq'}});
     requests.push(route.request().postDataJSON());
     if(!studio&&requests.length===1)return route.fulfill({status:502,json:{error:'Temporary fixture failure.',code:'provider_unavailable'}});
     const answer=studio?(requests.length===1?longAnswer:'Second answer'):'Verified guide answer';
     return route.fulfill({contentType:'text/event-stream',body:stream(answer,studio?'groq':'guide')});
    });
    if(studio){
     const params=new URLSearchParams({mode:'hint',topic:'sql',q:question});
     await page.goto(origin+'/tutor.html?'+params,{waitUntil:'domcontentloaded'});
     await page.evaluate(()=>{document.documentElement.classList.remove('dalp-auth-checking');document.getElementById('dlxPageLoader')?.remove()});
     await page.waitForFunction(()=>document.getElementById('tutorModeAi')?.getAttribute('aria-pressed')==='true');
     const input=page.locator('#chatQuestion'),send=page.locator('#sendQuestion');
     assert.equal(await input.inputValue(),question,'The hint handoff prefills the unchanged question');
     await send.click();
     await page.locator('#chatMessages').getByText(longAnswer.trim(),{exact:true}).waitFor();
     await input.fill('What should I check next?');await send.click();
     await page.locator('#chatMessages').getByText('Second answer',{exact:true}).waitFor();
     assert.equal(requests[0].mode,'hint');
     assert.equal(requests[0].topic,'sql');
     assert.equal(requests[1].history[1].content.length,900,'Long answers fit the server history limit');
     assert.equal(requests[1].mode,'hint','A follow-up remains a hint');
    }else{
     const coach=page.locator('#dl-float-coach'),input=coach.locator('#dl-float-question');
     await coach.getByRole('button',{name:'Open AI learning coach'}).click();
     await input.fill(question);
     await coach.getByRole('button',{name:'Send question'}).click();
     await coach.getByText('Temporary fixture failure.',{exact:false}).waitFor();
     assert.equal(await input.inputValue(),question,'The floating coach keeps the draft after failure');
     const guide=coach.getByRole('link',{name:'Use offline guide'});
     assert.match(await guide.getAttribute('href'),/topic=sql.*mode=offline/);
     await coach.getByRole('button',{name:'Retry last question'}).click();
     await coach.getByText('Verified guide answer',{exact:true}).waitFor();
     assert.equal(await coach.locator('.dl-float-bubble.is-user').count(),1,'Retry reuses the original question');
     assert.equal(requests[1].mode,'hint');
     assert.equal(requests[1].topic,'sql');
     assert.match(requests[1].context,/Practice Arena challenge/);
     assert.equal(await input.inputValue(),'');
    }
    console.log('PASS '+(studio?'Tutor hint handoff and bounded follow-up history':'Practice coach draft, context, retry and guide fallback'));
   }
   if(name.startsWith('reader-')){
    const key=name.slice(7);
    const start=page.locator('#zaLessonStart');
    await start.waitFor({state:'visible'});
    const grid=async()=>start.locator('.za-start-steps').evaluate(list=>{
     return {columns:getComputedStyle(list).gridTemplateColumns.split(' ').length,fits:list.scrollWidth<=list.clientWidth+2};
    });
    const expected=viewport.width<=600?1:2;
    assert.deepEqual(await grid(),{columns:expected,fits:true},'Guided practice fits this device');
    const openWeek=week=>page.locator('.za-week-link[data-week="'+week+'"]').evaluate(button=>button.click());
    for(const week of [1,5,10]){
     await openWeek(week);
     const diagram=page.locator('#zaVisualGuide');
     await diagram.waitFor({state:'visible'});
     const geometry=await diagram.evaluate(element=>{
      const list=element.querySelector('ol'),bounds=element.getBoundingClientRect(),style=getComputedStyle(element);
      const available=element.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight);
      return {
       rows:list.getElementsByTagName('li').length,
       columns:getComputedStyle(list).gridTemplateColumns.split(' ').length,
       expected:available>=parseFloat(getComputedStyle(document.documentElement).fontSize)*37?3:1,
       within:element.scrollWidth<=element.clientWidth+2&&[...list.children].every(item=>item.getBoundingClientRect().right<=bounds.right+1)
      };
     });
     assert.equal(geometry.rows,3);
     assert.equal(geometry.columns,geometry.expected,'Flow adapts to the actual reading column');
     assert(geometry.within,'Diagram labels fit without horizontal scrolling');
    }
    const sampleWeeks={excel:6,sql:4,powerbi:4,powerquery:7,ai:4};
    if(sampleWeeks[key]){
     await openWeek(sampleWeeks[key]);
     const diagram=page.locator('#zaVisualGuide');
     const table=diagram.getByRole('table');
     await table.waitFor({state:'visible'});
     assert(await table.evaluate(element=>element.scrollWidth<=element.clientWidth+2),'Comparison fits without horizontal scrolling');
     if(process.env.DL_AUDIT_SCREENSHOTS!=='0'&&[390,1366].includes(viewport.width)){
      await diagram.screenshot({path:path.join(output,'diagram-'+key+'-'+theme+'-'+viewport.width+'.png'),animations:'disabled'});
     }
     if(viewport.width===390)accessibility.push({name:'diagram-'+key,route,theme,viewport:viewport.width,...await runAxe(page)});
    }
    if(key==='excel'&&theme==='light'&&viewport.width===390){
     await openWeek(1);
     const trigger=page.getByText('Open the full interface guide',{exact:true});
     await trigger.press('Enter');
     const fullSize=page.getByRole('link',{name:/Open full-size visual/}).first();
     assert(await fullSize.isVisible(),'Full-size illustrated tool guide is keyboard accessible');
     assert.match(await fullSize.getAttribute('href'),/excel-week-1\.png$/);
    }

    await openWeek(5);
    await start.getByRole('heading',{name:'Capstone checkpoint'}).waitFor();
    assert.deepEqual(await grid(),{columns:expected,fits:true},'Checkpoint content fits this device');
    if(key==='ai'){
     await openWeek(4);
     assert.match(await start.textContent(),/read-only Completed-order summary/);
     assert.match(await page.locator('.dl-kit-links').getByRole('link',{name:/Download practice file/i}).getAttribute('href'),/retail_practice\.sqlite/);
     assert.equal(await page.locator('.dl-kit-card--video').count(),0);
     await openWeek(5);
     assert.match(await start.textContent(),/Completed revenue measure/);
     await openWeek(7);
     assert.match(await start.textContent(),/duplicate IDs/);
    }
    if(key==='excel'){
     await openWeek(6);
     assert.match(await start.locator('details').last().textContent(),/UNIQUE or LET/);
    }
   }
   if(name==='admin-overview'&&theme==='light'&&[390,1366].includes(viewport.width)){
    await page.route('**/api/auth/session?status=1',route=>{
     assert.equal(route.request().method(),'GET');
     return route.fulfill({json:{signedIn:true,isAdmin:true}});
    });
    const mobile=viewport.width===390;
    if(mobile)await page.locator('.ac-mobile-menu').click();
    await page.getByRole('link',{name:'Public website',exact:true}).click();
    await page.waitForURL(origin+'/');
    if(mobile)await page.locator('.academy-menu-button').click();
    const accountControls=mobile?page.getByRole('dialog',{name:'Academy navigation'}):page.locator('.academy-header .academy-account');
    await accountControls.getByRole('link',{name:'My Learning',exact:true}).waitFor();
    assert.equal(await accountControls.getByRole('link',{name:'My Learning',exact:true}).getAttribute('href'),'/account.html');
    await accountControls.getByRole('link',{name:'Admin workspace',exact:true}).click();
    await page.waitForURL(origin+'/admin.html');
   }
   }catch(error){const failure={name,route,theme,viewport:viewport.width,error:String(error.message||error).slice(0,900)};failures.push(failure);console.error('Route audit failure',JSON.stringify(failure));try{await page.screenshot({path:path.join(output,'failure-'+name+'-'+theme+'-'+viewport.width+'.png'),animations:'disabled',timeout:5000})}catch{}}
   finally{releaseNavigation?.();await page.close();}
  }
  await context.close();
 }
 assert(audit.length>0,'No visual audit samples were recorded');
 function p75(values){
  const sorted=values.toSorted((a,b)=>a-b);
  return sorted.length?sorted[Math.ceil(sorted.length*.75)-1]:null;
 }
 function summarize(rows){
  const lcp=rows.map(row=>row.metrics.lcp).filter(value=>value>0);
  const cls=rows.map(row=>row.metrics.clsSession).filter(Number.isFinite);
  return {
   samples:rows.length,
   measuredLcp:lcp.length,
   lcpP75Ms:lcp.length?Math.round(p75(lcp)):null,
   measuredCls:cls.length,
   clsP75:cls.length?Number(p75(cls).toFixed(4)):null,
   clsAbovePointOne:cls.filter(value=>value>.1).length
  };
 }
 const groups=Object.groupBy(audit,row=>row.page);
 const performanceSummary={
  scope:'Synthetic browser fixtures. LCP and session-window CLS describe this lab run.',
  overall:summarize(audit),
  routes:Object.fromEntries(Object.entries(groups).map(([route,rows])=>[route,summarize(rows)])),
  widths:Object.fromEntries(Object.entries(Object.groupBy(audit,row=>row.viewport)).map(([width,rows])=>[width,summarize(rows)]))
 };
 fs.writeFileSync(path.join(output,'lab-performance-summary.json'),JSON.stringify(performanceSummary,null,2)+'\n');
 const withViolations=accessibility.filter(scan=>scan.violations.length>0).length;
 fs.writeFileSync(path.join(output,'wcag-automated-audit.json'),JSON.stringify({
  scope:'Automated WCAG A/AA rules in 390px fixtures across light, dark and system themes. Manual review and assistive-technology verification are required.',
  scans:accessibility.length,withViolations,findings:accessibility
 },null,2)+'\n');
 console.log('Automated WCAG audit: '+accessibility.length+' scans, '+withViolations+' with violations');
 fs.writeFileSync(path.join(output,'route-visual-audit.json'),JSON.stringify({note:'Local browser fixtures, not signed-in production data; LCP and CLS are diagnostic lab observations; lcp=0 means unobserved, cls is historical total, clsSession is maximum 5-second/1-second-gap session window; shift sources contain geometry and selectors only.',routes:attemptedRoutes.size,checks:audit.length,findings:audit,failures},null,2));
 console.log('Page-by-page browser appearance audit: '+attemptedRoutes.size+' routes, '+audit.length+' measured viewport/theme combinations, '+failures.length+' assertion failures');
 console.log('Layout stability summary: '+audit.filter(x=>x.metrics.clsSession>.1).length+' session-window CLS samples above 0.1; '+audit.filter(x=>x.metrics.cls>.1).length+' cumulative-shift samples above 0.1 (historical comparison)');
 console.log('Audit summary: '+audit.filter(x=>x.scrollWidth>x.width+8).length+' overflow candidates, '+audit.filter(x=>x.brokenImages>0).length+' broken-image candidates, '+audit.filter(x=>x.unlabeledButtons>0).length+' accessible-name candidates (reported for review)');
 assert.equal(failures.length,0,'Route audit failures: '+failures.map(f=>f.name+'/'+f.theme+'/'+f.viewport).join(', '));
}finally{await browser.close();await new Promise(resolve=>server.close(resolve))}
