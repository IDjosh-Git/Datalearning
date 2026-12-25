import fs from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {restrictedKind} from '../lib/server-auth.js';
const manifest=JSON.parse(fs.readFileSync('dist/manifest.webmanifest','utf8'));
assert.equal(manifest.display,'standalone');assert.equal(manifest.start_url,'/');
for(const page of ['public-pages/landing.html','course-info/catalog.html','index.html','account.html','practice.html','admin.html']){
 const html=fs.readFileSync('dist/'+page,'utf8');
 assert.match(html,/rel="manifest" href="\/api\/branding\?manifest=1"/);
 assert.match(html,/src="\/assets\/scripts\/pwa-install\.js"/);
}
for(const icon of manifest.icons){assert.equal(restrictedKind(icon.src),'public');const data=fs.readFileSync('dist'+icon.src);const [w,h]=icon.sizes.split('x').map(Number);assert.equal(data.readUInt32BE(16),w);assert.equal(data.readUInt32BE(20),h);}
for(const route of ['/manifest.webmanifest','/service-worker.js','/assets/scripts/pwa-install.js'])assert.equal(restrictedKind(route),'public');
assert.equal(restrictedKind('/admin.html'),'adminPage');assert.equal(restrictedKind('/account.html'),'appPage');assert.equal(restrictedKind('/api/assessment-grade'),'appApi');
const events={};vm.runInNewContext(fs.readFileSync('dist/service-worker.js','utf8'),{URL,Set,Response,fetch:()=>Promise.reject(Error('offline')),self:{location:{origin:'https://app.test'},addEventListener:(name,fn)=>events[name]=fn}});
function request(route,method='GET',mode='navigate'){let result;events.fetch({request:{url:new URL(route,'https://app.test').href,method,mode},respondWith:p=>result=p});return result;}
for(const route of ['/admin.html','/account.html','/auth.html','/courses/excel.html','/api/auth/session','/?type=recovery','https://other.test/'])assert.equal(request(route),undefined);
assert.equal(request('/','POST'),undefined);assert.equal(request('/','GET','cors'),undefined);
const response=await request('/');assert.equal(response.status,503);assert.match(await response.text(),/You are offline/);
console.log('PASS PWA manifest, generated brand icons, public installation files, offline fallback and protected route isolation');
