(()=>{'use strict';
if((document.body?.dataset.privateWorkspace==='true'&&document.body.dataset.responsivePage!=='account')||/^(admin|progress|reviewer|certificate|connection-test|sync-test|quiz|questions|auth|verify|career-setup)(?:\.html)?$/i.test(location.pathname.split('/').pop()||''))return;
// Study Pulse uses the private Supabase-backed workspace. Unsynced edits exist only in memory.
const ownerId=()=>window.DALP_CLOUD_WORKSPACE?.userId||window.DALP_AUTH_USER?.id||'';
const makeKey=id=>'dalp-companion-v1:'+(id||'guest');
let KEY=makeKey(ownerId());
const get=()=>{try{return JSON.parse(window.DALP_STORAGE?.getItem(KEY)||'{}')}catch{return {}}};
const normalise=x=>{const v=x&&typeof x==='object'&&!Array.isArray(x)?x:{};v.sessions=v.sessions&&typeof v.sessions==='object'?v.sessions:{};v.notes=v.notes&&typeof v.notes==='object'?v.notes:{};v.saved=v.saved&&typeof v.saved==='object'?v.saved:{};v.review=v.review&&typeof v.review==='object'?v.review:{};v.goal=[1,3,5,10].includes(Number(v.goal))?Number(v.goal):3;return v};
let state=normalise(get());
let syncStatus='checking',syncSequence=0,syncTimer=0;
const syncMessages={
 saving:'Saving your changes…',
 synced:'Changes saved.',
 unsigned:'Sign in to save notes, habits and bookmarks to your account.',
 unsynced:'Cloud save unavailable. Changes are in memory only and may be lost when this page closes.'
};
const updateStatus=()=>{
 const message=syncMessages[syncStatus]||'';
 for(const el of panel.querySelectorAll('[data-lc-sync-status]')){
  el.textContent=message;
  el.hidden=!message;
  el.dataset.state=syncStatus;
 }
};
async function syncNow(sequence){
 if(sequence!==syncSequence)return;
 if(!ownerId()){syncStatus='unsigned';updateStatus();return;}
 try{
  const ok=await window.DALP_CLOUD_WORKSPACE?.persist?.(KEY);
  if(sequence!==syncSequence)return;
  syncStatus=ok?'synced':'unsynced';
 }catch{if(sequence===syncSequence)syncStatus='unsynced'}
 updateStatus();
}
const save=()=>{
 if(!window.DALP_STORAGE){syncStatus='unsynced';updateStatus();return}
 try{window.DALP_STORAGE.setItem(KEY,JSON.stringify(state));}catch{syncStatus='unsynced';updateStatus();return}
 const sequence=++syncSequence;
 clearTimeout(syncTimer);
 syncStatus=ownerId()?'saving':'unsigned';updateStatus();
 if(ownerId())syncTimer=setTimeout(()=>void syncNow(sequence),700);
};
function refreshFromCloud(confirmed=false){
 const next=makeKey(ownerId());
 if(KEY!==next){KEY=next;syncSequence++;clearTimeout(syncTimer);}
 state=normalise(get());
 syncStatus=ownerId()?(confirmed?'ready':'unsynced'):'unsigned';
 if(!panel.hidden)render();
}

const path=location.pathname.split('/').pop()||'index.html';const course=location.pathname.includes('/courses/')?path.replace('.html',''):null;const root=course?'../':'';const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));const day=()=>new Date().toLocaleDateString('en-CA');
function days(){return Object.keys(state.sessions).filter(d=>state.sessions[d]>0).sort().reverse()}function streak(){let s=0;let date=new Date();if(!state.sessions[day()])date.setDate(date.getDate()-1);for(;;){let d=date.toLocaleDateString('en-CA');if(!state.sessions[d])break;s++;date.setDate(date.getDate()-1)}return s}
function catalog(){let all=window.COURSE_STUDIO_DATA||{};return Object.keys(all).flatMap(c=>(all[c]||[]).map((u,i)=>({key:c+':'+i,course:c,title:u[0],desc:u[1],prompt:u[3],solution:u[4]})))}
function pending(){const now=Date.now();return catalog().filter(x=>state.review[x.key]&&state.review[x.key].next<=now).sort((a,b)=>state.review[a.key].next-state.review[b.key].next)}
function activity(){const today=day();state.sessions[today]=(state.sessions[today]||0)+1;save()}
function review(key,grade){const old=state.review[key]||{interval:0,level:0};const interval=grade===0?1:grade===1?Math.max(2,Math.ceil((old.interval||1)*1.8)):Math.max(4,Math.ceil((old.interval||1)*2.5));state.review[key]={interval,level:grade===0?0:Math.min(5,(old.level||0)+1),next:Date.now()+interval*86400000,last:Date.now()};activity();render();}
const launch=document.createElement('button');launch.type='button';launch.className='lc-launch lc-pulse-trigger';launch.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 12h3l2.5-6 4 12 2.8-7 1.7 1H21"/><path d="M7 3.5c1.8-1.3 3.8-1.1 5 1 1.4-2.2 4-2.3 5.6-.8"/></svg><span class="lc-launch-label">Study Pulse</span>';launch.title='Open Study Pulse — habits and quick revision';launch.setAttribute('aria-label','Open Study Pulse');launch.setAttribute('aria-expanded','false');const panel=document.createElement('dialog');panel.className='lc-pulse-panel';panel.hidden=true;panel.id='learningCoach';panel.setAttribute('aria-labelledby','lc-panel-heading');launch.setAttribute('aria-controls',panel.id);launch.setAttribute('aria-haspopup','dialog');document.body.append(panel);
const launchPage=document.body.dataset.responsivePage;
const launchSlot=launchPage==='tutor'?document.getElementById('tutorStudyPulse'):launchPage==='practice'?document.querySelector('.hub-tools'):null;
(launchSlot||document.body).append(launch);
const pulseIcon = (name, className = '') => `<span class="${className}" data-dl-icon="${name}" aria-hidden="true"></span>`;
const sectionLabel = (icon,text) => `<span class="pulse-section-label">${pulseIcon(icon,'pulse-section-icon')}<strong>${text}</strong></span>`;
const metric = (icon,label,value,detail = '') => `<div><dt>${label}</dt><dd>${pulseIcon(icon,'pulse-metric-icon')}<span>${value}${detail ? `<small>${detail}</small>` : ''}</span></dd></div>`;
const panelHeader = () => `<header class="pulse-header">
  <div>${pulseIcon('target','pulse-brand-icon')}<h2 id="lc-panel-heading">Study Pulse</h2></div>
  <button type="button" class="lc-close" data-action="close" aria-label="Close Study Pulse" autofocus>${pulseIcon('x')}<span>Close</span></button>
</header>`;

function reviewCard(item, index) {
 const courseLabel = {ai:'AI',excel:'Excel',introduction:'Data Analysis',powerbi:'Power BI',powerquery:'Power Query',python:'Python',sql:'SQL',statistics:'Statistics',tableau:'Tableau'}[item.course] || item.course;
 return `<details class="pulse-disclosure pulse-review" data-disclosure="review-${esc(item.key)}"${index===0?' id="lc-current-review"':''}>
  <summary>${pulseIcon('refresh','pulse-section-icon')}<span class="pulse-review-name"><strong>${esc(item.title)}</strong><small>${esc(courseLabel)}</small></span>${pulseIcon('chevron-down','pulse-chevron')}</summary>
  <div class="pulse-disclosure-body">
   <p>${esc(item.prompt)}</p>
   <details class="pulse-answer" data-disclosure="answer-${esc(item.key)}"><summary>Show suggested solution</summary><p>${esc(item.solution)}</p></details>
   <div class="pulse-actions" aria-label="How did it go?" role="group">
    <button type="button" data-review="${esc(item.key)}" data-grade="0">Again</button>
    <button type="button" data-review="${esc(item.key)}" data-grade="1">Good</button>
    <button type="button" data-review="${esc(item.key)}" data-grade="2">Easy</button>
   </div>
  </div>
 </details>`;
}

function render(){
 const due = pending();
 const todayCount = Number(state.sessions[day()]) || 0;
 const upcoming = catalog().filter(item => state.review[item.key]?.next > Date.now()).length;
 const focus = document.activeElement?.dataset?.action;
 const activeId = document.activeElement?.id;
 const opened = new Set(Array.from(panel.querySelectorAll('details[open][data-disclosure]'), detail => detail.dataset?.disclosure));
 const scroll = panel.querySelector('.pulse-body')?.scrollTop || 0;
 const next = due[0];
 const continueUrl = document.getElementById('dashContinueLink')?.href || '/account.html#dashContinueHeading';
 const message = syncMessages[syncStatus] || '';
 const date = new Intl.DateTimeFormat(document.documentElement?.lang || 'en', {weekday:'long',month:'short',day:'numeric'}).format(new Date());
 panel.innerHTML = `${panelHeader()}
  <div class="pulse-body">
   <section class="pulse-today" aria-labelledby="lc-today-heading">
    <div class="pulse-titleline"><h3 id="lc-today-heading">Today’s plan</h3><span>${esc(date)}</span></div>
    <div class="pulse-plan">
     ${pulseIcon(next ? 'refresh' : 'book-open','pulse-plan-icon')}
     <div><strong class="pulse-next-title">${next ? esc(next.title) : 'Continue your learning'}</strong>
     <p>${next ? 'Spaced review · about 2 minutes' : 'You’re caught up on reviews. Pick up your next lesson.'}</p></div>
    </div>
   </section>
   <dl class="pulse-metrics" aria-label="Study progress">
    ${metric('zap','Completed today',todayCount,` / ${state.goal}`)}
    ${metric('refresh','Reviews due',due.length)}
    ${metric('clock','Upcoming reviews',upcoming)}
   </dl>
   <section class="pulse-queue" aria-labelledby="lc-review-heading">
    <div class="pulse-titleline"><h3 id="lc-review-heading">${sectionLabel('brain','Review queue')}</h3><button type="button" data-action="next" class="pulse-text-button">${pulseIcon('plus')} Add skill</button></div>
    ${due.length ? `${due.slice(0,3).map(reviewCard).join('')}${due.length>3?`<p class="pulse-muted">${due.length-3} more due after these.</p>`:''}` : '<p class="pulse-muted pulse-empty">No reviews due.</p>'}
   </section>
   <details class="pulse-disclosure" data-disclosure="reflection">
    <summary>${sectionLabel('pencil','Reflection')}${pulseIcon('chevron-down','pulse-chevron')}</summary>
    <div class="pulse-disclosure-body">
     <label for="lc-notes">Notes for this page</label>
     <textarea id="lc-notes" rows="4" placeholder="What did you learn today?">${esc(state.notes[path] || '')}</textarea>
    </div>
   </details>
   <details class="pulse-disclosure" data-disclosure="history">
    <summary>${sectionLabel('chart','Activity and settings')}${pulseIcon('chevron-down','pulse-chevron')}</summary>
    <div class="pulse-disclosure-body">
     <dl class="pulse-metrics pulse-history-metrics" aria-label="Study activity">
      ${metric('flame','Day streak',streak())}
      ${metric('sparkles','Skills tracked',Object.keys(state.review).length)}
      ${metric('bookmark','Bookmarks',Object.keys(state.saved).length)}
     </dl>
     <p class="pulse-muted">${days().length} active days</p>
     <label for="lc-goal">Daily activity goal</label>
     <select id="lc-goal">${[1,3,5,10].map(goal=>`<option value="${goal}" ${state.goal===goal?'selected':''}>${goal} ${goal===1?'activity':'activities'}</option>`).join('')}</select>
     <div class="pulse-actions">
      <button type="button" data-action="study">${pulseIcon('check')} Log learning session</button>
      <button type="button" data-action="bookmark">${pulseIcon('bookmark')} ${state.saved[path]?'Remove bookmark':'Bookmark page'}</button>
      <button type="button" data-action="saved">View bookmarks</button>
      <button type="button" data-action="export">${pulseIcon('download')} Export</button>
      <button type="button" data-action="import">Import</button>
     </div>
     <input id="lc-file" type="file" accept="application/json,.json" hidden>
     <div id="lc-msg"></div>
    </div>
   </details>
   <p id="lc-feedback" class="pulse-muted" role="status"></p>
   <p class="pulse-sync" role="status" data-lc-sync-status data-state="${syncStatus}"${message ? '' : ' hidden'}>${message}</p>
  </div>
  <footer class="pulse-footer">
   ${next ? `<button type="button" data-action="start-review" class="pulse-primary">${pulseIcon('play')} Start review</button>` :
    `<a href="${esc(continueUrl)}" data-action="continue" class="pulse-primary">${pulseIcon('book-open')} Continue learning</a>`}
  </footer>`;

 for(const detail of panel.querySelectorAll('details[data-disclosure]'))if(opened.has(detail.dataset?.disclosure))detail.open=true;
 const body = panel.querySelector('.pulse-body');
 if(body)body.scrollTop=scroll;
 if(focus)Array.from(panel.querySelectorAll('[data-action]')).find(element=>element.dataset?.action===focus)?.focus({preventScroll:true});
 else if(activeId==='lc-goal')panel.querySelector('#lc-goal')?.focus({preventScroll:true});
 window.DataLearningIcons?.refresh(panel);
}

let courseDataPromise=null;
function ensureCourseData(){
 if(window.COURSE_STUDIO_DATA)return Promise.resolve();
 if(!courseDataPromise){courseDataPromise=new Promise((resolve,reject)=>{const sc=document.createElement('script');sc.src=root+'assets/scripts/course-studio-data.js?v=20261021.3';sc.onload=resolve;sc.onerror=()=>reject(new Error('Course skill catalogue could not be loaded'));document.head.append(sc)}).catch(e=>{courseDataPromise=null;console.warn(e)});}
 return courseDataPromise;
}
let panelCss;
function ensurePanelCss(){
 if(document.body.dataset.responsivePage!=='account')return Promise.resolve();
 if(!panelCss)panelCss=new Promise((resolve,reject)=>{const link=document.createElement('link');link.rel='stylesheet';link.href='/assets/styles/study-pulse-panel.css?v=study-pulse-layout-v2';link.onload=resolve;link.onerror=()=>{link.remove();panelCss=null;reject(new Error('Study Pulse styles could not load'))};document.head.append(link)});
 return panelCss;
}
let openSequence=0;
async function open(){
 if(panel.open)return;
 const sequence=++openSequence;
 if(document.body.dataset.responsivePage==='account'){
  launch.setAttribute('aria-busy','true');
  try{await ensurePanelCss()}
  catch{window.DALP_NOTIFICATION_POLICY?.notify('Study Pulse could not load. Please retry.','critical');return}
  finally{launch.removeAttribute('aria-busy')}
 }
 if(sequence!==openSequence)return;
 panel.hidden=false;
 panel.innerHTML=`${panelHeader()}<p class="pulse-body" role="status">Loading your study plan…</p>`;
 window.DataLearningIcons?.refresh(panel);
 document.body.classList.add('lc-dialog-open');
 launch.setAttribute('aria-expanded','true');
 panel.showModal();
 const [,cloudLoaded]=await Promise.all([ensureCourseData(),window.DALP_CLOUD_WORKSPACE?.hydrate?.().catch(()=>false)]);
 if(panel.hidden||sequence!==openSequence)return;
 refreshFromCloud(cloudLoaded===true);
 panel.querySelector('.lc-close')?.focus({preventScroll:true});
}
function close(){
 openSequence++;
 panel.close();
 panel.hidden=true;
 document.body.classList.remove('lc-dialog-open');
 launch.setAttribute('aria-expanded','false');
 (lastOpenTrigger?.isConnected?lastOpenTrigger:launch).focus({preventScroll:true});
 lastOpenTrigger=null;
}
panel.addEventListener('cancel',event=>{event.preventDefault();close()});
panel.addEventListener('click',event=>{
 if(event.target!==panel)return;
 const rect=panel.getBoundingClientRect();
 if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)close();
});
let lastOpenTrigger=null;
// The footer and coach button open one consistent in-page coaching panel.
document.addEventListener('click',e=>{const link=e.target.closest?.('[data-learning-coach-link]');if(!link)return;e.preventDefault();lastOpenTrigger=link;open();});
window.addEventListener('datalearning:open-learning-coach',()=>{lastOpenTrigger=document.activeElement;open();});
if(location.hash==='#learning-coach'){
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{lastOpenTrigger=launch;open();},{once:true});
  else {lastOpenTrigger=launch;open();}
}
launch.onclick=()=>{lastOpenTrigger=launch;return panel.hidden?open():close()};
function focusReview(){
 const current=panel.querySelector('#lc-current-review');
 if(!current)return;
 current.open=true;
 current.querySelector('summary')?.focus({preventScroll:true});
 current.scrollIntoView({block:'start'});
}
panel.addEventListener('input',e=>{if(e.target.id==='lc-notes'){state.notes[path]=e.target.value;save()}});
panel.addEventListener('change',e=>{if(e.target.id==='lc-goal'){state.goal=Number(e.target.value);save();render()}if(e.target.id==='lc-file'&&e.target.files[0]){const reader=new FileReader();reader.onload=()=>{try{const obj=JSON.parse(reader.result);if(!obj||!obj.sessions||!obj.review||!obj.notes||typeof obj.sessions!=='object'||typeof obj.review!=='object'||typeof obj.notes!=='object')throw Error('Invalid progress file');state={sessions:obj.sessions,review:obj.review,notes:obj.notes,saved:obj.saved||{},goal:obj.goal||3};save();render()}catch{panel.querySelector('#lc-msg').textContent='Unable to import: invalid learning-progress JSON.'}};reader.readAsText(e.target.files[0])}});
panel.addEventListener('click',e=>{const b=e.target.closest('button,[data-action="continue"]');if(!b)return;if(b.dataset.review){review(b.dataset.review,Number(b.dataset.grade));const notice=panel.querySelector('#lc-feedback');if(notice)notice.textContent='Review scheduled again.';panel.querySelector('.pulse-primary')?.focus();return}const a=b.dataset.action;if(a==='start-review')focusReview();if(a==='continue')close();if(a==='close')close();if(a==='study'){activity();render()}if(a==='bookmark'){state.saved[path]=!state.saved[path];if(!state.saved[path])delete state.saved[path];save();render()}if(a==='next'){let c=catalog().filter(x=>!state.review[x.key]);if(!c.length)c=catalog();if(c.length){const x=c[Math.floor(Math.random()*c.length)];state.review[x.key]={level:0,interval:0,next:Date.now()-1};save();render();focusReview()}else panel.querySelector('#lc-feedback').textContent='No review skills are available right now.'}if(a==='export'){const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download='data-learning-progress.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1500)}if(a==='import')panel.querySelector('#lc-file').click();if(a==='saved'){const items=Object.keys(state.saved).filter(x=>/^[a-z0-9][a-z0-9._-]*$/i.test(x));panel.querySelector('#lc-msg').innerHTML=items.length?items.map(x=>`<p><a href="${Object.hasOwn(window.COURSE_STUDIO_DATA||{},x.replace(/\.html$/,''))?'/courses/':'/'}${encodeURIComponent(x)}">${esc(x)}</a></p>`).join(''):'No bookmarks yet.'}});
// Switching between accounts must never expose another person's notes or practice habits.
window.addEventListener('dalp:auth-ready',()=>{syncStatus='checking';updateStatus();});
window.addEventListener('dalp:cloud-hydrated',()=>refreshFromCloud(true));
window.addEventListener('online',()=>{if(syncStatus==='unsynced'&&ownerId()){const sequence=++syncSequence;syncStatus='saving';updateStatus();void syncNow(sequence)}});
// Course studio exposes skills for spaced repetition independently of the self-assessed completion flag.
if(course){document.addEventListener('click',e=>{const button=e.target.closest('[data-lc-save]');if(!button)return;const key=course+':'+button.dataset.lcSave;state.review[key]=state.review[key]||{level:0,interval:0,next:Date.now()-1};save();button.textContent='✓ Added to review';activity()});}
})();