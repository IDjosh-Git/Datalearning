/* Practice Arena stability and adaptive mobile workspace. */
(()=>{'use strict';
const root=document.getElementById('practiceDetail');if(!root)return;
const KEY='dalp-arena-ui-v2';let prefs={};try{const restored=JSON.parse(window.DALP_STORAGE.getItem(KEY)||'{}');prefs=restored&&typeof restored==='object'&&!Array.isArray(restored)?restored:{}}catch{prefs={}}
const save=()=>{try{window.DALP_STORAGE.setItem(KEY,JSON.stringify(prefs))}catch(e){console.warn('Arena UI preferences cannot be saved:',e.message)}};
let scheduled=false,lastShell=null;
function apply(){scheduled=false;try{
 const shell=root.querySelector('.ide-shell');if(!shell||shell===lastShell)return;lastShell=shell;
 const challenge=root.querySelector('h2')?.textContent||'Practice challenge';
 // Task details are already available in the single collapsible Challenge Brief
 // above the workspace. Avoid re-creating them inside the editor.
 root.querySelector('.arena-task-panel')?.remove();
 const saved=prefs.results?.[challenge];if(saved){const target=shell.querySelector('#ideConsoleMount,#arenaConsole');if(target&&(!target.textContent.trim()||target.textContent.includes('Ready.')))target.textContent=saved.text;}
 }catch(err){console.error('Arena layout enhancement:',err);}}
 const mo=new MutationObserver(()=>{if(!scheduled){scheduled=true;queueMicrotask(apply)}});mo.observe(root,{childList:true});apply();
 root.addEventListener('click',e=>{if(e.target.closest('#ideReset')){const name=root.querySelector('h2')?.textContent;if(name&&prefs.results)delete prefs.results[name];save();}});
 let editSave;root.addEventListener('input',e=>{if(e.target.matches('#practiceAnswer,#ideFormulaBar')){prefs.lastEdited=Date.now();clearTimeout(editSave);editSave=setTimeout(save,650)}});
 // Listen to feedback changes only: syntax highlight DOM updates must not trigger storage writes.
 let observedFeedback=null;
 const feedbackObserver=new MutationObserver(()=>{const message=observedFeedback?.textContent?.trim();const name=root.querySelector('h2')?.textContent;if(!message||!name)return;prefs.results={...(prefs.results||{}),[name]:{text:message.slice(0,1800),saved:Date.now()}};save();});
 function watchFeedback(){const next=root.querySelector('#practiceFeedback');if(next===observedFeedback)return;feedbackObserver.disconnect();observedFeedback=next;if(next)feedbackObserver.observe(next,{childList:true,characterData:true,subtree:true});}
 new MutationObserver(watchFeedback).observe(root,{childList:true});watchFeedback();
 window.addEventListener('error',e=>{if(!String(e.filename||'').includes('practice')&&!String(e.filename||'').includes('arena'))return;console.error('Practice Arena:',e.message)});
})();
