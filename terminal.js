import {gpu} from './display.js'
import {canvasMap} from './lite.js'
import * as T from 'three'
import {arc,bearing,ease,heading,progress} from './motion.js'

import {rooms,places,level} from './model.js'

const point=n=>new T.Vector3(n%10*10,.34,Math.floor(n%100/10)*10)
export function terminal(root,pins){
 const scene=new T.Scene(), camera=new T.PerspectiveCamera(36,1,1,600)
 const scratch=new T.Vector3()
 const renderer=gpu||canvasMap((x,y,z)=>project(scratch.set(x,y,z)))
 const modest=!gpu||navigator.hardwareConcurrency<=4||navigator.deviceMemory<=4
 let darkMode=false
 const faint=new Map(),segments=[]
 root.append(renderer.domElement)
 camera.position.set(45,119,169)
 camera.lookAt(45,0,53)
 const cube=new T.BoxGeometry(),palette=[]
 function material(light,dark,opacity=1){
 const mat=new T.MeshBasicMaterial({color:light,transparent:opacity<1,opacity,depthWrite:opacity===1})
 palette.push([mat,light,dark])
 return mat
 }
 function block(x,y,z,w,h,d,mat){
 const mesh=new T.Mesh(cube,mat)
 mesh.position.set(x,y,z);mesh.scale.set(w,h,d);scene.add(mesh)
 return mesh
 }
 const ground=material(0xf8f9fa,0x20262e),edge=material(0xc1c6cc,0x454e5b)
 const base=material(0xc1c6ce,0x303946),facade=material(0x929ba8,0x455772,.78)
 const side=material(0x697583,0x28384e,.81)
 const roof=material(0xfdfdfd,0x7589a1,.86),shadow=material(0x667383,0x03060a,.21)
 const trim=material(0xe1e4e9,0x617690,.92),glass=material(0x677788,0x253955,.72)
 const walls=[side,side,roof,base,facade,facade]
 // Extend the concourse past the frame. The apron and drop-off road establish scale.
 const apron=material(0xe0e5e9,0x18212b)
 const stripe=material(0xf8fafc,0x465263)
 const road=material(0xc9d0d6,0x303c4b)
 const paint=material(0xd0b773,0x8b825c)
 const seam=material(0xdee3e6,0x303e49)
 if(gpu){
 block(45,-.3,45,950,.12,950,apron)
 block(45,0,45,520,.12,104,ground)
 for(let z of [-7,96])block(45,.14,z,520,.18,.5,edge)
 for(let x=-150;x<220;x+=10)block(x,.07,45,.045,.01,102,seam)
 for(let z=5;z<96;z+=10)block(45,.07,z,520,.01,.045,seam)
 for(const z of [105,120]){
 block(45,-.1,z,520,.15,11,road)
 for(let x=-150;x<220;x+=8)block(x,.02,z,4,.04,.24,stripe)
 }
 for(let x=36;x<=44;x+=1.2)block(x,.04,105,.65,.05,10,stripe)
 for(const x of [10,40,80,-25,115]){
 block(x,-.12,-43,.25,.05,66,paint)
 const outline=new T.Shape()
 const coords=[[0,12],[1.25,10],[1.4,4],[11,-1],[11,-2],[1.4,.5],[1,-8],[4,-10],[4,-11],[0,-10],[-4,-11],[-4,-10],[-1,-8],[-1.4,.5],[-11,-2],[-11,-1],[-1.4,4],[-1.25,10]]
 for(const [i,[u,v]] of coords.entries())i?outline.lineTo(u,-v):outline.moveTo(u,-v)
 outline.closePath()
 const plane=new T.Mesh(new T.ShapeGeometry(outline),stripe)
 plane.rotation.x=-Math.PI/2;plane.position.set(x,.2,-21);scene.add(plane)
 }
 for(const x of [-54,-17,107,144]){
 for(const z of [23,54,80])block(x,2.5,z,17,5,15,walls)
 }
 }
 const anchors=places.map(([,n])=>point(n).setY(2))
 function volume(x,z,w,d,h){
 block(x+h*.15,.09,z+h*.11,w+h*.31,.04,d+h*.24,shadow)
 block(x,.18,z,w,.24,d,base)
 block(x,h/2+.3,z,w,h,d,walls)
 block(x,h+.35,z,w+.2,.3,d+.2,[trim,trim,roof,trim,trim,trim])
 if(!gpu||h<4)return
 const front=z+d/2
 const door=Math.min(4,w*.5)
 block(x,1.95,front+.04,door,3.45,.12,glass)
 block(x,1.95,front+.13,.12,3.45,.1,trim)
 block(x,3.72,front+.65,door+1,.3,1.6,walls).renderOrder=2
 for(const sign of [-1,1]){
 block(x+sign*(w/2-.25),h/2+.2,front+.06,.35,h,.18,trim)
 }
 if(h>7){
 block(x-w*.12,h+1.24,z-d*.17,w*.59,1.55,d*.39,walls).renderOrder=3
 block(x+w*.3,h+.95,z-d*.22,w*.14,.95,d*.23,walls).renderOrder=3
 }
 }
 const buildings=[]
 let shownLevel=1,browsing=false
 rooms.forEach(([x,z,w,d],j)=>{
 const id=[1,3,0,9,4,8,5,2,6,7,14][j]
 const a=x*10+(w-1)*5,b=z*10+(d-1)*5,h=[10,8,10,10,9,6,8,10,4.5,4.5,6][j]
 anchors[id].set(a,h+.55,b+2)
 const offset=scene.children.length
 const upper=id===14?28:id+15
 anchors[upper].copy(anchors[id])
 if(id===14){
 if(!gpu)return
 const steel=material(0x466a79,0x9ab6c4)
 for(let k=0;k<12;k++){
 const y=k*.48+.35
 block(a,y/2,b+8-k*1.45,5.6,y,1.44,steel)
 block(a,y,b+8-k*1.45,5.6,.12,1.32,trim)
 }
 for(const dx of [-3.3,0,3.3]){
 const rail=block(a+dx,4,b,.45,1.6,18.6,glass)
 rail.rotation.x=.32
 block(a+dx,4.85,b,.55,.28,18.6,steel).rotation.x=.32
 }
 return
 }
 volume(a,b,w*10-2,d*10-2,h)
 const meshes=scene.children.slice(offset)
 const doorX=point(places[id][1]).x
 for(const mesh of meshes.slice(4,7))mesh.position.x=doorX
 if(gpu&&id===2){
 for(const dx of [-1,1])block(a+dx,2.45,b+9.2,1.9,4.4,.27,trim)
 block(a,5.5,b+9.25,4.5,1.2,.3,glass)
 }
 const factor=[.63,1.35,1,.74,1.27,1,.65,1,1.9,1.65][j]
 anchors[upper].y*=factor
 buildings.push({x,z,w,d,meshes,factor})
 })
 if(gpu){
 for(const x of [10,40,80]){
 volume(x,-3,14,3,3)
 volume(x,-7,6,5,2)
 }
 for(const x of [0,25,58,92]){
 for(const z of [4,6.4])volume(x,z,5.5,1.5,1.15)
 }
 // Batch fixed, opaque details. Transparent walls still need independent sorting.
 const adjustable=new Set(buildings.flatMap(b=>b.meshes))
 const groups=new Map()
 for(const mesh of scene.children){
 if(adjustable.has(mesh))continue
 mesh.updateMatrix()
 mesh.matrixAutoUpdate=false
 const mat=mesh.material
 if(mesh.geometry!==cube||Array.isArray(mat)||mat.transparent)continue
 if(!groups.has(mat))groups.set(mat,[])
 groups.get(mat).push(mesh)
 }
 for(const [mat,items] of groups){
 if(items.length<3)continue
 const batch=new T.InstancedMesh(cube,mat,items.length)
 items.forEach((item,i)=>batch.setMatrixAt(i,item.matrix))
 scene.remove(...items)
 scene.add(batch)
 }
 }
 const entrance=document.createElement('div')
 entrance.id='door'
 entrance.innerHTML='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 21V3h14v18M2 21h20M14 12h2"/></svg>'
 root.after(entrance)
 const marker=document.createElement('div')
 marker.id='me'
 marker.innerHTML='<svg width="32" height="32" viewBox="0 0 32 32"><path d="M16 2L29 29 16 24 3 29Z" fill="#f14332" stroke="#fff" stroke-width="2.3" stroke-linejoin="round"/></svg>'
 root.after(marker)
 const line=new T.Group(),blue=new T.MeshBasicMaterial({color:0x087af4})
 scene.add(line)
 const endDot=new T.Mesh(new T.CylinderGeometry(1.25,1.25,.2,32),blue)
 const core=new T.Mesh(new T.CylinderGeometry(.65,.65,.25,32),new T.MeshBasicMaterial({color:0xffffff}))
 endDot.add(core)
 scene.add(endDot)
 for(const mesh of [endDot,core]){mesh.material.transparent=true;mesh.material.depthTest=false;mesh.renderOrder=mesh===core?12:11}
 let framing=false,pointsToFit=[],outward=false,overview=true,zoom=1,panX=0,panY=0,w,h,follow=false,current=point(94),target=current.clone(),frame,selected,atDoor=false
 const compass=document.querySelector('#north')
 const dial=compass.querySelectorAll('b,span')
 const autoZoomControls=document.querySelectorAll('#zoom button:nth-child(1),#zoom button:nth-child(3)')
 const minus=document.querySelector('#zoom button:nth-child(2)')
 const recenter=document.querySelector('#zoom button:last-child')
 let previousYaw
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const pivot=new T.Vector3(45,0,53),homePivot=pivot.clone()
 const look=new T.Vector3(),rad=Math.PI/180
 let yaw=0,pitch=46,travel=0,demo=false,flight,flightId=0,paused=false
 let zoomBias=1,anchorX=.5,anchorY=.5
 const defaultPitch=Math.atan2(119,116)/rad
 pitch=defaultPitch
 function orient(){
 const r=166*Math.cos(pitch*rad)
 camera.position.set(pivot.x-r*Math.sin(yaw*rad),pivot.y+166*Math.sin(pitch*rad),pivot.z+r*Math.cos(yaw*rad))
 camera.lookAt(pivot)
 if(previousYaw===yaw)return
 previousYaw=yaw
 for(const letter of dial)letter.style.transform='rotate('+yaw+'deg)'
 compass.style.transform='rotate('+(-yaw)+'deg)'
 compass.setAttribute('aria-label','North '+Math.round((360-yaw%360)%360)+' degrees clockwise from screen top')
 }
 function resetPose(){
 cancelFlight()
 demo=paused=false
 yaw=0;pitch=defaultPitch;pivot.copy(homePivot);zoomBias=1
 }
 function cancelFlight(){
 flightId++
 cancelAnimationFrame(flight)
 flight=undefined
 }
 function manual(){
 cancelFlight()
 follow=overview=framing=false
 }
 function focus(){
 return {x:w>800?.61:.5,y:h<350?.55:.65}
 }
 function navigationZoom(){
 const base=Math.max(.1,Math.min((w-18)/126,(h-92)/85))
 return T.MathUtils.clamp(Math.min(w/34,h/42)/base,2.45,4.65)*zoomBias
 }
 function fly(angle,duration=1050,levelChange=false){
 if(!w||!h)return
 cancelFlight()
 const ticket=flightId
 const from={zoom,yaw,pitch,pivot:pivot.clone()}
 const [x,y]=project(current)
 let destinationYaw=yaw+arc(yaw,angle)
 const start=performance.now()
 const goal=focus()
 overview=framing=outward=false;follow=true
 function tick(now){
 if(ticket!==flightId)return
 const t=reduced.matches?1:Math.min(1,(now-start)/duration)
 const u=ease(t),lift=levelChange?Math.sin(Math.PI*u):0
 destinationYaw+=arc(destinationYaw,travel)
 yaw=T.MathUtils.lerp(from.yaw,destinationYaw,u)
 pitch=T.MathUtils.lerp(from.pitch,41,u)+lift*8
 pivot.lerpVectors(from.pivot,current,u)
 zoom=T.MathUtils.lerp(from.zoom,navigationZoom(),u)*(1-lift*.12)
 anchorX=T.MathUtils.lerp(x/w,goal.x,u)
 anchorY=T.MathUtils.lerp(y/h,goal.y,u)
 if(t>=1)flight=undefined
 draw()
 if(t<1)flight=requestAnimationFrame(tick)
 }
 flight=requestAnimationFrame(tick)
 }
 function project(p){
 const v=scratch.copy(p).project(camera)
 return [(v.x+1)*w/2,(1-v.y)*h/2]
 }
 let pending,lastPaint=-Infinity
 function draw(){
 if(pending)return
 pending=requestAnimationFrame(paintMap)
 }
 function paintMap(now){
 pending=undefined
 if(modest&&now-lastPaint<32){draw();return}
 lastPaint=now
 if(!w||!h)return
 if(demo&&follow&&flight===undefined&&!paused){
 pivot.copy(current)
 yaw+=arc(yaw,travel)
 const goal=focus()
 anchorX=goal.x;anchorY=goal.y
 zoom=navigationZoom()
 }
 orient()
 const baseScale=Math.max(.1,Math.min((w-18)/126,(h-92)/85))
 if(overview){
 zoom=Math.max(1.1,Math.min(2.25,(h-80)/82/baseScale,(w/65)/baseScale))
 panY=w>800?-36:0
 }
 if(framing&&pointsToFit.length){
 camera.aspect=w/h
 camera.fov=2*Math.atan(h/(2*166*baseScale))*180/Math.PI
 camera.clearViewOffset()
 camera.updateProjectionMatrix();camera.updateMatrixWorld()
 const xs=[],ys=[]
 for(const p of pointsToFit){
 const v=project(p)
 xs.push(v[0]-w/2);ys.push(v[1]-h/2)
 }
 const x1=Math.min(...xs),x2=Math.max(...xs),y1=Math.min(...ys),y2=Math.max(...ys)
 const left=w>800?Math.min(460,w*.45):60,right=w>800?90:60
 const top=Math.min(110,h*.23),bottom=Math.min(110,h*.23)
 zoom=Math.max(.85,Math.min(w>800?1.45:2.65,(w-left-right)/Math.max(1,x2-x1),(h-top-bottom)/Math.max(1,y2-y1)))
 panX=(left-right-(x1+x2)*zoom)/2
 panY=(top-bottom-(y1+y2)*zoom)/2
 }
 const scale=baseScale*zoom
 const far=outward||zoom<=1.01
 for(const el of autoZoomControls){
 if(el.hidden!==far)el.hidden=far
 }
 if(minus.disabled!==(zoom<=.86))minus.disabled=zoom<=.86
 recenter.classList.toggle('detached',demo&&!follow)
 camera.aspect=w/h
 camera.fov=2*Math.atan(h/(2*166*scale))*180/Math.PI
 camera.clearViewOffset()
 camera.updateProjectionMatrix();camera.updateMatrixWorld()
 if(follow){
 const [x,y]=project(current)
 panX=w*(demo?anchorX:.5)-x
 panY=h*(demo?anchorY:.32+.32*Math.min(current.z/50,1))-y
 }
 camera.setViewOffset(w,h,-panX,-panY,w,h)
 if(gpu)gpu.render(scene,camera)
 else renderer.draw(buildings,line,endDot,darkMode)
 root.parentNode.classList.toggle('compact',scale<5.6)
 pins.forEach((el,i)=>{
 el.hidden=level(places[i][1])!==shownLevel
 if(el.hidden){el.classList.remove('selected');return}
 const [x,y]=project(anchors[i])
 const edgePin=x<78||x>w-78
 el.classList.toggle('edgePin',edgePin&&i!==selected)
 el.style.visibility=(i!==selected&&(x<16||x>w-16||y<24||y>h-20))||(y<66&&x>w-164)||(x<88&&y<132&&!document.querySelector("#floors").hidden)?'hidden':''
 const left=i===selected&&x>=0&&x<=w?T.MathUtils.clamp(x,Math.min(62,w/3),w-Math.min(62,w/3)):x
 el.style.left=left+'px';el.style.top=y+'px'
 el.classList.toggle('selected',i===selected)
 })
 entrance.hidden=selected<0
 marker.hidden=atDoor||browsing
 entrance.classList.toggle('reached',atDoor)
 if(selected>=0){
 const [ex,ey]=project(endDot.position)
 entrance.style.left=ex+'px';entrance.style.top=ey+'px'
 }
 const [x,y]=project(current)
 look.copy(current);look.x+=Math.sin(travel*rad);look.z-=Math.cos(travel*rad)
 const [lx,ly]=project(look)
 const rotation=Math.atan2(lx-x,y-ly)/rad
 marker.style.transform='translate(-50%,-50%) rotate('+rotation+'deg)'
 marker.style.left=x+'px';marker.style.top=y+'px'
 }
 new ResizeObserver(()=>{w=root.clientWidth;h=root.clientHeight;if(!w||!h)return
 const ratio=Math.min(devicePixelRatio,modest?1:1.5,Math.sqrt(2000000/(w*h)))
 if(gpu&&gpu.getPixelRatio()!==ratio)gpu.setPixelRatio(ratio)
 renderer.setSize(w,h);draw()}).observe(root)
 function change(f,x=w/2,y=h/2){
 if(demo&&follow){
 zoomBias=T.MathUtils.clamp(zoomBias*f,.55,1.6)
 outward=f<1;draw();return
 }
 overview=framing=false;outward=f<1
 const next=T.MathUtils.clamp(zoom*f,.85,5),k=next/zoom
 panX=panX*k+(x-w/2)*(1-k);panY=panY*k+(y-h/2)*(1-k)
 zoom=next;draw()
 }
 const fingers=new Map()
 const gap=()=>{const [a,b]=[...fingers.values()];return b?Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY):0}
 root.onpointerdown=e=>{root.setPointerCapture(e.pointerId);fingers.set(e.pointerId,e)}
 root.onpointermove=e=>{
 const old=fingers.get(e.pointerId);if(!old)return
 manual()
 const before=gap();fingers.set(e.pointerId,e)
 if(before)change(gap()/before)
 else {panX+=e.clientX-old.clientX;panY+=e.clientY-old.clientY;draw()}
 }
 root.onlostpointercapture=e=>fingers.delete(e.pointerId)
 let lastTap
 root.onpointerup=e=>{
 if(e.pointerType==='mouse'||fingers.size>1){lastTap=null;return}
 const now=performance.now()
 if(lastTap&&now-lastTap.time<320&&Math.hypot(e.clientX-lastTap.x,e.clientY-lastTap.y)<24){
 manual();change(1.5,e.offsetX,e.offsetY);lastTap=null
 }else lastTap={x:e.clientX,y:e.clientY,time:now}
 }
 root.ondblclick=e=>{if(!e.sourceCapabilities?.firesTouchEvents){manual();change(1.5,e.offsetX,e.offsetY)}}
 root.onwheel=e=>{e.preventDefault();manual();change(Math.exp(-e.deltaY*.001),e.offsetX,e.offsetY)}
 return {
 start(delta,resume=false){
 demo=true;paused=false
 if(!resume)zoomBias=1
 if(!resume)travel=heading(delta)??travel
 fly(travel,resume?520:1050)
 },
 pause(){
 paused=true
 cancelAnimationFrame(frame)
 cancelFlight()
 },
 transfer(delta){
 if(!demo)return
 travel=heading(delta)??travel
 if(follow)fly(travel,650,true)
 },
 preview(){resetPose();overview=follow=outward=false;framing=true;draw()},
 home(){resetPose();framing=outward=false;overview=true;follow=false;panX=panY=0;draw()},
 fit(){
 manual()
 pivot.copy(homePivot);pitch=defaultPitch;yaw=0;zoomBias=1
 framing=outward=overview=false;follow=false;panX=panY=0;zoom=1;draw()},
 follow(){
 if(demo){zoomBias=1;fly(travel,680);return}
 framing=outward=overview=false;follow=true;zoom=Math.max(zoom,2.05);draw()},
 zoom:change,
 night(on){
 darkMode=on
 for(const [mat,light,dark] of palette)mat.color.set(on?dark:light)
 if(w)draw()
 },
 update(path,id,onFinish,preview=false){
 shownLevel=level(path[0]);browsing=preview
 if(!onFinish)paused=false
 pointsToFit=path.map(point)
 if(id>=0)pointsToFit.push(anchors[id])
 for(const {x,z,w,d,meshes,factor} of buildings){
 const overlaps=path.some(n=>{
 const col=n%10,row=Math.floor(n%100/10)
 if(!demo)return row===z-1&&col>=x&&col<x+w
 const nearX=col>=x-1&&col<=x+w,nearZ=row>=z-1&&row<=z+d
 return nearX&&nearZ&&((row===z-1&&Math.cos(travel*rad)>.25)||(row===z+d&&Math.cos(travel*rad)<-.25)||(col===x-1&&Math.sin(travel*rad)<-.25)||(col===x+w&&Math.sin(travel*rad)>.25))
 })
 for(const mesh of meshes){
 if(!mesh.userData.normal){
 mesh.userData.elevation=mesh.position.y
 mesh.userData.height=mesh.scale.y
 mesh.userData.normal=mesh.material
 const dim=mat=>{
 if(faint.has(mat))return faint.get(mat)
 const m=mat.clone()
 faint.set(mat,m)
 m.opacity=.18;m.transparent=true;m.depthWrite=false
 const [,light,dark]=palette.find(entry=>entry[0]===mat)
 palette.push([m,light,dark]);return m
 }
 mesh.userData.faint=Array.isArray(mesh.material)?mesh.material.map(dim):dim(mesh.material)
 }
 const ratio=shownLevel===1?1:factor
 mesh.position.y=mesh.userData.elevation*ratio
 mesh.scale.y=mesh.userData.height*ratio
 mesh.material=overlaps?mesh.userData.faint:mesh.userData.normal
 }
 }
 
 atDoor=id>=0&&path.length===1&&!onFinish
 selected=id
 endDot.visible=path.length>1
 endDot.position.copy(point(path.at(-1))).setY(.65)
 target=point(path[0])
 const dx=target.x-current.x,dz=target.z-current.z
 const direction=onFinish?Math.atan2(dx,-dz)/rad:heading(path[1]-path[0])
 if(!onFinish&&!demo)travel=direction??0
 const initial=travel
 const after=heading(path[1]-path[0])
 const moving=onFinish&&Math.hypot(dx,dz)>.001
 const duration=1200*Math.min(1,Math.hypot(dx,dz)/10)
  line.visible=path.length>1||!!onFinish;line.clear()
 const start=current.clone(),time=performance.now()
 const points=[start,...path.map(point)]
 for(let i=1;i<points.length;i++){
 const a=points[i-1],b=points[i],m=segments[i]??=new T.Mesh(cube,blue)
 m.position.lerpVectors(a,b,.5)
 m.scale.set(Math.abs(a.x-b.x)+1.15,.25,Math.abs(a.z-b.z)+1.15)
 m.renderOrder=10;line.add(m)
 }
 cancelAnimationFrame(frame)
 function animate(){
 const t=moving&&!reduced.matches?Math.min(1,(performance.now()-time)/duration):1
 if(moving){
 travel=bearing(initial,direction,after,t)
 const entering=Math.abs(arc(initial,direction))>1
 const leaving=after==null||Math.abs(arc(direction,after))>1
 current.lerpVectors(start,target,progress(t,entering,leaving))
 }else current.copy(target)
 const tail=line.children[0]
 tail.position.lerpVectors(current,target,.5)
 tail.scale.set(Math.abs(current.x-target.x)+1.15,.25,Math.abs(current.z-target.z)+1.15)
 if(w)draw()
 if(t<1&&!paused)frame=requestAnimationFrame(animate)
 else onFinish?.()
 }
 animate()
 }}
}

