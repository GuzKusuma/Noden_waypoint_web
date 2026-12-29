// Heading is clockwise from north. Keep angles unwrapped across the 0° boundary.
export const heading=delta=>({1:90,10:180,'-1':-90,'-10':0})[delta]
export function arc(from,to){
 return ((to-from)%360+540)%360-180
}
export function ease(t){
 t=Math.max(0,Math.min(1,t))
 return t*t*(3-2*t)
}
// Blend the two legs over 0.8 grid cells, half on each side of a corner.
export function bearing(start,straight,next,t){
 const forward=start+arc(start,straight)
 const exit=next==null?0:arc(forward,next)/2
 return start+(forward-start)*(2*ease(.5+t/.8)-1)+exit*2*ease((t-.6)/.8)
}
export function progress(t,enter,exit){
 // Preserve linear motion on straight runs and slow down slightly around corners.
 const u=1-t
 return t+(enter?-.42*t*u*u:0)+(exit?.42*t*t*u:0)
}
