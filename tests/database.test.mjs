import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {handleApi} from '../worker/api.js';
const origin='https://fourward-nail-studio.polishedcondor2.chatgpt.site';
function database(){const sqlite=new DatabaseSync(':memory:');sqlite.exec(readFileSync(new URL('../drizzle/0000_visitor_sessions.sql',import.meta.url),'utf8'));return {sqlite,env:{DB:{prepare(sql){let values=[];return {bind(...args){values=args;return this;},async first(){return sqlite.prepare(sql).get(...values)||null;},async run(){return sqlite.prepare(sql).run(...values);}};}}}};}
const sample={preferences:{color:'Purple',style:'Cute',shape:'Oval',budget:'100000'},favorites:['D07'],bookings:[{id:'test-booking-1',designId:'D07',name:'Expo test',date:'2026-12-10',time:'10:00'}]};
test('new catalog IDs work in favorites and bookings without losing existing designs',async()=>{
 const {sqlite,env}=database();const first=await handleApi(request('/api/state'),env);const cookie=first.headers.get('set-cookie').split(';')[0];
 const state={...sample,favorites:['D01','D16','D30','D45'],bookings:[{...sample.bookings[0],designId:'D45'}]};
 assert.equal((await handleApi(request('/api/state','PUT',cookie,state),env)).status,200);
 assert.deepEqual((await (await handleApi(request('/api/state','GET',cookie),env)).json()).state,state);
 sqlite.close();
});
test('expanded shades and custom HEX persist through database save and restore',async()=>{
 const {sqlite,env}=database();const first=await handleApi(request('/api/state'),env);const cookie=first.headers.get('set-cookie').split(';')[0];
 for(const color of ['Black','Burgundy','Emerald','#A352C7']){
  const state={...sample,preferences:{...sample.preferences,color}};
  assert.equal((await handleApi(request('/api/state','PUT',cookie,state),env)).status,200);
  const restored=await handleApi(request('/api/state','GET',cookie),env);
  assert.deepEqual((await restored.json()).state,state);
 }
 sqlite.close();
});
function request(path,method='GET',cookie='',body){return new Request(origin+path,{method,headers:{...(cookie?{Cookie:cookie}:{}),...(method!=='GET'?{Origin:origin,'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});}
test('real SQLite write/read persists preferences, favorites, and booking per isolated visitor',async()=>{const {sqlite,env}=database();const first=await handleApi(request('/api/state'),env);const cookie=first.headers.get('set-cookie').split(';')[0];assert(first.headers.get('set-cookie').includes('HttpOnly; Secure; SameSite=Lax'));assert.equal((await first.json()).exists,false);const saved=await handleApi(request('/api/state','PUT',cookie,sample),env);assert.equal(saved.status,200);assert.equal((await saved.json()).saved,true);assert.equal(sqlite.prepare('SELECT count(*) AS n FROM visitor_sessions').get().n,1);const restored=await handleApi(request('/api/state','GET',cookie),env);assert.deepEqual((await restored.json()).state,sample);const another=await handleApi(request('/api/state'),env);assert.equal((await another.json()).exists,false);sqlite.close();});
test('reset deletes only the current session and rotates cookie',async()=>{const {sqlite,env}=database();const first=await handleApi(request('/api/state'),env);const cookie=first.headers.get('set-cookie').split(';')[0];await handleApi(request('/api/state','PUT',cookie,sample),env);const reset=await handleApi(request('/api/reset','POST',cookie),env);assert.equal(reset.status,200);assert.notEqual(reset.headers.get('set-cookie').split(';')[0],cookie);assert.equal(sqlite.prepare('SELECT count(*) AS n FROM visitor_sessions').get().n,0);sqlite.close();});
test('invalid origin and invalid design IDs cannot write database records',async()=>{const {sqlite,env}=database();const cross=new Request(origin+'/api/state',{method:'PUT',headers:{Origin:'https://other.example','Content-Type':'application/json'},body:JSON.stringify(sample)});assert.equal((await handleApi(cross,env)).status,403);assert.equal((await handleApi(request('/api/state','PUT','',{...sample,favorites:['D99']}),env)).status,400);assert.equal(sqlite.prepare('SELECT count(*) AS n FROM visitor_sessions').get().n,0);sqlite.close();});
test('health reports connected only after an actual database query succeeds',async()=>{const {sqlite,env}=database();assert.equal((await handleApi(request('/api/health'),env)).status,200);assert.equal((await handleApi(request('/api/health'),{})).status,503);sqlite.exec('DROP TABLE visitor_sessions');assert.equal((await handleApi(request('/api/health'),env)).status,503);sqlite.close();});
