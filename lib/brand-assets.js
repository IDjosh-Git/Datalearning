import sharp from 'sharp';
const validHex=x=>typeof x==='string'&&/^#[0-9a-fA-F]{6}$/.test(x);
const lum=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4).reduce((s,c,i)=>s+c*[.2126,.7152,.0722][i],0);
const ratio=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
export function markPalette(b){const bg=validHex(b.background)?b.background:'#F8FAFC',ink=validHex(b.secondary)&&ratio(b.secondary,bg)>=4.5?b.secondary:['#FFFFFF','#0B0909'].sort((a,c)=>ratio(c,bg)-ratio(a,bg))[0];return {bg,ink,accent:validHex(b.accent)&&ratio(b.accent,bg)>=3?b.accent:ink}}
export function markSvg(b){const {bg,ink,accent}=markPalette(b);return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" rx="22" fill="'+bg+'"/><path d="M17 37c11-4 21-1 31 7v31c-10-8-20-11-31-7V37Zm62 0c-11-4-21-1-31 7v31c10-8 20-11 31-7V37Z" fill="none" stroke="'+ink+'" stroke-width="5" stroke-linejoin="round"/><path d="M31 33v-6m12 7V19m12 17V12" fill="none" stroke="'+accent+'" stroke-width="6" stroke-linecap="round"/><path d="m30 49 8 4m-8 5 8 4m20-9 8-4m-8 13 8-4" stroke="'+accent+'" stroke-width="3.5" stroke-linecap="round"/></svg>'}
export async function iconPng(b,size,maskable=false){
 const {bg}=markPalette(b);const inset=maskable?Math.round(size*.7):size;let mark;
 if(typeof b.logo==='string'&&/^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/=]+$/.test(b.logo)&&b.logo.length<=2100000){try{mark=await sharp(Buffer.from(b.logo.split(',')[1],'base64'),{limitInputPixels:16000000,failOn:'error'}).rotate().resize(inset,inset,{fit:'contain',background:bg}).png().toBuffer()}catch{}}
 if(!mark)mark=await sharp(Buffer.from(markSvg(b)),{density:384}).resize(inset,inset).png().toBuffer();
 return sharp({create:{width:size,height:size,channels:4,background:bg}}).composite([{input:mark,gravity:'centre'}]).png().toBuffer();
}
export const appShortcuts = Object.freeze([
  {name:'My Learning',url:'/account.html'},
  {name:'Practice Arena',short_name:'Practice',url:'/practice.html'},
  {name:'AI Tutor',short_name:'Tutor',url:'/tutor.html'}
]);
export function publishedManifest(b){
 const version=encodeURIComponent(String(b.version||0)),icon=(size,maskable=false)=>({src:'/api/branding?icon='+size+(maskable?'&maskable=1':'')+'&v='+version,sizes:size+'x'+size,type:'image/png',purpose:maskable?'maskable':'any'});
 return {id:'/',name:String(b.name||'DataLearning'),short_name:String(b.name||'DataLearning').slice(0,24),description:'Learn data analysis with guided courses, hands-on practice and cloud progress.',start_url:'/',scope:'/',display:'standalone',shortcuts:appShortcuts,background_color:markPalette(b).bg,theme_color:validHex(b.secondary)?b.secondary:'#183047',icons:[icon(192),icon(512),icon(512,true)]};
}
