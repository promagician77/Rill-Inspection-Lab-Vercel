import {accounts,apply,fresh,processRun} from '../lib/actions.js'
export const server = import.meta.env.VITE_USE_API === 'true'
export const storageKey = server?'rill-server-1':'rill-local-1'
type Identity={org:string,key:string,ref:string}
export async function api(a:Identity|null,action:string,o:any={}){
 const body={action,ref:a?.ref,...o}
 if(server) return fetch('/api/lab',{method:'POST',headers:{'Content-Type':'application/json','X-Lab-Key':a?.key||''},body:JSON.stringify(body)})
 if(action==='new')return Response.json(accounts())
 const user=JSON.parse(localStorage.getItem(storageKey)||'[]').find((u:Identity)=>u.key===a?.key)
 if(!user)return Response.json({}, {status:401})
 const k='rill-data-'+user.ref
 const read=()=>JSON.parse(localStorage.getItem(k)||'null')||fresh()
 const state=read()
 const [code,data]=apply(user,state,body,(job:any)=>void processRun(job,(mutate:any)=>{
   const current=read();mutate(current);localStorage.setItem(k,JSON.stringify(current))
 }))
 if(code===201||code===202)localStorage.setItem(k,JSON.stringify(state))
 return Response.json(data,{status:code as number})
}
