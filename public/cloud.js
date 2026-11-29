export function createCloudSync({getState,setState,hasLocal,onStatus}){
 let revision=0;
 const snapshot=value=>JSON.parse(JSON.stringify(value));
 const request=async(path,options={})=>{const response=await fetch(path,{credentials:'same-origin',cache:'no-store',...options});let data;try{data=await response.json();}catch{throw new Error('Database unavailable');}if(!response.ok)throw new Error(data.error||'Database unavailable');return data;};
 const put=async state=>{await request('/api/state',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(state)});onStatus('saved');};
 const failed=()=>onStatus('offline');
 onStatus('connecting');
 let queue=(async()=>{const result=await request('/api/state');if(revision===0&&result.exists)setState(result.state);else if(revision===0&&!result.exists&&hasLocal)await put(snapshot(getState()));onStatus(result.exists||hasLocal?'saved':'connected');})().catch(failed);
 return {
  save(value){revision++;const data=snapshot(value);onStatus('saving');queue=queue.then(()=>put(data)).catch(failed);},
  reset(){revision++;onStatus('saving');queue=queue.then(async()=>{await request('/api/reset',{method:'POST'});onStatus('connected');}).catch(failed);},
  retry(){this.save(getState());}
 };
}
