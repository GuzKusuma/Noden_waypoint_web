import {places,route,level,distance,connectorFor,segment} from './model.js'
const synonyms=[
 'wc|toilet|toilets|bathroom|washroom|restroom|kamar mandi',
 'restaurants|food|coffee|cafe|eat|dining|makan',
 'elevator|lift|accessibility|wheelchair|accessible|difabel',
 'minimarket|mini mart|shop|snacks|groceries|store',
 'forex|money changer|money exchange|exchange|valuta',
 'help|information desk|customer service|info|bantuan',
 'checkin a|counter a','checkin b|counter b','cash|bank|cash machine',
 'waiting area|club','a1|boarding','a2|boarding','a3|boarding','exit|entry|pintu masuk'
]
const clean=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'')
function similar(a,b){
 if(a.length<4||Math.abs(a.length-b.length)>1)return false
 let i=0
 while(i<a.length&&a[i]===b[i])i++
 if(a.length===b.length)return a.slice(i+1)===b.slice(i+1)||
 (a[i]===b[i+1]&&b[i]===a[i+1]&&a.slice(i+2)===b.slice(i+2))
 return a.length>b.length?a.slice(i+1)===b.slice(i):b.slice(i+1)===a.slice(i)
}
const directory=places.map(([name,n],i)=>{
 const alias=i<14?synonyms[i]:({14:'stairs|escalators',15:synonyms[0],16:'food|cafe|coffee',17:synonyms[2],18:'shopping|store',19:'books',20:'information|help',21:'baby',22:'prayer',23:'cash',24:'lounge',25:'b1|boarding',26:'b2|boarding',27:'b3|boarding',28:'stairs|escalators'})[i]
 return [name,'f'+level(n),'level '+level(n),'floor '+level(n),...alias.split('|')].map(clean)
})
export function results(query,pos){
 const q=clean(query)
 return places.map(([name,n],i)=>{
 const words=directory[i]
 const rank=!q||words.includes(q)?0:words.some(x=>x.includes(q))?1:words.some(x=>similar(q,x))?2:3
 return {i,name,rank,distance:distance(route(pos,n)),floor:level(n)}
 }).filter(x=>x.rank<3).sort((a,b)=>a.rank-b.rank||a.distance-b.distance||Number(a.floor!==level(pos))-Number(b.floor!==level(pos)))
}
export const eta=d=>d<75?'Less than 1 min':Math.ceil(d/75)+' min'
const landmarks=[]
export function steps(path,previousDelta){
 const first=segment(path)
 if(first.length<path.length){
 const next=path.slice(first.length),via=connectorFor(first.at(-1))
 return [...steps(first,previousDelta),{delta:next[0]-first.at(-1),text:'Take the '+via+' to Floor '+level(next[0]),hint:'Floor '+level(first[0])+' → Floor '+level(next[0])},...steps(next)]
 }
 const turns=[]
 for(let i=1;i<path.length;i++){
 const delta=path[i]-path[i-1]
 if(turns.at(-1)?.delta!==delta)turns.push({delta,d:0})
 const t=turns.at(-1)
 t.d+=10;t.end=path[i]
 }
 return turns.map(({delta,d,end},i)=>{
 const dirs=[-10,1,10,-1],idx=dirs.indexOf(delta)
 const prior=i?turns[i-1].delta:previousDelta
 const rotation=(idx-dirs.indexOf(prior)+4)%4
 const turn=prior?['Continue straight','Turn right','Turn around','Turn left'][rotation]:'Go '+['north','east','south','west'][idx]
 const place=landmarks[end]??=results('',end).find(item=>item.floor===level(end))
 return {delta,text:turn+' for '+d+' m',hint:place.distance===0?'To '+place.name:place.distance<=20?'Near '+place.name:'Follow the blue line'}
 })
}
