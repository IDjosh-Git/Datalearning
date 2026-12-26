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
 checking:'Checking your secure cloud account…',
 ready:'Connected to your secure Supabase account.',
 saving:'Saving changes to your account…',
 synced:'Saved securely to your Supabase account.',
 unsigned:'Sign in to save notes, habits and bookmarks to your account.',
 unsynced:'Cloud save unavailable. Changes are in memory only and may be lost when this page closes.'
};
const updateStatus=()=>{for(const el of panel.querySelectorAll('[data-lc-sync-status]')){el.textContent=syncMessages[syncStatus]||syncMessages.checking;el.dataset.state=syncStatus}};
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
const today=day();function days(){return Object.keys(state.sessions).filter(d=>state.sessions[d]>0).sort().reverse()}function streak(){let s=0;let date=new Date();if(!state.sessions[day()])date.setDate(date.getDate()-1);for(;;){let d=date.toLocaleDateString('en-CA');if(!state.sessions[d])break;s++;date.setDate(date.getDate()-1)}return s}
function catalog(){let all=window.COURSE_STUDIO_DATA||{};return Object.keys(all).flatMap(c=>(all[c]||[]).map((u,i)=>({key:c+':'+i,course:c,title:u[0],desc:u[1],prompt:u[3],solution:u[4]})))}
function pending(){const now=Date.now();return catalog().filter(x=>state.review[x.key]&&state.review[x.key].next<=now).sort((a,b)=>state.review[a.key].next-state.review[b.key].next)}
function activity(){state.sessions[today]=(state.sessions[today]||0)+1;save()}
function review(key,grade){const old=state.review[key]||{interval:0,level:0};const interval=grade===0?1:grade===1?Math.max(2,Math.ceil((old.interval||1)*1.8)):Math.max(4,Math.ceil((old.interval||1)*2.5));state.review[key]={interval,level:grade===0?0:Math.min(5,(old.level||0)+1),next:Date.now()+interval*86400000,last:Date.now()};activity();render();}
const launch=document.createElement('button');launch.type='button';launch.className='lc-launch lc-pulse-trigger';launch.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 12h3l2.5-6 4 12 2.8-7 1.7 1H21"/><path d="M7 3.5c1.8-1.3 3.8-1.1 5 1 1.4-2.2 4-2.3 5.6-.8"/></svg><span class="lc-launch-label">Study Pulse</span>';launch.title='Open Study Pulse — habits and quick revision';launch.setAttribute('aria-label','Open Study Pulse');launch.setAttribute('aria-expanded','false');const panel=document.createElement('aside');panel.className='lc-panel lc-pulse-panel';panel.hidden=true;panel.id='learningCoach';panel.setAttribute('aria-label','Study Pulse habits and quick review');panel.setAttribute('aria-labelledby','lc-panel-heading');panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');launch.setAttribute('aria-controls',panel.id);const backdrop=document.createElement('div');backdrop.className='lc-backdrop';backdrop.hidden=true;document.body.append(launch,backdrop,panel);backdrop.addEventListener('click',()=>close());
/* A consistent bottom-left launcher; no more inserting it into header navigation. */
if(!launch.isConnected)document.body.appendChild(launch);
 // Tutor and Practice Arena placement is owned by the shared floating controller.
 if(document.body.dataset.responsivePage==='tutor'){const tools=document.getElementById('tutorToolsPanel');if(tools)tools.append(launch)}
function render(){
 const due=pending(),todayCount=state.sessions[today]||0,mastered=Object.values(state.review).filter(r=>r.level>=3).length;
 const progress=Math.min(100,Math.round(todayCount/Math.max(1,state.goal)*100));
 let badges=[];
 if(streak()>=3)badges.push('3-day consistency');
 if(streak()>=7)badges.push('7-day momentum');
 if(Object.keys(state.review).length>=10)badges.push('10 skills practised');
 if(mastered>=10)badges.push('10 skills proficient');
 if(todayCount>=state.goal)badges.push('Daily goal complete');
 const currentNote=state.notes[path]||'';
 const reviewCards=due.length?due.slice(0,3).map(x=>`<details class="lc-review"><summary><span class="lc-review-icon" aria-hidden="true">↻</span><span><strong>${esc(x.title)}</strong><small>${esc(x.course)} · Tap to review</small></span><span aria-hidden="true" class="lc-review-arrow">⌄</span></summary><div class="lc-review-content"><p>${esc(x.prompt)}</p><details class="lc-solution"><summary>Reveal suggested solution</summary><p>${esc(x.solution)}</p></details><div class="lc-actions lc-grade-actions"><button data-review="${esc(x.key)}" data-grade="0">Again</button><button data-review="${esc(x.key)}" data-grade="1">Good</button><button data-review="${esc(x.key)}" data-grade="2">Easy</button></div></div></details>`).join(''):'<div class="lc-empty"><span aria-hidden="true">✦</span><strong>All caught up!</strong><p>Nothing due right now. Add skills from your course lessons to build your revision queue.</p></div>';
 panel.innerHTML=`
  <div class="lc-top"><div class="lc-brand"><span class="lc-brand-symbol" aria-hidden="true">✦</span><span><small>YOUR DAILY STUDY PULSE</small><h2 id="lc-panel-heading">Study Pulse</h2></span></div><button type="button" class="lc-close" data-action="close" aria-label="Close learning coach"><span aria-hidden="true">&#215;</span><span>Close</span></button></div>
  <div class="lc-inner">
   <section class="lc-welcome" aria-labelledby="lc-welcome-heading"><div class="lc-welcome-eyebrow"><span class="lc-live-dot" aria-hidden="true"></span> PERSONAL LEARNING COMPANION</div><h3 id="lc-welcome-heading">Keep your momentum going<span aria-hidden="true"> ✨</span></h3><p>Small steps, consistent practice, real analytical confidence.</p><div class="lc-welcome-decoration" aria-hidden="true">✳</div></section>
   <section class="lc-section lc-today" aria-labelledby="lc-today-heading"><div class="lc-section-heading"><div><span class="lc-section-label">TODAY'S FOCUS</span><h3 id="lc-today-heading">Your learning snapshot</h3></div><span class="lc-date-chip">${esc(today)}</span></div>
    <div class="lc-metrics"><div class="lc-stat lc-stat--streak"><span class="lc-stat-icon" aria-hidden="true">🔥</span><strong>${streak()}</strong><small>Day streak</small></div><div class="lc-stat lc-stat--goal"><span class="lc-stat-icon" aria-hidden="true">⚡</span><strong>${todayCount}<em>/${state.goal}</em></strong><small>Today's activities</small></div><div class="lc-stat lc-stat--skills"><span class="lc-stat-icon" aria-hidden="true">✦</span><strong>${mastered}</strong><small>Proficient skills</small></div></div>
    <div class="lc-goal-topline"><strong>Daily practice progress</strong><span>${progress}% complete</span></div><div class="lc-progress" role="progressbar" aria-label="Daily practice progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress}"><div style="width:${progress}%"></div></div>
    <div class="lc-goal-control"><label for="lc-goal">Set your daily practice goal</label><select id="lc-goal"><option value="1" ${state.goal===1?'selected':''}>1 activity</option><option value="3" ${state.goal===3?'selected':''}>3 activities</option><option value="5" ${state.goal===5?'selected':''}>5 activities</option><option value="10" ${state.goal===10?'selected':''}>10 activities</option></select></div>
    <div class="lc-actions lc-primary-actions"><button class="lc-cta" data-action="study"><span aria-hidden="true">✓</span> Log learning session</button><button class="lc-outline-btn" data-action="bookmark"><span aria-hidden="true">${state.saved[path]?'★':'☆'}</span> ${state.saved[path]?'Remove bookmark':'Save this page'}</button></div>
   </section>
   <section class="lc-section lc-achievements" aria-labelledby="lc-achievements-heading"><div class="lc-section-heading"><div><span class="lc-section-label">YOUR MILESTONES</span><h3 id="lc-achievements-heading">Achievements</h3></div><span class="lc-count-chip">${badges.length} unlocked</span></div><div class="lc-badges">${badges.map(b=>`<span class="lc-badge"><span aria-hidden="true">✦</span> ${esc(b)}</span>`).join('')||'<p class="lc-feedback">Your first milestone is one learning session away. Keep practising!</p>'}</div></section>
   <section class="lc-section lc-review-section" aria-labelledby="lc-review-heading"><div class="lc-section-heading"><div><span class="lc-section-label">PRACTISE TO REMEMBER</span><h3 id="lc-review-heading">Spaced review</h3></div><span class="lc-count-chip">${due.length} due</span></div><p class="lc-section-description">Revisit key concepts just before you forget them.</p><div class="lc-review-list">${reviewCards}</div><div class="lc-actions"><button class="lc-outline-btn lc-wide" data-action="next"><span aria-hidden="true">＋</span> Add another skill to review</button></div></section>
   <section class="lc-section lc-notes-section" aria-labelledby="lc-notes-heading"><div class="lc-section-heading"><div><span class="lc-section-label">REFLECT & GROW</span><h3 id="lc-notes-heading">My study notes</h3></div><span class="lc-notes-icon" aria-hidden="true">✎</span></div><label for="lc-notes">Notes for ${esc(path)}</label><textarea id="lc-notes" rows="5" placeholder="What did I learn today? Which concept should I practise next?">${esc(currentNote)}</textarea><span class="lc-notes-footnote">Tip: Record one practical takeaway to revisit after your next lesson.</span></section>
   <section class="lc-section lc-records" aria-labelledby="lc-records-heading"><div class="lc-section-heading"><div><span class="lc-section-label">YOUR LEARNING HISTORY</span><h3 id="lc-records-heading">Records & backup</h3></div></div><div class="lc-record-summary"><span><strong>${Object.keys(state.saved).length}</strong> bookmarked pages</span><span><strong>${Object.keys(state.review).length}</strong> skills tracked</span><span><strong>${days().length}</strong> active days</span></div><div class="lc-actions lc-secondary-actions"><button data-action="export">↓ Export</button><button data-action="import">↑ Import</button><button data-action="saved">☆ Bookmarks</button></div><input id="lc-file" type="file" accept="application/json,.json" hidden><div id="lc-msg" role="status" aria-live="polite"></div></section>
   <p class="lc-privacy" role="status" aria-live="polite"><span class="lc-privacy-icon" aria-hidden="true">⛨</span><span data-lc-sync-status data-state="${syncStatus}">${syncMessages[syncStatus]}</span></p>
  </div>`;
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
 if(!panelCss)panelCss=new Promise((resolve,reject)=>{const link=document.createElement('link');link.rel='stylesheet';link.href='/assets/styles/public-header-unified.css?v=floating-51';link.onload=resolve;link.onerror=()=>{link.remove();panelCss=null;reject(new Error('Study Pulse styles could not load'))};document.head.append(link)});
 return panelCss;
}
async function open(){if(document.body.dataset.responsivePage==='account'){launch.setAttribute('aria-busy','true');try{await ensurePanelCss()}catch{window.DALP_NOTIFICATION_POLICY?.notify('Study Pulse could not load. Please retry.','critical');return}finally{launch.removeAttribute('aria-busy')}}panel.hidden=false;backdrop.hidden=false;document.body.classList.add('lc-dialog-open');launch.setAttribute('aria-expanded','true');panel.innerHTML='<div class="lc-top"><h2 id="lc-panel-heading">Study Pulse</h2></div><p class="lc-feedback">Opening Study Pulse…</p>';const [,cloudLoaded]=await Promise.all([ensureCourseData(),window.DALP_CLOUD_WORKSPACE?.hydrate?.().catch(()=>false)]);if(panel.hidden)return;refreshFromCloud(cloudLoaded===true);panel.querySelector('.lc-close')?.focus()}
function close(){panel.hidden=true;backdrop.hidden=true;document.body.classList.remove('lc-dialog-open');launch.setAttribute('aria-expanded','false');(lastOpenTrigger?.isConnected?lastOpenTrigger:launch).focus({preventScroll:true})}
let lastOpenTrigger=null;
// The footer and coach button open one consistent in-page coaching panel.
document.addEventListener('click',e=>{const link=e.target.closest?.('[data-learning-coach-link]');if(!link)return;e.preventDefault();lastOpenTrigger=link;open();});
window.addEventListener('datalearning:open-learning-coach',()=>{lastOpenTrigger=document.activeElement;open();});
if(location.hash==='#learning-coach'){
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{lastOpenTrigger=launch;open();},{once:true});
  else {lastOpenTrigger=launch;open();}
}
launch.onclick=()=>panel.hidden?open():close();document.addEventListener('keydown',e=>{if(panel.hidden)return;if(e.key==='Escape'){e.preventDefault();close();return}if(e.key==='Tab'){const items=[...panel.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex="0"]')].filter(x=>x.getClientRects().length);if(!items.length)return;const first=items[0],last=items.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}});
panel.addEventListener('input',e=>{if(e.target.id==='lc-notes'){state.notes[path]=e.target.value;save()}});
panel.addEventListener('change',e=>{if(e.target.id==='lc-goal'){state.goal=Number(e.target.value);save();render()}if(e.target.id==='lc-file'&&e.target.files[0]){const reader=new FileReader();reader.onload=()=>{try{const obj=JSON.parse(reader.result);if(!obj||!obj.sessions||!obj.review||!obj.notes||typeof obj.sessions!=='object'||typeof obj.review!=='object'||typeof obj.notes!=='object')throw Error('Invalid progress file');state={sessions:obj.sessions,review:obj.review,notes:obj.notes,saved:obj.saved||{},goal:obj.goal||3};save();render()}catch{panel.querySelector('#lc-msg').textContent='Unable to import: invalid learning-progress JSON.'}};reader.readAsText(e.target.files[0])}});
panel.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.review){review(b.dataset.review,Number(b.dataset.grade));return}const a=b.dataset.action;if(a==='close')close();if(a==='study'){activity();render()}if(a==='bookmark'){state.saved[path]=!state.saved[path];if(!state.saved[path])delete state.saved[path];save();render()}if(a==='next'){let c=catalog().filter(x=>!state.review[x.key]);if(!c.length)c=catalog();if(c.length){const x=c[Math.floor(Math.random()*c.length)];state.review[x.key]={level:0,interval:0,next:Date.now()-1};save();render()}else panel.querySelector('#lc-msg').textContent='Open a course page to discover skills.'}if(a==='export'){const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download='data-learning-progress.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1500)}if(a==='import')panel.querySelector('#lc-file').click();if(a==='saved'){const items=Object.keys(state.saved);panel.querySelector('#lc-msg').innerHTML=items.length?items.map(x=>`<p><a href="${root}${encodeURI(x).replace(/%2F/g,'/')}">${esc(x)}</a></p>`).join(''):'No bookmarks yet.'}});
// Switching between accounts must never expose another person's notes or practice habits.
window.addEventListener('dalp:auth-ready',()=>{syncStatus='checking';updateStatus();});
window.addEventListener('dalp:cloud-hydrated',()=>refreshFromCloud(true));
window.addEventListener('online',()=>{if(syncStatus==='unsynced'&&ownerId()){const sequence=++syncSequence;syncStatus='saving';updateStatus();void syncNow(sequence)}});
// Course studio exposes skills for spaced repetition independently of the self-assessed completion flag.
if(course){document.addEventListener('click',e=>{const button=e.target.closest('[data-lc-save]');if(!button)return;const key=course+':'+button.dataset.lcSave;state.review[key]=state.review[key]||{level:0,interval:0,next:Date.now()-1};save();button.textContent='✓ Added to review';activity()});}
})();