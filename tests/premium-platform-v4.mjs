
import fs from 'node:fs';import assert from 'node:assert/strict';import vm from 'node:vm';import postcss from 'postcss';
import {DEFAULT_APPEARANCE,validateAppearance} from '../lib/appearance-settings.js';
import {compactCss} from '../tools-optimize-deployment.mjs';
const read=p=>fs.readFileSync(p,'utf8');
for(const key of ["iconStroke","iconSize","iconShape","iconTone","iconIntensity","bodyWeight","headingWeight","lineHeight","buttonHeight","elevation","motion"]){assert(validateAppearance({[key]:DEFAULT_APPEARANCE[key]}));assert(!validateAppearance({[key]:'arbitrary-css'}));assert(read('admin.html').includes('id="brand-setting-'+key+'"'))}
for(const name of ['core/foundation-v4.css','components/iconography.css','components/mobile-navigation.css'])postcss.parse(read('styles-system/'+name));
const compact=compactCss('/* remove */ .x { color: var(--theme); }','test.css');assert(!compact.includes('remove'));assert.equal(postcss.parse(compact).first.first.value,'var(--theme)');
const doc={readyState:'loading',addEventListener(){}};const win={};vm.runInNewContext(read('assets/scripts/icon-system.js'),{document:doc,window:win});assert(win.DataLearningIcons.names.length>=35);
assert(read('assets/scripts/academy-navigation.js').includes("mount.dataset.academySignedIn==='true'&&mobileHubRoutes.has"));
assert(read('assets/scripts/premium-search.js').includes("r[2]==='Administration'&&window.DALP_ROLE!=='admin'"));
assert(read('tools-build-deployment.mjs').includes('optimizeDeployment(output)'));
console.log('PASS premium appearance controls, 35+ shared SVG icons, authenticated mobile navigation, role-aware search and CSS optimization');
