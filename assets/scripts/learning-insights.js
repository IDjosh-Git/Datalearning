
/* Evidence-based learning guidance. No additional requests or browser persistence. */
(()=>{'use strict';
 function calculate(input){
  const {progressReady,quizReady,progress=[],quizzes=[],enrolled=[],units={},labels={}}=input;
  const valid=slug=>Object.hasOwn(units,slug),selected=[...new Set(enrolled)].filter(valid),cards=[];
  const weekValid=(slug,week)=>valid(slug)&&Number.isInteger(Number(week))&&Number(week)>=1&&Number(week)<=Number(units[slug]);
  const byCourse=new Map(selected.map(s=>[s,new Set()]));
  for(const row of progress)if(row.completed===true&&weekValid(row.course_slug,row.week_no)&&byCourse.has(row.course_slug))byCourse.get(row.course_slug).add(Number(row.week_no));
  if(progressReady){
   const next=selected.find(s=>byCourse.get(s).size<units[s]);
   if(next){const done=byCourse.get(next),week=Array.from({length:units[next]},(_,i)=>i+1).find(w=>!done.has(w));cards.push({label:'Continue next',title:labels[next]||next,detail:'Week '+week+' · '+done.size+' of '+units[next]+' weeks complete',href:'courses/'+next+'.html?week='+week,action:'Resume lesson'});}
   else if(selected.length)cards.push({label:'Learning milestone',title:'All enrolled weeks complete',detail:'Review your learning and check the capstone eligibility requirements.',href:'capstone.html',action:'Open project workspace'});
   else cards.push({label:'Start your pathway',title:'Choose your first course',detail:'Explore the catalogue and select a course that matches your goals.',href:'/start-here',action:'Find a learning path'});
  }
  if(quizReady){
   const scores=quizzes.filter(r=>weekValid(r.course_slug,r.week_no)&&r.percentage!=null&&r.percentage!==''&&Number.isFinite(Number(r.percentage))&&Number(r.percentage)>=0&&Number(r.percentage)<=100).map(r=>({...r,percentage:Number(r.percentage)}));
   const low=scores.filter(r=>r.percentage<70).sort((a,b)=>a.percentage-b.percentage||a.course_slug.localeCompare(b.course_slug)||a.week_no-b.week_no)[0];
   if(low)cards.push({label:'Suggested revision',title:labels[low.course_slug]||low.course_slug,detail:'Week '+low.week_no+' · recorded quiz '+Math.round(low.percentage)+'%. Review the lesson before practising again. The 70% mark is a revision suggestion, not a pass rule.',href:'courses/'+low.course_slug+'.html?week='+Number(low.week_no),action:'Review this topic'});
   else if(scores.length)cards.push({label:'Recorded quiz performance',title:Math.round(scores.reduce((n,r)=>n+r.percentage,0)/scores.length)+'% average',detail:scores.length+' recorded weekly quiz result'+(scores.length===1?'':'s')+'. Keep testing your understanding with fresh exercises.',href:'practice-hub.html',action:'Practise your skills'});
   else cards.push({label:'Assessment evidence',title:'No quiz results yet',detail:'Complete a lesson quiz to unlock revision suggestions.',href:'practice-hub.html',action:'Explore practice'});
  }
  cards.push({label:'Build a study routine',title:'Plan your next seven sessions',detail:'Organise study, practice and review at your own pace.',href:'learning-coach.html',action:'Build a study plan'});
  return cards;
 }
 function render(input){
  const host=document.getElementById('learningInsightsCards'),status=document.getElementById('learningInsightsStatus');if(!host||!status)return;
  const cards=calculate(input),signature=JSON.stringify(cards);if(host.dataset.signature!==signature){host.replaceChildren();host.dataset.signature=signature;
   for(const card of cards){const el=document.createElement('article');for(const [tag,value] of [['small',card.label],['strong',card.title],['p',card.detail]]){const node=document.createElement(tag);node.textContent=value;el.append(node)}const a=document.createElement('a');a.href=card.href;a.textContent=card.action+' →';el.append(a);host.append(el);}}
  const message=input.progressReady&&input.quizReady?'Based on your recorded learning activity.':input.progressReady||input.quizReady?'Some learning records are unavailable; available guidance is shown.':'Your learning records are unavailable; use the study planner to get started.';
  if(status.textContent!==message)status.textContent=message;
 }
 window.DataLearningInsights={calculate,render};
})();
