import fs from 'node:fs';
import { preparePwa } from './tools-prepare-pwa.mjs';
import path from 'node:path';
import { bundlePageStyles } from './tools-bundle-page-styles.mjs';
import { cleanDeploymentStyles } from './tools-clean-deployment-styles.mjs';
import { compileDeploymentTokens } from './tools-compile-design-tokens.mjs';
import { assembleDesignSystem } from './tools-assemble-design-system.mjs';
import { prepareSharedAssets,optimizeDeployment } from './tools-optimize-deployment.mjs';
const root=import.meta.dirname;
const output=path.join(root,'dist');
// Only this explicitly resolved generated directory may be replaced.
if(path.dirname(output)!==root||path.basename(output)!=='dist')throw Error('Invalid build output');
fs.rmSync(output,{recursive:true,force:true});fs.mkdirSync(output);
const retired=new Set(['catalog.html','overview.html','progress.html']);
for(const file of fs.readdirSync(root).filter(x=>x.endsWith('.html')&&!retired.has(x)))fs.copyFileSync(path.join(root,file),path.join(output,file));
for(const dir of ['assets','courses','downloads','course-info','public-pages'])fs.cpSync(path.join(root,dir),path.join(output,dir),{recursive:true});
// AI and Python extension sources have been retired; public redirects remain in vercel.json.
for(const old of ['ai-extension.html','python-extension.html'])if(fs.existsSync(path.join(output,'courses',old)))throw Error('Retired extension source reintroduced: '+old);
for(const file of ['assets/scripts/progress-admin.js','assets/styles/progress.css'])fs.rmSync(path.join(output,file));
for(const file of ['favicon.ico','public-course-guide.css','service-worker.js','manifest.webmanifest'])fs.copyFileSync(path.join(root,file),path.join(output,file));
prepareSharedAssets(output);
assembleDesignSystem(output);
compileDeploymentTokens(output);
bundlePageStyles(output);
cleanDeploymentStyles(output);
optimizeDeployment(output);
await preparePwa(output);
console.log('Built clean static deployment: duplicate catalogue and progress pages, source, tests, database scripts and release reports excluded.');
