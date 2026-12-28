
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
 // Latest valid weekly evidence per course, not a synthetic mastery score.
 function evidence(input,now=Date.now()){
  const {units={},labels={},enrolled=[],progress=[],quizzes=[],progressReady,quizReady}=input;
  const valid=(s,w)=>Object.hasOwn(units,s)&&Number.isInteger(Number(w))&&Number(w)>=1&&Number(w)<=units[s];
  const rows=new Map(),completed=new Map(),slugs=new Set(enrolled.filter(s=>Object.hasOwn(units,s)));
  if(progressReady)for(const p of progress)if(p.completed===true&&valid(p.course_slug,p.week_no)){const s=p.course_slug;slugs.add(s);if(!completed.has(s))completed.set(s,new Set());completed.get(s).add(Number(p.week_no))}
  if(quizReady)for(const q of quizzes){const score=Number(q.percentage),at=Date.parse(q.submitted_at);if(!valid(q.course_slug,q.week_no)||q.percentage==null||q.percentage===''||!Number.isFinite(score)||score<0||score>100)continue;const s=q.course_slug,key=s+':'+Number(q.week_no),prev=rows.get(key);slugs.add(s);if(!prev||(Number.isFinite(at)&&(!Number.isFinite(prev.at)||at>=prev.at)))rows.set(key,{slug:s,week:Number(q.week_no),score,at})}
  const skills=[...slugs].map(slug=>{const scores=[...rows.values()].filter(q=>q.slug===slug);return {slug,label:labels[slug]||slug,completed:progressReady?(completed.get(slug)?.size||0):null,total:units[slug],assessed:quizReady?scores.length:null,average:scores.length?Math.round(scores.reduce((n,q)=>n+q.score,0)/scores.length):null}});
  const review=[...rows.values()].filter(q=>Number.isFinite(q.at)&&q.at<=now).map(q=>({...q,due:q.at+(q.score<70?1:q.score<90?3:7)*86400000,label:labels[q.slug]||q.slug})).sort((a,b)=>a.due-b.due||a.score-b.score);
  return {skills,review};
 }
 function renderEvidence(input){
  const host=document.getElementById('learningEvidence');if(!host)return;const model=evidence(input),sig=JSON.stringify(model);if(host.dataset.signature===sig)return;host.dataset.signature=sig;
  const table=document.getElementById('learningEvidenceRows'),calendar=document.getElementById('learningReviewRows');table.replaceChildren();calendar.replaceChildren();
  const make=(tag,t)=>{const e=document.createElement(tag);e.textContent=t;return e};
  for(const s of model.skills){const tr=document.createElement('tr');const name=make('th',s.label);name.scope='row';tr.append(name,make('td',s.completed==null?'Unavailable':s.completed+' / '+s.total),make('td',s.assessed==null?'Unavailable':String(s.assessed)),make('td',s.average==null?'—':s.average+'%'));table.append(tr)}
  if(!model.skills.length){const tr=document.createElement('tr'),td=make('td','No recorded course evidence yet.');td.colSpan=4;tr.append(td);table.append(tr)}
  const now=Date.now(),horizon=now+7*86400000;
  for(const q of model.review.filter(q=>q.due<=horizon).slice(0,14)){const li=document.createElement('li'),a=make('a',q.label+' · Week '+q.week);a.href='courses/'+q.slug+'.html?week='+q.week;li.append(a,make('span',(q.due<=now?'Due now':new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric'}).format(q.due))+' · '+Math.round(q.score)+'% recorded'));calendar.append(li)}
  if(!calendar.children.length)calendar.append(make('li','No dated quiz reviews due in the next seven days.'));
 }
 function render(input){
  const host=document.getElementById('learningInsightsCards'),status=document.getElementById('learningInsightsStatus');if(!host||!status)return;
  const cards=calculate(input),signature=JSON.stringify(cards);if(host.dataset.signature!==signature){host.replaceChildren();host.dataset.signature=signature;
   for(const card of cards){const el=document.createElement('article');for(const [tag,value] of [['small',card.label],['strong',card.title],['p',card.detail]]){const node=document.createElement(tag);node.textContent=value;el.append(node)}const a=document.createElement('a');a.href=card.href;a.textContent=card.action+' →';el.append(a);host.append(el);}}
  renderEvidence(input);
  const message=input.progressReady&&input.quizReady?'Based on your recorded learning activity.':input.progressReady||input.quizReady?'Some learning records are unavailable; available guidance is shown.':'Your learning records are unavailable; use the study planner to get started.';
  if(status.textContent!==message)status.textContent=message;
 }
 window.DataLearningInsights={calculate,evidence,render};
})();
