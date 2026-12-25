(()=>{'use strict';const form=document.getElementById('brandSettingsForm');if(!form)return;
 const get=id=>document.getElementById(id),message=get('brandSettingsMessage'),save=form.querySelector('button[type=submit]');
 const fields=['name','primary','secondary','accent','background'];
 const settingDefaults={"mode":"light","font":"dm","heading":"jakarta","scale":"standard","density":"comfortable","width":"standard","radius":"soft","navigation":"solid"};
 const settingKeys=Object.keys(settingDefaults);
 const getSettings=()=>Object.fromEntries(settingKeys.map(k=>[k,get('brand-setting-'+k).value]));
 const presets={ocean:{primary:'#123B4A',secondary:'#183047',accent:'#B66B42',background:'#F8FAFC'},wood:{primary:'#770101',secondary:'#023048',accent:'#C58A69',background:'#F0EDDE'}};
 let published=null,draftLogo=null,busy=false,reading=false,uploadVersion=0;
 const status=(s,state='info')=>{message.textContent=s;message.dataset.state=state;message.setAttribute('role',state==='error'?'alert':'status');message.setAttribute('aria-live',state==='error'?'assertive':'polite')};
 const getDraft=()=>Object.fromEntries(fields.map(f=>[f,get('brand-'+f).value]));
 const lum=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4).reduce((s,c,i)=>s+c*[.2126,.7152,.0722][i],0);
 const ratio=(a,b)=>{const x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
 function preview(){
  const b={...getDraft(),settings:getSettings()},panel=get('brandPreview'),name=b.name.trim();
  get('brandPreviewName').textContent=name||'DataLearning';
  const logo=window.DataLearningBrand?.logoFor({...b,logo:draftLogo})||draftLogo||'/assets/icons/da-logo.svg';get('brandPreviewLogo').src=logo;get('brandAppIcon').src=logo;get('brandAppIcon').parentElement.style.backgroundColor=b.background;get('brandPreviewLogo').style.setProperty('--draft-logo-background',b.background);for(const key of ['primary','secondary','accent','background'])get('brand-hex-'+key).textContent=b[key].toUpperCase();
  for(const k of ['primary','secondary','accent','background'])panel.style.setProperty('--brand-preview-'+k,b[k]);
  const resolved=window.DataLearningBrand?.resolve(b);
  if(resolved){const v=resolved.values;panel.dataset.previewMode=resolved.dark?'dark':'light';panel.style.setProperty('--brand-preview-background',v['--dl-brand-background']);panel.style.setProperty('--brand-preview-card',v['--dl-card-bg']);panel.style.setProperty('--brand-preview-text',v['--dl-card-text']);panel.style.setProperty('--brand-preview-font',v['--dl-font-body']);panel.style.setProperty('--brand-preview-heading',v['--dl-font-heading']);panel.style.setProperty('--brand-preview-radius',v['--dl-radius-card']);panel.style.setProperty('--brand-preview-gap',v['--dl-space-unit']);panel.style.setProperty('--brand-preview-nav-bg',v['--dl-nav-background']);panel.style.setProperty('--brand-preview-action',v['--dl-action-bg']);panel.style.setProperty('--brand-preview-action-text',v['--dl-action-text']);panel.style.setProperty('--brand-preview-scale',v['--dl-font-scale']);}
  const labels={public:['Courses · Career paths','Build your data skills','Explore structured courses and practical learning.'],learner:['My learning · Practice','Continue learning','Resume lessons and track your progress.'],admin:['Overview · Appearance','Academy overview','Monitor learning and manage your platform.']};
  const [route,title,copy]=labels[get('brand-preview-scope').value]||labels.public;
  get('brandPreviewRoute').textContent=route;get('brandPreviewTitle').textContent=title;get('brandPreviewCopy').textContent=copy;
  const pairs=[['Primary / white',ratio(b.primary,'#FFFFFF')],['Secondary / white',ratio(b.secondary,'#FFFFFF')],['Background / secondary',ratio(b.background,b.secondary)]],valid=pairs.every(x=>x[1]>=4.5);
  const note=get('brandContrastStatus');note.textContent=(valid?'Contrast passes WCAG AA for these text pairs. ':'Adjust colours before publishing. ')+pairs.map(([label,value])=>label+': '+value.toFixed(2)+':1').join(' · ');note.dataset.state=valid?'success':'error';
  get('brand-preset').value=Object.keys(presets).find(k=>Object.entries(presets[k]).every(([f,v])=>v.toLowerCase()===b[f].toLowerCase()))||'';
  const dirty=Boolean(published&&(fields.some(k=>String(published[k]).toLowerCase()!==String(b[k]).toLowerCase())||settingKeys.some(k=>(published.settings?.[k]||settingDefaults[k])!==b.settings[k])||(published.logo||null)!==draftLogo));
  get('brandDraftState').textContent=busy?'Publishing…':!published?'Loading published theme':dirty?'Unpublished changes':'Published theme';
  get('brandDraftState').parentElement.dataset.dirty=String(dirty);
  get('brandVersionLabel').textContent=published?.version?'Version '+published.version:'Version —';
  save.disabled=!published||busy||reading||!valid||name.length<2;
  return valid;
 }
 function show(b){published={...b};draftLogo=b.logo||null;uploadVersion++;reading=false;for(const f of fields)get('brand-'+f).value=b[f]||'';for(const k of settingKeys)get('brand-setting-'+k).value=b.settings?.[k]||settingDefaults[k];get('brand-logo').value='';preview()}
 async function load(){try{const r=await fetch('/api/branding',{cache:'no-store'});if(!r.ok)throw Error('Brand settings unavailable; database migration may be required');show(await r.json());status('Published settings loaded');void loadHistory()}catch(e){status(e.message,'error');save.disabled=true}}
 async function submit(payload){if(busy||!published)return;busy=true;preview();status('Publishing to all devices…');try{const r=await fetch('/api/branding',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify({...payload,expectedVersion:published.version||0})});const raw=await r.text();let data=null;try{data=raw?JSON.parse(raw):null}catch{}if(!r.ok)throw Error(data?.error||'Publish failed ('+r.status+'). Please try again.');if(!data||typeof data!=='object')throw Error('Unexpected server response');show(data);window.DataLearningBrand?.apply(data);status('Published. Other open devices refresh automatically within approximately 30 seconds.','success');void loadHistory()}catch(e){status(e.message||'Unable to publish settings. Please try again.','error')}finally{busy=false;preview()}}
 form.querySelectorAll('[data-brand-device]').forEach(button=>button.addEventListener('click',()=>{get('brandPreviewFrame').dataset.device=button.dataset.brandDevice;form.querySelectorAll('[data-brand-device]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)))}));
 form.addEventListener('input',e=>{if(e.target.id!=='brand-preset'&&e.target.id!=='brand-logo')preview()});
 get('brand-preview-scope').addEventListener('change',preview);
 get('brand-preset').addEventListener('change',()=>{const preset=presets[get('brand-preset').value];if(!preset)return;for(const [k,v] of Object.entries(preset))get('brand-'+k).value=v;preview();status('Preset applied to draft. Save & Publish to apply it everywhere.')});
 get('brand-logo').addEventListener('change',()=>{const file=get('brand-logo').files?.[0],version=++uploadVersion;if(!file){reading=false;preview();return}if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>1572864){reading=false;get('brand-logo').value='';preview();status('Select PNG, JPEG or WebP 1.5 MB or smaller','error');return}reading=true;preview();const reader=new FileReader();reader.onload=()=>{if(version!==uploadVersion)return;draftLogo=reader.result;reading=false;preview();status('Logo ready in draft.')};reader.onerror=()=>{if(version!==uploadVersion)return;reading=false;get('brand-logo').value='';preview();status('Unable to read the logo file.','error')};reader.readAsDataURL(file)});
 form.addEventListener('submit',e=>{e.preventDefault();if(!preview()||save.disabled)return;submit({...getDraft(),logo:draftLogo,settings:getSettings()})});
 get('brandReset').addEventListener('click',()=>{if(published&&!busy&&confirm('Restore default branding for every user and device?'))submit({reset:true})});
 get('brandRemoveLogo').addEventListener('click',()=>{uploadVersion++;reading=false;get('brand-logo').value='';draftLogo=null;preview();status('New built-in DataLearning mark ready. Save & Publish to apply.')});
 get('brandDiscard').addEventListener('click',()=>{if(published&&!busy){show(published);status('Draft discarded. Published settings restored.')}});
 async function loadHistory(){
  const select=get('brand-history'),button=get('brandRestoreVersion'),message=get('brandHistoryMessage');button.disabled=true;select.replaceChildren(new Option('Select a published version',''));
  try{const r=await fetch('/api/branding?history=1',{credentials:'same-origin',cache:'no-store'});if(!r.ok)throw Error('History unavailable');const data=await r.json();for(const v of data.versions||[]){const item=new Option(v.name+' · '+new Date(v.published_at).toLocaleString()+(v.version===published?.version?' (current)':''),String(v.version));item.disabled=v.version===published?.version;select.add(item)}message.textContent=(data.versions||[]).length+' recent published versions';}
  catch(e){message.textContent=e.message;}
 }
 get('brand-history').addEventListener('change',()=>{get('brandRestoreVersion').disabled=!get('brand-history').value||busy});
 get('brandRefreshHistory').addEventListener('click',loadHistory);
 get('brandRestoreVersion').addEventListener('click',()=>{const value=get('brand-history').value;if(value&&published&&!busy&&confirm('Publish this previous theme as a new version?'))void submit({restoreVersion:Number(value)})});
 window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener('change',preview);
 save.disabled=true;load();
})();
