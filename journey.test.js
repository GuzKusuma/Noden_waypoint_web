import test from 'node:test'
import assert from 'node:assert/strict'
import {places,route,free,distance,transfers,level} from './model.js'
import {results,steps,eta} from './journey.js'
import {locate} from './gps.js'
test('All two-level routes stay in open cells and directions cover the route',()=>{
 let count=0
 for(let n=0;n<200;n++)if(free(n))for(const [,to] of places){
 const path=route(n,to)
 assert.equal(path.at(-1),to)
 assert.ok(path.every(free))
 assert.equal(steps(path).filter(row=>Math.abs(row.delta)!==100).reduce((sum,row)=>sum+Number(row.text.match(/\d+/)[0]),0),distance(path))
 assert.equal(transfers(path),Number(level(n)!==level(to)))
 count++
 }
 assert.equal(count,132*29)
})
test('Aliases, typos, nearby ordering and sub-minute estimates',()=>{
 for(const [q,id] of Object.entries({wc:0,toilet:0,bathrom:0,restroms:0,minimarket:3,'money changer':4,'checkin b':7,'A3':12}))assert.equal(results(q,94)[0].i,id)
 const nearby=results('',94)
 assert.ok(nearby.every((x,i)=>!i||x.distance>=nearby[i-1].distance))
 assert.equal(eta(10),'Less than 1 min')
 assert.equal(results('not a real gate',94).length,0)
})
test('GPS ignores weak, ambiguous, blocked, off-map or discontinuous readings',()=>{
 const a={latitude:0,longitude:0,cell:94}
 const sample=(east,north,accuracy=2)=>locate(a,{latitude:north/111320,longitude:east/111320,accuracy},94)
 assert.equal(sample(0,0).cell,94)
 assert.equal(sample(10,0).cell,95)
 assert.equal(sample(0,10).cell,84)
 assert.equal(sample(0,0,25).error,'Weak signal')
 assert.equal(sample(5,0).error,'Between paths')
 assert.equal(sample(0,30).error,'Location jumped')
 assert.equal(sample(20,10).error,'Inside a room')
 assert.equal(sample(0,-10).error,'Outside the map')
})
test('Turn instructions are relative to the last confirmed heading',()=>{
 assert.equal(steps([44,45],-10)[0].text,'Turn right for 10 m')
 assert.equal(steps([45,35],1)[0].text,'Turn left for 10 m')
 assert.equal(steps([44,45],1)[0].text,'Continue straight for 10 m')
})


test('Each transfer choice works in both directions, including a zero-walk transfer',()=>{
 for(const [mode,cell] of [['lift',79],['escalator',72]]){
 for(const [start,end] of [[94,108],[108,94],[cell,100+cell]]){
 const path=route(start,end,mode)
 assert.equal(transfers(path),1)
 assert.ok(path.includes(cell)&&path.includes(cell+100))
 assert.ok(steps(path).some(x=>x.text==='Take the '+mode+' to Floor '+level(end)))
 }
 assert.equal(distance(route(cell,100+cell,mode)),0)
 }
})

import {heading,arc,bearing,progress} from './motion.js'
test('Heading wraps around north and takes the short arc around corners',()=>{
 assert.equal(heading(-10),0)
 assert.equal(heading(1),90)
 assert.equal(heading(10),180)
 assert.equal(heading(-1),-90)
 assert.equal(arc(270,0),90)
 assert.equal(arc(-270,0),-90)
 assert.equal(arc(179,-179),2)
 assert.equal(arc(-179,179),-2)
})
test('Camera heading stays continuous through all four turn directions',()=>{
 for(const angle of [0,90,180,270,-90,-180])for(const turn of [-90,90]){
 const next=angle+turn
 const atCorner=bearing(angle,angle,next,1)
 assert.ok(Math.abs(atCorner-angle-turn/2)<1e-8)
 assert.equal(bearing(atCorner,next,null,0),atCorner)
 assert.equal(bearing(atCorner,next,null,1),next)
 for(let i=0;i<100;i++){
 const a=bearing(angle,angle,next,i/100)
 const b=bearing(angle,angle,next,(i+1)/100)
 assert.ok(Math.abs(b-a)<2)
 }
 }
})
test('Travel remains continuous and monotone on straight legs and turns',()=>{
 for(const enter of [true,false])for(const exit of [true,false]){
 assert.equal(progress(0,enter,exit),0)
 assert.equal(progress(1,enter,exit),1)
 for(let i=1;i<=100;i++)assert.ok(progress(i/100,enter,exit)>progress((i-1)/100,enter,exit))
 }
})
test('Floor shortcuts return only places on that floor',()=>{
 for(const floor of [1,2]){
 const items=results('F'+floor,94)
 assert.equal(items.length,places.filter(([,n])=>level(n)===floor).length)
 assert.ok(items.every(item=>item.floor===floor))
 }
})
