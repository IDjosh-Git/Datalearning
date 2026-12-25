(()=>{'use strict';const form=document.getElementById('brandSettingsForm');if(!form)return;
 const get=id=>document.getElementById(id),message=get('brandSettingsMessage'),save=form.querySelector('button[type=submit]');
 const fields=['name','primary','secondary','accent','background'];
 const presets={ocean:{primary:'#123B4A',secondary:'#183047',accent:'#B66B42',background:'#F8FAFC'},wood:{primary:'#770101',secondary:'#023048',accent:'#C58A69',background:'#F0EDDE'}};
 let published=null,draftLogo=null,busy=false,reading=false,uploadVersion=0;
 const status=(s,state='info')=>{message.textContent=s;message.dataset.state=state;message.setAttribute('role',state==='error'?'alert':'status');message.setAttribute('aria-live',state==='error'?'assertive':'polite')};
 const getDraft=()=>Object.fromEntries(fields.map(f=>[f,get('brand-'+f).value]));
 const lum=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4).reduce((s,c,i)=>s+c*[.2126,.7152,.0722][i],0);
 const ratio=(a,b)=>{const x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
 function preview(){
  const b=getDraft(),panel=get('brandPreview'),name=b.name.trim();
  get('brandPreviewName').textContent=name||'DataLearning';
  get('brandPreviewLogo').src=draftLogo||'/assets/icons/da-logo.svg?v=unified-brand-1';
  for(const k of ['primary','secondary','accent','background'])panel.style.setProperty('--brand-preview-'+k,b[k]);
  const labels={public:['Courses · Career paths','Build your data skills','Explore structured courses and practical learning.'],learner:['My learning · Practice','Continue learning','Resume lessons and track your progress.'],admin:['Overview · Appearance','Academy overview','Monitor learning and manage your platform.']};
  const [route,title,copy]=labels[get('brand-preview-scope').value]||labels.public;
  get('brandPreviewRoute').textContent=route;get('brandPreviewTitle').textContent=title;get('brandPreviewCopy').textContent=copy;
  const pairs=[['Primary / white',ratio(b.primary,'#FFFFFF')],['Secondary / white',ratio(b.secondary,'#FFFFFF')],['Background / secondary',ratio(b.background,b.secondary)]],valid=pairs.every(x=>x[1]>=4.5);
  const note=get('brandContrastStatus');note.textContent=(valid?'Contrast passes WCAG AA for these text pairs. ':'Adjust colours before publishing. ')+pairs.map(([label,value])=>label+': '+value.toFixed(2)+':1').join(' · ');note.dataset.state=valid?'success':'error';
  get('brand-preset').value=Object.keys(presets).find(k=>Object.entries(presets[k]).every(([f,v])=>v.toLowerCase()===b[f].toLowerCase()))||'';
  save.disabled=!published||busy||reading||!valid||name.length<2;
  return valid;
 }
 function show(b){published={...b};draftLogo=b.logo||null;uploadVersion++;reading=false;for(const f of fields)get('brand-'+f).value=b[f]||'';get('brand-logo').value='';preview()}
 async function load(){try{const r=await fetch('/api/branding',{cache:'no-store'});if(!r.ok)throw Error('Brand settings unavailable; database migration may be required');show(await r.json());status('Published settings loaded')}catch(e){status(e.message,'error');save.disabled=true}}
 async function submit(payload){if(busy||!published)return;busy=true;preview();status('Publishing to all devices…');try{const r=await fetch('/api/branding',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify(payload)});const raw=await r.text();let data=null;try{data=raw?JSON.parse(raw):null}catch{}if(!r.ok)throw Error(data?.error||'Publish failed ('+r.status+'). Please try again.');if(!data||typeof data!=='object')throw Error('Unexpected server response');show(data);window.DataLearningBrand?.apply(data);status('Published. Other open devices refresh automatically within approximately 30 seconds.','success')}catch(e){status(e.message||'Unable to publish settings. Please try again.','error')}finally{busy=false;preview()}}
 form.addEventListener('input',e=>{if(e.target.id!=='brand-preset'&&e.target.id!=='brand-logo')preview()});
 get('brand-preview-scope').addEventListener('change',preview);
 get('brand-preset').addEventListener('change',()=>{const preset=presets[get('brand-preset').value];if(!preset)return;for(const [k,v] of Object.entries(preset))get('brand-'+k).value=v;preview();status('Preset applied to draft. Save & Publish to apply it everywhere.')});
 get('brand-logo').addEventListener('change',()=>{const file=get('brand-logo').files?.[0],version=++uploadVersion;if(!file){reading=false;preview();return}if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>1572864){reading=false;get('brand-logo').value='';preview();status('Select PNG, JPEG or WebP 1.5 MB or smaller','error');return}reading=true;preview();const reader=new FileReader();reader.onload=()=>{if(version!==uploadVersion)return;draftLogo=reader.result;reading=false;preview();status('Logo ready in draft.')};reader.onerror=()=>{if(version!==uploadVersion)return;reading=false;get('brand-logo').value='';preview();status('Unable to read the logo file.','error')};reader.readAsDataURL(file)});
 form.addEventListener('submit',e=>{e.preventDefault();if(!preview()||save.disabled)return;submit({...getDraft(),logo:draftLogo})});
 get('brandReset').addEventListener('click',()=>{if(published&&!busy&&confirm('Restore default branding for every user and device?'))submit({reset:true})});
 get('brandRemoveLogo').addEventListener('click',()=>{uploadVersion++;reading=false;get('brand-logo').value='';draftLogo=null;preview();status('New built-in DataLearning mark ready. Save & Publish to apply.')});
 get('brandDiscard').addEventListener('click',()=>{if(published&&!busy){show(published);status('Draft discarded. Published settings restored.')}});
 save.disabled=true;load();
})();
