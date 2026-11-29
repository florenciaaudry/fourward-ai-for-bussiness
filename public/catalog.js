import {designs} from './designs.js';
export {designs};
export {nailColors as colors} from './color-options.js';
export const fields=['color','style','shape'];
export function recommend(preferences,list=designs){
 const selected=fields.filter(k=>preferences[k]&&preferences[k]!=='Any');
 const budget=Number(preferences.budget)||Infinity;
 return list.filter(d=>d.price<=budget).map(design=>{
  const matched=selected.filter(k=>design[k]===preferences[k]);
  const different=selected.filter(k=>design[k]!==preferences[k]);
  return {design,matched,different,exact:different.length===0,score:matched.reduce((s,k)=>s+({color:4,style:3,shape:3}[k]),0)};
 }).sort((a,b)=>b.score-a.score||a.design.price-b.design.price||a.design.id.localeCompare(b.design.id));
}

export function curateDesigns(list=designs){
 const themeOrder=['Cat-eye','Animal print','Geometric','Aura & ombre','Checks & plaid','Flames','Fruit','Chrome','Marble','Butterflies','Abstract','Negative space','Floral','Mix & match','French tips','Celestial','Hearts','Minimalist','Glitter','Foil','Bows & ribbons'];
 const priority=['D39','D16'];
 const pool=[...list.filter(d=>Number(d.id.slice(1))>=46),...priority.flatMap(id=>list.filter(d=>d.id===id)),...list.filter(d=>Number(d.id.slice(1))<46&&!priority.includes(d.id))];
 const groups=new Map();for(const d of pool){const key=d.theme||'Other';if(!groups.has(key))groups.set(key,[]);groups.get(key).push(d);}
 const keys=[...themeOrder.filter(k=>groups.has(k)),...Array.from(groups.keys()).filter(k=>!themeOrder.includes(k))];
 const result=[];while(result.length<list.length){let advanced=false;for(const key of keys){const item=groups.get(key).shift();if(item){result.push(item);advanced=true;}}if(!advanced)break;}
 return result;
}
