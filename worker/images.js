export function imageBackendUrl(env){
 try{const url=new URL(env.FOURWARD_IMAGE_BACKEND_URL);if(url.protocol!=='https:'||!url.hostname.endsWith('.workers.dev')||url.username||url.password||url.search||url.hash||!['','/'].includes(url.pathname))return null;return url.origin;}catch{return null;}
}
const IMAGE_CHECKS=['anatomy','nails','shape','color','style','decorations','placement','cleanSkin','noUnrequestedExtras','photorealistic','certain'];
function imageReply(body,status=200,cookie){return new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store',...(cookie?{'Set-Cookie':cookie}:{})}});}
export function imageInput(body){
 if(!body||!['Hand','MasculineHand'].includes(body.presentation)||!/^[-a-f0-9]{36}$/i.test(body.requestId||''))return null;
 const c=body.criteria;if(!c||!Number.isInteger(c.budget)||c.budget<1||c.budget>2147483647)return null;
 for(const k of ['color','vibe','shape','detail'])if(typeof c[k]!=='string'||c[k].length>(k==='detail'?300:40)||(k!=='detail'&&!c[k].trim()))return null;
 return {requestId:body.requestId,presentation:body.presentation,criteria:{color:c.color,vibe:c.vibe,shape:c.shape,budget:c.budget,detail:c.detail}};
}
export async function acceptedImage(payload,input){
 const v=payload?.validation;
 if(payload?.success!==true||typeof payload.image!=='string'||payload.image.length>8*1024*1024||!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(payload.image))return false;
 if(!v||v.method!=='vision-v1'||v.model!=='@cf/meta/llama-3.2-11b-vision-instruct'||v.requestId!==input.requestId||v.presentation!==input.presentation||!IMAGE_CHECKS.every(k=>v.checks?.[k]===true))return false;
 if(!Object.keys(input.criteria).every(k=>v.criteria?.[k]===input.criteria[k]))return false;
 const expected=input.presentation==='PressOn'?[0,0,0,10]:[1,1,5,5];
 if(!['handCount','thumbCount','fingerCount','nailCount'].every((k,i)=>v[k]===expected[i]))return false;
 let bytes;try{bytes=Uint8Array.from(atob(payload.image.split(',')[1]),c=>c.charCodeAt(0));}catch{return false;}
 if(bytes[0]!==255||bytes[1]!==216)return false;
 const digest=await crypto.subtle.digest('SHA-256',bytes);const hash=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
 return hash===v.imageSha256;
}
function failureMessage(reason){return ({quota:'The image service has reached its available AI allowance. Please use the catalog while the service owner checks the account.',rate_limit:'The image service is busy. Please try again later.',model_terms_required:'The image service needs its model access activated by the service owner.',paid_plan_required:'The image service requires a provider account plan update before generation can work.',access_denied:'The provider account does not have access to the image model.',quality_review_failed:'This image did not pass the automated checks. Please adjust your design or choose a catalog reference.',image_review_unavailable:'Image review is unavailable. We cannot show this result safely.',timeout:'The image service took too long. Please try again later.'})[reason]||'The image service could not complete this design. Your catalog recommendations are still available.';}
export async function handleImage(request,env,session,fetcher=fetch){
 if(request.method!=='POST')return imageReply({message:'Method not allowed.'},405);
 let input;try{const raw=await request.text();if(raw.length>6000)return imageReply({message:'Please shorten the design notes.'},413);input=imageInput(JSON.parse(raw));}catch{}
 if(!input)return imageReply({message:'Please choose a color, style, shape, and preview type.'},400);
 const backend=imageBackendUrl(env);if(!backend)return imageReply({message:'The new image service is being connected. Please use the catalog for now.',reason:'backend_not_configured'},503,session.cookie);
 const now=Date.now();
 const reservation=await env.DB.prepare("INSERT INTO image_requests(id,session_id,created_at,status) SELECT ?,?,?,'pending' WHERE (SELECT COUNT(*) FROM image_requests WHERE created_at > ?) < 20 AND (SELECT COUNT(*) FROM image_requests WHERE session_id = ? AND created_at > ?) < 3 AND NOT EXISTS (SELECT 1 FROM image_requests WHERE session_id = ? AND created_at > ?)").bind(input.requestId,session.id,now,now-86400000,session.id,now-86400000,session.id,now-60000).run();
 if(!reservation.meta?.changes)return imageReply({message:'The image request limit has been reached. Please wait before retrying, or explore the catalog.',reason:'request_limit'},429,session.cookie);
 let status='failed',reason='provider_error',providerCode=null;
 try{
  const response=await fetcher(backend+'/v1/nail-image',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input),signal:AbortSignal.timeout(135000)});
  const payload=await response.json();
  if(!response.ok){const key=String(payload.reason||payload.error||'provider_error');reason=/^[a-z_]{1,60}$/.test(key)?key:'provider_error';providerCode=Number.isInteger(payload.providerCode)?payload.providerCode:null;console.warn(JSON.stringify({event:'fourward_web_image_failure',requestId:input.requestId,stage:payload.stage,reason,providerCode}));return imageReply({message:failureMessage(reason),reason,providerCode,requestId:input.requestId},response.status===429?429:503,session.cookie);}
  if(!await acceptedImage(payload,input)){reason='unverified_image';return imageReply({message:'The image could not be matched to a complete review. Please use a catalog reference instead.',reason,requestId:input.requestId},502,session.cookie);}
  status='reviewed';reason=null;return imageReply({image:payload.image,requestId:input.requestId,review:{method:'Automated vision review',attempts:payload.validation.attempts},notice:'AI concept reference. Automated checks can miss errors; confirm anatomy and design details with your nail artist.'},200,session.cookie);
 }catch(error){reason=error?.name==='TimeoutError'?'timeout':'provider_error';return imageReply({message:failureMessage(reason),reason,requestId:input.requestId},503,session.cookie);}
 finally{await env.DB.prepare('UPDATE image_requests SET status = ?, reason = ?, provider_code = ? WHERE id = ?').bind(status,reason,providerCode,input.requestId).run();}
}
