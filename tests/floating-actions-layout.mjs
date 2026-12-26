
import fs from 'node:fs';import assert from 'node:assert/strict';
const css=fs.readFileSync('styles-system/components/floating-interface.css','utf8'),policy=fs.readFileSync('assets/scripts/notification-policy.js','utf8');
assert(css.includes('@layer dl-floating-interface')&&css.includes('--ds-float-size:48px')&&css.includes('var(--ds-mobile-nav-height,64px)'));
assert(css.includes('body.lc-dialog-open #dl-float-coach')&&css.includes('body:has(#dl-float-coach.is-open) .lc-pulse-trigger'));
assert(css.includes('body[data-floating-context="practice"] .hub-actions')&&css.includes('body[data-floating-context="tutor"] #tutorToolsPanel'));
assert(policy.includes('mobile.matches?1:3')&&policy.includes('ds-toast-top'));
assert(fs.readFileSync('assets/scripts/learner-companion.js','utf8').includes('lc-pulse-trigger'));assert(fs.readFileSync('assets/scripts/floating-learning-ai.js','utf8').includes('dl-float-launcher'));
assert(css.includes('body :is(#dl-float-coach:not(.is-open),#dl-public-ai),body button.lc-launch.lc-pulse-trigger{position:fixed!important;'),'Separate ID and class selectors so the pulse offset wins the cascade');
assert(css.includes('body:has(#dl-float-coach:not(.is-open)) button.lc-launch.lc-pulse-trigger{'),'Pulse offset works before controller class updates');
assert(css.includes('right:calc(var(--ds-float-edge) + var(--ds-float-size) + var(--ds-float-gap)'),'Mobile launchers occupy distinct positions');
console.log('PASS shared desktop/mobile floating controls, contextual tools and toast positioning');
