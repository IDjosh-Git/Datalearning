
import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
const window={};vm.runInNewContext(fs.readFileSync('assets/scripts/learning-insights.js','utf8'),{window});
const calc=window.DataLearningInsights.calculate,base={progressReady:true,quizReady:true,enrolled:['excel','bad'],units:{excel:10,sql:10},labels:{excel:'Excel',sql:'SQL'},progress:[{course_slug:'excel',week_no:1,completed:true},{course_slug:'excel',week_no:99,completed:true}],quizzes:[{course_slug:'excel',week_no:1,percentage:60},{course_slug:'sql',week_no:2,percentage:null},{course_slug:'bad',week_no:1,percentage:1}]};
const cards=calc(base);assert.equal(cards[0].href,'courses/excel.html?week=2');assert.equal(cards[1].href,'courses/excel.html?week=1');assert(cards[1].detail.includes('60%'));
assert(!calc({...base,quizReady:false}).some(c=>c.label==='Suggested revision'));assert(!calc({...base,progressReady:false,quizReady:false}).some(c=>c.label==='Continue next'));
assert(calc({...base,enrolled:[],quizzes:[]}).some(c=>c.title==='No quiz results yet'));
assert(fs.readFileSync('account.html','utf8').includes('id="learningInsightsCards"'));assert(fs.readFileSync('admin.html','utf8').includes('id="adminQuizMean"'));
console.log('PASS evidence-based learner insights, invalid data rejection, unavailable-record handling and admin outcomes integration');
