import {useEffect,useState} from 'react'
import {Box,ScanLine,Workflow,Layers,ShieldCheck,ArrowRight,RotateCcw,Plus,Minus,Move3d,ChevronDown,Play,Check,LockKeyhole,Download,X,BookOpen,SlidersHorizontal} from 'lucide-react'
import Scene from './Scene'
type Account={org:string,key:string,ref:string}
type Run={version:number,status:string,pixels:number|null,attempts:number,created:number}
type Data={runs:Run[],edits:{decision:string,created:number,id:number}[]}
const tabs=['Aerial geometry','View matching','Processing','Predictions','Tenant access']
const titles=['Roof localization','Match two observations','Process an inspection','Review prediction history','Test tenant isolation']
const intros=['Compare where a camera ray lands on a flat plane and a pitched roof.','Decide whether two look-alike marks belong to the same finding.','Submit a job, interrupt delivery after the write, then replay it.','Compare model outputs and keep human corrections across reruns.','Try reading or changing the other organization’s inspection.']
const icons=[Box,ScanLine,Workflow,Layers,ShieldCheck]
const empty:Data={runs:[],edits:[]}
import {api,storageKey,server} from './client'
const time=(x:number)=>new Date(x).toLocaleTimeString()
function Slider({name,value,min,max,set,unit}:{name:string,value:number,min:number,max:number,set:(n:number)=>void,unit:string}){return <label className="slider"><span>{name}<strong>{value}{unit}</strong></span><input type="range" min={min} max={max} value={value} onChange={e=>set(+e.target.value)}/></label>}
export default function Page(){
const [tab,T]=useState(0),[pitch,P]=useState(6),[angle,A]=useState(36),[camera,C]=useState(-2),[zoom,Z]=useState(1),[scenario,S]=useState(1),[radius,R]=useState(8)
const [accounts,B]=useState<Account[]>([]),[org,O]=useState(0),[data,D]=useState<Data>(empty),[msg,M]=useState(''),[error,E]=useState(''),[ver,V]=useState(1),[fault,F]=useState(false),[busy,W]=useState(false),[checks,K]=useState<string[]>([]),[guide,G]=useState(false)
const acct=accounts[org],run=data.runs.find(x=>x.version===ver),decision=data.edits[0]?.decision||'Pending'
const active=data.runs.some(x=>['Queued','Running','Written'].includes(x.status)&&Date.now()-x.created<21000)
function go(i:number){M('');T(i);G(false)}
function reset(){P(6);A(36);C(-2);Z(1);S(1);R(8)}
async function init(fresh=false){
try{E('');const prev=localStorage.getItem(storageKey)
if(prev&&!fresh){B(JSON.parse(prev));return}
const r=await api(null,'new');if(!r.ok)throw Error();const v=await r.json() as Account[];localStorage.setItem(storageKey,JSON.stringify(v));B(v);D(empty);O(0);V(1);F(false);K([]);M('');reset();G(false);T(0)
}catch{E('Unable to open the demo workspace. Check the connection and allow browser storage.')}}
useEffect(()=>{init()},[])
const [tick,U]=useState(0)
useEffect(()=>{if(!acct)return;let live=true;let timer:any
async function read(){try{const r=await api(acct,'read');if(!r.ok)throw Error();const d:Data=await r.json();if(!live)return;D(d);E('');if(d.runs.some(x=>['Queued','Running','Written'].includes(x.status)&&Date.now()-x.created<21000))timer=setTimeout(read,420)}catch{if(live)E('Could not read inspection history. Retry or start a fresh workspace.')}}
read();return ()=>{live=false;clearTimeout(timer)}},[acct,tick])
async function act(action:string,decision?:string){
if(!acct||busy)return;W(true);M('')
try{if(action==='probe'){
const results=[]
for(const [action,label] of [['read','Read history'],['run','Run model'],['review','Edit review']]){
const r=await api(acct,action,{ref:accounts[1-org].ref,version:1,decision:'Rejected'})
results.push(label+' · '+r.status+(r.status===404?' denied':' unexpected response'))
}K(results)
}else{
const repeat=action==='repeat';const rows=await Promise.all(Array.from({length:repeat?10:1},()=>api(acct,repeat?'run':action,{version:ver,fault:!repeat&&fault&&run?.status!=='Retry needed',decision})))
if(rows.some(r=>!r.ok))throw Error()
const res=await Promise.all(rows.map(r=>r.json())) as {duplicate:boolean}[]
M(repeat?res.filter(x=>x.duplicate).length+' duplicate requests ignored.':action==='review'?'Review event saved.':res[0].duplicate?'Run already registered.':'202 Accepted · v'+ver+' queued')
F(false);U(x=>x+1)
}}catch{E('Request failed. Check your connection and retry.')}finally{W(false)}}
const distance= Math.abs((2-camera)*((6.6/(6.6-pitch/6))-1))
const match=scenario===3?'Needs context':scenario===1?'Separate':(scenario===0?3:13)<radius?'Link candidate':'Review'
const stale=run&&['Queued','Running','Written'].includes(run.status)&&!active
const button=(i:number,label:string)=><button className="primary" onClick={()=>go(i)}>{label}<ArrowRight size={17}/></button>
return <>
<header><div className="wrap bar"><div className="brand"><svg width="35" height="35" viewBox="0 0 36 36"><rect width="36" height="36" rx="10" fill="#215bf0"/><path d="M7 17L18 9L29 17M7 23L18 15L29 23M13 25L18 21L23 25" stroke="white" fill="none" strokeWidth="2.6"/></svg>Rill <span>Inspection Lab</span></div>
<div className="actions"><button className="ghost" onClick={()=>G(true)}><BookOpen/>Guide</button><label className="org"><Layers/><select aria-label="Organization" disabled={!acct||busy} value={org} onChange={e=>{O(+e.target.value);K([]);D(empty);M('');F(false)}}><option value="0">Atlas</option><option value="1">Birch</option></select><ChevronDown/></label></div></div></header>
<main className="wrap">
<nav>{tabs.map((x,i)=>{const Icon=icons[i];return <button key={x} className={tab===i?'on':''} onClick={()=>go(i)}><Icon/>{x}</button>})}</nav>
<section className="heading"><div><h1>{titles[tab]}</h1><p>{intros[tab]}</p></div><span className="badge"><i/> {server?'Synthetic demo':'Browser simulation'}</span></section>
{error&&<aside>{error} <button onClick={()=>{init();U(x=>x+1)}}>Retry</button> <button onClick={()=>init(true)}>Fresh workspace</button></aside>}
<div className="layout">
{tab<2?<><div className="panel viewer"><div className="viewbar"><span className="chip"><Box/>Gable roof 01</span><button aria-label="Reset view" title="Reset view" onClick={reset}><RotateCcw/></button></div>
<Scene {...{pitch,angle,zoom,camera,scenario}} setAngle={A} match={tab===1}/>
<div className="controls"><div><Move3d/>Drag to rotate</div><div className="zoom"><button aria-label="Zoom out" disabled={zoom<=.8} onClick={()=>Z(z=>+(z-.1).toFixed(1))}><Minus/></button>{Math.round(zoom*100)}%<button aria-label="Zoom in" disabled={zoom>=1.2} onClick={()=>Z(z=>+(z+.1).toFixed(1))}><Plus/></button></div></div></div>
<div className="panel side"><h2><SlidersHorizontal/>{tab?'Matching rules':'Scene controls'}</h2>
{tab===0?<><Slider name="Roof pitch" unit=" / 12" value={pitch} min={0} max={10} set={P}/><Slider name="Camera offset" unit=" m" value={camera} min={-3} max={3} set={C}/><Slider name="View angle" unit="°" value={angle} min={15} max={70} set={A}/>
<div className="metric"><label>Horizontal offset</label><b>{(distance*100).toFixed(1)} <small>cm</small></b><p>Distance between the two projections for a camera 10 m above ground.</p></div>
{button(1,'Compare two views')}</>:<>
<label>Observation pair<select className="wide" value={scenario} onChange={e=>S(+e.target.value)}>{['Same mark · 3 cm drift','Opposite roof slopes','Nearby marks · 13 cm apart','Missing camera pose'].map((l,i)=><option key={i} value={i}>{l}</option>)}</select></label>
<Slider name="Link radius" min={2} max={18} unit=" cm" set={R} value={radius}/>
<div className="metric"><label>Association decision</label><b className="sm">{match}</b><p>{scenario===1?'Different verified slopes rule out a match, even with identical textures.':scenario===3?'B cannot be placed. Request a wider view showing a known landmark.':match==='Review'?'Distance meets or exceeds the cutoff. Hold both records for review.':scenario===2?'False merge risk. These are distinct marks. Reduce the radius.':'Both coordinates fall within the selected radius on one face.'}</p></div>{button(2,'Process inspection')}</>}
</div></>:<>
<div className="panel board"><div className="row"><h2>{acct?.org} / Inspection {org?'202':'101'}</h2><span className="tag">{decision}</span></div>
{tab===4?<><h3>Organization boundary</h3><p>Using the {acct?.org} demo identity. The target belongs to {org?'Atlas':'Birch'}. Only the target identifier is sent with your current session key.</p>{['Read history','Run model','Edit review'].map((x,i)=><div className="test" key={i}><LockKeyhole/>{checks[i]||x+' · awaiting test'}</div>)}</>:<>
<div className="masks">{[1,2].map(n=>{const x=data.runs.find(r=>r.version===n);return <div className={'mask '+(n===ver?'sel':'')} key={n} onClick={()=>V(n)}><div className="row"><strong>Model v{n}</strong><small>Cutoff {n===1?70:90}</small></div>
<div className="map">{Array.from({length:256},(_,i)=><i key={i} style={{background:x?.pixels!=null&&(i%16*11+Math.floor(i/16)*13)%101>=(n===1?70:90)?'#2a63ef':'#e0e6ef'}}/>)}</div>
<strong>{x?.pixels??'—'} pixels</strong><p>{x?.status||'No run yet'}{x?' · Attempt '+x.attempts:''}</p></div>})}</div>
<p>Both versions threshold the same synthetic 16 × 16 score map.</p>
<h3>Reviewer history · Finding F1</h3>
{data.edits.length===0?<p>No corrections recorded.</p>:data.edits.map(e=><div className="event" key={e.id}><Check/>{e.decision}<small>{time(e.created)}</small></div>)}</>}
</div>
<div className="panel side">{tab===4?<><h2><ShieldCheck/>Access tests</h2><p>Switch organizations in the header to inspect a separate history, or test all three requests here.</p><div className="metric"><label>Requests denied</label><b>{checks.filter(x=>x.includes('denied')).length} / 3</b><p>{server?'404 hides inspection existence.':'Local simulation only. No server access control.'} Both test identities are available in this browser.</p></div><button className="primary" disabled={!acct||busy} onClick={()=>act('probe')}>Test other tenant<Play/></button><button onClick={()=>go(0)}>Back to roof</button></>:<>
<h2>{tab===2?<Workflow/>:<Layers/>}{tab===2?'Run settings':'Review finding'}</h2>
<div className="seg">{[1,2].map(n=><button key={n} className={ver===n?'chosen':''} onClick={()=>{V(n);M('')}}>Model v{n}</button>)}</div>
{tab===2?<><label className="check"><input type="checkbox" checked={fault} disabled={!!run} onChange={e=>F(e.target.checked)}/>Lose acknowledgement</label><p>Enable before a new run to interrupt the worker after writing its prediction, then retry.</p>
<button className="primary" disabled={!acct||busy||active||run?.status==='Complete'} onClick={()=>act('run')}>{run?.status==='Retry needed'||stale?'Retry delivery':active?'Processing…':run?.status==='Complete'?'Run complete':ver===1?'Submit inspection':'Reprocess with v2'}<Play/></button>
<button disabled={busy||run?.status!=='Complete'} onClick={()=>act('repeat')}>Send 10 duplicates</button>
{button(3,'Review prediction')}</>:<>
<p>Review the finding once. Corrections persist independently of both model versions.</p>
{['Rejected','Confirmed','Pending'].map((d,i)=><button key={d} disabled={busy||!data.runs.some(r=>r.pixels!=null)||d===decision} onClick={()=>act('review',d)}>{['Reject finding','Confirm finding','Reopen review'][i]}</button>)}
<button onClick={()=>{V(2);go(2)}}>Open v2 processing</button>{button(4,'Test tenant access')}</>}
{msg&&<p role="status">{msg.endsWith('queued')&&run?'HTTP 202 · v'+ver+' · '+run.status:msg}</p>}</>}
</div></>}
</div>
<footer><span>Rill Lab &nbsp; / &nbsp; {tab<2?'Simulated camera and roof geometry':server?'Demo identities · Server-backed history':'Browser simulation · Local history'}</span><button className="ghost" disabled={!acct} onClick={()=>{let el=document.createElement('a');el.href=URL.createObjectURL(new Blob([JSON.stringify({demo:true,org:acct.org,pitch,camera,offsetCm:distance*100,scenario,radius,match,...data,checks},null,2)],{type:'application/json'}));el.download='rill-lab.json';el.click();setTimeout(()=>URL.revokeObjectURL(el.href),5000)}}><Download/>Export JSON</button></footer>
</main>
{guide&&<div className="overlay" onClick={()=>G(false)}><div className="panel modal" role="dialog" aria-label="Demo guide" onClick={e=>e.stopPropagation()}><div className="row"><h2>Try a full inspection</h2><button onClick={()=>G(false)} aria-label="Close"><X/></button></div>
<ol>{['Drag the roof and change pitch to see projection error.','Compare opposite slopes and nearby defects.','Submit v1 and wait for the worker to finish.','Reject the finding. Open v2 processing and enable lost acknowledgement. Retry delivery and check the rejection.','Test access from the other organization.'].map((x,i)=><li key={i}><button className="ghost" onClick={()=>go(i)}>{tabs[i]} →</button><p>{x}</p></li>)}</ol><p>Independent simulation. No real photos, trained models or production credentials. Starting fresh replaces this browser’s demo keys.</p><button className="primary" onClick={()=>init(true)}>Start fresh workspace<RotateCcw/></button></div></div>}
</>}
