import {free} from './model.js'
// A GPS fix is relative to a confirmed landmark, never an airport coordinate.
export function locate(anchor,fix,previous){
 const {latitude,longitude,accuracy}=fix
 if(![latitude,longitude,accuracy].every(Number.isFinite)||accuracy<0||accuracy>5)return {error:'Weak signal'}
 if(!anchor)return {cell:previous}
 const x=anchor.cell%10+(longitude-anchor.longitude)*11132*Math.cos(anchor.latitude*Math.PI/180)
 const z=Math.floor(anchor.cell/10)-(latitude-anchor.latitude)*11132
 if(x<-.5||x>9.5||z<-.5||z>9.5)return {error:'Outside the map'}
 const cell=Math.round(z)*10+Math.round(x)
 if(!free(cell))return {error:'Inside a room'}
 if(Math.max(Math.abs(x-Math.round(x)),Math.abs(z-Math.round(z)))*10+accuracy>5)return {error:'Between paths'}
 if(Math.abs(previous%10-cell%10)+Math.abs(Math.floor(previous/10)-Math.floor(cell/10))>1)return {error:'Location jumped'}
 return {cell}
}
