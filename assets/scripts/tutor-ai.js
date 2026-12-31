/* Tutor Studio v87: optional authenticated server-side AI; original offline tutor remains intact. */
(()=>{'use strict';
 const $=id=>document.getElementById(id);
 const form=$('chatForm'),input=$('chatQuestion'),log=$('chatMessages');if(!form||!input||!log)return;
 const live=$('tutorModeAi'),offline=$('tutorModeOffline'),help=$('tutorModeHelp'),topic=$('tutorTopic');
 const status=$('aiStatus'),note=$('chatNote'),followups=$('tutorFollowups'),send=$('sendQuestion'),cancel=$('cancelTutor');
 const privacy=$('tutorPrivacy');
 let failure=null;
 const responseApi=window.DALP_AI_RESPONSE;

 let enabled=false,mode='offline',provider='AI',model='',history=[],controller=null,lastPrompt='';
 const MAX_HISTORY=6;let cloudReady=false,cloudWrites=Promise.resolve(),historyRevision=0,preferOffline=false,hintMode=false;
 async function restoreCloud(){
  const revision=historyRevision;
  try{
   await Promise.resolve(window.DALP_AUTH_RESTORE).catch(()=>{});
   const r=await fetch('/api/ai-history',{credentials:'same-origin',cache:'no-store'});
   if(!r.ok)return;
   const data=await r.json();cloudReady=true;
   if(revision!==historyRevision||history.length||!Array.isArray(data.messages))return;
   history=data.messages.filter(m=>['user','assistant'].includes(m.role)&&typeof m.content==='string').slice(-40);
   for(const m of history)addBubble(m.content,m.role,m.role==='assistant'?'Saved AI response':'');
   followups.hidden=mode!=='live'||!history.length;
  }catch{cloudReady=false}
 }
 function writeCloud(method,messages){
  if(!cloudReady)return;
  cloudWrites=cloudWrites.then(async()=>{
   const response=await fetch('/api/ai-history',{method,credentials:'same-origin',headers:{'Content-Type':'application/json'},
     ...(messages?{body:JSON.stringify({messages})}:{})});
   if(!response.ok)throw Error('History unavailable');
  }).catch(()=>statusText(method==='DELETE'?'Could not clear AI history':'Could not save AI history'));
 }
 function statusText(message){status.textContent=message}
 function updateMode(){
  live.setAttribute('aria-pressed',String(mode==='live'));offline.setAttribute('aria-pressed',String(mode==='offline'));
  live.disabled=!enabled;
  help.textContent=mode==='live'?`${provider} · ${model} · account sign-in required. Usage limits apply.`:enabled?`Offline knowledge guide. Switch to ${provider} for live questions.`:'Live AI is not set up. The built-in knowledge guide remains available.';
  statusText(mode==='live'?(hintMode?'Live AI · Hint mode':`Live AI · ${provider}`):'Offline guide · ready');
  note.textContent=mode==='live'?'Enter to send · Shift+Enter for a new line. Conversations sync privately to your account; responses stream as they arrive.':'Enter to send · Shift+Enter for a new line. Offline knowledge progress syncs to Supabase when signed in.';
  if(privacy)privacy.firstChild.textContent=mode==='live'?`Live AI sends your question and up to ${MAX_HISTORY} recent messages to ${provider}. Provider retention and processing policies apply. `:'Offline guide answers do not send your question to an AI provider. ';
  const policy=$('tutorProviderPrivacy');if(policy){policy.hidden=mode!=='live';policy.href=provider==='OpenAI'?'https://developers.openai.com/api/docs/guides/your-data':'https://console.groq.com/docs/your-data';}
  followups.hidden=mode!=='live'||!history.some(x=>x.role==='assistant');
 }
 async function inspect(){
  try{const r=await fetch('/api/tutor',{credentials:'same-origin',cache:'no-store'});if(!r.ok)throw Error('status');const info=await r.json();
   enabled=info.aiEnabled===true;provider=info.provider==='groq'?'GroqCloud':info.provider==='openai'?'OpenAI':'AI';model=info.model||'';
   if(!preferOffline)mode=enabled?'live':'offline';
   if(!enabled)help.textContent=`Live AI not configured. Offline learning works now; the administrator can enable ${provider}.`;
  }catch{enabled=false;mode='offline';help.textContent='Could not check AI availability. Offline guide is available; check your connection to use live AI.'}
  updateMode();
 }
 function newMode(value){
  if(value==='live'&&!enabled){void inspect();return;}
  if(controller)controller.abort();
  preferOffline=value==='offline';mode=value;followups.hidden=true;
  // Avoid accidentally forwarding a prior offline exercise as live AI conversation context.
  updateMode();
 }
 live.addEventListener('click',()=>newMode('live'));offline.addEventListener('click',()=>newMode('offline'));
 // Live Tutor and the floating coach share one safe DOM-based Markdown renderer.
 function richAnswer(text){
  const body=document.createElement('div');body.className='tutor-answer';
  return window.DALP_AI_RESPONSE.render(body,String(text||''));
 }
 function addBubble(content,role='assistant',title='AI tutor'){
  const box=document.createElement('div');box.className='bubble tutor-ai-message'+(role==='user'?' user':'');
  if(role!=='user'){const b=document.createElement('b');b.textContent=title;box.append(b)}
  box.append(role==='assistant'?richAnswer(content):document.createTextNode(content));log.append(box);
  log.scrollTop=log.scrollHeight;return box;
 }
 function setBusy(flag){send.disabled=flag;cancel.disabled=!flag;input.setAttribute('aria-busy',String(flag));if(flag){send.textContent='Thinking…';statusText(`Asking ${provider}…`)}else{send.textContent='Send ↗';updateMode()}}
 async function sendAI(question){
  if(!enabled||controller)return;
  const original=question.trim();if(!original)return;
  lastPrompt=original;failure?.remove();failure=null;
  controller=new AbortController();const signal=controller.signal;
  setBusy(true);
  const waiting=addBubble('Working through your question…','assistant','AI tutor · generating');waiting.classList.add('tutor-loading');
  try{
   const answerNode=waiting.querySelector('.tutor-answer');answerNode.classList.add('dl-ai-streaming');
   const {answer,provider:answerProvider}=await responseApi.requestStream(
    {question:original,topic:topic.value,mode:hintMode?'hint':'explain',history},signal,text=>{
     const following=log.scrollHeight-log.scrollTop-log.clientHeight<110;
     answerNode.textContent=text;
     if(following)log.scrollTop=log.scrollHeight;
    });
   signal.throwIfAborted();
   waiting.remove();addBubble(original,'user');addBubble(answer,'assistant',answerProvider==='guide'?'DataLearning guide':`${provider} · AI explanation`);
   history=[...history,{role:'user',content:original.slice(0,5000)},{role:'assistant',content:answer.slice(0,5000)}].slice(-40);
   writeCloud('PUT',history);
   if(input.value.trim()===original)input.value='';
   lastPrompt='';
   followups.hidden=false;
  }catch(e){
   waiting.remove();if(signal.aborted)return;
   const box=document.createElement('div');box.className='tutor-ai-error';box.setAttribute('role','alert');
   const message=document.createElement('p');message.textContent=(e?.message||'The AI service is unavailable.')+' Your draft is still available.';
   const retry=document.createElement('button');retry.type='button';retry.textContent='Retry question';retry.addEventListener('click',()=>sendAI(lastPrompt||original));
   const useGuide=document.createElement('button');useGuide.type='button';useGuide.textContent='Use offline guide';
   useGuide.addEventListener('click',()=>{newMode('offline');box.remove();input.focus()});
   box.append(message,retry,useGuide);failure=box;log.append(box);log.scrollTop=log.scrollHeight;
  }finally{
   controller=null;setBusy(false);
   if(signal.aborted)statusText('Generation stopped. Your draft is still available.');
   input.focus();
  }
 }
 form.addEventListener('submit',e=>{if(mode!=='live')return;e.preventDefault();e.stopImmediatePropagation();const question=input.value.trim();if(!question){input.focus();return}void sendAI(question)},true);
 cancel.addEventListener('click',()=>{if(controller){controller.abort();statusText('Request cancelled.');}},true);
 function afterNativeClear(){if(log.querySelectorAll('.bubble').length>1)return;historyRevision++;history=[];lastPrompt='';failure=null;controller?.abort();followups.hidden=true;writeCloud('DELETE');}
 $('clearChat').addEventListener('click',afterNativeClear);
 $('topReset').addEventListener('click',afterNativeClear);
 followups.querySelectorAll('[data-followup]').forEach(b=>b.addEventListener('click',()=>{if(mode!=='live'||controller)return;const q=b.dataset.followup;input.value=q;void sendAI(q)}));
 // The original offline tutor wired the original prompt chip nodes. Replace them with equivalent
 // accessible chips to send through whichever real mode is currently selected.
 document.querySelectorAll('.prompt-chip').forEach(old=>{const fresh=old.cloneNode(true);old.replaceWith(fresh);fresh.addEventListener('click',()=>{if(controller)return;input.value=fresh.dataset.prompt||'';form.requestSubmit()})});
 // On small screens the live/offline choice and topic belong above the chat,
 // not below a long resource rail. Move the same controls; never duplicate state.
 const sidebar=document.querySelector('.tutor-sidebar');
 const movable=['.tutor-mode-block','.tutor-topic-label','#tutorTopic','.tutor-topic-help','.tutor-prompt-heading','.tutor-prompt-list']
  .map(q=>sidebar?.querySelector(q)).filter(Boolean);
 const homes=movable.map(el=>{const mark=document.createComment('tutor-home');el.before(mark);return mark});
 const quick=document.createElement('section');quick.className='tutor-quickstart';quick.setAttribute('aria-label','Tutor setup and example questions');
 const examples=document.createElement('details');examples.className='tutor-mobile-examples';
 const summary=document.createElement('summary');summary.textContent='Browse example questions';examples.append(summary);
 quick.append(examples);sidebar?.querySelector('.tutor-suggestions')?.before(quick);
 const mobile=window.matchMedia('(max-width: 900px)');
 function arrange(){
  if(mobile.matches){
   for(let i=0;i<movable.length;i++){
    const el=movable[i];if(i>=4)examples.append(el);else quick.insertBefore(el,examples);
   }
  }else{
   for(let i=0;i<movable.length;i++)homes[i].after(movable[i]);
  }
 }
 if(mobile.addEventListener)mobile.addEventListener('change',arrange);else mobile.addListener?.(arrange);
 arrange();
 // Live AI history is stored only in account-owned Supabase rows, never browser storage.
 const qp=new URLSearchParams(location.search);if(qp.get('topic')&&[...topic.options].some(o=>o.value===qp.get('topic')))topic.value=qp.get('topic');
 hintMode=qp.get('mode')==='hint';
 preferOffline=qp.get('mode')==='offline';
 if(hintMode&&qp.get('q'))input.value=qp.get('q').slice(0,2000);
 window.addEventListener('online',()=>{if(!enabled)void inspect()});
 topic.addEventListener('change',()=>{followups.hidden=true;statusText(`Context changed to ${topic.options[topic.selectedIndex].text}`)});
 void inspect();void restoreCloud();
})();
