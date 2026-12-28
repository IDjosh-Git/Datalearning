
import fs from 'node:fs';import path from 'node:path';import postcss from 'postcss';
const modules=['core/tokens.css','core/layout.css','components/navigation.css','components/surfaces.css','pages/practice-hub.css','core/scrollbars.css','core/premium-font-faces.css','core/premium-font-faces-extra.css','core/premium-font-faces-more.css','core/typography.css','core/foundation-v4.css','components/iconography.css','components/mobile-navigation.css','pages/route-audit.css','pages/tutor-audit.css','components/floating-interface.css','components/workspace-controls.css'];
export function assembleDesignSystem(output){
 const root=import.meta.dirname,source=path.join(root,'styles-system'),runtime=path.join(output,'assets/styles/brand-runtime.css');
 const content=modules.map(name=>fs.readFileSync(path.join(source,name),'utf8')).join('\n');
 postcss.parse(content,{from:'styles-system'});
 fs.appendFileSync(runtime,'\n/* Unified Premium Design System: assembled in stable component order. */\n'+content);
 console.log('Assembled '+modules.length+' semantic design modules into the published brand runtime.');
}
