import assert from 'node:assert/strict';
import sharp from 'sharp';
import fs from 'node:fs';
import {markSvg,markPalette,iconPng,publishedManifest} from '../lib/brand-assets.js';
const a={name:'DataLearning',background:'#F8FAFC',secondary:'#183047',accent:'#B66B42',version:42},b={...a,background:'#F0EDDE',version:43};
assert.notEqual(markSvg(a),markSvg(b));assert.equal(markPalette(b).bg,b.background);
for(const size of [32,180,192,512]){const png=await iconPng(b,size);const meta=await sharp(png).metadata();assert.equal(meta.width,size);assert.equal(meta.height,size);const pixel=await sharp(png).extract({left:0,top:0,width:1,height:1}).removeAlpha().raw().toBuffer();assert.deepEqual([...pixel],[240,237,222])}
const custom=await sharp({create:{width:30,height:30,channels:4,background:'#770101'}}).png().toBuffer();
const png=await iconPng({...b,logo:'data:image/png;base64,'+custom.toString('base64')},192);
const center=await sharp(png).extract({left:96,top:96,width:1,height:1}).removeAlpha().raw().toBuffer();assert.deepEqual([...center],[119,1,1]);
const manifest=publishedManifest(b);assert.equal(manifest.id,'/');assert.equal(manifest.background_color,b.background);assert(manifest.icons.every(i=>i.src.includes('v=43')));assert(manifest.icons.some(i=>i.purpose==='maskable'));
assert.deepEqual(manifest.shortcuts,JSON.parse(fs.readFileSync('manifest.webmanifest','utf8')).shortcuts,'Static and published app shortcuts match');
assert(JSON.parse(fs.readFileSync('vercel.json','utf8')).redirects.some(x=>x.source==='/manifest.webmanifest'&&x.destination==='/api/branding?manifest=1'),'Legacy installed-app manifest must follow published branding');
console.log('PASS current published logo, theme background, custom raster logo, manifest version and app icon dimensions');
