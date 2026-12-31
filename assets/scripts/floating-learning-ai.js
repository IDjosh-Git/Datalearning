/** DataLearning site-wide assistant: authenticated streaming AI with collapsible tools. */
(() => {
  'use strict';
  // Tutor Studio already provides its own full AI interface. Do not create a second coach.
  if (/(?:^|\/)tutor\.html$/i.test(location.pathname) || document.body?.dataset.responsivePage === 'tutor') return;
  if (/\/(?:auth|admin|reviewer|connection-test|sync-test|certificate|quiz|questions|verify|career-setup)(?:\.html)?\/?$/i.test(location.pathname)) return;
  const practice = document.body.dataset.responsivePage==='practice';
  const CHAT_URL = '/api/tutor';
  const HISTORY_URL = '/api/ai-history';
  const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 3 14.4 9.6 21 12l-6.6 2.4L12 21l-2.4-6.6L3 12l6.6-2.4L12 3z"/><path d="M19 3v4M17 5h4"/></svg>';
  const CLOSE = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6 18 18M18 6 6 18"/></svg>';
  const SEND = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m4 12 16-8-5 16-3.5-6.5L4 12zM11.5 13.5 20 4"/></svg>';
  const TOPICS = ['foundations','excel','sql','powerbi','python','statistics','ai','tableau','powerquery'];
  const TOPIC_LABELS = {foundations:'Data Analysis',excel:'Excel',sql:'SQL',powerbi:'Power BI / DAX',python:'Python',statistics:'Statistics',ai:'AI Integration',tableau:'Tableau',powerquery:'Power Query'};
  function pageContext() {
    const url = new URL(location.href), path = url.pathname.toLowerCase();
    const slug = (path.match(/\/courses\/([a-z-]+)\.html/) || [])[1] || url.searchParams.get('course') || '';
    const activeEditor=practice?document.getElementById('practiceDetail')?.dataset.activeEditor?.toLowerCase():null;
    const topic = activeEditor || ({introduction:'foundations',dax:'powerbi',powerbi:'powerbi',powerquery:'powerquery'}[slug] || slug);
    const heading = document.querySelector('main h1, .lesson-title, h1')?.textContent?.trim().slice(0,90) || '';
    const weekMatch = (heading + ' ' + url.searchParams.toString()).match(/week[=\s-]*(\d{1,2})/i);
    const challenge=practice?document.querySelector('#practiceDetail .pc-question')?.textContent?.trim():'';
    const title=challenge?document.getElementById('arenaChallengeTitle')?.textContent?.trim():heading;
    return {topic:TOPICS.includes(topic)?topic:'general', title, challenge, week:weekMatch?Number(weekMatch[1]):null};
  }
  function promptsFor(context) {
    const subject = TOPIC_LABELS[context.topic] || 'data analysis';
    const scope = context.week ? `${subject} Week ${context.week}` : subject;
    return [`Give me a hint for ${scope}`,`Explain a ${subject} concept`,`Show a worked ${subject} example`,`Check my ${subject} approach`];
  }
  let liveEnabled = false, providerName = 'AI', history = [], abort = null;
  const SIDEBAR_KEY = 'dalp-floating-ai-sidebar-open';
  let lastQuestion='',responseStyle=practice?'hint':'explain',cloudReady=false,generation=0,cloudWrites=Promise.resolve();
  const path='/tutor.html';
  const sanitize = value => String(value || '').slice(0, 10000);
  // Shared renderer is loaded before this script on every floating-coach page.
  function renderAnswer(container, input) {
    window.DALP_AI_RESPONSE.render(container, sanitize(input));
  }
  window.DALP_FLOAT_AI_FORMAT = Object.freeze({renderAnswer});
  function init() {
    if (document.getElementById('dl-float-coach')) return;
    const root = document.createElement('aside');
    root.id = 'dl-float-coach';root.className = 'dl-float-coach';root.setAttribute('aria-label','Floating learning coach');
    root.innerHTML = `
      <button class="dl-float-launcher" type="button" aria-expanded="false" aria-controls="dl-float-panel" aria-label="Open AI learning coach" title="Learning AI">${ICON}</button>
      <section id="dl-float-panel" class="dl-float-panel" aria-label="AI learning coach" role="dialog" aria-modal="false" hidden>
        <header class="dl-float-head">
          <span class="dl-float-head-icon">${ICON}</span>
          <span class="dl-float-head-copy"><strong>Learning AI</strong><small id="dl-float-mode-label">On-demand study guidance</small></span>
          <button class="dl-float-sidebar-toggle" type="button" aria-label="Open AI tools" aria-expanded="false" aria-controls="dl-float-sidebar" title="AI tools">☰</button>
          <button class="dl-float-expand" type="button" aria-label="Expand AI panel" aria-pressed="false" title="Expand panel">⛶</button>
          <button class="dl-float-new" type="button" aria-label="New Chat" title="New Chat">✎</button>
          <button class="dl-float-close" type="button" aria-label="Close learning coach">${CLOSE}</button>
        </header>
        <div class="dl-float-workspace">
          <nav class="dl-float-sidebar" id="dl-float-sidebar" aria-label="AI tools">
            <div class="dl-float-sidebar-heading"><strong>AI tools</strong><button type="button" class="dl-float-sidebar-close" aria-label="Close AI tools">×</button></div>
            <div class="dl-float-context" id="dl-float-context"></div>
            <div class="dl-float-actions" role="group" aria-label="Choose how to learn">
              <button type="button" data-style="hint">Give a hint</button><button type="button" data-style="explain" class="is-active">Explain</button><button type="button" data-style="example">Worked example</button><button type="button" data-style="check">Check my answer</button>
            </div>
            <div class="dl-float-suggestions" id="dl-float-suggestions" aria-label="Suggested study questions"></div>
            <a class="dl-float-tutor-link" href="${path}">Open Tutor Studio ↗</a>
          </nav>
          <button class="dl-float-sidebar-backdrop" type="button" aria-label="Close AI tools" hidden></button>
          <div class="dl-float-chat">
            <p class="dl-float-status" id="dl-float-status" role="status">Checking live AI availability…</p>
        <div class="dl-float-messages" id="dl-float-messages" role="log" aria-label="Coach conversation" aria-live="polite"></div>
        <div class="dl-float-request-actions"><button class="dl-float-stop" type="button" hidden>Stop generating</button><button class="dl-float-retry" type="button" hidden>Retry last question</button> <a class="dl-float-offline" href="${path}?mode=offline" hidden>Use offline guide</a></div>
        <form class="dl-float-composer" id="dl-float-form">
          <label class="dl-float-sr" for="dl-float-question">Ask a learning question</label>
          <textarea id="dl-float-question" rows="2" maxlength="2000" placeholder="Ask about Excel, SQL, Power BI…" required></textarea>
          <button type="submit" class="dl-float-send" aria-label="Send question">${SEND}</button>
        </form>
        <footer class="dl-float-footer"><span>Do not share passwords or sensitive data.</span></footer>
          </div>
        </div>
      </section>`;
    const toolbar=document.body.dataset.responsivePage==='practice'?document.querySelector('.hub-tools'):null;
    (toolbar||document.body).append(root);
    const launcher = root.querySelector('.dl-float-launcher'), panel = root.querySelector('.dl-float-panel'), close = root.querySelector('.dl-float-close');
    const log = root.querySelector('#dl-float-messages'), status = root.querySelector('#dl-float-status');
    const textarea = root.querySelector('#dl-float-question'), form = root.querySelector('#dl-float-form');
    const send = root.querySelector('.dl-float-send');
    const suggestions = root.querySelector('#dl-float-suggestions'), label = root.querySelector('#dl-float-mode-label');
    const note = (msg) => {status.textContent = msg;};
    const stop = root.querySelector('.dl-float-stop'), retry = root.querySelector('.dl-float-retry');
    const contextLabel = root.querySelector('#dl-float-context');
    const offline=root.querySelector('.dl-float-offline');
    let failedUser=null,availability=null,lastStatusAt=0;
    const sidebarToggle=root.querySelector('.dl-float-sidebar-toggle');
    const sidebarClose=root.querySelector('.dl-float-sidebar-close');
    const sidebarBackdrop=root.querySelector('.dl-float-sidebar-backdrop');
    const jumpLatest=document.createElement('button');
    jumpLatest.type='button';jumpLatest.className='dl-float-jump-latest';jumpLatest.textContent='↓ Latest messages';
    jumpLatest.hidden=true;jumpLatest.setAttribute('aria-label','Jump to latest messages');
    log.insertAdjacentElement('afterend',jumpLatest);
    const nearBottom=()=>log.scrollHeight-log.scrollTop-log.clientHeight<110;
    let followLatest=true, scrollFrame=0;
    function followMessages(force=false){
      if(!force&&!followLatest)return;
      if(scrollFrame)return;
      scrollFrame=requestAnimationFrame(()=>{scrollFrame=0;log.scrollTop=log.scrollHeight;jumpLatest.hidden=true;});
    }
    log.addEventListener('scroll',()=>{followLatest=nearBottom();jumpLatest.hidden=followLatest;},{passive:true});
    jumpLatest.addEventListener('click',()=>{followLatest=true;followMessages(true);});
    try{if(document.cookie.split('; ').includes(SIDEBAR_KEY+'=true')&&matchMedia('(min-width: 801px)').matches){root.classList.add('is-sidebar-open');sidebarToggle.setAttribute('aria-expanded','true');}}catch{}
    function setSidebar(open){root.classList.toggle('is-sidebar-open',open);sidebarToggle.setAttribute('aria-expanded',String(open));sidebarBackdrop.hidden=!open;try{document.cookie=SIDEBAR_KEY+'='+String(open)+'; Path=/; SameSite=Lax; Secure'}catch{}}
    sidebarToggle.addEventListener('click',()=>setSidebar(!root.classList.contains('is-sidebar-open')));
    sidebarClose.addEventListener('click',()=>setSidebar(false));
    sidebarBackdrop.addEventListener('click',()=>setSidebar(false));
    const styleButtons = [...root.querySelectorAll('[data-style]')];
    function selectStyle(value){
      responseStyle=value;
      styleButtons.forEach(button=>{
        const active=button.dataset.style===value;
        button.classList.toggle('is-active',active);button.setAttribute('aria-pressed',String(active));
      });
    }
    styleButtons.forEach(button=>button.addEventListener('click',()=>{selectStyle(button.dataset.style);setSidebar(false)}));
    selectStyle(responseStyle);
    root.querySelector('.dl-float-expand').addEventListener('click',event=>{
      const expanded=root.classList.toggle('is-expanded');event.currentTarget.setAttribute('aria-pressed',String(expanded));
      event.currentTarget.setAttribute('aria-label',expanded?'Restore panel size':'Expand AI panel');
    });
    function writeHistory(method,messages){
      if(!cloudReady)return;
      cloudWrites=cloudWrites.then(async()=>{
        const response=await fetch(HISTORY_URL,{method,credentials:'same-origin',headers:{'Content-Type':'application/json'},
          ...(messages?{body:JSON.stringify({messages})}:{})});
        if(!response.ok)throw new Error('History unavailable');
      }).catch(()=>note(method==='DELETE'?'Could not clear saved history.':'History could not be saved; check your connection.'));
    }
    async function restoreHistory(){
      const revision=generation;
      try{
        await Promise.resolve(window.DALP_AUTH_RESTORE).catch(()=>{});
        const response=await fetch(HISTORY_URL,{credentials:'same-origin',cache:'no-store'});
        if(!response.ok){cloudReady=false;return}
        const data=await response.json();cloudReady=true;
        if(revision===generation&&Array.isArray(data.messages)&&!history.length&&!failedUser){
          history=data.messages.filter(m=>['user','assistant'].includes(m.role)&&typeof m.content==='string').slice(-40);
          if(history.length){log.replaceChildren();history.forEach(m=>bubble(m.content,m.role,m.role==='assistant'?'Previous AI answer':undefined));note('Your saved conversation was restored from your account.');}
        }
      }catch{cloudReady=false}
    }
    root.querySelector('.dl-float-new').addEventListener('click',()=>{
      followLatest=true;jumpLatest.hidden=true;abort?.abort();generation++;history=[];lastQuestion='';failedUser=null;
      textarea.value='';log.replaceChildren();retry.hidden=true;offline.hidden=true;note('New chat started.');
      writeHistory('DELETE');textarea.focus();
    });
    stop.addEventListener('click',()=>abort?.abort());
    retry.addEventListener('click',()=>{if(lastQuestion&&!send.disabled){textarea.value=lastQuestion;form.requestSubmit()}});
    function bubble(text, who, heading) {
      const el = document.createElement('div');el.className = 'dl-float-bubble ' + (who === 'user' ? 'is-user' : 'is-guide');
      if (heading) {const name = document.createElement('strong');name.textContent = heading;el.append(name);}
      if(who==='user') {const body=document.createElement('p');body.textContent=sanitize(text);el.append(body)}
      else {const body=document.createElement('div');body.className='dl-float-answer';renderAnswer(body,text);el.append(body)}
      log.append(el);
      if(who!=='user' && heading!=='Generating') {
        const copy=document.createElement('button');copy.type='button';copy.className='dl-float-copy';copy.textContent='Copy answer';
        copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(sanitize(text));copy.textContent='Copied';}catch{copy.textContent='Copy unavailable';}});
        el.append(copy);
      }
      followMessages();return el;
    }
    function inspect(force=false){
      if(availability)return availability;
      if(!force&&liveEnabled&&Date.now()-lastStatusAt<60000)return;
      availability=fetch(CHAT_URL,{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(6000)})
        .then(r=>r.ok?r.json():null).catch(()=>null).then(data=>{
          liveEnabled=data?.aiEnabled===true;lastStatusAt=Date.now();
          providerName=data?.provider==='groq'?'Groq':data?.provider==='openai'?'OpenAI':'AI';
          label.textContent=liveEnabled?`Live AI · ${providerName}`:'Study guide';
          if(!abort&&!failedUser)note(liveEnabled?'Ready to help with your lesson.':'Live AI could not be confirmed. Try your question or open the offline guide.');
          if(!liveEnabled&&!abort)offline.hidden=false;
        }).finally(()=>{availability=null});
      return availability;
    }
    function refreshContext(){
      const context=pageContext(),subject=TOPIC_LABELS[context.topic]||'data analysis';
      contextLabel.textContent=context.challenge?`${subject} · ${context.title}`:context.topic==='general'?'General study help':`${subject}${context.week?' · Week '+context.week:''}`;
      const params=new URLSearchParams({topic:context.topic});
      const offlineParams=new URLSearchParams({topic:context.topic,mode:'offline'});
      offline.href=path+'?'+offlineParams;
      if(context.challenge){
        params.set('mode','hint');
        params.set('q',`Give me a hint for ${context.title}: ${context.challenge}`.slice(0,2000));
      }
      root.querySelector('.dl-float-tutor-link').href=path+'?'+params;
      suggestions.replaceChildren();
      const modes=['hint','explain','example','check'];
      promptsFor(context).forEach((prompt,index)=>{
        const button=document.createElement('button');button.type='button';button.textContent=prompt;
        button.addEventListener('click',()=>{
          if(send.disabled)return;
          selectStyle(modes[index]);
          if(responseStyle==='check'){note('Add your approach before sending.');setSidebar(false);textarea.focus();return}
          textarea.value=prompt;
          form.requestSubmit();
        });
        suggestions.append(button);
      });
      return context;
    }
    function open(){
      panel.hidden=false;launcher.setAttribute('aria-expanded','true');root.classList.add('is-open');
      window.dispatchEvent(new Event('datalearning:floating-change'));
      const context=refreshContext();
      followLatest=true;followMessages(true);
      if(!log.children.length)bubble(`Ask me about ${TOPIC_LABELS[context.topic]||'your current lesson'}.`,'assistant','Welcome');
      textarea.focus({preventScroll:true});
      if(!cloudReady)void restoreHistory();
      void inspect();
    }
    function hide(){
      abort?.abort();panel.hidden=true;root.classList.remove('is-open');
      window.dispatchEvent(new Event('datalearning:floating-change'));
      launcher.setAttribute('aria-expanded','false');launcher.focus({preventScroll:true});
    }
    window.addEventListener('online',()=>{if(!panel.hidden)void inspect(true)});
    launcher.addEventListener('click',()=>panel.hidden?open():hide());close.addEventListener('click',hide);
    document.addEventListener('keydown',event => {if (!panel.hidden && event.key === 'Escape'){event.preventDefault();hide();}});
    form.addEventListener('submit',async event=>{
      event.preventDefault();
      const question=textarea.value.trim();
      if(!question||send.disabled)return;
      const context=refreshContext(),revision=generation,controller=new AbortController();
      const studyContext=context.challenge?`Practice Arena challenge: ${context.title}. ${context.challenge}`:
        [context.title,context.week?`Week ${context.week}`:''].filter(Boolean).join(' · ');
      abort=controller;retry.hidden=true;offline.hidden=true;stop.hidden=false;send.disabled=true;textarea.disabled=true;
      if(question!==lastQuestion||!failedUser?.isConnected)failedUser=bubble(question,'user');
      lastQuestion=question;
      const pending=bubble('Connecting to live AI…','assistant','Generating');
      const body=pending.querySelector('.dl-float-answer');body.classList.add('dl-ai-streaming');
      try{
        const {answer,provider}=await window.DALP_AI_RESPONSE.requestStream(
          {question,topic:context.topic,mode:responseStyle,context:studyContext.slice(0,1000),history},controller.signal,
          text=>{body.textContent=text;followMessages()});
        controller.signal.throwIfAborted();
        if(revision!==generation)return;
        pending.remove();
        bubble(answer,'assistant',provider==='guide'?'DataLearning guide':`${provider==='groq'?'Groq':provider==='openai'?'OpenAI':providerName} · AI response`);
        history=[...history,{role:'user',content:question.slice(0,5000)},{role:'assistant',content:answer.slice(0,5000)}].slice(-40);
        writeHistory('PUT',history);
        textarea.value='';lastQuestion='';failedUser=null;
        note(provider==='guide'?'Answered from the verified app guide.':'Ready for your next question.');
      }catch(error){
        if(revision!==generation)return;
        note(controller.signal.aborted?'Response stopped. Your draft is still available.':
          (error.message||'The AI service did not respond.')+' Your draft is still available.');
        retry.hidden=false;offline.hidden=false;liveEnabled=false;lastStatusAt=0;
      }finally{
        pending.remove();
        if(abort===controller)abort=null;
        stop.hidden=true;send.disabled=false;textarea.disabled=false;
        if(!panel.hidden&&revision===generation)textarea.focus({preventScroll:true});
      }
    });

  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
