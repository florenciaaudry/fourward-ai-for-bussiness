import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {designs} from '../public/designs.js';
import {curateDesigns} from '../public/catalog.js';

test('expanded catalog has unique IDs and source credits',()=>{
 assert.equal(designs.length,57);
 assert.equal(new Set(designs.map(d=>d.id)).size,57);
 for(const design of designs)if(Number(design.id.slice(1))>=16){
  const url=new URL(design.sourceUrl);assert.equal(url.protocol,'https:');
  assert.ok(design.sourceLabel.length>0);assert.ok(design.priceNote.includes('not the source creator'));
 }
});
const hasLocalPhotos=designs.some(d=>existsSync(new URL('../public/assets/'+d.image,import.meta.url)));
test('local catalog photos are readable and unique',{skip:hasLocalPhotos?false:'Photo assets are excluded from the public source repository; restore authorized assets to run visual-asset checks.'},()=>{
 const hashes=new Set();
 for(const design of designs){
  const bytes=readFileSync(new URL('../public/assets/'+design.image,import.meta.url));
  assert.equal(bytes[0],255);assert.equal(bytes[1],216);
  const hash=createHash('sha256').update(bytes).digest('hex');assert.ok(!hashes.has(hash));hashes.add(hash);
 }
});
test('featured order starts with distinct motifs and preserves every saved design ID',()=>{
 const mixed=curateDesigns();
 assert.equal(new Set(mixed.slice(0,12).map(d=>d.theme)).size,12);
 assert.deepEqual(new Set(mixed.map(d=>d.id)),new Set(designs.map(d=>d.id)));
 assert.equal(mixed.length,designs.length);
 for(const theme of ['Cat-eye','Animal print','Geometric','Aura & ombre','Flames','Fruit','Chrome','Marble','Butterflies','Abstract','Negative space'])assert.ok(mixed.some(d=>d.theme===theme));
});
