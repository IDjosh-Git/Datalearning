/* Progressive enhancement: preserve native controls and author-provided names. */
(() => {
 'use strict';
 function init(){
   const main=document.querySelector('main');
   if(main){if(!main.id)main.id='main-content';
   // Preserve the existing private layout contract and improve public keyboard focus.
   if(!document.body.matches('[data-private-workspace="true"]') && !document.querySelector('.dalp-skip-link, .dlp-skip-link, a.skip, a.za-skip')){
     const skip=document.createElement('a');skip.className='dlp-skip-link';skip.href='#'+main.id;skip.textContent='Skip to main content';skip.addEventListener('click',()=>{if(!main.hasAttribute('tabindex'))main.tabIndex=-1;main.focus({preventScroll:true})});document.body.prepend(skip);
   }}
   // Accessible live status for connectivity without disrupting the learner's focus.
   const status=document.createElement('div');status.setAttribute('role','status');status.setAttribute('aria-live','polite');status.className='dlp-network-status';
   status.style.cssText='position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)';document.body.append(status);
   let last=navigator.onLine;
   function update(){ if(last===navigator.onLine)return;last=navigator.onLine;status.textContent=last?'Connection restored. Your progress can synchronize.':'You are offline. Your progress will synchronize when the connection returns.';if(last)window.dispatchEvent(new Event('dalp:online')); }
   window.addEventListener('online',update);window.addEventListener('offline',update);
   document.querySelectorAll('button:not([aria-label])').forEach(b=>{if(b.textContent.trim()||b.getAttribute('title'))return;const img=b.querySelector('img[alt]');if(img?.alt)b.setAttribute('aria-label',img.alt);});
   // Offline service-worker caching disabled: learning state is cloud-backed.
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
