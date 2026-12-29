import './style.css'
import {MessageSquarePlus,Moon,Sun,Elevator,Search,MapPin,ChevronDown,ArrowUp,ArrowDown,ArrowLeft,Play,Toilet,Utensils,Accessibility,Store,Banknote,Info,BriefcaseBusiness,CreditCard,Armchair,PlaneTakeoff,DoorOpen,LocateFixed,Maximize,CircleHelp,ArrowRight,Pause,ChevronRight} from 'lucide'
import {places,route,level,placeAt,connectorFor,segment,transfers,distance} from './model'
const $=s=>document.querySelector(s), icons=[Toilet,Utensils,Accessibility,Store,Banknote,Info,BriefcaseBusiness,BriefcaseBusiness,CreditCard,Armchair,PlaneTakeoff,PlaneTakeoff,PlaneTakeoff,DoorOpen]
const escalator=[['path',{d:'M2 17h4L16 7h6v4h-4L8 21H2zM7 14V8M4 10l3-3 3 3'}]]
icons[2]=Elevator
icons.push(escalator,Toilet,Utensils,Elevator,Store,BriefcaseBusiness,Info,Accessibility,Armchair,CreditCard,Armchair,PlaneTakeoff,PlaneTakeoff,PlaneTakeoff,escalator)
function icon(i,size=20){return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+(icons[i]||i).map(([tag,a])=>'<'+tag+' '+Object.entries(a).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')+'</svg>'}

import {terminal} from './terminal'

import {locate} from './gps'
import {results,steps,eta} from './journey'
const input=$('input'),status=$('#status'),dialog=$('dialog')
let pos=94,dest=-1,phase='preview',searching=false,expanded=false,resumeAfter=false
let incoming,timer,watch=null,anchor=null,stale,session=0,confidence=false,fixNote='',candidate=null
let via,viewLevel=1,animation,transition=0
const path=()=>dest<0?[pos]:route(pos,places[dest][1],via)
const targetLevel=()=>dest<0?level(pos):level(places[dest][1])
const isLink=i=>[2,14,17,28].includes(i)
function cancelTransition(){
 transition++
 animation?.cancel()
 animation=null
 $('#crossing').hidden=true
}
async function changeLevel(to,method,apply){
 cancelTransition()
 const token=transition
 const stage=$('#stage'),banner=$('#crossing'),dir=to===2?1:-1
 if(method){
 banner.innerHTML=icon(method==='lift'?Elevator:escalator,26)+(method==='lift'?'Lift':'Escalator')+' · F'+viewLevel+' → F'+to
 banner.hidden=false
 }
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const duration=reduced?20:method?680:210
 const move=async(out)=>{
 const rest={opacity:1,transform:'translateY(0) scale(1)'}
 const away={opacity:0,transform:'translateY('+(reduced?0:(out?1:-1)*dir*64)+'px) scale('+(reduced?1:out?.96:1.04)+')'}
 animation=stage.animate(out?[rest,away]:[away,rest],{duration,easing:'cubic-bezier(.4,0,.25,1)',fill:'both'})
 await animation.finished.catch(()=>{})
 }
 await move(true)
 if(token!==transition)return false
 animation.cancel()
 viewLevel=to
 apply()
 await move(false)
 if(token!==transition)return false
 cancelTransition()
 return true
}
function drawRoute(p=path(),done){
 const leg=p.filter(n=>level(n)===viewLevel)
 const preview=viewLevel!==level(pos)
 if(!leg.length){map.update([viewLevel===2?172:72],-1,null,true);return}
 const id=dest<0?-1:targetLevel()===viewLevel?dest:placeAt(leg.at(-1))
 map.update(leg,id,done,preview)
}
const locationName=()=>places.find(([,n])=>pos===n)?.[0]||'Current point'
const setText=(selector,text)=>{if($(selector).textContent!==text)$(selector).textContent=text}
const modal=(title,html)=>{setText('#title',title);$('#content').innerHTML=html;dialog.showModal()}
$('#labels').innerHTML=places.map(([name],i)=>`<button title="${name}" aria-label="${name}" class="${isLink(i)?'linkPin':name.startsWith('Gate')?'gate':i===13?'entry':''}" data-pin="${i}">${icon(i,17)}<span>${name}</span></button>`).join('')
let map
try{map=terminal($('#scene'),[...$('#labels').children])}
catch{
 $('#scene').textContent='Map unavailable. Use the directory and written directions.'
 $('#labels').hidden=$('#zoom').hidden=true
 map={start(){},pause(){},transfer(){},preview(){},home(){},fit(){},follow(){},zoom(){},night(){},update(p,i,done){done?.()}}
}
$('#glass').innerHTML=icon(Search,17)
$('#quick').innerHTML=['Restrooms','Food','Gates','Access'].map((s,j)=>`<button data-category="${['restrooms','food','gate','accessible'][j]}">${icon([0,1,10,2][j],17)}${s}</button>`).join('')
function expand(value){
 expanded=value
 $('#places').inert=!value
 if(!value)$('#places').scrollTop=0
 $('aside').classList.toggle('expanded',expanded)
 $('#handle').setAttribute('aria-expanded',String(value))
 $('#handle').setAttribute('aria-label',value?'Collapse directory':'Expand directory')
 setText('#more',value?'Show less':'View all')
}
function directory(){
 const items=results(input.value,pos).filter(item=>input.value||item.floor===viewLevel&&places[item.i][1]!==pos)
 setText('#heading',input.value?'Search results':viewLevel===level(pos)?'Nearby · F'+viewLevel:'Explore Floor '+viewLevel)
 $('#list').innerHTML=items.map(({name,distance,i,floor})=>`<button data-id="${i}">${icon(i)}<span>${name}</span><em>F${floor}</em><small>${floor!==level(pos)&&!distance?'Transfer':distance?distance+' m':'Here'}</small>${icon(ChevronRight,16)}</button>`).join('')||'<p role="status">No matches. Try “WC”, “gate” or “food”.</p>'
 $('#origin').innerHTML=icon(MapPin,17)+'From '+locationName()+' · F'+level(pos)+icon(ChevronDown,16)
}
function guide(rows){
 if(!rows.length)return ''
 const {delta,text,hint}=rows[0]
 const arrow=phase==='demo'&&Math.abs(delta)!==100?(text.startsWith('Turn right')?ArrowRight:text.startsWith('Turn left')?ArrowLeft:ArrowUp):({'100':ArrowUp,'-100':ArrowDown,'1':ArrowRight,'-1':ArrowLeft,'10':ArrowDown,'-10':ArrowUp})[delta]
 return icon(arrow,26)+'<div>'+text+'<small>'+hint+(rows[1]?' · '+rows[1].text:'')+'</small></div>'
}
function render(){
 const p=path(),cross=transfers(p)>0,d=distance(p),explore=dest<0||searching
 const gps=watch!==null,done=phase==='done',running=phase==='demo',paused=phase==='paused'
 const method=cross?connectorFor(segment(p).at(-1)):null
 const traveling=running||gps||paused||done
 $('#floors').hidden=traveling
 for(const b of document.querySelectorAll('[data-level]')){
 b.setAttribute('aria-pressed',String(+b.dataset.level===viewLevel))
 b.disabled=dest>=0&&!cross&&+b.dataset.level!==level(pos)
 }
 setText('footer','Terminal 1 · Floor '+viewLevel)
 $('#transport').hidden=!cross||traveling
 for(const b of document.querySelectorAll('[data-via]'))b.setAttribute('aria-pressed',String(b.dataset.via===method))
 $('#trip').hidden=explore
 $('#explore').hidden=!explore
 $('#handle').hidden=!explore
 $('aside').classList.toggle('routing',!explore)
 $('#cancel').hidden=!searching
 $('#origin').hidden=searching
 $('#more').hidden=searching
 $('#status').textContent=fixNote
 if(gps&&searching)$('#cancel').textContent='Back to GPS';else $('#cancel').textContent='Cancel'
 if(explore)directory()
 $('#directions').hidden=explore||(!d&&!cross)||gps&&!confidence
 const instructions=steps(p,incoming)
 $('ol').innerHTML=instructions.map(({text,hint})=>'<li>'+text+'<small>'+hint+'</small></li>').join('')
 $('#map').classList.toggle('activeTrip',running||gps||done)
 const guidance=done?'Demo complete':gps&&!confidence?'Position held':gps&&!d?'Near destination':running||gps?guide(instructions):''
 if($('#guide').innerHTML!==guidance)$('#guide').innerHTML=guidance
 if(dest>=0){
 setText('#mode',gps?'GPS SIMULATION · ON':running||paused?'F'+level(pos)+' · DEMO · 6.7×'+(paused?' · PAUSED':''):done?'DEMO COMPLETE':'ROUTE PREVIEW')
 setText('#destination',places[dest][0]+' · F'+targetLevel())
 setText('#estimate',gps&&!confidence?'Waiting for a reliable position':cross?d+' m walk · F'+level(pos)+' → F'+targetLevel()+' via '+method:d?d+' m  ·  '+eta(d)+' walk':done?'You reached the marked entrance.':gps?'Check the entrance before ending your trip.':'At your starting point')
 $('#correct').innerHTML=icon(MapPin,16)+(done||gps&&!d?'I’m not here':running||paused||gps?'Correct my location':'From '+locationName())+icon(ChevronDown,16)
 $('#go').hidden=gps||(!d&&!cross&&!done)
 $('#go').innerHTML=done?'Find another place':running?icon(Pause,16)+'Pause':icon(Play,16)+(paused?'Resume demo':'Play demo · 6.7×')
 $('#gps').hidden=cross||running||paused||done||!d&&!gps
 setText('#gps',gps?'Stop GPS':'GPS simulation')
 setText('#end',phase==='preview'&&!gps?'Close':'End trip')
 }
}
function sync(){render();drawRoute()}
function pause(){
 cancelTransition()
 clearTimeout(timer)
 if(phase==='demo'){phase=path().length===1?'done':'paused';map.pause();render()}
}
function walk(){
 cancelTransition()
 if(viewLevel!==level(pos)){viewLevel=level(pos);sync()}
 fixNote=''
 const resume=phase==='paused'
 phase='demo'
 render()
 const first=path()
 map.start(first[1]-first[0],resume)
 async function advance(){
 if(phase!=='demo')return
 const p=path()
 if(p.length<2){phase='done';sync();return}
 if(level(p[1])!==level(pos)){
 const ok=await changeLevel(level(p[1]),connectorFor(pos),()=>{
 pos=p[1];incoming=undefined;sync();map.transfer(p[2]-p[1])
 })
 if(!ok||phase!=='demo')return
 if(p.length===2){phase='done';sync();return}
 timer=setTimeout(advance,350)
 return
 }
 drawRoute(p.slice(1),()=>{
 if(phase!=='demo')return
 incoming=p[1]-pos;pos=p[1]
 if(p.length===2){phase='done';sync();return}
 render()
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)timer=setTimeout(advance,1200)
 else advance()
 })
 }
 timer=setTimeout(advance,matchMedia('(prefers-reduced-motion: reduce)').matches?0:resume?540:1080)
}
function stopGPS(message=''){
 session++;clearTimeout(stale)
 if(watch!==null)navigator.geolocation.clearWatch(watch)
 watch=anchor=candidate=null;confidence=false;fixNote=message
}
function choose(i){
 cancelTransition()
 via=undefined
 if(isLink(i)){
 const cell=places[i][1]%100
 via=connectorFor(cell)
 i=placeAt(cell+(level(pos)===1?100:0))
 }
 if(i>=0&&level(places[i][1])!==level(pos)){
 if(watch!==null)stopGPS('GPS stopped. Floor changes are available in demo mode.')
 via??=connectorFor(segment(route(pos,places[i][1])).at(-1))
 }
 viewLevel=level(pos)
 clearTimeout(timer)
 if(watch===null)fixNote=''
 $('#directions').open=false
 incoming=undefined;dest=i;phase='preview';searching=resumeAfter=false
 input.value='';input.blur();expand(false);$('aside').scrollTop=0
 sync()
 if(watch!==null)map.follow();else if(i===-1)map.home();else map.preview()
}
for(const button of document.querySelectorAll('[data-level]'))button.onclick=()=>{
 const to=Number(button.dataset.level)
 if(to===viewLevel||animation)return
 changeLevel(to,null,()=>{sync()})
}
for(const button of document.querySelectorAll('[data-via]'))button.onclick=()=>{
 via=button.dataset.via
 if(isLink(dest))dest=placeAt((via==='lift'?79:72)+(targetLevel()-1)*100)
 sync()
}
function openSearch(){
 if(!searching){
 resumeAfter=phase==='demo'
 pause()
 searching=true
 }
 expand(true);render();$('#places').scrollTop=0
}
function cancelSearch(){
 searching=false;input.value='';input.blur();expand(false);render()
 if(resumeAfter&&phase==='paused')walk()
 resumeAfter=false
}
$('#go').onclick=()=>{if(phase==='done')choose(-1);else if(phase==='demo')pause();else walk()}
$('#end').onclick=()=>{stopGPS();choose(-1)}
$('#cancel').onclick=cancelSearch
input.onclick=()=>{if(!searching)openSearch()}
input.onfocus=openSearch
input.oninput=()=>{if(!searching)openSearch();directory();$('#places').scrollTop=0}
input.onkeydown=e=>{
 if(e.key==='Escape'){e.preventDefault();cancelSearch()}
 if(e.key==='Enter'&&input.value.trim())$('#list button')?.click()
}
$('#more').onclick=()=>expand(!expanded)
const tray=$('#tray'),sheet=$('aside')
function settle(open){
 if(!open&&searching)cancelSearch()
 else expand(open)
}
let drag,skipClick=false
$('#handle').onclick=e=>{
 if(skipClick&&e.detail){skipClick=false;return}
 settle(!expanded)
}
function startDrag(y){
 if(sheet.classList.contains('routing'))return
 drag={y,delta:0,range:tray.offsetHeight-sheet.offsetHeight}
 skipClick=false
}
function moveDrag(y){
 if(!drag)return
 drag.delta=y-drag.y
 if(Math.abs(drag.delta)<5)return
 const down=expanded?0:drag.range
 const shift=Math.max(0,Math.min(drag.range,down+drag.delta))
 tray.style.transition='none'
 tray.style.transform='translateY('+shift+'px)'
}
function finishDrag(cancel=false){
 if(!drag)return
 const {delta}=drag
 drag=null
 tray.style.removeProperty('transition')
 tray.style.removeProperty('transform')
 tray.removeAttribute('style')
 if(cancel||Math.abs(delta)<6)return
 skipClick=true
 settle(Math.abs(delta)>24?delta<0:expanded)
}
const handle=$('#handle')
handle.onpointerdown=e=>{handle.setPointerCapture(e.pointerId);startDrag(e.clientY)}
handle.onpointermove=e=>{if(handle.hasPointerCapture(e.pointerId))moveDrag(e.clientY)}
handle.onpointerup=()=>finishDrag()
handle.onpointercancel=()=>finishDrag(true)
// Vertical swipes on the category strip coexist with horizontal scrolling.
$('#quick').onpointerdown=e=>startDrag(e.clientY)
$('#quick').onpointermove=e=>{
 if(!drag)return
 moveDrag(e.clientY)
 if(Math.abs(drag.delta)>8)e.currentTarget.setPointerCapture(e.pointerId)
}
$('#quick').onpointerup=()=>finishDrag()
$('#quick').onpointercancel=()=>finishDrag(true)
$('#quick').addEventListener('click',e=>{if(skipClick&&e.detail){e.stopPropagation();skipClick=false}},true)
$('#scene').addEventListener('pointerdown',()=>{if(expanded)settle(false)})
document.addEventListener('click',e=>{
 const item=e.target.closest('[data-id],[data-pin],[data-category]')
 if(!item)return
 if(item.dataset.category){input.value=item.dataset.category;openSearch();return}
 const i=Number(item.dataset.id??item.dataset.pin)
 if(item.hasAttribute('data-pin')&&dest>=0&&i!==dest&&(phase==='demo'||phase==='paused'||watch!==null)){
 const wasRunning=phase==='demo'
 pause()
 modal('Change destination?',`<p>Replace ${places[dest][0]} with ${places[i][0]}?</p><button class="primary" id="replace">Change destination</button><button id="keep">Keep current route</button>`)
 $('#replace').onclick=()=>{choose(i);dialog.close()}
 $('#keep').onclick=()=>dialog.close()
 dialog.addEventListener('close',()=>{if(wasRunning&&phase==='paused')walk()},{once:true})
 }else if(!item.hasAttribute('data-pin')||dest!==i)choose(i)
})

function landmark(useGPS=false){
 pause()
 const options=places.filter(([,n])=>!useGPS||level(n)===targetLevel()).map(([name,n])=>`<option value="${n}" ${pos===n?'selected':''}>${name} · F${level(n)}</option>`).join('')
 modal(useGPS?'Confirm GPS starting point':'Set your location',`
 <p>${useGPS?'This fictional terminal uses the first GPS reading as your starting point. Movement is relative and can drift indoors. Location stays in memory on this device until you stop GPS or end the trip.':'Pick a landmark you can see. Your route will update from its entrance.'}</p>
 <label for="landmark">Starting landmark</label>
 <select id="landmark">${places.some(([,n])=>pos===n)?'':'<option value="">Choose a landmark</option>'}${options}</select>
 <button class="primary" id="confirm">${useGPS?'Confirm and use GPS':'Set location'}</button>`)
 $('#confirm').onclick=()=>{
 const value=$('#landmark').value
 if(!value){$('#landmark').focus();return}
 dialog.close()
 stopGPS()
 incoming=undefined;pos=Number(value);viewLevel=level(pos);phase='preview';sync();if(dest>=0)map.preview();else map.home()
 if(useGPS)startGPS()
 }
}
$('#origin').onclick=$('#correct').onclick=()=>landmark(watch!==null)
$('#gps').onclick=()=>{
 if(watch!==null){stopGPS('GPS stopped.');render();return}
 if(!isSecureContext||!navigator.geolocation){fixNote='GPS needs HTTPS or localhost. You can still play the demo.';render();return}
 landmark(true)
}
function startGPS(){
 const token=++session
 const hold=msg=>{confidence=false;candidate=null;fixNote=msg+' · Position held. Confirm your location or stop GPS.';render()}
 fixNote='Waiting for an accurate GPS reading…'
 watch=navigator.geolocation.watchPosition(({coords,timestamp})=>{
 if(token!==session)return
 clearTimeout(stale)
 stale=setTimeout(()=>hold('Location expired'),12000)
 if(Date.now()-timestamp>12000)return hold('Location expired')
 const result=locate(anchor,coords,pos%100)
 const precision='±'+Math.ceil(coords.accuracy)+' m'
 if(result.error)return hold(result.error+' '+precision)
 if(!anchor)anchor={latitude:coords.latitude,longitude:coords.longitude,cell:pos%100}
 if(level(pos)===2)result.cell+=100
 if(result.cell!==pos&&candidate!==result.cell){
 candidate=result.cell;confidence=false;fixNote='Checking movement · '+precision;render();return
 }
 candidate=null;confidence=true;fixNote='GPS '+precision+' · Relative to your starting landmark'
 if(pos!==result.cell){incoming=result.cell-pos;pos=result.cell;sync()}else render()
 },err=>{
 if(token!==session)return
 stopGPS((err.code===1?'Location permission denied.':'GPS unavailable.')+' Use manual location or play the demo.');render()
 },{enableHighAccuracy:true,maximumAge:0,timeout:15000})
 map.follow();render()
}
window.addEventListener('pagehide',()=>{pause();stopGPS()})
window.addEventListener('pageshow',render)
$('#help').innerHTML=icon(CircleHelp)
$('#help').onclick=()=>{pause();modal('Explore Terminal 1','<p>This is a fictional airport. Use F1 or F2 to browse a floor. Pick a destination on another floor or tap the lift or escalator to try a transfer. GPS simulation works on one floor at a time. Choose a starting landmark, then search for a destination. The blue door marks its entrance. The red arrow indicates the route, not your physical heading.</p><p>Drag the bottom handle up for nearby places. Search in the header. Drag or pinch the map. Double-tap to zoom in. Use the target button to follow your position and the corners to fit the terminal.</p><p>The camera follows each turn. Drag the map to explore, then tap the target to return to your route. The demo moves 6.7× faster than the estimated walking speed of 1.25 m/s. GPS simulation uses relative movement and needs HTTPS or localhost. Stop GPS or end the trip to clear your location anchor.</p>')}
const buttons=$('#zoom').children
buttons[0].onclick=()=>map.zoom(1.25)
buttons[1].onclick=()=>map.zoom(.8)
buttons[2].innerHTML=icon(Maximize);buttons[2].onclick=map.fit
buttons[3].innerHTML=icon(LocateFixed);buttons[3].onclick=map.follow
const moon=$('#moon')
function theme(dark){
 document.body.classList.toggle('night',dark)
 moon.innerHTML=icon(dark?Sun:Moon,18)
 moon.setAttribute('aria-pressed',String(dark))
 moon.title=dark?'Use light mode':'Use night mode'
 map.night(dark)
}
let nightMode=false
try{nightMode=localStorage.getItem('noden-theme')==='night'}catch{}
theme(nightMode)
moon.onclick=()=>{
 const dark=!document.body.classList.contains('night')
 theme(dark)
 try{localStorage.setItem('noden-theme',dark?'night':'day')}catch{}
}


choose(-1)










const invite=$('#invite')
const feedbackButton=$('#feedback')
feedbackButton.innerHTML=icon(MessageSquarePlus,21)
$('#inviteAction').innerHTML=icon(MessageSquarePlus,18)
let reminder,draft=''
function dismissInvite(){
 clearTimeout(reminder)
 invite.hidden=true
}
window.addEventListener('noden-ready',()=>{
 if(dialog.open||searching||phase==='demo')return
 invite.hidden=false
 reminder=setTimeout(dismissInvite,10000)
},{once:true})
$('#dismiss').onclick=dismissInvite
input.addEventListener('focus',dismissInvite)
$('#help').addEventListener('click',dismissInvite)
document.querySelector('main').addEventListener('pointerdown',dismissInvite,{once:true})
let submissionId='',pending=false
function openFeedback(){
 dismissInvite()
 const resume=phase==='demo'
 pause()
 modal('Share feedback',`<form id="feedbackForm">
 <label for="suggestion">What could we improve?</label>
 <textarea id="suggestion" required maxlength="700" placeholder="Tell us what worked or what felt confusing…"></textarea>
 <small>Your suggestion goes directly to the NODEN team. Please leave out personal details.</small>
 <p role="status" aria-live="polite"></p>
 <button type="submit" class="primary">Submit</button></form>`)
 const field=$('#suggestion')
 field.value=draft
 field.oninput=()=>{
   draft=field.value
   submissionId=''
   field.setCustomValidity('')
   $('#feedbackForm p').textContent=''
 }
 field.focus()
 dialog.addEventListener('close',()=>{
   if(resume&&phase==='paused')walk()
 },{once:true})
 $('#feedbackForm').onsubmit=async event=>{
   event.preventDefault()
   if(pending)return
   const suggestion=field.value.trim()
   if(!suggestion){field.setCustomValidity('Enter a suggestion first.');field.reportValidity();return}
   submissionId ||= Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('')
   pending=true
   setFeedbackState()
   let message='We could not confirm delivery. Please try again.'
   try{
     const response=await fetch('/api/feedback',{
       method:'POST',headers:{'Content-Type':'application/json'},
       body:JSON.stringify({suggestion,id:submissionId}),signal:AbortSignal.timeout(12000)
     })
     if(response.status===202&&(await response.json()).ok===true){
       draft=submissionId=''
       if(dialog.open&&$('#feedbackForm')){
         setText('#title','Thank you!')
         $('#content').innerHTML='<p role="status">Your feedback has been submitted.</p><button class="primary" id="finishFeedback">Done</button>'
         $('#finishFeedback').onclick=()=>dialog.close()
         $('#finishFeedback').focus()
       }
       return
     }
     if(response.status===429)message='Please wait a minute before trying again.'
     if(response.status===503)message='Feedback is temporarily unavailable. Your draft is still here.'
   }catch{/* Keep the same request ID when retrying a timed-out submission. */}
   finally{pending=false;setFeedbackState()}
   if(dialog.open&&$('#feedbackForm'))$('#feedbackForm p').textContent=message
 }
 setFeedbackState()
}
function setFeedbackState(){
 const form=$('#feedbackForm')
 if(!form)return
 form.querySelector('textarea').readOnly=pending
 form.querySelector('button').disabled=pending
 form.querySelector('button').textContent=pending?'Sending…':'Submit'
 if(pending)form.querySelector('p').textContent=''
}
feedbackButton.onclick=$('#inviteAction').onclick=openFeedback
