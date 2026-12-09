let worker:Worker|undefined,nextId=0;
const waiting=new Map<number,{resolve:(r:Response)=>void;reject:(e:unknown)=>void;cleanup:()=>void}>();
export function catalogFetch(url:string,options:{signal?:AbortSignal;searchText?:string;allowSerial?:boolean}={}):Promise<Response>{
 if(options.signal?.aborted)return Promise.reject(new DOMException('Aborted','AbortError'));
 if(!worker){worker=new Worker(new URL('./catalog.worker.ts',import.meta.url),{type:'module'});worker.onmessage=({data})=>{const p=waiting.get(data.requestId);if(p){waiting.delete(data.requestId);p.cleanup();p.resolve(new Response(JSON.stringify(data.body),{status:data.status,headers:{'Content-Type':'application/json'}}));}};worker.onerror=()=>{for(const p of waiting.values()){p.cleanup();p.reject(new Error('Could not load the installed catalog.'));}waiting.clear();worker?.terminate();worker=undefined;};}
 return new Promise((resolve,reject)=>{const requestId=++nextId;const abort=()=>{waiting.delete(requestId);reject(new DOMException('Aborted','AbortError'));};const cleanup=()=>options.signal?.removeEventListener('abort',abort);waiting.set(requestId,{resolve,reject,cleanup});options.signal?.addEventListener('abort',abort,{once:true});worker!.postMessage({requestId,url,searchText:options.searchText,allowSerial:options.allowSerial});});
}
