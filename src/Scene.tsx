import {useRef} from 'react'
type P=[number,number,number]
export default function Scene({angle,setAngle,pitch,camera,match,scenario,zoom}:{angle:number,setAngle:(x:number)=>void,pitch:number,camera:number,match:boolean,scenario:number,zoom:number}){
const drag=useRef<number|null>(null)
const a=angle*Math.PI/180,s=Math.sin(a),c=Math.cos(a),r=pitch/12,h=3.4+4*r
const p=([x,y,z]:P)=>[+(380+39*zoom*(x*c+y*s)).toFixed(2),+(match?291:322)+39*zoom*(.46*(x*s-y*c)-.888*(z-1.6))]
const ps=(q:P[])=>q.map(v=>p(v).join(',')).join(' ')
let shapes:React.ReactNode[]=[]
const poly=(q:P[],fill:string,stroke='none',width=1)=>shapes.push(<polygon key={shapes.length} points={ps(q)} fill={fill} stroke={stroke} strokeWidth={width}/>)
const line=(q:P[],stroke:string,width=1,dash='')=>shapes.push(<polyline key={shapes.length} points={ps(q)} fill="none" stroke={stroke} strokeWidth={width} strokeDasharray={dash}/>)
const ground=(x:number,y:number,X:number,Y:number,color:string)=>poly([[x,y,0],[X,y,0],[X,Y,0],[x,Y,0]],color)
ground(-4.3,-5.24,4.4,5.25,'#c7d0d5')
ground(-.8,-7.3,.8,-5.23,'#d4dce1')
for(let i=0;i<4;i++)line([[-.8,-5.5-i*.5,.01],[.8,-5.5-i*.5,.01]],'#f8fafc',1.8)
poly([[-3.8,-4.8,0],[3.8,-4.8,0],[3.8,-4.8,3.4],[0,-4.8,h],[-3.8,-4.8,3.4]],'#fffaf1','#bcc7cc')
poly([[3.8,-4.8,0],[3.8,4.8,0],[3.8,4.8,3.4],[3.8,-4.8,3.4]],'#c5ced1')
for(let z=.14;z<3.36;z+=.18){line([[-3.8,-4.8,z],[3.8,-4.8,z]],'#dddcd6',.7);line([[3.8,-4.8,z],[3.8,4.8,z]],'#aab7bf',.7)}
function windowAt(t:number,side=false,door=false){
const v=(k:number,z:number):P=>side?[3.81,t+k,z]:[t+k,-4.81,z]
let b=door?0:.89
poly([v(-.64,b),v(.64,b),v(.64,2.52),v(-.64,2.52)],door?'#2a5366':'#456374','#ffffff',3)
if(!door){line([v(0,b),v(0,2.52)],'#f4f4ef',2);line([v(-.64,1.8),v(.64,1.8)],'#f4f4ef',2)}
else line([v(.39,1),v(.39,1.18)],'#ffda85',3)
}
windowAt(0,false,true);windowAt(-2.27);windowAt(2.27);[-3.2,-1.16,1.16,3.2].forEach(t=>windowAt(t,true))
const roof=(x:number,y:number):P=>[x,y,h-Math.abs(x)*r]
for(const sign of [-1,1]){
const f=(x:number,y:number)=>roof(x*sign,y)
const down=(x:number,y:number):P=>[x*sign,y,h-x*r-.15]
poly([f(0,-5),f(4,-5),down(4,-5),down(0,-5)],'#fdfefe','#aab4bf')
poly([f(4,-5),f(4,5),down(4,5),down(4,-5)],'#aab7bf')
poly([f(0,-5),f(4,-5),f(4,5),f(0,5)],sign<0?'#788da3':'#435c76')
for(let i=0;i<18;i++){
const x=4*i/18,X=x+4/18
line([f(x,-5),f(x,5)],'#283e5380',1.6);line([f(x+.027,-5),f(x+.027,5)],'#ffffff3b',1)
for(let j=0;j<20;j++){
let y=-5+j*.5+i%2*.25
line([f(x,y),f(X,y)],'#192a4055',.8)
if((i*3+j*13)%7<2)poly([f(x,y),f(X,y),f(X,Math.min(y+.5,5)),f(x,Math.min(y+.5,5))],'#ffffff0d')
}}
}
line([roof(0,-5),roof(0,5)],'#2e4359',6);line([roof(0,-5),roof(0,5)],'#a5b3bf',2)
poly([roof(.8,-3.9),roof(2,-3.9),roof(2,-2.35),roof(.8,-2.35)],'#92cbde','#dce9ef',4)
line([roof(.8,-3.15),roof(2,-3.15)],'#fff',2)
let [vx,vy]=p(roof(2.4,2.75));shapes.push(<g key="vent"><ellipse cx={vx} cy={vy} rx="13" ry="7" fill="#243849"/><rect x={vx-7} y={vy-16} width="14" height="16" fill="#9aabba"/><ellipse cx={vx} cy={vy-16} rx="7" ry="4" fill="#2a3e50" stroke="#fff"/></g>)
const point=roof(2,-.8),cam:P=[camera,-.8,10],q=(10-3.4)/(10-point[2]),flat:P=[camera+(2-camera)*q,-.8,3.4]
if(!match){poly([cam,roof(.6,-2),roof(3.55,-2),roof(3.55,1),roof(.6,1)],'#6095ff29')
for(let x of [.6,3.55])for(let y of [-2,1])line([cam,roof(x,y)],'#5288ff',1,'4 4')
line([cam,point],'#195cf5',3);line([point,flat],'#fc9e38',3,'4 3')}
const marker=(v:P,label:string,color:string,dy:number)=>{
const [x,y]=p(v)
return <g key={label} transform={`translate(${x},${y})`}><circle r="14" fill={color} opacity=".22"/><circle r="7" fill={color} stroke="white" strokeWidth="2.5"/><path d={`M0 0 V${dy}`} stroke={color}/><rect x="-32" y={dy-12} width="64" height="24" rx="6" fill={color}/><text textAnchor="middle" y={dy+5} fill="white" fontWeight="bold" fontSize="13">{label}</text></g>}
const [cx,cy]=p(cam)
return <svg className="scene" viewBox={`0 ${match?0:Math.min(0,p(cam)[1]-26)} 760 520`} onPointerDown={e=>{drag.current=e.clientX;e.currentTarget.setPointerCapture(e.pointerId)}} onPointerMove={e=>{if(drag.current!==null){setAngle(Math.max(15,Math.min(70,angle+(e.clientX-drag.current)*.35)));drag.current=e.clientX}}} onLostPointerCapture={()=>drag.current=null}>
{shapes}{!match?<><g transform={`translate(${cx},${cy})`} fill="#162f4a"><path d="M-23 -8L23 8M23 -8L-23 8" stroke="#162f4a" strokeWidth="5"/>{[-23,23].map(x=>[-9,9].map(y=><ellipse key={x+'-'+y} cx={x} cy={y} rx="14" ry="4" fill="#40566c" opacity=".8"/>))}<rect x="-12" y="-9" width="24" height="19" rx="6"/><circle cy="7" r="5" fill="#498dff" stroke="white" strokeWidth="2"/></g>{marker(flat,'Flat','#bc580e',42)}{marker(point,'Roof','#195ae6',-38)}</>:<>{marker(point,'A','#1a5bea',33)}{scenario!==3&&marker(scenario===1?roof(-2,-.8):roof(2,-.8+(scenario===2?.13:.03)),'B','#8050cc',-37)}</>}
</svg>
}
