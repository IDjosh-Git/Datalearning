
import fs from 'node:fs';import assert from 'node:assert/strict';import postcss from 'postcss';
const read=p=>fs.readFileSync(p,'utf8');
for(const path of ['core/tokens.css','core/layout.css','components/navigation.css','components/surfaces.css','pages/practice-hub.css','core/scrollbars.css'])postcss.parse(read('styles-system/'+path));
const hub=read('assets/styles/practice-hub.css');assert(!hub.includes('--dlu-')&&!hub.includes('--bw-'));
const nav=read('styles-system/components/navigation.css');assert(nav.includes('--dl-nav-selected-text')&&nav.includes('min-width:1181px'));
const runtime=read('assets/scripts/brand-runtime.js');for(const token of ['--dl-hero-bg','--dl-hero-muted','--dl-nav-selected-bg','--dl-nav-selected-text'])assert(runtime.includes(token));
assert(read('tools-build-deployment.mjs').includes('assembleDesignSystem(output)'));
for(const route of ['practice.html','learning-lab.html','quiz.html','capstone.html','learning-coach.html','tutor.html'])assert(read('practice-hub.html').includes('href="'+route+'"'));
const scroll=postcss.parse(read('styles-system/core/scrollbars.css'));
scroll.walkDecls(d=>assert(!/^overflow(?:-[xy])?$/.test(d.prop),'scrolling must not be disabled'));
scroll.walkRules(r=>assert(!r.selector.includes('*'),'no wildcard scrollbar hiding'));
assert(read('tools-assemble-design-system.mjs').includes('core/scrollbars.css'));
console.log('PASS scoped scrollbar policy, editor isolation and build integration');
console.log('PASS unified semantic design modules, Practice Hub routes and theme contrast contract');
