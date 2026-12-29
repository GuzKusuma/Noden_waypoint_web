export const rooms=[
 [0,2,2,2,'Food court'],[3,2,2,2,'Convenience store'],[6,2,1,2,'Restrooms'],[8,2,2,2,'Lounge'],
 [0,5,2,2,'Currency exchange'],[3,5,1,2,'ATM'],[6,5,2,2,'Information'],[9,5,1,2,'Lift'],
 [0,8,3,1,'Check-in A'],[6,8,3,1,'Check-in B']]
export const places=[
 ['Restrooms',46],['Food court',41],['Accessible lift',79],['Convenience store',43],['Currency exchange',71],['Information',76],['Check-in A',91],['Check-in B',97],['ATM',73],['Lounge',48],['Gate A1',1],['Gate A2',4],['Gate A3',8],['Entrance',94],['Escalator',72],
 ['Restrooms',146],['Sky café',141],['Accessible lift',179],['Duty free',143],
 ['Bookshop',171],['Transfer desk',176],['Family room',191],['Quiet room',197],
 ['ATM',173],['Sky lounge',148],['Gate B1',101],['Gate B2',104],['Gate B3',108],['Escalator',172]]
export const level=n=>n>=100?2:1
export const connectors={lift:79,escalator:72}
export const placeAt=n=>places.findIndex(([,cell])=>cell===n)
export const transfers=p=>p.slice(1).filter((n,i)=>level(n)!==level(p[i])).length
export const distance=p=>(p.length-1-transfers(p))*10
export const segment=p=>p.filter(n=>level(n)===level(p[0]))
export const connectorFor=n=>n%100===79?'lift':'escalator'
rooms.push([2,5,1,2,'Escalator'])
export const free=n=>n>=0&&n<200&&!rooms.some(([x,y,w,h])=>n%10>=x&&n%10<x+w&&Math.floor((n%100)/10)>=y&&Math.floor((n%100)/10)<y+h)
export function route(a,b,via){
 if(level(a)!==level(b)){
 const connect=cell=>[...route(a,cell+(level(a)-1)*100),...route(cell+(level(b)-1)*100,b)]
 if(via)return connect(connectors[via])
 const options=Object.values(connectors).map(connect)
 return options.sort((x,y)=>x.length-y.length)[0]
 }
 return walk(a,b)
}
// Both floors share the same layout. Store one parent byte per cell and origin.
const trees=[]
function walk(a,b){
 const start=a%100,end=b%100,offset=a-start
 let parent=trees[start]
 if(!parent){
 parent=trees[start]=new Int8Array(100).fill(-1)
 const queue=new Uint8Array(100)
 queue[0]=parent[start]=start
 for(let head=0,tail=1;head<tail;head++){
 const n=queue[head]
 for(const m of [n-10,n+1,n-1,n+10]){
 if(parent[m]!==-1||Math.abs(n%10-m%10)>1||!free(m))continue
 parent[m]=n
 queue[tail++]=m
 }
 }
 }
 if(parent[end]===-1)return [a]
 const path=[]
 for(let n=end;n!==start;n=parent[n])path.push(n+offset)
 path.push(a)
 return path.reverse()
}
