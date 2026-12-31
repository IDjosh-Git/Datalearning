
import fs from 'node:fs';import path from 'node:path';import postcss from 'postcss';
import {restrictedKind} from './lib/server-auth.js';
const modules=['core/tokens.css','core/layout.css','components/navigation.css','components/surfaces.css','pages/practice-hub.css','core/scrollbars.css','core/premium-font-faces.css','core/premium-font-faces-extra.css','core/premium-font-faces-more.css','core/typography.css','core/foundation-v4.css','components/iconography.css','components/mobile-navigation.css','pages/route-audit.css','pages/tutor-audit.css','components/floating-interface.css','components/workspace-controls.css'];
export function assembleDesignSystem(output){
 const root=import.meta.dirname,source=path.join(root,'styles-system'),runtime=path.join(output,'assets/styles/brand-runtime.css');
 const content=modules.map(name=>fs.readFileSync(path.join(source,name),'utf8')).join('\n');
 postcss.parse(content,{from:'styles-system'});
 fs.appendFileSync(runtime,'\n/* Unified Premium Design System: assembled in stable component order. */\n'+content);
 const workspaces={
  appPage:'learner-workspaces.css',
  adminPage:'admin-workspaces.css'
 };
 for(const name of Object.values(workspaces)){
  const css=fs.readFileSync(path.join(source,'pages',name),'utf8');
  postcss.parse(css,{from:name});
  fs.writeFileSync(path.join(output,'assets/styles',name),css);
 }
 for(const folder of ['', 'courses']){
  for(const file of fs.readdirSync(path.join(output,folder)).filter(name=>name.endsWith('.html'))){
   const route='/' + (folder ? folder + '/' : '') + file;
   // Root aliases for public pages use the existing public stylesheet.
   if(!folder&&restrictedKind(route.slice(0,-5))==='public')continue;
   const name=workspaces[restrictedKind(route)];
   if(!name)continue;
   if(route==='/account.html'){
    // The dashboard already has a dedicated stylesheet. Keep its request count stable.
    const stylesheet=path.join(output,'assets/styles');
    fs.appendFileSync(path.join(stylesheet,'my-learning.css'),'\n'+fs.readFileSync(path.join(stylesheet,name),'utf8'));
    continue;
   }
   const target=path.join(output,folder,file);
   const html=fs.readFileSync(target,'utf8');
   fs.writeFileSync(target,html.replace(/<\/head>/i,'<link rel="stylesheet" href="/assets/styles/'+name+'"></head>'));
  }
 }
 console.log('Assembled '+modules.length+' semantic design modules into the published brand runtime.');
}
