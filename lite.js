// Project simple walls through the navigation camera so HTML pins stay aligned.
export function canvasMap(project){
 const domElement=document.createElement('canvas')
 const ctx=domElement.getContext('2d',{alpha:false})
 function polygon(points,color){
 ctx.beginPath()
 for(const p of points)ctx.lineTo(...p)
 ctx.closePath()
 ctx.fillStyle=color
 ctx.fill()
 }
 function box(x,z,w,d,h,opacity){
 const bottom=[[x-w,z-d],[x+w,z-d],[x+w,z+d],[x-w,z+d]].map(([x,z])=>project(x,0,z))
 const top=[[x-w,z-d],[x+w,z-d],[x+w,z+d],[x-w,z+d]].map(([x,z])=>project(x,h,z))
 ctx.globalAlpha=opacity
 for(let i=0;i<4;i++){
 const j=(i+1)%4,a=top[i],b=top[j],c=bottom[i]
 if((b[0]-a[0])*(c[1]-a[1])<(b[1]-a[1])*(c[0]-a[0]))
 polygon([a,b,bottom[j],c],i%2?side:front)
 }
 polygon(top,roof)
 ctx.strokeStyle=front
 ctx.lineWidth=.65
 ctx.stroke()
 ctx.globalAlpha=1
 }
 let roof,front,side
 return {domElement,
 setSize(w,h){domElement.width=w;domElement.height=h},
 draw(buildings,line,endDot,dark){
 roof=dark?'#7589a1':'#fff'
 front=dark?'#455772':'#afb7c2'
 side=dark?'#334358':'#8995a2'
 ctx.fillStyle=dark?'#20262e':'#edf0f3'
 ctx.fillRect(0,0,domElement.width,domElement.height)
 const blocks=buildings.map(({meshes})=>meshes[2])
 blocks.sort((a,b)=>project(a.position.x,0,a.position.z)[1]-project(b.position.x,0,b.position.z)[1])
 for(const {position:p,scale:s,material:m} of blocks)box(p.x,p.z,s.x/2,s.z/2,p.y+s.y/2,m[2].opacity<.3?.23:1)
 box(20,55,3,9,5,1)
 if(!line.visible)return
 for(const {position:p,scale:s} of line.children){
 const x=s.x/2,z=s.z/2
 polygon([[p.x-x,p.z-z],[p.x+x,p.z-z],[p.x+x,p.z+z],[p.x-x,p.z+z]].map(([x,z])=>project(x,.34,z)),'#087af4')
 }
 if(endDot.visible){
 const {x,y,z}=endDot.position
 ctx.beginPath()
 ctx.arc(...project(x,y,z),6,0,Math.PI*2)
 ctx.fillStyle='#fff'
 ctx.fill()
 ctx.strokeStyle='#087af4'
 ctx.lineWidth=3
 ctx.stroke()
 }
 }}
}
