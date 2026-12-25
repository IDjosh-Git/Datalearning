import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
const metadata = '<link rel="manifest" href="/manifest.webmanifest"><meta name="apple-mobile-web-app-capable" content="yes"><script defer src="/assets/scripts/pwa-install.js"></script>';
export async function preparePwa(output){
 const icons = path.join(output,'assets','icons');
 const source = path.join(icons,'favicon.svg');
 for(const size of [192,512])await sharp(source,{density:384}).resize(size,size).png().toFile(path.join(icons,'pwa-'+size+'.png'));
 for(const size of [32,180])await sharp(source,{density:384}).resize(size,size).png().toFile(path.join(icons,'favicon-'+size+'.png'));
 const png=await sharp(source,{density:384}).resize(64,64).png().toBuffer();
 const header=Buffer.alloc(22);header.writeUInt16LE(1,2);header.writeUInt16LE(1,4);header[6]=64;header[7]=64;header.writeUInt16LE(1,10);header.writeUInt16LE(32,12);header.writeUInt32LE(png.length,14);header.writeUInt32LE(22,18);fs.writeFileSync(path.join(output,'favicon.ico'),Buffer.concat([header,png]));
 const centered = await sharp(source,{density:384}).resize(350,350).png().toBuffer();
 await sharp({create:{width:512,height:512,channels:4,background:'#183047'}}).composite([{input:centered,gravity:'centre'}]).png().toFile(path.join(icons,'pwa-maskable-512.png'));
 const walk = dir => fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)]);
 for(const file of walk(output).filter(f=>f.endsWith('.html'))){
  let html=fs.readFileSync(file,'utf8');
  if(!/<\/head>/i.test(html))continue;
  if(!/rel=["']manifest["']/i.test(html))html=html.replace(/<\/head>/i,metadata+'</head>');
  fs.writeFileSync(file,html);
 }
}
