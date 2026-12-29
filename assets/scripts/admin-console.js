/* Administrator-only learner-detail overlay. The shared navigation is in private-navigation.js. */
(()=>{'use strict';
 if(!['overview','progress','reviews'].includes(document.body?.dataset.adminConsole))return;
 const root=document.body;let previouslyFocused=null;
 // Detail sheet works with the existing page scripts, but offers an accessible overlay.
 const dialog=document.getElementById('adminLearnerDetail'),shade=document.getElementById('adminDetailBackdrop');
 if(dialog&&shade){
  const observer=new MutationObserver(()=>{const open=!dialog.hidden;shade.hidden=!open;root.classList.toggle('ac-detail-open',open);if(open){if(!previouslyFocused)previouslyFocused=document.activeElement;dialog.focus({preventScroll:true})}else if(previouslyFocused){previouslyFocused.focus?.({preventScroll:true});previouslyFocused=null;}});
  observer.observe(dialog,{attributes:true,attributeFilter:['hidden']});
  shade.addEventListener('click',()=>{dialog.hidden=true});
  document.addEventListener('keydown',event=>{
   if(dialog.hidden)return;
   if(event.key==='Escape'){
    event.preventDefault();
    dialog.hidden=true;
    return;
   }
   if(event.key!=='Tab')return;
   const items=[...dialog.querySelectorAll('a[href],button,input,select,textarea,summary,[tabindex]')].filter(element=>{
    const closed=element.closest('details:not([open])');
    return element.tabIndex>=0&&!element.matches(':disabled')&&element.getClientRects().length>0&&
     (!closed||closed.querySelector(':scope > summary')===element);
   });
   if(!items.length){event.preventDefault();return;}
   const current=document.activeElement;
   const first=items[0],last=items.at(-1);
   if(!items.includes(current)||(event.shiftKey?current===first:current===last)){
    event.preventDefault();
    (event.shiftKey?last:first).focus();
   }
  });
 }
})();
