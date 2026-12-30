(()=>{'use strict';const tasks=[...(window.DALP_PRACTICE||[]),...(window.DALP_PY_CHALLENGES||[])],storeKey='dalp-practice-v1';
// Presentation-only guidance, derived from bundled subject/topic. The challenge data
// itself does not claim an official difficulty or duration.
const levels={SQL:{Advanced:['Windows','CTEs','Sets'],Intermediate:['Joins','Subqueries','Aggregation','Aggregations','Grouping','Logic','Functions','Dates','Nulls','Deduplication']},Excel:{Advanced:['Dynamic arrays','Lookups'],Intermediate:['Conditional','Logic','Text','Statistics']},Python:{Advanced:['Advanced','NumPy','Pandas','Algorithms'],Intermediate:['Statistics','Dictionaries','Cleaning','Analytics','Dates','Strings']}};
// Counts are derived from the loaded challenge catalogue, not repeated HTML numbers.
for(const control of document.querySelectorAll('[data-arena-subject]')){
 const kind=control.dataset.arenaSubject,count=tasks.filter(task=>task.kind===kind).length;
 const label=control.querySelector('.arena-count');if(label)label.textContent=count+' challenges';
 control.setAttribute('aria-label','Browse '+count+' '+kind+' challenges');
}
const levelFor=t=>levels[t.kind]?.Advanced?.includes(t.topic)?'Advanced':levels[t.kind]?.Intermediate?.includes(t.topic)?'Intermediate':'Beginner';
const timeFor=t=>levelFor(t)==='Advanced'?'20–25 min':levelFor(t)==='Intermediate'?'12–18 min':'8–12 min';
const subjectTopic=kind=>[...new Set(tasks.filter(t=>kind==='All'||t.kind===kind).map(t=>t.topic))].sort((a,b)=>a.localeCompare(b));
let hintStage=0;let state={};try{const restored=JSON.parse(window.DALP_STORAGE.getItem(storeKey)||'{}');state=restored&&typeof restored==='object'&&!Array.isArray(restored)?restored:{}}catch{state={}}const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));const save=()=>{try{window.DALP_STORAGE.setItem(storeKey,JSON.stringify(state))}catch{};window.DALP_PRACTICE_CLOUD?.schedule(state)};let draftSaveTimer=0;const scheduleDraftSave=()=>{clearTimeout(draftSaveTimer);draftSaveTimer=setTimeout(()=>{draftSaveTimer=0;save()},240)};window.addEventListener('pagehide',()=>{if(draftSaveTimer){clearTimeout(draftSaveTimer);draftSaveTimer=0;save()}});
window.addEventListener('dalp:practice-cloud-ready',event=>{const incoming=event.detail?.records||{};for(const [id,record] of Object.entries(incoming)){if(id==='__activeId')continue;const previous=state[id]||{};state[id]={...previous,...record,pass:!!(previous.pass||record.pass),attempts:Math.max(previous.attempts||0,record.attempts||0),draft:previous.draft||record.draft||''};}try{window.DALP_STORAGE.setItem(storeKey,JSON.stringify(state))}catch{};listing();});
window.addEventListener('dalp:cloud-hydrated',()=>{if(Object.keys(state).some(k=>k!=='__activeId'))return;try{const saved=JSON.parse(window.DALP_STORAGE.getItem(storeKey)||'{}');if(saved&&typeof saved==='object'&&!Array.isArray(saved)){state=saved;const text=document.getElementById('practiceAnswer');if(text&&!text.value.trim()){const id=document.getElementById('practiceDetail')?.dataset.challengeId||state.__activeId;text.value=state[id]?.draft||'';}}}catch{}});
const normalize=s=>s.toLowerCase().replace(/\s+/g,' ').replace(/\s*([(),=*<>+\-/])\s*/g,'$1').replace(/;$/,'').trim();
function sqlCheck(text,rule){let q=normalize(text).replace(/<>/g,'!='),errors=[];if(!/^select\s/i.test(text.trim()))errors.push('Start with a SELECT statement.');if(/\b(insert|update|delete|drop|alter|create|truncate)\b/i.test(text))return {ok:false,errors:['Only read-only SELECT queries are supported in this practice checker.']};let from=q.match(/\bfrom\s+([\w]+)/);if(!from||from[1]!==rule.from)errors.push('Use FROM '+rule.from+'.');let select=q.match(/^select\s+(.*?)\s+from\s/),selected=select?select[1]:'';for(let col of (rule.select||[]))if(!selected.includes(col.replace(/\s/g,'')))errors.push('SELECT should contain '+col+'.');if(rule.distinct&&!/^distinct\b/.test(selected))errors.push('Use DISTINCT to remove repeated values.');if(rule.alias&&!new RegExp('\\bas\\s*'+rule.alias+'\\b').test(text.toLowerCase()))errors.push('Use the requested alias '+rule.alias+'.');if(rule.where){let cond=q.split(/\bwhere\b/)[1]?.split(/\b(group by|order by|having|limit)\b/)[0]||'';for(let x of rule.where){let term=x.replace(/\s/g,'').replace('<>','!='),actual=cond.replace(/\s/g,'').replace('<>','!=');if(!actual.includes(term))errors.push('WHERE condition is missing '+x+'.')}}if(rule.group){let m=q.match(/\bgroup by\s+(.*?)(?:\s+having\b|\s+order by\b|\s+limit\b|$)/);for(let x of rule.group)if(!m||!m[1].includes(x))errors.push('GROUP BY should include '+x+'.')}if(rule.having){let h=q.split(/\bhaving\b/)[1]||'';for(let x of rule.having)if(!h.replace(/\s/g,'').includes(x.replace(/\s/g,'')))errors.push('HAVING condition is missing '+x+'.')}if(rule.order){let m=q.match(/\border by\s+([\w.]+)(?:\s+(asc|desc))?/);if(!m||m[1]!==rule.order[0]||(m[2]||'asc')!==rule.order[1])errors.push('ORDER BY '+rule.order.join(' ').toUpperCase()+' is required.')}if(rule.limit&&!new RegExp('\\blimit\\s+'+rule.limit+'\\b').test(text.toLowerCase()))errors.push('Limit output to '+rule.limit+' rows.');return{ok:errors.length===0,errors};}
const nums=[120,450,300,210,620,150],qty=[2,5,3,4,1,2],prices=[60,90,100,52.5,620,75],regions=['East','West','East','West','East','West'];function excelCheck(text,task){let q=text.trim().replace(/\s/g,'').toUpperCase();if(!q.startsWith('='))return{ok:false,errors:['Excel formulas must start with =.']};const ans=task.answer.replace(/\s/g,'').toUpperCase();if(q===ans)return{ok:true,errors:[]};let data={'B2:B7':nums,'E2:E7':qty,'D2:D7':prices,'A2:A7':['Pens','Folders','Binders','Paper','Toner','Markers'],'C2:C7':regions};const r=task.rule;
// Alternate formulations accepted when they use an equivalent function and intended ranges.
const rg=(fn,range)=>new RegExp('^='+fn+'\\('+range.replace(':','\\:')+'\\)$').test(q);
let correct=false;if(r==='sum')correct=rg('SUM','B2:B7');if(r==='average')correct=rg('AVERAGE','B2:B7');if(r==='max')correct=rg('MAX','B2:B7');if(r==='min')correct=rg('MIN','B2:B7');if(r==='count')correct=rg('COUNT','B2:B7');if(r==='counta')correct=rg('COUNTA','A2:A7');if(r==='avgqty')correct=rg('AVERAGE','E2:E7');if(r==='sumqty')correct=rg('SUM','E2:E7');if(r==='maxprice')correct=rg('MAX','D2:D7');if(r==='minqty')correct=rg('MIN','E2:E7');if(r==='product')correct=q==='=E2*D2'||q==='=PRODUCT(D2,E2)'||q==='=PRODUCT(E2,D2)';if(r==='difference')correct=q==='=D2-SUM(E2)';if(r==='margin')correct=q==='=1-E2/D2';if(r==='countifeast')correct=q==='=COUNTIF(C2:C7,"EAST")';if(r==='countif')correct=q==='=COUNTIF(C2:C7,"WEST")';if(r==='sumif')correct=q==='=SUMIF(C2:C7,"EAST",B2:B7)';if(r==='sumifwest')correct=q==='=SUMIF(C2:C7,"WEST",B2:B7)';if(r==='countgreater')correct=q==='=COUNTIF(B2:B7,">200")';if(r==='if')correct=q==='=IF(300<=B2,"HIGH","LOW")';if(r==='ifloss')correct=q==='=IF(D2<E2,"LOSS","NOLOSS")';return {ok:correct,errors:correct?[]:['This formula does not match a supported equivalent answer for the exercise. Check the ranges, arguments, references and comparison operators. This checker does not run arbitrary Excel formulas.']};}
const params=new URLSearchParams(location.search),requestedId=params.get('challenge'),requestedTool=(params.get('tool')||'').toLowerCase();
const subjectByName={sql:'SQL',excel:'Excel',python:'Python'},requestedSubject=subjectByName[requestedTool]||'All';
// Course-linked selection uses actual catalogue text, never invented week-to-challenge mappings.
const lessonTitle=params.get('lesson')||'';
const lessonTokens=lessonTitle.toLowerCase().match(/[a-z]{3,}/g)||[];
const stop=new Set(['with','from','into','using','your','data','week','the','and','for','introduction','fundamentals']);
const candidates=tasks.filter(t=>t.kind===requestedSubject);
const ranked=candidates.map(t=>({task:t,score:lessonTokens.filter(w=>!stop.has(w)).reduce((n,w)=>n+(String(t.topic).toLowerCase().includes(w)?4:0)+(String(t.title).toLowerCase().includes(w)?3:0)+(String(t.prompt).toLowerCase().includes(w)?1:0),0)})).sort((a,b)=>b.score-a.score);
const linkedTask=ranked[0]?.score>0?ranked[0].task:null;
let active=tasks.find(t=>t.id===requestedId)||linkedTask||tasks.find(t=>t.kind===requestedSubject)||tasks.find(t=>t.id===state.__activeId)||tasks[0],filter=requestedSubject,view='all',topicFilter='all',levelFilter='all';
if(requestedId&&active?.id===requestedId)filter=active.kind;
// Intentional selections update the URL, retaining the challenge through reload and sign-in.
function reflectChallengeUrl(){
 if(!active)return;
 const url=new URL(location.href);
 url.searchParams.set('challenge',active.id);
 url.searchParams.set('tool',active.kind);
 if(url.href!==location.href)history.pushState({arenaChallenge:active.id},'',url.pathname+url.search+url.hash);
}
function restoreChallengeFromHistory(){
 const id=new URL(location.href).searchParams.get('challenge');
 const task=tasks.find(t=>t.id===id);
 if(task){active=task;filter=task.kind;$('#practiceKind').value=filter;updateTopics();detail();listing();}
}
function ensureInitialChallengeUrl(){
 const url=new URL(location.href);
 if(!active||tasks.some(t=>t.id===url.searchParams.get('challenge')))return;
 url.searchParams.set('challenge',active.id);
 url.searchParams.set('tool',active.kind);
 history.replaceState({arenaChallenge:active.id},'',url.pathname+url.search+url.hash);
}
window.addEventListener('popstate',restoreChallengeFromHistory);

const topicSelect=$('#practiceTopic'),levelSelect=$('#practiceLevel');
function updateTopics(){const topics=subjectTopic(filter);topicSelect.innerHTML='<option value="all">All topics</option>'+topics.map(v=>`<option value="${esc(v)}">${esc(v)}</option>`).join('');if(!topics.includes(topicFilter))topicFilter='all';topicSelect.value=topicFilter;}
if(params.get('topic')&&subjectTopic(filter).includes(params.get('topic')))topicFilter=params.get('topic');
const lastBySubject = new Map();
const kindSelect = $('#practiceKind');
const statusSelect = $('#practiceStatus');
const search = $('#hubSearch');
const list = $('#practiceList');
kindSelect.value = filter;
updateTopics();

function listing() {
 const term = search.value.trim().toLowerCase();
 const available = tasks.filter(task =>
   (filter === 'All' || task.kind === filter) &&
   (view === 'all' || (view === 'passed' ? state[task.id]?.pass : !state[task.id]?.pass)) &&
   (topicFilter === 'all' || task.topic === topicFilter) &&
   (levelFilter === 'all' || levelFor(task) === levelFilter) &&
   [task.title, task.topic, task.prompt, task.kind].join(' ').toLowerCase().includes(term)
 );
 $('#hubDialogTitle').textContent = filter === 'All' ? 'Browse challenges' : filter + ' challenges';
 $('#arenaFilterCount').textContent = `${available.length} ${available.length === 1 ? 'challenge' : 'challenges'}`;
 const passed = tasks.filter(task => state[task.id]?.pass).length;
 $('#practiceStats').textContent = `${passed} of ${tasks.length} passed`;

 list.innerHTML = available.map(task => {
   const done = !!state[task.id]?.pass;
   const selected = active?.id === task.id;
   return `<button type="button" class="pc-item pc-visible${selected ? ' selected' : ''}" data-id="${esc(task.id)}"${selected ? ' aria-current="true"' : ''}>
     <span class="pc-card-top"><span class="pc-card-category">${esc(task.kind)} · ${esc(task.topic)}</span><span class="pc-card-status-group">${selected ? '<span class="pc-card-selection">Current</span>' : ''}${done ? '<span class="pc-card-status is-complete">Passed</span>' : ''}</span></span>
     <span class="pc-card-main"><strong>${esc(task.title)}</strong><span class="pc-card-desc">${esc(task.prompt)}</span></span>
     <span class="pc-card-bottom"><span>${levelFor(task)} · ${timeFor(task)}</span><span class="pc-card-arrow" aria-hidden="true">→</span></span>
   </button>`;
 }).join('') || '<p class="pc-no-challenges">No matching challenges. Try another search or <button type="button" data-clear-filters>clear filters</button>.</p>';
}

function openChallenge(task, moveFocus = false) {
 if (active?.id !== task.id) {
   active = task;
   reflectChallengeUrl();
   detail();
   listing();
 }
 if (moveFocus) {
   const heading = $('#arenaChallengeTitle');
   window.DALP_HUB?.close(heading);
   if (document.activeElement !== heading) heading?.focus();
 }
}

function resetLibrary(subject = 'All') {
 filter = kindSelect.value = subject;
 view = statusSelect.value = 'all';
 levelFilter = levelSelect.value = 'all';
 topicFilter = 'all';
 search.value = '';
 updateTopics();
 listing();
}

function detail(){window.DALP_ARENA_IDE?.restorePython?.();let t=active;hintStage=0;if(!t){$('#practiceDetail').innerHTML='<div role="status" class="pc-feedback needs">Challenges are currently unavailable. Refresh the page or check that practice-data.js loaded.</div>';return;}state.__activeId=t.id;lastBySubject.set(t.kind,t.id);save();$('#practiceDetail').dataset.activeEditor=t.kind;const retainedLab=document.getElementById('pythonLab');const retainedStore=document.getElementById('pythonLabStorage');if(retainedLab&&retainedStore){retainedLab.querySelector('#practiceCheck')?.remove();retainedStore.appendChild(retainedLab);}$('#practiceDetail').innerHTML=`<p class="pc-overline">${esc(t.kind)} · ${esc(t.topic)}</p><h2 id="arenaChallengeTitle" tabindex="-1">${esc(t.title)}</h2><p class="pc-question">${esc(t.prompt)}</p>${params.get('return')&&params.get('return').startsWith('courses/')?`<div class="arena-lesson-return"><span>${esc(lessonTitle?`From your lesson: ${lessonTitle}`:'Course practice')}</span><a href="${esc(params.get('return'))}">← Return to lesson</a>${lessonTitle&&!linkedTask?'<small>No exact challenge match was found; browse the available exercises for this subject.</small>':''}</div>`:''}<details class="arena-learning-brief" aria-label="Challenge brief and completion criteria"><summary class="arena-brief-header"><span class="arena-brief-emblem" aria-hidden="true">▤</span><span class="arena-brief-heading"><span class="arena-brief-eyebrow">CHALLENGE INSTRUCTIONS</span><span class="arena-brief-title">Challenge brief</span><span class="arena-brief-description">Learning goal and how your answer is assessed</span></span><span class="arena-brief-action"><span class="arena-brief-show">Show brief</span><span class="arena-brief-hide">Hide brief</span><span class="arena-brief-chevron" aria-hidden="true">⌄</span></span></summary><div class="arena-brief-body"><div class="arena-brief-top"><span class="arena-brief-tag">${esc(t.kind)} · ${esc(t.topic)}</span><span class="arena-brief-tag">${levelFor(t)} · suggested ${timeFor(t)}</span></div><div class="arena-brief-columns"><div><strong>Learning goal</strong><p>Practise ${esc(t.topic.toLowerCase())} by solving the task above with ${esc(t.kind==='Excel'?'a formula':t.kind==='SQL'?'a query':'Python code')}.</p></div><div><strong>What counts as passed?</strong><p>${t.kind==='Python'?'Your Python code must pass the bundled automated assertions. Running code alone does not mark it passed.':'Your result must match the expected outcome on the example dataset and two varied data scenarios. Successful execution alone is not a pass.'}</p></div></div></div></details>${t.kind==='Python'?'<div class="pc-schema"><strong>Python challenge</strong><p>Write a Python solution below, then run automated checks. Use the integrated Python Lab below for free-form code execution and output.</p></div>':t.kind==='Excel'?'<div class="pc-sheet"><table><caption>Practice worksheet</caption><thead><tr><th></th><th>A · Product</th><th>B · Sales</th><th>C · Region</th><th>D · Price</th><th>E · Qty</th></tr></thead><tbody>'+['Pens','Folders','Binders','Paper','Toner','Markers'].map((p,i)=>`<tr><th>${i+2}</th><td>${p}</td><td>${[120,450,300,210,620,150][i]}</td><td>${['East','West','East','West','East','West'][i]}</td><td>${[60,90,100,52.5,620,75][i]}</td><td>${[2,5,3,4,1,2][i]}</td></tr>`).join('')+'</tbody></table></div>':'<div class="pc-schema"><strong>Practice tables</strong><p><code>orders(order_id, customer_id, amount, region, status, order_date)</code><br><code>customers(customer_id, customer_name, city, country)</code><br><code>products(product_id, product_name, category, unit_price)</code><br><code>order_items(item_id, order_id, product_id, quantity)</code></p><small>SQLite supports JOIN, CTE, CASE, subqueries and window functions when the internet-loaded runtime is available. In offline mode, basic queries still work. Read-only SELECT / WITH queries only.</small></div>'}<label for="practiceAnswer">Your ${t.kind==='SQL'?'SQL query':t.kind==='Python'?'Python code':'Excel formula'}</label><textarea spellcheck="false" autocorrect="off" autocapitalize="off" autocomplete="off" id="practiceAnswer" rows="5" placeholder="${t.kind==='SQL'?'SELECT …':t.kind==='Python'?'def solve(...):':'=SUM(…)'}">${esc(state[t.id]?.draft??(t.kind==='Python'?t.starter:t.kind==='SQL'?'SELECT \nFROM ':t.kind==='Excel'?'=':''))}</textarea><div class="pc-buttons"><button id="practiceCheck">${t.kind==='Python'?'Check Python solution':'Run Query'}</button><button id="practiceHint" class="secondary" aria-controls="practiceSupport" aria-expanded="false">Get hint (1 of 2)</button><button id="practiceSolution" class="secondary" aria-controls="practiceSupport" aria-expanded="false">View worked answer</button><button id="practiceNext" class="secondary">Next challenge →</button></div><section id="practiceFeedback" role="status" aria-live="polite"></section><section id="practiceSupport" class="arena-support" aria-label="Hints and worked answer" aria-live="polite" hidden></section>`;const lab=document.getElementById("pythonLab"),storage=document.getElementById("pythonLabStorage");if(lab&&storage){storage.appendChild(lab);if(t.kind==="Python"){const slot=document.createElement("div");slot.className="python-in-challenge";slot.setAttribute("aria-label","Python playground");document.getElementById("practiceDetail").appendChild(slot);slot.appendChild(lab);
  // A single visible Python editor serves both execution and challenge grading.
  // Keep the canonical challenge input in the DOM for the existing grading engine.
  const gradeSource=document.getElementById('practiceAnswer');
  const code=document.getElementById('pythonCode');
  if(gradeSource&&code){
    gradeSource.hidden=true;
    gradeSource.classList.add('python-grade-source');
    code.value=gradeSource.value;
    document.getElementById('pythonOutput').textContent='Ready. Run the code to inspect output, or check the solution against this challenge.';
    const check=document.getElementById('practiceCheck');
    const toolbar=lab.querySelector('.python-lab-actions');
    if(check&&toolbar)toolbar.prepend(check);
  }
  const actions=document.querySelector('#practiceDetail .pc-buttons');
  if(actions)slot.after(actions);
  const response=document.getElementById('practiceFeedback');
  if(response)(actions||slot).after(response);
}}window.DALP_ARENA_UPGRADE?.decorate(t);document.dispatchEvent(new CustomEvent('dalp:arena-editor-selected',{detail:{subject:t.kind,challengeId:t.id}}));}
function feedback(title,body,ok){$('#practiceFeedback').innerHTML=`<div class="pc-feedback ${ok?'good':'needs'}"><strong>${esc(title)}</strong><p>${esc(body)}</p></div>`}
function support(title,text,worked){const el=$('#practiceSupport');if(!el)return;el.hidden=false;el.innerHTML=`<div class="arena-support-card ${worked?'is-solution':'is-hint'}"><div class="arena-support-heading"><div><span class="arena-support-eyebrow">${worked?'REFERENCE SOLUTION':'GUIDED LEARNING'}</span><strong>${esc(title)}</strong></div><button type="button" id="arenaCloseSupport" aria-label="Close ${worked?'worked answer':'hint'}">✕ <span>Close</span></button></div>${worked?`<p class="arena-solution-intro">Compare this reference with your own approach. Try solving the challenge independently before checking the answer.</p><div class="arena-worked-head"><span>Worked ${active.kind==='Excel'?'formula':active.kind==='SQL'?'query':'solution'}</span><button type="button" id="arenaCopyAnswer">Copy answer</button></div><pre class="arena-worked-code"><code>${esc(active.answer)}</code></pre><div class="arena-answer-explanation"><span class="arena-support-eyebrow">WHY THIS WORKS</span><p>${esc(active.why)}</p></div>`:`<div class="arena-answer-explanation"><span class="arena-support-eyebrow">YOUR NEXT STEP</span><p>${esc(text)}</p></div>`}</div>`;$('#practiceHint')?.setAttribute('aria-expanded',String(!worked));$('#practiceSolution')?.setAttribute('aria-expanded',String(!!worked));}
function gradeFeedback(t,result,runError,actual,expected){
 const feedbackElement=$('#practiceFeedback');if(!feedbackElement)return;
 const type=t.kind,hasError=!!runError;
 const heading=result.ok?'Challenge passed':hasError?'Execution could not complete':'Executed, but challenge checks did not pass';
 const summary=result.ok?`Your ${type==='SQL'?'query':type==='Excel'?'formula':'code'} met the challenge checks. ${type==='Python'?'Bundled assertions passed.':'Example and both varied datasets matched.'}`:hasError?'The code did not complete. Review the error below and try again.':type==='Python'?'The Python test assertions did not pass. Examine the feedback, make a change and try again.':'Your solution executed, but did not match every expected result. Compare the sample output and check filters, references, edge cases and sorting.';
 let sample='';if(type==='SQL'&&!hasError&&actual&&expected){sample=`<div class="arena-compare"><div><strong>Your sample output</strong><pre>${esc(JSON.stringify(actual.slice(0,3),null,2))}</pre></div><div><strong>Expected sample output</strong><pre>${esc(JSON.stringify(expected.slice(0,3),null,2))}</pre></div></div>`;}else if(type==='Excel'&&!hasError){sample=`<div class="arena-compare"><div><strong>Your calculated result</strong><pre>${esc(JSON.stringify(actual))}</pre></div><div><strong>Expected calculated result</strong><pre>${esc(JSON.stringify(expected))}</pre></div></div>`;}
 const checks=type==='Python'?(result.ok?'Automated Python assertions passed':'Python assertions not passed'):hasError?'Could not run checks':`Example dataset and 2 varied datasets: ${result.ok?'all matched':(result.sampleMatched?'example matched':'example differs')+' · '+(result.hiddenPassed||0)+'/2 varied scenarios matched'}`;
 feedbackElement.innerHTML=`<div class="pc-feedback arena-grade ${result.ok?'good':'needs'}"><div class="arena-grade-topline"><span class="arena-grade-state">${result.ok?'✓ PASSED':hasError?'! EXECUTION ERROR':'↺ RETRY NEEDED'}</span><span class="arena-grade-report-label">CHALLENGE ASSESSMENT</span></div><strong>${esc(heading)}</strong><p>${esc(summary)}</p><div class="arena-check-line"><strong>Checks</strong><span>${esc(checks)}</span></div>${sample}${!result.ok&&result.errors?.length?`<p class="arena-error-label">${esc(result.errors.join(' '))}</p>`:''}${result.ok?`<p class="arena-next-guidance">Ready for another challenge? Use “Next challenge” or choose a new topic.</p>`:''}</div>`;
}

list.addEventListener('click', event => {
 if (event.target.closest('[data-clear-filters]')) {
   resetLibrary(filter);
   search.focus();
   return;
 }
 const button = event.target.closest('[data-id]');
 const task = button && tasks.find(candidate => candidate.id === button.dataset.id);
 if (task) openChallenge(task, true);
});
$('#practiceDetail').addEventListener('input',e=>{if(e.target.id==='pythonCode'&&active?.kind==='Python'){const source=$('#practiceAnswer');if(source)source.value=e.target.value;}if((e.target.id==='practiceAnswer'||(e.target.id==='pythonCode'&&active?.kind==='Python'))&&active){state[active.id]={...(state[active.id]||{}),draft:e.target.value};scheduleDraftSave()}});$('#practiceDetail').addEventListener('click',async e=>{let b=e.target.closest('button');if(!b)return;let id=b.id,t=active;if(id==='practiceCheck'){const answer=$('#practiceAnswer');let value=answer.value,result,runRows=null,runError=null,sampleActual=null,sampleExpected=null,started=performance.now();try{if(t.kind==='Python'){
 const grade=window.DALP_PY_GRADE;if(!grade)throw Error('Python challenge runtime is unavailable.');
 const checkButton=$('#practiceCheck');
 const previousLabel=checkButton?.textContent||'Check solution';
 if(checkButton){checkButton.disabled=true;checkButton.textContent='Checking Python…';checkButton.setAttribute('aria-busy','true');}
 let checked;
 try{checked=await grade(value,t,message=>{if(checkButton)checkButton.textContent=message||'Checking Python…';});}
 finally{if(checkButton){checkButton.disabled=false;checkButton.textContent=previousLabel;checkButton.removeAttribute('aria-busy');}}result={ok:checked.ok,errors:[checked.error||checked.output||'The solution did not pass all checks.'],value:checked.output||'',hiddenPassed:checked.ok?2:0};
}else if(t.kind==='SQL'){
const engine=window.DALP_EXEC_SQL;
if(!engine?.execute)throw Error('SQL engine unavailable.');
let useSQLite=!!engine.sqliteAvailable?.();
if(useSQLite){try{await engine.ready()}catch(err){useSQLite=false;if(t.engine==='sqlite')throw Error('The SQLite engine could not load: '+err.message+'. Check your internet connection and reload.')}}
if(t.engine==='sqlite'&&!useSQLite)throw Error('This challenge requires SQLite for joins, subqueries, CTEs or window functions. Connect to the internet to load the SQL runtime. Basic SQL challenges remain available offline.');
const ordered=/\bORDER\s+BY\b/i.test(t.answer);
const run=useSQLite?async(query,seed)=>engine.run(query,seed):async(query,seed)=>seed?engine.withScenario(seed,()=>engine.execute(query)):engine.execute(query);
const equals=useSQLite?(a,b)=>engine.equivalentDetailed(a,b,ordered):(a,b)=>engine.equivalent(a,b);
const actual=await run(value,0),expected=await run(t.answer,0);runRows=actual;sampleActual=actual;sampleExpected=expected;
let hiddenPassed=0;for(const seed of [1,2]){if(equals(await run(value,seed),await run(t.answer,seed)))hiddenPassed++}
result={ok:equals(actual,expected)&&hiddenPassed===2,sampleMatched:equals(actual,expected),errors:['Query executed and returned '+actual.length+' row(s), but does not match the challenge solution on all datasets. Review selected columns, filters, joins and sorting.'],rows:actual,hiddenPassed};
}else{
const engine=window.DALP_EXEC_EXCEL;
if(!engine?.evaluate||!engine?.withScenario)throw Error('Spreadsheet calculation engine is unavailable.');
const actual=engine.evaluate(value),expected=engine.evaluate(t.answer);sampleActual=actual;sampleExpected=expected;
const same=(a,b)=>{if(Array.isArray(a)||Array.isArray(b))return Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((x,i)=>same(x,b[i]));return typeof a==='number'&&typeof b==='number'?Math.abs(a-b)<1e-8:a===b};
let hiddenPassed=0;for(const seed of [1,2])if(engine.withScenario(seed,()=>same(engine.evaluate(value),engine.evaluate(t.answer))))hiddenPassed++;
result={ok:same(actual,expected)&&hiddenPassed===2,sampleMatched:same(actual,expected),errors:['Formula calculated successfully: '+JSON.stringify(actual)+'. The expected challenge value is '+JSON.stringify(expected)+'. Check that it also produces the correct result with different worksheet data.'],value:actual,hiddenPassed};
}}catch(err){runError=err;result={ok:false,errors:['Execution error: '+(err?.message||'Unknown runtime error')]}}let duration=performance.now()-started;let before=state[t.id]||{};state[t.id]={...before,draft:before.draft??value,attempts:(before.attempts||0)+1,pass:!!(before.pass||result.ok),updated:Date.now(),lastExecution:{ok:result.ok,summary:result.ok?(t.kind==='SQL'?'Query accepted':t.kind==='Python'?'Python challenge passed':'Formula accepted'):result.errors.join(' '),duration:Math.round(duration),at:Date.now()}};save();if(answer!==$('#practiceAnswer'))return;gradeFeedback(t,result,runError,sampleActual,sampleExpected);if(t.kind==='SQL')window.DALP_ARENA_UPGRADE?.report({query:value,rows:runRows,error:runError,duration,passed:result.ok});listing();}if(id==='practiceHint'){hintStage=Math.min(2,hintStage+1);support(hintStage===1?'Hint 1 of 2 · Plan your approach':'Hint 2 of 2 · More specific guidance',hintStage===1?`Focus on ${t.topic.toLowerCase()}. Identify the input, the operation required, and the output the question requests. Test a simple case before adding complexity.`:t.hint,false);b.textContent=hintStage===1?'Get hint (2 of 2)':'Review hint (2 of 2)';}if(id==='practiceSolution')support('Worked answer · reveal on request',t.why,true);if(id==='arenaCopyAnswer'){if(navigator.clipboard?.writeText){try{await navigator.clipboard.writeText(t.answer);b.textContent='Copied ✓';}catch{b.textContent='Select answer above to copy';}}else{b.textContent='Select answer above to copy';}}if(id==='arenaCloseSupport'){const supportEl=$('#practiceSupport');if(supportEl)supportEl.hidden=true;$('#practiceHint')?.setAttribute('aria-expanded','false');$('#practiceSolution')?.setAttribute('aria-expanded','false');} if (id === 'practiceNext') {
 const sameSubject = tasks.filter(task => task.kind === active.kind);
 const next = sameSubject[(sameSubject.indexOf(active) + 1) % sameSubject.length];
 if (next) openChallenge(next, true);
}});
search.addEventListener('input', listing);
kindSelect.addEventListener('change', () => {
 filter = kindSelect.value;
 updateTopics();
 listing();
});
statusSelect.addEventListener('change', () => { view = statusSelect.value; listing(); });
topicSelect.addEventListener('change', () => { topicFilter = topicSelect.value; listing(); });
levelSelect.addEventListener('change', () => { levelFilter = levelSelect.value; listing(); });
document.addEventListener('dalp:library-subject', event => resetLibrary(event.detail));
document.addEventListener('dalp:workspace-subject', event => {
 const subject = event.detail;
 const subjectTasks = tasks.filter(task => task.kind === subject);
 const task = lastBySubject.get(subject) || subjectTasks[0];
 if (!task) return;
 resetLibrary(subject);
 openChallenge(task, true);
});
$('#practiceReset').addEventListener('click',()=>{if(confirm('Clear all practical challenge progress on this device?')){state={};save();listing();detail()}});listing();detail();ensureInitialChallengeUrl();document.dispatchEvent(new CustomEvent('dalp:practice-ready',{detail:{tasks}}));})();
