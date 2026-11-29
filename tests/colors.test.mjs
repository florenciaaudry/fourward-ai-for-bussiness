import test from 'node:test';
import assert from 'node:assert/strict';
import {nailColors,normalizeNailColor} from '../public/color-options.js';
import {validateState} from '../worker/api.js';
import {recommend} from '../public/catalog.js';
import {imageInput} from '../worker/images.js';

test('all named shades and arbitrary HEX colors survive session and image input validation',()=>{
  const base={preferences:{color:'Pink',style:'Korean',shape:'Almond',budget:'120000'},favorites:[],bookings:[]};
  assert.equal(Object.keys(nailColors).length,49);
  for(const color of [...Object.keys(nailColors),'#A352C7','#000000','#FFFFFF']){
    const state=validateState({...base,preferences:{...base.preferences,color}});
    assert.equal(state.preferences.color,color);
    const input=imageInput({requestId:crypto.randomUUID(),presentation:'Hand',criteria:{color:state.preferences.color,vibe:'Korean',shape:'Almond',detail:'white flower on index nail',budget:120000}});
    assert.equal(input.criteria.color,color);
  }
});
test('malformed colors cannot become stored preferences, HTML, or CSS',()=>{
  for(const value of ['#12345','#GG1122','url(https://example.com)','<script>','Custom','Any'])assert.equal(normalizeNailColor(value),null);
  assert.equal(normalizeNailColor('#a352c7'),'#A352C7');
  assert.equal(normalizeNailColor('Any',true),'Any');
});
test('catalog alternatives do not claim an exact custom-shade match',()=>{
  const results=recommend({color:'#A352C7',style:'Korean',shape:'Almond',budget:'120000'});
  assert.ok(results.length>0);
  assert.ok(results.every(r=>!r.exact&&r.different.includes('color')&&!r.matched.includes('color')));
});
