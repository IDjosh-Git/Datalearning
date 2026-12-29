import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
const config=JSON.parse(fs.readFileSync('vercel.json','utf8'));assert.equal(config.outputDirectory,'dist');
const redirects=new Map(config.redirects.map(r=>[r.source,r.destination]));
for(const file of ['catalog.html','overview.html','progress.html']){assert(!fs.existsSync('dist/'+file),file+' duplicate must not deploy');assert(redirects.has('/'+file),'old links keep a compatible redirect');}
for(const file of ['tests','docs','database','lib','package.json','assets/scripts/progress-admin.js','assets/styles/progress.css'])assert(!fs.existsSync('dist/'+file),file+' must not be in the static deployment');
let refs=0;const walk=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)]);
for(const file of walk('dist').filter(f=>f.endsWith('.html'))){const html=fs.readFileSync(file,'utf8');for(const m of html.matchAll(/(?:href|src)="([^"]+)"/g)){
 const raw=m[1];if(/^(?:https?:|\/\/|data:|mailto:|tel:|#)/.test(raw))continue;
 const url=new URL(raw,'https://app.test/'+path.relative('dist',file).replaceAll('\\','/'));
 if(!path.extname(url.pathname))continue;
 assert(fs.existsSync('dist'+decodeURIComponent(url.pathname))||redirects.has(url.pathname),`${file}: missing deployment resource ${raw}`);refs++;
}}
console.log(`PASS clean deployment excludes duplicate views and development files; ${refs} published resource references resolve`);

for(const file of ['index.html','account.html','courses/excel.html']){
 const source=fs.readFileSync(file,'utf8'),published=fs.readFileSync('dist/'+file,'utf8');
 const count=html=>[...html.matchAll(/rel=["']stylesheet["']/g)].length;
 assert(count(published)<count(source),file+' should ship fewer stylesheet links');
 assert(published.includes('/assets/styles/route-'),file+' must link the generated bundle');
}

const { createHash } = await import('node:crypto');
const { restrictedKind } = await import('../lib/server-auth.js');
for(const file of ['layout-foundation.css','layout-surfaces.css']){
 assert.equal(restrictedKind('/assets/styles/'+file),'public',file+' must remain available before sign-in');
}
assert(!fs.existsSync('dist/assets/styles/release-20-layout-system.css'),'Release 20 layout stylesheet must stay retired');

const { cleanStylesheet } = await import('../tools-clean-deployment-styles.mjs');
const rules = '.a{color:red}.b{color:green}.a{color:red}@media (width>600px){.a{color:red}}';
const cleaned = cleanStylesheet(rules);
assert.equal(cleaned.duplicates, 1);
assert.equal(cleaned.css, '.b{color:green}.a{color:red}@media (width>600px){.a{color:red}}');
for (const file of fs.readdirSync('dist/assets/styles').filter(name => /^route-(public|app|admin)-[a-f0-9]{16}\.css$/.test(name))) {
 const digest = createHash('sha256').update(fs.readFileSync('dist/assets/styles/'+file)).digest('hex').slice(0,16);
 const scope = file.split('-')[1];
 assert.equal(file, 'route-'+scope+'-'+digest+'.css', 'CSS bundle name must match its final content');
 assert.equal(restrictedKind('/assets/styles/'+file), { public:'public', app:'appAsset', admin:'adminAsset' }[scope]);

}
for (const file of ['public-pages/start-here.html','course-info/catalog.html','course-info/excel.html']) {
 const html = fs.readFileSync('dist/'+file,'utf8');
 assert.equal((html.match(/href="\/public-course-guide\.css"/g)||[]).length, 1);
 assert(!html.includes('id="public-critical-styles"'),file+' must not repeat the full guide stylesheet');
}

for (const file of ['public-pages/landing.html','public-pages/start-here.html','course-info/catalog.html','course-info/excel.html']) {
 const html = fs.readFileSync('dist/'+file,'utf8');
 for (const tag of html.matchAll(/<link\b[^>]*>/gi)) {
  if (!/rel=["']stylesheet["']/i.test(tag[0])) continue;
  const href = tag[0].match(/href=["']([^"']+)["']/i)?.[1];
  const url = new URL(href, 'https://app.test/'+file);
  if (url.origin === 'https://app.test') assert.equal(restrictedKind(url.pathname), 'public', file+' visitor stylesheet '+url.pathname);
 }
}

for(const file of walk('dist').filter(f=>f.endsWith('.html'))){const html=fs.readFileSync(file,'utf8');if(!html.includes('brand-runtime.js'))continue;assert.equal((html.match(/id="dl-published-appearance"/g)||[]).length,1,file+' one final theme stylesheet');assert.equal((html.match(/href="\/assets\/styles\/brand-runtime\.css/g)||[]).length,1,file+' shared runtime is not duplicated');}

for(const file of walk('dist').filter(f=>f.endsWith('.html'))){const html=fs.readFileSync(file,'utf8');if(!html.includes('id="dlxPageLoader"'))continue;assert(!html.includes('id="dlxInsightLine"'),file+' must not contain the legacy loader artwork');assert(html.includes('brand-runtime.js?v=loader-identity-48'),file+' uses the updated logo runtime');}

const accountHtml=fs.readFileSync('dist/account.html','utf8');
const accountBundle=accountHtml.match(/src="\/assets\/scripts\/(account-floating-[a-f0-9]{16}\.js)"/)?.[1];
assert(accountBundle,'Account floating bundle is present');
assert.equal(restrictedKind('/assets/scripts/'+accountBundle),'appAsset','Account tools retain protected asset classification');
const accountBundleContent=fs.readFileSync('dist/assets/scripts/'+accountBundle,'utf8');
assert.equal(accountBundle,'account-floating-'+createHash('sha256').update(accountBundleContent).digest('hex').slice(0,16)+'.js');
for(const name of ['DALP_AI_RESPONSE','lc-pulse-trigger','dl-float-launcher','DALP_NOTIFICATION_POLICY'])assert(accountBundleContent.includes(name));
assert(fs.existsSync('dist/assets/styles/study-pulse-panel.css'),'Deferred Study Pulse panel stylesheet retained');

const lessonIndex=JSON.parse(fs.readFileSync('dist/assets/scripts/lesson-search-index.json','utf8'));
assert.equal(lessonIndex.length,90);assert.equal(restrictedKind('/assets/scripts/lesson-search-index.json'),'appAsset');assert(lessonIndex.every(row=>row.length===5&&row[1]>=1&&row[1]<=10));

assert.equal(restrictedKind('/assets/scripts/command-extensions.js'),'public');assert(fs.existsSync('dist/assets/scripts/command-extensions.js'));assert(!fs.readFileSync('dist/assets/scripts/command-extensions.js','utf8').includes('window.DALP_ACADEMY ='));

const vm=await import('node:vm');
const home=fs.readFileSync('dist/public-pages/landing.html','utf8');
const speed=home.match(/<script>(\(function collectPublicVitals[\s\S]*?)<\/script>/)?.[1];
assert(speed,'Public pages include the field performance collector');
function speedFixture(location, navigator={}) {
 const injected=[];
 const window={};
 vm.runInNewContext(speed,{location,navigator,window,document:{createElement:()=>({dataset:{}}),head:{append:script=>injected.push(script)}}});
 return {injected,window};
}
const publicLocation={origin:'https://datalearning.vercel.app',pathname:'/',search:'',hash:''};
const {injected,window:speedWindow}=speedFixture(publicLocation);
assert.equal(injected.length,1);
assert.equal(injected[0].src,'/_vercel/speed-insights/script.js');
assert.equal(injected[0].dataset.sampleRate,'0.25');
assert.equal(speedWindow.siq[0][1]({url:'https://datalearning.vercel.app/?unused=true'}).url,'https://datalearning.vercel.app/');
assert.equal(speedFixture({...publicLocation,search:'?code=example'}).injected.length,0);
assert.equal(speedFixture({...publicLocation,hash:'#example'}).injected.length,0);
assert.equal(speedFixture(publicLocation,{globalPrivacyControl:true}).injected.length,0);
assert.equal(speedFixture(publicLocation,{doNotTrack:'1'}).injected.length,0);
assert.equal(speedFixture({...publicLocation,origin:'https://preview.example.com'}).injected.length,0);
for(const file of ['account.html','auth.html','practice.html','admin.html','courses/excel.html']){
 assert(!fs.readFileSync('dist/'+file,'utf8').includes('collectPublicVitals'),file+' must not collect public field performance');
}
for(const file of ['offline-practice.html','offline-python.html']){
 assert.equal(restrictedKind('/downloads/'+file),'appAsset',file+' retains protected asset delivery');
}
