/** Shared floating interface: one notification queue, contextual tool placement. */
(()=>{
'use strict';
const pathname=location.pathname.toLowerCase().replace(/\/$/,'')||'/';
const page=pathname.split('/').pop().replace(/\.html$/,'');
const publicPage=pathname==='/'||pathname==='/courses'||pathname.startsWith('/public-pages/')||pathname.startsWith('/course-info/')||['landing','start-here','career-paths','free-lesson','catalog'].includes(page)||/^\/courses\/[a-z]+$/.test(pathname);
const blocked=['auth','admin','reviewer','connection-test','sync-test','certificate','quiz','questions','verify','career-setup'].includes(page);
const mobile=matchMedia('(max-width:767px)');
const duration={success:3000,info:4000,warning:6000,critical:0};
const titles={success:'Success',info:'Information',warning:'Attention',critical:'Action required'};
const icons={success:'check',info:'info',warning:'circle-help',critical:'shield-check'};
let host,queue=[],visible=[],recent=new Map();
function isAdminWorkspace(){return page==='admin'}
function frame(){if(!host){host=document.createElement('div');host.id='dl-toast-stack';host.setAttribute('role','group');host.setAttribute('aria-label','Notifications')}const target=document.querySelector('dialog[open]')||document.body;if(host.parentElement!==target)target.append(host);return host}
function dismiss(item){clearTimeout(item.timer);if(item.node)item.node.remove();visible=visible.filter(x=>x!==item);queue=queue.filter(x=>x!==item);recent.set(item.key,Date.now());pump()}
function schedule(item){item.paused=false;clearTimeout(item.timer);if(duration[item.kind])item.timer=setTimeout(()=>dismiss(item),item.remaining??duration[item.kind]);item.started=Date.now()}
function render(item){item.paused=false;
 const node=document.createElement('div');node.className='ds-toast';node.dataset.kind=item.kind;node.setAttribute('role',item.kind==='critical'?'alert':'status');node.setAttribute('aria-live',item.kind==='critical'?'assertive':'polite');
 const mark=document.createElement('span');mark.className='ds-toast-icon';mark.dataset.dlIcon=icons[item.kind];mark.setAttribute('aria-hidden','true');mark.textContent=({success:'✓',info:'i',warning:'!',critical:'!'})[item.kind];
 const copy=document.createElement('div');const title=document.createElement('strong');title.textContent=titles[item.kind];const message=document.createElement('span');message.textContent=item.message;copy.append(title,message);
 const close=document.createElement('button');close.type='button';close.className='ds-toast-close';close.setAttribute('aria-label','Dismiss notification');close.textContent='×';close.addEventListener('click',()=>dismiss(item));node.append(mark,copy,close);item.node=node;
 const pause=()=>{if(!duration[item.kind]||item.paused)return;item.paused=true;clearTimeout(item.timer);item.remaining=Math.max(200,(item.remaining??duration[item.kind])-(Date.now()-item.started))};
 const resume=()=>{if(!item.paused||node.matches(':hover')||node.contains(document.activeElement))return;item.paused=false;schedule(item)};
 node.addEventListener('mouseenter',pause);node.addEventListener('mouseleave',resume);node.addEventListener('focusin',pause);node.addEventListener('focusout',()=>queueMicrotask(resume));frame().append(node);window.DataLearningIcons?.refresh(node);schedule(item);
}
function pump(){
 const max=mobile.matches?1:3;
 while(visible.length>max){const item=visible.pop();clearTimeout(item.timer);item.node?.remove();queue.unshift(item)}
 while(queue.length&&visible.length<max){const item=queue.shift();visible.push(item);render(item)}
}
function notify(message,kind='info'){
 message=String(message??'').trim();if(!message)return false;if(!Object.hasOwn(duration,kind))kind='info';
 const key=kind+':'+message.toLowerCase();const now=Date.now();
 for(const [k,t] of recent)if(now-t>6000)recent.delete(k);
 if(visible.some(x=>x.key===key)||queue.some(x=>x.key===key)||recent.has(key))return false;
 const item={key,message,kind};if(kind==='critical'){queue.unshift(item);if(visible.length>=(mobile.matches?1:3)){const i=visible.findIndex(x=>x.kind!=='critical');if(i>=0){const previous=visible.splice(i,1)[0];clearTimeout(previous.timer);previous.node?.remove();queue.splice(1,0,previous)}}}else queue.push(item);
 pump();return true
}
function feedback(element,message,kind='routine'){
 if(!element)return;
 const floating=kind === 'critical'||['success','info','warning'].includes(kind)||isAdminWorkspace();
 element.classList.remove('show');element.hidden=true;
 let status=element.previousElementSibling;
 if(status?.classList.contains('dl-inline-feedback')){status.textContent='';status.hidden=true}
 if(floating){notify(message,kind==='routine'?'info':kind);return}
 if(!status||!status.classList.contains('dl-inline-feedback')){status=document.createElement('span');status.className='dl-inline-feedback';status.setAttribute('role','status');element.before(status)}
 status.hidden=false;status.textContent=message;
}
function init(){
 const body=document.body;if(!body)return;
 body.dataset.floatingContext=blocked?'none':publicPage?'public':page==='practice'?'practice':page==='tutor'?'tutor':'learning';
 if(publicPage&&(page===''||page==='landing'||page==='courses'||page==='catalog')&&!document.getElementById('dl-float-coach')){
  const link=document.createElement('a');link.id='dl-public-ai';link.className='ds-floating-button';link.href='/tutor.html';link.title='Open AI Tutor (sign-in required)';link.setAttribute('aria-label',link.title);const icon=document.createElement('span');icon.dataset.dlIcon='sparkles';icon.setAttribute('aria-hidden','true');icon.textContent='✦';link.append(icon);body.append(link);window.DataLearningIcons?.refresh(link);
 }
 let scheduled=false;
 const place=()=>{
  scheduled=false;
  const ai=document.getElementById('dl-float-coach'),pulse=document.querySelector('.lc-launch.lc-pulse-trigger'),toolbar=page==='practice'?document.querySelector('.hub-tools'):null,tools=page==='tutor'?document.getElementById('tutorStudyPulse'):null;
  if(toolbar){if(ai){const target=ai.classList.contains('is-open')?body:toolbar;if(ai.parentElement!==target)target.append(ai)}if(pulse&&pulse.parentElement!==toolbar)toolbar.append(pulse)}
  if(tools&&pulse&&pulse.parentElement!==tools)tools.append(pulse);
  body.classList.toggle('ds-has-ai',!!ai||!!document.getElementById('dl-public-ai'));
  const viewport=window.visualViewport;
  const editor=document.activeElement?.matches('textarea,input:not([readonly]),[contenteditable="true"]');
  const keyboardInset=viewport?.scale===1&&editor?innerHeight-viewport.height:0;
  body.classList.toggle('ds-keyboard-open',keyboardInset>100);
  if(keyboardInset>100)document.documentElement.style.setProperty('--ds-keyboard-inset',Math.ceil(keyboardInset)+'px');
  else document.documentElement.style.removeProperty('--ds-keyboard-inset');
  const header=document.querySelector('.academy-header,[data-academy-navigation] header,.dalp-global-header,.ac-topbar');
  const bottom=header?Math.max(0,Math.min(innerHeight,header.getBoundingClientRect().bottom)):0;
  body.style.setProperty('--ds-toast-top',Math.ceil(bottom)+'px');if(host)frame();
 };
 const refresh=()=>{if(!scheduled){scheduled=true;requestAnimationFrame(place)}};
 place();mobile.addEventListener('change',()=>{pump();refresh()});window.addEventListener('resize',refresh);window.addEventListener('scroll',refresh,{passive:true});window.visualViewport?.addEventListener('resize',refresh);
 document.addEventListener('focusin',refresh);document.addEventListener('focusout',refresh);
 window.addEventListener('datalearning:floating-change',refresh);document.addEventListener('close',refresh,true);
 // Only monitor insertions containing the two launchers, not lesson/editor mutations.
 new MutationObserver(records=>{if(records.some(r=>[...r.addedNodes].some(n=>n.nodeType===1&&(n.matches('#dl-float-coach,.lc-pulse-trigger,[data-academy-navigation]')||n.querySelector('#dl-float-coach,.lc-pulse-trigger')))))refresh()}).observe(body,{childList:true,subtree:true});
}
window.DALP_NOTIFICATION_POLICY=Object.freeze({feedback,notify,isAdminWorkspace});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
