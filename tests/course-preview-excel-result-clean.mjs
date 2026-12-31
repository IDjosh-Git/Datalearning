import vm from 'node:vm';
/** Regression: every course is visually represented and Excel has one visible formula entry. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const js=read('assets/scripts/academy-app.js');
const style=read('assets/styles/course-discovery-grid-premium.css');
const ide=read('assets/scripts/arena-ide.js');
const css=read('assets/styles/practice-arena-premium-final.css');
const paths=JSON.parse(read('assets/data/academy-curriculum.json')).map(x=>x.slug).concat(['python','ai']);
assert.equal(new Set(paths).size,9);
for(const slug of paths){
 for(let n=1;n<=10;n++){
  const extension=slug==='excel'&&n===1?'png':'svg';
  assert(fs.existsSync(new URL(`../assets/images/lesson-interfaces/${slug}-week-${n}.${extension}`,import.meta.url)),`${slug} Week ${n} visual missing`);
 }
}
assert(!js.includes('za-card-media')&&!js.includes('za-catalog-visual'),'Course cards must remain compact without large previews');
assert(!style.includes('za-card-media')&&!style.includes('za-catalog-visual'),'Obsolete course-card preview rules must be removed');
assert(js.includes('za-week-interface-visual'),'Weekly instructional images must remain available in lessons');
assert(ide.includes('answer.hidden=true')&&ide.includes('answer.tabIndex=-1'),'Hidden original worksheet grading textarea must remain inaccessible');
assert(ide.includes("const originalLabel=area.querySelector('label[for=\"practiceAnswer\"]')"),'Original grading input label should be found');
assert(ide.includes("originalLabel.hidden=true"),'Original input label should remain hidden');
assert(ide.includes('ide-result-formula')&&ide.includes('ide-result-value'),'Structured Excel result and formula fields must render');
assert(ide.includes('formatExcelPreview')&&ide.includes('Intl.NumberFormat'),'Excel results need friendly number formatting');
assert(css.includes('textarea#practiceAnswer.ide-visually-hidden'),'CSS must prevent second formula box even under layout overrides');
assert(css.includes('output.ide-result-value'),'Result typography must be styled');
console.log('PASS nine compact course cards, 90 weekly visuals, single visible Excel formula entry and accessible formatted results');

const diagramContext={window:{}};
vm.runInNewContext(fs.readFileSync(new URL('../assets/scripts/lesson-diagrams.js',import.meta.url),'utf8'),diagramContext);
const {flows,comparisons}=diagramContext.window.DALP_LESSON_DIAGRAMS;
const headings=new Set();
for(const [slug,lessons] of Object.entries(flows)){
 assert.equal(lessons.length,10,slug);
 assert(fs.readFileSync(new URL(`../courses/${slug}.html`,import.meta.url),'utf8').includes('lesson-diagrams.js'));
 for(const [heading,...parts] of lessons){
  assert(!headings.has(heading),heading);
  headings.add(heading);
  assert.equal(parts.length,4,heading);
  assert(parts.slice(0,3).every(node=>Array.isArray(node)&&node.length===2&&node.every(Boolean)),heading);
  assert(typeof parts[3]==='string'&&parts[3].length>15,heading);
 }
}
assert.equal(headings.size,90);
for(const key of ['sql:4','excel:6','powerbi:4','powerquery:6','powerquery:7','ai:4']){
 assert(comparisons[key].rows.every(row=>row.length===comparisons[key].columns.length),key);
}
console.log('PASS 90 distinct weekly concept diagrams and six accessible data comparisons');
