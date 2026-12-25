// Each demo identity owns exactly one inspection and one stable finding, F1.
export const fresh = () => ({ runs: [], edits: [] })
export const accounts = () => ['Atlas','Birch'].map(org=>({ org,key:crypto.randomUUID(),ref:crypto.randomUUID() }))
export function apply(session, state, body, schedule) {
  const { action, ref, version, decision, fault } = body
  if (!session) return [401, {}]
  if (ref !== session.ref) return [404, {message:'Inspection unavailable'}]
  if (action === 'read') return [200,state]
  if (action === 'review' && ['Rejected','Confirmed','Pending'].includes(decision)) {
    if (!state.runs.some(run=>run.pixels!=null)) return [409,{}]
    state.edits.unshift({id:state.edits.length+1,decision,created:Date.now(),ref})
    return [201,{decision}]
  }
  if (action !== 'run' || ![1,2].includes(version)) return [400,{}]
  const id = ref+'-v'+version
  const old = state.runs.find(run=>run.version===version)
  if (old && old.status!=='Retry needed' && (old.status==='Complete'||Date.now()-old.created<20000)) {
    return [202,{id,duplicate:true}]
  }
  const run = {id,ref,version,created:Date.now(),status:'Queued',attempts:(old?.attempts||0)+1,
    pixels:old?.pixels??null, cutoff:version===1?70:90}
  state.runs = [...state.runs.filter(r=>r.version!==version),run].sort((a,b)=>a.version-b.version)
  schedule({...run,fault:!!fault&&!old})
  return [202,{id,duplicate:false}]
}
export async function processRun(job,mutate,delay=ms=>new Promise(r=>setTimeout(r,ms))){
  for (const [ms,status] of [[550,'Running'],[850,'Written'],[430,job.fault?'Retry needed':'Complete']]) {
    await delay(ms)
    await mutate(state=>{
      const run=state.runs.find(r=>r.id===job.id && r.attempts===job.attempts)
      if(!run)return
      if(status==='Written'){
        run.pixels ??= Array.from({length:256},(_,i)=>(i%16*11+Math.floor(i/16)*13)%101).filter(n=>n>=job.cutoff).length
      }
      run.status=status
    })
  }
}
