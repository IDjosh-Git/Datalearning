// The API accepts only named settings; CSS and executable values never enter the database.
export const DEFAULT_APPEARANCE=Object.freeze({"mode":"light","font":"dm","heading":"jakarta","scale":"standard","density":"comfortable","width":"standard","radius":"soft","navigation":"solid","iconStroke":"regular","iconSize":"standard","iconShape":"rounded","iconTone":"adaptive","iconIntensity":"subtle","bodyWeight":"regular","headingWeight":"bold","lineHeight":"standard","buttonHeight":"standard","elevation":"subtle","motion":"subtle"});
export const APPEARANCE_OPTIONS=Object.freeze({"mode":["light","dark","system"],"font":["dm","jakarta","inter","manrope","outfit","sora","space","source","work","lora","system"],"heading":["jakarta","dm","inter","manrope","outfit","sora","space","source","work","lora","system"],"scale":["small","standard","large"],"density":["compact","comfortable","spacious"],"width":["narrow","standard","wide"],"radius":["square","soft","rounded"],"navigation":["solid","gradient"],"iconStroke":["thin","regular","bold"],"iconSize":["compact","standard","large"],"iconShape":["none","rounded","circle"],"iconTone":["adaptive","primary","secondary","accent"],"iconIntensity":["subtle","medium","strong"],"bodyWeight":["regular","medium","semibold"],"headingWeight":["medium","semibold","bold"],"lineHeight":["compact","standard","relaxed"],"buttonHeight":["compact","standard","large"],"elevation":["none","subtle","medium"],"motion":["none","subtle","standard"]});
export function normalizeAppearance(input){
 const source=input&&typeof input==='object'&&!Array.isArray(input)?input:{};
 return Object.fromEntries(Object.entries(APPEARANCE_OPTIONS).map(([key,values])=>[key,values.includes(source[key])?source[key]:DEFAULT_APPEARANCE[key]]));
}
export function validateAppearance(input){
 if(!input||typeof input!=='object'||Array.isArray(input))return false;
 return Object.entries(input).every(([key,value])=>Object.hasOwn(APPEARANCE_OPTIONS,key)&&APPEARANCE_OPTIONS[key].includes(value));
}
