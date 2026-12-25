import test from 'node:test'
import assert from 'node:assert/strict'
import {accounts,apply,fresh,processRun} from './lib/actions.js'
import handler from './api/lab.js'
test('two versions, lost acknowledgement, review retention and tenant boundary',async()=>{
 const [a,b]=accounts(), state=fresh()
 const jobs=[]
 const call=(action,extra={})=>apply(a,state,{action,ref:a.ref,...extra},j=>jobs.push(j))
 const finish=()=>processRun(jobs.shift(),mutate=>mutate(state),async()=>{})
 assert.equal(call('run',{version:1})[0],202)
 await finish()
 assert.equal(call('review',{decision:'Rejected'})[0],201)
 const original=structuredClone(state.edits)
 call('run',{version:2,fault:true})
 await finish()
 assert.equal(state.runs[1].status,'Retry needed')
 call('run',{version:2})
 for(let n=0;n<10;n++)assert.equal(call('run',{version:2})[1].duplicate,true)
 await finish()
 assert.deepEqual(state.runs.map(r=>[r.status,r.attempts,r.pixels]),[['Complete',1,76],['Complete',2,28]])
 for(const action of ['read','run','review'])assert.equal(call(action,{ref:b.ref,version:1,decision:'Confirmed'})[0],404)
 assert.deepEqual(state.edits,original)
 assert.equal(jobs.length,0)
})
test('browser API adapter saves and reads a completed job',async()=>{
 globalThis.localStorage=new class extends Map {getItem(k){return this.get(k)} setItem(k,v){this.set(k,v)}}
 const {build}=await import('vite');const [{output}]=await build({configFile:false,logLevel:'error',define:{'import.meta.env.VITE_USE_API':'false'},build:{write:false,lib:{entry:'src/client.ts',formats:['es']}}});const {api,storageKey}=await import('data:text/javascript;base64,'+Buffer.from(output[0].code).toString('base64'))
 const users=await (await api(null,'new')).json()
 localStorage.setItem(storageKey,JSON.stringify(users))
 assert.equal((await api(users[0],'run',{version:1})).status,202)
 await new Promise(r=>setTimeout(r,2200))
 const result=await (await api(users[0],'read')).json()
 assert.equal(result.runs[0].pixels,76)
 assert.equal((await api(users[1],'read',{ref:users[0].ref})).status,404)
})
