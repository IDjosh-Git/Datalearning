import assert from 'node:assert/strict';
import fs from 'node:fs';
const policy=fs.readFileSync('assets/scripts/notification-policy.js','utf8');
assert.match(policy,/kind === 'critical'/);
assert.match(policy,/dl-inline-feedback/);
for(const page of ['reference','prompt-library']){
 const html=fs.readFileSync(`${page}.html`,'utf8');
 const js=fs.readFileSync(`assets/scripts/${page}.js`,'utf8');
 assert.match(html,/notification-policy\.js/);
 assert.match(js,/DALP_NOTIFICATION_POLICY\.feedback/);
}
const cloud=fs.readFileSync('assets/scripts/cloud-workspace.js','utf8');
const recovery=cloud.split('\n').find(line=>line.includes('function offerRecovery()'));
assert(recovery.includes("getElementById('accountSyncStatus')")&&recovery.includes('host.append(b)'),'Draft recovery belongs in account sync');
assert(!recovery.includes('position:fixed')&&!cloud.includes('dalp-recovery-access'),'No persistent floating draft button');
assert(cloud.includes('archiveConflict')&&cloud.includes('showRecovery'),'Preserve conflict recovery');
console.log('PASS learner routine feedback inline, critical notifications retained, draft recovery retained');

assert(policy.includes('success:3000,info:4000,warning:6000,critical:0'));assert(policy.includes('recent.has(key)'));assert(policy.includes('Dismiss notification'));assert(policy.includes('mobile.matches?1:3'));
