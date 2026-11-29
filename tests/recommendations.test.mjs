import test from 'node:test';
import assert from 'node:assert/strict';
import {designs,recommend} from '../public/catalog.js';
test('exact choice appears first and budget is always enforced',()=>{const r=recommend({color:'Purple',style:'Cute',shape:'Oval',budget:100000});assert.equal(r[0].design.id,'D07');assert.equal(r[0].exact,true);assert(r.every(x=>x.design.price<=100000));});
test('unavailable combinations are clearly alternatives',()=>{const r=recommend({color:'Pink',style:'Glam',shape:'Stiletto',budget:120000});assert(r.every(x=>!x.exact));assert(r.every(x=>x.different.length>0));});
test('all preferences and budget combinations remain truthful',()=>{for(const color of ['Any','Pink','Nude','Purple','Red','Blue','Mint'])for(const style of ['Any','Cute','Minimalist','Korean','Elegant','Glam'])for(const shape of ['Any','Round','Oval','Square','Almond','Squoval','Coffin','Stiletto'])for(const budget of [0,80000,100000,120000,150000]){const p={color,style,shape,budget};const r=recommend(p);for(const item of r){assert(budget===0||item.design.price<=budget);assert.equal(item.exact,['color','style','shape'].every(k=>p[k]==='Any'||p[k]===item.design[k]));}for(let i=1;i<r.length;i++)assert(r[i-1].score>=r[i].score);}});
test('no affordable design returns an empty collection',()=>assert.deepEqual(recommend({color:'Pink',style:'Any',shape:'Any',budget:50000}),[]));
test('mint is not described as blue and catalog IDs are unique',()=>{assert.equal(designs.find(d=>d.id==='D10').color,'Mint');assert.equal(new Set(designs.map(d=>d.id)).size,designs.length);});
