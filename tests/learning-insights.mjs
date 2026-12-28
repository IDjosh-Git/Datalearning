
import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
const window={};vm.runInNewContext(fs.readFileSync('assets/scripts/learning-insights.js','utf8'),{window});
const calc=window.DataLearningInsights.calculate,base={progressReady:true,quizReady:true,enrolled:['excel','bad'],units:{excel:10,sql:10},labels:{excel:'Excel',sql:'SQL'},progress:[{course_slug:'excel',week_no:1,completed:true},{course_slug:'excel',week_no:99,completed:true}],quizzes:[{course_slug:'excel',week_no:1,percentage:60},{course_slug:'sql',week_no:2,percentage:null},{course_slug:'bad',week_no:1,percentage:1}]};
const cards=calc(base);assert.equal(cards[0].href,'courses/excel.html?week=2');assert.equal(cards[1].href,'courses/excel.html?week=1');assert(cards[1].detail.includes('60%'));
assert(!calc({...base,quizReady:false}).some(c=>c.label==='Suggested revision'));assert(!calc({...base,progressReady:false,quizReady:false}).some(c=>c.label==='Continue next'));
assert(calc({...base,enrolled:[],quizzes:[]}).some(c=>c.title==='No quiz results yet'));
assert(fs.readFileSync('account.html','utf8').includes('id="learningInsightsCards"'));assert(fs.readFileSync('admin.html','utf8').includes('id="adminQuizMean"'));
console.log('PASS evidence-based learner insights, invalid data rejection, unavailable-record handling and admin outcomes integration');

const evidence=window.DataLearningInsights.evidence({...base,quizzes:[{course_slug:'excel',week_no:1,percentage:60,submitted_at:'2026-12-25T00:00:00Z'},{course_slug:'excel',week_no:1,percentage:80,submitted_at:'2026-12-26T00:00:00Z'},{course_slug:'excel',week_no:2,percentage:100,submitted_at:'invalid'}]},Date.parse('2026-12-28T00:00:00Z'));
assert.equal(evidence.skills[0].completed,1);assert.equal(evidence.skills[0].assessed,2);assert.equal(evidence.skills[0].average,90);assert.equal(evidence.review.length,1);assert.equal(evidence.review[0].due,Date.parse('2026-12-29T00:00:00Z'));
console.log('PASS latest weekly evidence and dated review schedule');

const retake={...base,quizzes:[{course_slug:'excel',week_no:1,percentage:40,submitted_at:'2026-12-24T00:00:00Z'},{course_slug:'excel',week_no:1,percentage:95,submitted_at:'2026-12-26T00:00:00Z'}]};
assert(!calc(retake).some(c=>c.label==='Suggested revision'),'A recovered skill must not be recommended based on an obsolete attempt');
assert(calc(retake).some(c=>c.title==='95% average'));assert(calc({...retake,quizzes:[...retake.quizzes].reverse()}).some(c=>c.title==='95% average'));
console.log('PASS retake-consistent learner recommendations');
