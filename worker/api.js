import {designs} from '../public/designs.js';
import {handleImage} from './images.js';
import {normalizeNailColor} from '../public/color-options.js';
import {handleTemplateEdit} from './template-edit.js';
const DEFAULTS={color:'Pink',style:'Korean',shape:'Almond',budget:'120000'};
const allowed={color:['Any','Pink','Nude','Purple','Red','Blue','Mint'],style:['Any','Korean','Minimalist','Elegant','Cute','Glam'],shape:['Any','Round','Oval','Almond','Square','Squoval','Coffin','Stiletto'],budget:['0','80000','100000','120000','150000']};
const IDs=new Set(designs.map(design=>design.id));
function fresh(){return {preferences:{...DEFAULTS},favorites:[],bookings:[]};}
export function validateState(body){
 if(!body||typeof body!=='object'||!body.preferences||!Array.isArray(body.favorites)||!Array.isArray(body.bookings))throw new Error('Invalid session data.');
 const preferences={};for(const [k,values]of Object.entries(allowed)){const value=String(body.preferences[k]);if(k==='color'){const color=normalizeNailColor(value,true);if(!color)throw new Error('Invalid color.');preferences.color=color;}else{if(!values.includes(value))throw new Error(`Invalid ${k}.`);preferences[k]=value;}}
 if(body.favorites.length>IDs.size||body.favorites.some(id=>!IDs.has(id)))throw new Error('Invalid favorites.');
 if(body.bookings.length>20)throw new Error('A session can contain at most 20 simulated bookings.');
 const bookings=body.bookings.map(b=>{if(!b||!IDs.has(b.designId)||typeof b.id!=='string'||!/^[a-zA-Z0-9-]{1,64}$/.test(b.id)||typeof b.name!=='string'||b.name.length>40||!/^\d{4}-\d{2}-\d{2}$/.test(b.date)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(b.time))throw new Error('Invalid simulated booking.');const date=new Date(b.date+'T12:00:00Z');if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==b.date)throw new Error('Invalid booking date.');return {id:b.id,designId:b.designId,name:b.name,date:b.date,time:b.time};});
 if(new Set(bookings.map(b=>b.id)).size!==bookings.length)throw new Error('Duplicate booking.');
 return {preferences,favorites:[...new Set(body.favorites)],bookings};
}
const json=(body,status=200,cookie)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...(cookie?{'Set-Cookie':cookie}:{})}});
async function identity(request,rotate=false){let token=rotate?null:request.headers.get('cookie')?.match(/(?:^|;\s*)fourward_session=([a-f0-9]{64})(?:;|$)/)?.[1];const isNew=!token;if(!token)token=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token));return {id:Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join(''),cookie:isNew?`fourward_session=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=2592000`:null};}
export async function handleApi(request,env){
 const url=new URL(request.url);
 if(!env.DB)return json({error:'Database connection is unavailable.'},503);
 if(request.method!=='GET'&&request.headers.get('Origin')!==url.origin)return json({error:'Invalid request origin.'},403);
 try{
  if(url.pathname==='/api/nail-edit')return await handleTemplateEdit(request,env,await identity(request));
  if(url.pathname==='/api/nail-image')return await handleImage(request,env,await identity(request));
  if(url.pathname==='/api/health'&&request.method==='GET'){await env.DB.prepare('SELECT session_id FROM visitor_sessions LIMIT 1').first();return json({database:'connected',storage:'Cloudflare D1'});}
  if(url.pathname==='/api/state'){
   const session=await identity(request);
   if(request.method==='GET'){const row=await env.DB.prepare('SELECT preferences_json, favorites_json, bookings_json FROM visitor_sessions WHERE session_id = ?').bind(session.id).first();return json({exists:!!row,state:row?{preferences:JSON.parse(row.preferences_json),favorites:JSON.parse(row.favorites_json),bookings:JSON.parse(row.bookings_json)}:fresh()},200,session.cookie);}
   if(request.method==='PUT'){
    if(!request.headers.get('content-type')?.includes('application/json'))return json({error:'Expected JSON.'},415);
    const raw=await request.text();if(raw.length>16384)return json({error:'Session data is too large.'},413);
    let state;try{state=validateState(JSON.parse(raw));}catch(e){return json({error:e.message||'Invalid session data.'},400);}
    const now=new Date().toISOString();await env.DB.prepare('INSERT INTO visitor_sessions (session_id,preferences_json,favorites_json,bookings_json,created_at,updated_at) VALUES (?,?,?,?,?,?) ON CONFLICT(session_id) DO UPDATE SET preferences_json=excluded.preferences_json,favorites_json=excluded.favorites_json,bookings_json=excluded.bookings_json,updated_at=excluded.updated_at').bind(session.id,JSON.stringify(state.preferences),JSON.stringify(state.favorites),JSON.stringify(state.bookings),now,now).run();return json({saved:true},200,session.cookie);
   }
  }
  if(url.pathname==='/api/reset'&&request.method==='POST'){const old=await identity(request);await env.DB.prepare('DELETE FROM visitor_sessions WHERE session_id = ?').bind(old.id).run();const next=await identity(request,true);return json({reset:true},200,next.cookie);}
  return json({error:'Not found.'},404);
 }catch{return json({error:'The database could not save or load this session. Please retry.'},503);}
}
