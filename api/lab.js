import pg from 'pg'
import {waitUntil} from '@vercel/functions'
import {accounts,apply,fresh,processRun} from '../lib/actions.js'

const url=process.env.DATABASE_URL
const pool=url?new pg.Pool({connectionString:url,max:3,connectionTimeoutMillis:5000}):null
async function locked(key,fn) {
  const client=await pool.connect()
  try {
    await client.query('BEGIN')
    const {rows:[row]}=await client.query('SELECT ref, history FROM rill_demo WHERE token=$1 FOR UPDATE',[key])
    if(!row){await client.query('ROLLBACK');return [401,{}]}
    const before=JSON.stringify(row.history)
    const result=fn(row.history,row)
    const next=JSON.stringify(row.history)
    if(next!==before)await client.query('UPDATE rill_demo SET history=$2 WHERE token=$1',[key,next])
    await client.query('COMMIT')
    return result
  } catch(e) {await client.query('ROLLBACK');throw e}
  finally {client.release()}
}
export default async function handler(req,res) {
  res.setHeader('Cache-Control','private, no-store')
  if(req.method!=='POST')return res.status(405).json({})
  if(!pool||process.env.VITE_USE_API!=='true')return res.status(503).json({message:'Server mode disabled'})
  if(!req.headers['content-type']?.startsWith('application/json'))return res.status(415).json({})
  try {
    const body=req.body
    if(body?.action==='new'){
      const users=accounts()
      await pool.query('CREATE TABLE IF NOT EXISTS rill_demo (token text PRIMARY KEY, ref text UNIQUE NOT NULL, history jsonb NOT NULL, created_at timestamptz DEFAULT now())')
      await pool.query('INSERT INTO rill_demo(token,ref,history) VALUES ($1,$2,$5),($3,$4,$5)',[users[0].key,users[0].ref,users[1].key,users[1].ref,JSON.stringify(fresh())])
      return res.status(200).json(users)
    }
    const key=req.headers['x-lab-key']
    if(!key||!body)return res.status(401).json({})
    let job
    const [status,data]=await locked(key,(state,session)=>apply(session,state,body,j=>{job=j}))
    if(job)waitUntil(processRun(job,mutate=>locked(key,mutate)))
    return res.status(status).json(data)
  } catch {return res.status(500).json({message:'Unable to process demo request'})}
}
