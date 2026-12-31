/* DataLearning icon system: one consistent 24px outline family.
   Decorative icons are hidden from assistive technology; existing button/link
   labels remain the accessible names. Course/product artwork is preserved. */
(()=>{
 'use strict';
 const paths={
  'code-2':'<path d="m16 18 6-6-6-6M8 6l-6 6 6 6m6-16-4 20"/>',
  'sparkles':'<path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3ZM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z"/>',
  'target':'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  'graduation-cap':'<path d="m2 10 10-5 10 5-10 5-10-5Zm4 2v5c4 3 8 3 12 0v-5M22 10v7"/>',
  'book-open':'<path d="M12 6c-3-2-6-2-10-1v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1Zm0 0v14"/>',
  'trending-up':'<path d="m3 17 6-6 4 4 8-8M15 7h6v6"/>',
  'check':'<path d="m5 12 4 4L19 6"/>',
  'menu':'<path d="M4 6h16M4 12h16M4 18h16"/>',
  'x':'<path d="M18 6 6 18M6 6l12 12"/>',
  'layout-dashboard':'<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
  'award':'<circle cx="12" cy="8" r="5"/><path d="m8.5 12-2 9 5.5-3 5.5 3-2-9"/>',
  "house":"<path d=\"m3 10 9-7 9 7v10H3zM9 20v-7h6v7\"/>",
  "search":"<circle cx=\"10.5\" cy=\"10.5\" r=\"6.5\"/><path d=\"m16 16 5 5\"/>",
  "arrow-right":"<path d=\"M4 12h16m-6-6 6 6-6 6\"/>",
  "arrow-left":"<path d=\"M20 12H4m6-6-6 6 6 6\"/>",
  "arrow-up-right":"<path d=\"M6 18 18 6M8 6h10v10\"/>",
  "chevron-down":"<path d=\"m6 9 6 6 6-6\"/>",
  "chevron-right":"<path d=\"m9 6 6 6-6 6\"/>",
  "circle-help":"<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M9 9a3 3 0 1 1 5 2.3c-1.4.9-2 1.7-2 3m0 3h.01\"/>",
  "briefcase":"<rect x=\"3\" y=\"7\" width=\"18\" height=\"14\" rx=\"2\"/><path d=\"M8 7V4h8v3M3 13h18\"/>",
  "grid":"<rect x=\"3\" y=\"3\" width=\"7\" height=\"7\" rx=\"1\"/><rect x=\"14\" y=\"3\" width=\"7\" height=\"7\" rx=\"1\"/><rect x=\"3\" y=\"14\" width=\"7\" height=\"7\" rx=\"1\"/><rect x=\"14\" y=\"14\" width=\"7\" height=\"7\" rx=\"1\"/>",
  "compass":"<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"m16 8-3 5-5 3 3-5z\"/>",
  "chat":"<path d=\"M20 11a8 8 0 0 1-8 8c-1 0-2-.2-3-.6L4 20l1.6-4.5A8 8 0 1 1 20 11Z\"/><path d=\"M8 10h8m-8 4h5\"/>",
  "database":"<ellipse cx=\"12\" cy=\"5\" rx=\"8\" ry=\"3\"/><path d=\"M4 5v14c0 4 16 4 16 0V5M4 12c0 4 16 4 16 0\"/>",
  "chart":"<path d=\"M4 3v17h17M8 15v-4m5 4V7m5 8V4\"/>",
  "clipboard-check":"<rect x=\"5\" y=\"4\" width=\"14\" height=\"17\" rx=\"2\"/><path d=\"M9 4V2h6v2m-7 9 3 3 5-6\"/>",
  "user-round":"<circle cx=\"12\" cy=\"8\" r=\"4\"/><path d=\"M4 21a8 8 0 0 1 16 0\"/>",
  "settings":"<circle cx=\"12\" cy=\"12\" r=\"3\"/><path d=\"M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2\"/>",
  "palette":"<path d=\"M21 12a9 9 0 1 0-9 9c2 0 2-2 1-3s0-3 2-3h3c2 0 3-1 3-3Z\"/><path d=\"M7 9h.01M11 6h.01M16 8h.01M7 14h.01\"/>",
  "shield-check":"<path d=\"M12 3 3 7v5c0 5 4 8 9 10 5-2 9-5 9-10V7zM8 12l3 3 5-6\"/>",
  "log-out":"<path d=\"M10 4H4v16h6m4-12 4 4-4 4m-6-4h10\"/>",
  "ellipsis":"<circle cx=\"5\" cy=\"12\" r=\"1\"/><circle cx=\"12\" cy=\"12\" r=\"1\"/><circle cx=\"19\" cy=\"12\" r=\"1\"/>",
  "plus":"<path d=\"M12 5v14M5 12h14\"/>",
  "play":"<path d=\"m8 5 12 7-12 7z\"/>",
  "bookmark":"<path d=\"M6 3h12v18l-6-4-6 4z\"/>",
  "library":"<path d=\"M4 4h4v16H4zM11 4h4v16h-4zM18 5l3 14\"/>",
  "info":"<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 11v6m0-10h.01\"/>",
  "folder-open":"<path d=\"M3 7h7l2 2h9l-3 11H3zM3 7V4h7l2 3h7\"/>",
  "cloud":"<path d=\"M6 18a4 4 0 0 1-1-8 7 7 0 0 1 13-1 4.5 4.5 0 0 1-1 9z\"/>",
  'smartphone':'<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  'users':'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v2M16 5a3 3 0 0 1 0 6m5 9v-2a5 5 0 0 0-3-4.6"/>',
  'flame':'<path d="M12 22a7 7 0 0 0 7-7c0-4-2-6-4-8 0 3-1 4-2 4 1-4-1-7-3-9 0 4-1 5-3 8-1 2-2 3-2 5a7 7 0 0 0 7 7zm0 0a3 3 0 0 1-3-3c0-2 2-3 3-5 1 2 3 3 3 5a3 3 0 0 1-3 3"/>',
  'zap':'<path d="m13 2-9 12h7l-1 8 10-12h-7z"/>',
  'pencil':'<path d="m14 6 4 4M5 19l4-1L20 7a2.8 2.8 0 0 0-4-4L5 14z"/>',
  'clock':'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v5l3 2"/>',
  'download':'<path d="M12 3v12m-4-4 4 4 4-4M5 16v4h14v-4"/>',
  'refresh':'<path d="M20 8V4l-3 3A7 7 0 0 0 5 9m-1 7v4l3-3a7 7 0 0 0 12-2"/>',
  'table':'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M9 9v11M15 9v11"/>',
  'flask':'<path d="M9 3h6M10 3v7l-5.4 8.4A2 2 0 0 0 6.3 21h11.4a2 2 0 0 0 1.7-2.6L14 10V3M8.2 16h7.6"/>',
  'brain':'<path d="M12 6a4 4 0 1 0-7.3 2.3A4 4 0 0 0 6 16a3.5 3.5 0 0 0 6 3M12 6a4 4 0 1 1 7.3 2.3A4 4 0 0 1 18 16a3.5 3.5 0 0 1-6 3M12 6v13M8 10c2 0 3 1 4 2M16 10c-2 0-3 1-4 2"/>',
  'route':'<circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h6a4 4 0 0 0 0-8h-4a4 4 0 0 1 0-8h6"/>'
 };
 const glyphs={"⌘":"code-2","✦":"sparkles","✧":"sparkles","◉":"target","◈":"graduation-cap","↗":"arrow-up-right","→":"arrow-right","←":"arrow-left","✓":"check","?":"circle-help","◇":"briefcase","▦":"grid","◎":"compass","☰":"menu","×":"x","＋":"plus","⋯":"ellipsis"};
 const icon=(name)=>{
  if(!Object.hasOwn(paths,name))return null;
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('fill','none');
  svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.85');
  svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');
  svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');
  svg.classList.add('dl-icon');svg.innerHTML=paths[name];return svg;
 };
 // Upgrade only known decorative UI slots, never arbitrary lesson content or code.
 const decorative='.za-tool-icon,.dl-intro-icon,.dl-note-icon,.dlx-hub-icon,.dlx-tools-icon,.ps-icon,.ps-arrow,.dlp-callout-symbol,.dlp-outcome-icon,.tutor-avatar,.tutor-side-symbol,.tutor-drawer-emblem,.za-mastery-launch-symbol,.dl-lib-guide-icon,.tutor-prompt-list .prompt-chip>span:first-child,.za-cap-icon,[data-dl-icon]';
 function upgrade(root=document){
  const slots=[...(root.matches?.(decorative)?[root]:[]),...root.querySelectorAll(decorative)];
  slots.forEach(el=>{if(el.closest('pre,code,textarea,[contenteditable=true],.monaco-editor,.cm-editor,.ace_editor')||el.querySelector('svg,img'))return;
   const course=el.closest('.cap-track')?.dataset.course;
   const courseIcon=({introduction:'target',excel:'grid',sql:'database',powerbi:'chart',tableau:'chart',powerquery:'route',python:'code-2',ai:'sparkles',statistics:'chart'})[course];
   const name=el.getAttribute('data-dl-icon')||courseIcon||glyphs[el.textContent.trim()]||({'▤':'clipboard-check','◫':'grid','⌗':'code-2','∑':'chart','Σ':'chart','⇆':'route'})[el.textContent.trim()];const svg=icon(name);if(!svg)return;
   el.replaceChildren(svg);if(!el.matches('button,a,[role=button]'))el.setAttribute('aria-hidden','true');
  });
 }
 function init(){upgrade();if(!document.body||typeof MutationObserver==='undefined')return;
  const roots=new Set();let scheduled=false;
  new MutationObserver(records=>{for(const record of records)for(const node of record.addedNodes)if(node.nodeType===1&&!node.matches('svg,svg *,script,style')&&!node.closest('pre,code,textarea,.monaco-editor,.cm-editor,.ace_editor'))roots.add(node);
   if(!roots.size||scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;for(const node of roots)if(node.isConnected)upgrade(node);roots.clear()});
  }).observe(document.body,{childList:true,subtree:true});
 }
 window.DataLearningIcons=Object.freeze({create:icon,refresh:upgrade,names:Object.freeze(Object.keys(paths))});
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
