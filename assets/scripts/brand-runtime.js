/* DataLearning published design system. A single resolver owns light, dark and system palettes. */
(()=>{'use strict';
 const fallback={name:'DataLearning',primary:'#123B4A',secondary:'#183047',accent:'#B66B42',background:'#F8FAFC',logo:null,version:0,settings:{"mode":"light","font":"dm","heading":"jakarta","scale":"standard","density":"comfortable","width":"standard","radius":"soft","navigation":"solid","iconStroke":"regular","iconSize":"standard","iconShape":"rounded","iconTone":"adaptive","iconIntensity":"subtle","bodyWeight":"regular","headingWeight":"bold","lineHeight":"standard","buttonHeight":"standard","elevation":"subtle","motion":"subtle","tableDensity":"standard","dialogRadius":"soft","focusRing":"standard"}};
 const options={"mode":["light","dark","system"],"font":["dm","jakarta","inter","manrope","outfit","sora","space","source","work","lora","system"],"heading":["jakarta","dm","inter","manrope","outfit","sora","space","source","work","lora","system"],"scale":["small","standard","large"],"density":["compact","comfortable","spacious"],"width":["narrow","standard","wide"],"radius":["square","soft","rounded"],"navigation":["solid","gradient"],"iconStroke":["thin","regular","bold"],"iconSize":["compact","standard","large"],"iconShape":["none","rounded","circle"],"iconTone":["adaptive","primary","secondary","accent"],"iconIntensity":["subtle","medium","strong"],"bodyWeight":["regular","medium","semibold"],"headingWeight":["medium","semibold","bold"],"lineHeight":["compact","standard","relaxed"],"buttonHeight":["compact","standard","large"],"elevation":["none","subtle","medium"],"motion":["none","subtle","standard"],"tableDensity":["compact","standard","comfortable"],"dialogRadius":["square","soft","rounded"],"focusRing":["standard","strong"]};
 const normalize=input=>Object.fromEntries(Object.entries(options).map(([key,allowed])=>[key,allowed.includes(input?.[key])?input[key]:fallback.settings[key]]));
 const root=document.documentElement,media=window.matchMedia?.('(prefers-color-scheme: dark)');
 root.dataset.brandPending='';
 let current=null,originalTitle,pending,lastMode=null,publishedBrandConfirmed=false;
 const logoFor=b=>b?.logo||logoData(b||fallback);
 const validHex=x=>typeof x==='string'&&/^#[0-9a-fA-F]{6}$/.test(x);
 const luminance=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4).reduce((s,c,i)=>s+c*[.2126,.7152,.0722][i],0);
 const contrast=(a,b)=>{const x=luminance(a),y=luminance(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
 const bestReadable=(bg,preferred)=>[preferred,'#0B0909','#FFFFFF'].sort((a,b)=>contrast(b,bg)-contrast(a,bg))[0];
 function logoData(b){
  const bg=validHex(b.background)?b.background:fallback.background,ink=validHex(b.secondary)&&contrast(b.secondary,bg)>=4.5?b.secondary:bestReadable(bg,'#FFFFFF');
  const accent=validHex(b.accent)&&contrast(b.accent,bg)>=3?b.accent:ink;
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" rx="22" fill="'+bg+'"/><path d="M17 37c11-4 21-1 31 7v31c-10-8-20-11-31-7V37Zm62 0c-11-4-21-1-31 7v31c10-8 20-11 31-7V37Z" fill="none" stroke="'+ink+'" stroke-width="5" stroke-linejoin="round"/><path d="M31 33v-6m12 7V19m12 17V12" fill="none" stroke="'+accent+'" stroke-width="6" stroke-linecap="round"/><path d="m30 49 8 4m-8 5 8 4m20-9 8-4m-8 13 8-4" stroke="'+accent+'" stroke-width="3.5" stroke-linecap="round"/></svg>';
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
 }
 const blendHex=(foreground,background,amount)=>{const f=[1,3,5].map(i=>parseInt(foreground.slice(i,i+2),16)),b=[1,3,5].map(i=>parseInt(background.slice(i,i+2),16));return'#'+f.map((c,i)=>Math.round(c*amount+b[i]*(1-amount)).toString(16).padStart(2,'0')).join('').toUpperCase()};
 const readableMuted=(background,foreground)=>{let low=0,high=.82,best=foreground;for(let i=0;i<20;i++){const mid=(low+high)/2,candidate=blendHex(foreground,background,mid);if(contrast(candidate,background)>=4.5){best=candidate;low=mid}else high=mid}return best};
 const fonts={"dm":"\"DM Sans\", system-ui, sans-serif","jakarta":"\"Plus Jakarta Sans\", system-ui, sans-serif","inter":"\"Inter Variable\", system-ui, sans-serif","manrope":"\"Manrope Variable\", system-ui, sans-serif","outfit":"\"Outfit Variable\", system-ui, sans-serif","sora":"\"Sora Variable\", system-ui, sans-serif","space":"\"Space Grotesk Variable\", system-ui, sans-serif","source":"\"Source Sans 3 Variable\", system-ui, sans-serif","work":"\"Work Sans Variable\", system-ui, sans-serif","lora":"\"Lora Variable\", Georgia, serif","system":"system-ui, sans-serif"};
 function resolve(input,systemDark=Boolean(media?.matches)){
  const b={...fallback,...input,settings:normalize(input?.settings)};
  for(const key of ['primary','secondary','accent','background'])if(!validHex(b[key]))b[key]=fallback[key];
  for(const key of ['primary','secondary'])if(contrast(b[key],'#FFFFFF')<4.5)b[key]=fallback[key];
  const s=b.settings,dark=s.mode==='dark'||s.mode==='system'&&systemDark;
  const canvas=dark?blendHex(b.secondary,'#0B0909',.25):b.background;
  const surface=dark?blendHex(b.secondary,'#0B0909',.48):blendHex('#FFFFFF',canvas,.94);
  const pageText=bestReadable(canvas,dark?'#FFFFFF':b.secondary),surfaceText=bestReadable(surface,pageText),muted=readableMuted(canvas,pageText),surfaceMuted=readableMuted(surface,surfaceText);
  const line=blendHex(pageText,canvas,dark?.27:.16),navActive=dark?blendHex('#FFFFFF',b.secondary,.22):blendHex('#FFFFFF',b.secondary,.94),navText=bestReadable(b.secondary,'#FFFFFF'),navActiveText=bestReadable(navActive,navText);
  const actionCandidate=dark?blendHex(b.primary,'#FFFFFF',.82):b.primary;const action=contrast(actionCandidate,'#FFFFFF')>=4.5?actionCandidate:b.primary,actionText='#FFFFFF';
  const linkCandidates=[b.accent,dark?blendHex('#FFFFFF',b.accent,.70):b.primary,pageText];const link=linkCandidates.find(c=>contrast(c,canvas)>=4.5&&contrast(c,surface)>=4.5)||pageText;
  const danger=dark?blendHex('#FFFFFF','#B42318',.66):'#B42318';
  const success=dark?blendHex('#FFFFFF',b.primary,.72):b.primary;
  const iconSurface=blendHex(b.primary,surface,({subtle:.08,medium:.16,strong:.26})[s.iconIntensity]);
  const preferredIcon=({adaptive:surfaceText,primary:b.primary,secondary:b.secondary,accent:b.accent})[s.iconTone];
  const iconInk=contrast(preferredIcon,iconSurface)>=4.5?preferredIcon:bestReadable(iconSurface,surfaceText);
  const heroMuted=readableMuted(b.secondary,navText);
  const heroAccent=contrast(b.accent,b.secondary)>=4.5&&contrast(b.accent,b.primary)>=4.5?b.accent:navText;
  const navSelected=blendHex(navText,b.secondary,.12);
  const navSelectedText=bestReadable(navSelected,navText);
  const navFocus=bestReadable(b.secondary,navText);
  const navGradient='linear-gradient(145deg,'+b.secondary+','+b.primary+')',topGradient='linear-gradient(105deg,'+b.secondary+','+b.primary+')';
  return {b,dark,values:{
   '--dl-text':pageText,'--dl-muted':muted,'--dl-surface':surface,'--dl-surface-text':surfaceText,'--dl-surface-muted':surfaceMuted,'--dl-border':line,'--dl-outline':line,'--dl-soft':blendHex(b.primary,canvas,dark?.2:.09),'--dl-danger':danger,'--dl-success':success,'--dl-link':link,
   '--dl-brand-primary':b.primary,'--dl-brand-secondary':b.secondary,'--dl-brand-accent':b.accent,'--dl-brand-background':canvas,'--dl-logo-background':b.background,'--dl-paper':canvas,'--dl-ink':pageText,'--dl-accent':b.accent,'--dl-accent-dark':action,'--dl-focus':link,
   '--dl-hero-bg':b.secondary,'--dl-hero-text':navText,'--dl-hero-muted':heroMuted,'--dl-hero-accent':heroAccent,'--dl-nav-selected-bg':navSelected,'--dl-nav-selected-text':navSelectedText,'--dl-nav-focus':navFocus,
   '--dl-nav-bg':b.secondary,'--dl-nav-background':s.navigation==='gradient'?navGradient:b.secondary,'--dl-nav-text':navText,'--dl-nav-active-bg':navActive,'--dl-nav-active-text':navActiveText,'--dl-nav-border':blendHex('#FFFFFF',b.secondary,.25),
   '--dl-action-bg':action,'--dl-action-text':actionText,'--dl-card-bg':surface,'--dl-card-text':surfaceText,'--dl-card-border':line,'--dl-focus-ring':link,
   '--dl-radius-card':({square:'6px',soft:'16px',rounded:'24px'})[s.radius],'--dl-radius-control':({square:'4px',soft:'10px',rounded:'18px'})[s.radius],'--dl-space-unit':({compact:'6px',comfortable:'8px',spacious:'12px'})[s.density],
   '--dl-icon-size':({compact:'18px',standard:'20px',large:'24px'})[s.iconSize],'--dl-icon-stroke':({thin:'1.5',regular:'1.8',bold:'2.3'})[s.iconStroke],'--dl-icon-radius':({none:'0px',rounded:'12px',circle:'50%'})[s.iconShape],'--dl-icon-bg':s.iconShape==='none'?surface:iconSurface,'--dl-icon-ink':s.iconShape==='none'?(contrast(preferredIcon,surface)>=4.5?preferredIcon:surfaceText):iconInk,
   '--dl-font-weight':({regular:'400',medium:'500',semibold:'600'})[s.bodyWeight],'--dl-heading-weight':({medium:'500',semibold:'600',bold:'700'})[s.headingWeight],'--dl-line-height':({compact:'1.45',standard:'1.6',relaxed:'1.8'})[s.lineHeight],'--dl-control-height':({compact:'40px',standard:'44px',large:'48px'})[s.buttonHeight],'--dl-card-shadow':({none:'none',subtle:'0 3px 12px color-mix(in srgb, '+b.secondary+' 7%, transparent)',medium:'0 8px 24px color-mix(in srgb, '+b.secondary+' 13%, transparent)'})[s.elevation],'--dl-motion-time':({none:'0ms',subtle:'140ms',standard:'220ms'})[s.motion],
   '--dl-table-padding':({compact:'6px 8px',standard:'10px 12px',comfortable:'14px 16px'})[s.tableDensity],'--dl-dialog-radius':({square:'6px',soft:'16px',rounded:'24px'})[s.dialogRadius],'--dl-focus-width':s.focusRing==='strong'?'3px':'2px',
   '--dl-font-body':fonts[s.font],'--dl-font-heading':fonts[s.heading],'--dl-font-scale':({small:'.94',standard:'1',large:'1.08'})[s.scale],'--dl-layout-width':({narrow:'1120px',standard:'1360px',wide:'1600px'})[s.width],
   '--premium-ink':pageText,'--premium-surface':surface,'--premium-canvas':canvas,'--ui-accent':action,'--ui-accent-strong':action,'--ui-blue':b.secondary,'--ui-deep':b.secondary,'--ui-ink':pageText,'--brand-navy':b.secondary,'--brand-blue':b.secondary,'--brand-orange':b.primary,'--brand-accent':b.accent,'--auth-navy':b.secondary,'--auth-coral':b.primary,'--accent':action,'--primary':action,'--ink':pageText,'--navy':b.secondary,'--bw-midnight':b.secondary,'--bw-burgundy':b.primary,'--bw-copper':b.accent,'--bw-sand':b.accent,'--ui-paper':canvas,'--paper':canvas,'--bw-ivory':canvas,'--bw-nav-gradient':navGradient,'--bw-top-gradient':topGradient,'--ui-gradient':topGradient,'--dl-gradient-header':navGradient,'--dl-gradient-hero':topGradient,'--v5-ink':pageText,'--v5-orange':b.primary,'--v5-melon':b.accent,'--v5-canvas':canvas,'--workspace-raised':surface,'--workspace-line':line,
   '--dl-compiled-ink':pageText,'--dl-compiled-muted':muted,'--dl-compiled-surface':surface,'--dl-compiled-canvas':canvas,'--dl-compiled-border':line,'--dl-compiled-primary':b.primary,'--dl-compiled-secondary':b.secondary,'--dl-compiled-accent':b.accent,'--dl-compiled-on-brand':'#FFFFFF','--dl-compiled-shadow':b.secondary
  }};
 }
 function paint(){
  if(!current)return;
  const {dark,values}=resolve(current);
  for(const [k,v] of Object.entries(values))if(root.style.getPropertyValue(k)!==v)root.style.setProperty(k,v);
  lastMode=dark;const mode=dark?'dark':'light',contrastMode=dark?'light-on-dark':'dark-on-light';if(root.dataset.brandMode!==mode)root.dataset.brandMode=mode;if(root.style.colorScheme!==mode)root.style.colorScheme=mode;if(root.dataset.brandContrast!==contrastMode)root.dataset.brandContrast=contrastMode;if(root.dataset.brandReady!=='true')root.dataset.brandReady='true';
  if(document.body){for(const [key,value] of [['background-color',values['--dl-brand-background']],['background-image','none'],['color',values['--dl-text']]]){const style=document.body.style;if(style.getPropertyValue(key)!==value||style.getPropertyPriority(key)!=='important')style.setProperty(key,value,'important')}}
 }
 // Only a verified API response can supply the loader identity. The default
 // resolver may still paint the page while the request is pending or offline.
 function syncLoaderLogo(){
  const art=document.querySelector('#dlxPageLoader .dlx-loader-art');
  if(!art||!publishedBrandConfirmed||!current)return;
  const src=logoFor(current);let img=art.querySelector('.dlx-loader-brand-logo');
  if(!img){img=document.createElement('img');img.className='dlx-loader-brand-logo';img.hidden=true;img.decoding='async';img.width=76;img.height=76;art.append(img)}
  img.alt=String(current.name||fallback.name).trim()+' logo';
  if(img.getAttribute('src')===src)return;
  img.hidden=true;art.classList.remove('has-brand-logo');img.src=src;
  img.decode().then(()=>{if(img.isConnected&&img.getAttribute('src')===src&&img.naturalWidth>0){img.hidden=false;art.classList.add('has-brand-logo')}}).catch(()=>{});
 }
 function updateDocument(){
  if(!current)return;
  paint();const b=current,name=String(b.name||fallback.name).trim();originalTitle??=document.title;
  const title=originalTitle.replace(/DataLearning|Data Analysis Learning Path|data learning/gi,()=>name);if(document.title!==title)document.title=title;
  document.querySelectorAll('meta[name="theme-color"]').forEach(el=>{if(el.content!==b.secondary)el.content=b.secondary});
  document.querySelectorAll('.dlp-brand span,.dlu-brand-name,.dlx-loader-wordmark,.brand-name,[data-brand-name],[data-academy-name],.ac-brand strong').forEach(el=>{if(el.dataset.brandOriginal===undefined)el.dataset.brandOriginal=el.textContent||'';if(el.textContent!==name)el.textContent=name});
  const src=logoFor(b);
  document.querySelectorAll('img[src*="da-logo"],img[data-brand-logo],img[data-academy-logo],img[data-footer-logo],.dlp-brand img,.dlu-brand img,.ac-brand img').forEach(el=>{if(['brandPreviewLogo','brandAppIcon'].includes(el.id))return;if(el.dataset.brandLogo===undefined)el.dataset.brandLogo='';if(el.getAttribute('src')!==src)el.src=src;if(el.alt!==name+' logo')el.alt=name+' logo'});
  document.querySelectorAll('link[rel~="icon"],link[rel="apple-touch-icon"]').forEach(el=>{const size=el.rel==='apple-touch-icon'?180:32;const href='/api/branding?icon='+size+'&v='+encodeURIComponent(b.version||0);if(el.getAttribute('href')!==href)el.href=href;if(el.type!=='image/png')el.type='image/png'});
  let link=document.getElementById('dl-published-appearance');if(!link){link=document.createElement('link');link.id='dl-published-appearance';link.rel='stylesheet';link.href='/assets/styles/brand-runtime.css?v=workspace-53';(document.body||document.head).append(link);}
  syncLoaderLogo();
  window.dispatchEvent(new CustomEvent('datalearning:brand',{detail:{...b}}));
 }
 function apply(input){
  if(!input||!['primary','secondary','accent','background'].every(k=>validHex(input[k])))return false;
  if(current?.version>0&&Number(input.version||0)<current.version)return false;
  const next=resolve(input).b;
  const unchanged=current&&['name','primary','secondary','accent','background','logo','version'].every(k=>current[k]===next[k])&&Object.keys(options).every(k=>current.settings[k]===next.settings[k]);
  // Periodic refreshes must not repaint, reinsert CSS, or notify listeners when nothing changed.
  if(unchanged)return false;
  current=next;if(document.readyState==='loading')paint();else updateDocument();return true;
 }
 function refresh(){if(pending)return pending;pending=(async()=>{try{const response=await fetch('/api/branding',{cache:'no-store',credentials:'same-origin',signal:AbortSignal.timeout(8500)});if(response.ok){const input=await response.json();if(input&&input.configured!==false&&['primary','secondary','accent','background'].every(k=>validHex(input[k]))&&(!current?.version||Number(input.version||0)>=current.version)){publishedBrandConfirmed=true;apply(input);if(document.readyState!=='loading')syncLoaderLogo()}}}catch{}finally{if(!current)apply(fallback);if(root.dataset.brandPending!==undefined){delete root.dataset.brandPending;window.dispatchEvent(new Event('datalearning:brand-settled'))}pending=null}})();return pending}
 document.addEventListener('DOMContentLoaded',()=>{if(!current)apply(fallback);updateDocument()},{once:true});
 media?.addEventListener('change',()=>{if(current?.settings.mode==='system'&&lastMode!==Boolean(media?.matches))paint()});
 window.DataLearningBrand={refresh,apply,logoFor,resolve,defaults:fallback,get current(){return current}};
 // Resolve layout tokens before the first paint where a real DOM is available.
 if(root.style?.getPropertyValue)apply(fallback);
 if(window.navigator?.connection?.saveData)root.dataset.lowBandwidth='true';
 void refresh();document.addEventListener('visibilitychange',()=>{if(!document.hidden&&current)void refresh()});window.addEventListener('focus',()=>{if(current)void refresh()});setInterval(()=>{if(!document.hidden)refresh()},30000);
})();
