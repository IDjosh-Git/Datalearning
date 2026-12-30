import fs from 'node:fs';
import path from 'node:path';
import {iconPng} from './lib/brand-assets.js';
const metadata = '<link rel="manifest" href="/api/branding?manifest=1"><meta name="apple-mobile-web-app-capable" content="yes"><script defer src="/assets/scripts/pwa-install.js"></script>';
export async function preparePwa(output){
 const icons = path.join(output,'assets','icons');
 const defaultBrand={background:'#F8FAFC',secondary:'#183047',accent:'#B66B42'};
 for(const size of [192,512])fs.writeFileSync(path.join(icons,'pwa-'+size+'.png'),await iconPng(defaultBrand,size));
 for(const size of [32,180])fs.writeFileSync(path.join(icons,'favicon-'+size+'.png'),await iconPng(defaultBrand,size));
 const png=await iconPng(defaultBrand,64);
 const header=Buffer.alloc(22);header.writeUInt16LE(1,2);header.writeUInt16LE(1,4);header[6]=64;header[7]=64;header.writeUInt16LE(1,10);header.writeUInt16LE(32,12);header.writeUInt32LE(png.length,14);header.writeUInt32LE(22,18);fs.writeFileSync(path.join(output,'favicon.ico'),Buffer.concat([header,png]));
 fs.writeFileSync(path.join(icons,'pwa-maskable-512.png'),await iconPng(defaultBrand,512,true));
 const walk = dir => fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)]);
 for(const file of walk(output).filter(f=>f.endsWith('.html'))){
  let html=fs.readFileSync(file,'utf8');
  if(!/<\/head>/i.test(html))continue;
  if(!/rel=["']manifest["']/i.test(html))html=html.replace(/<\/head>/i,metadata+'</head>');else html=html.replace(/href=["']\/manifest\.webmanifest["']/gi,'href="/api/branding?manifest=1"');
  html=html.replace(/<meta\b[^>]*>/gi, tag => {
   if (!/\bname=["']viewport["']/i.test(tag)) return tag;
   return tag.replace(/\bcontent=(["'])([^"']*)\1/i, (attribute, quote, content) =>
    content.includes('viewport-fit') ? attribute : 'content='+quote+content+',viewport-fit=cover'+quote);
  });
  fs.writeFileSync(file,html);
 }
}
