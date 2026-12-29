import {prepare} from './display.js'
const boot=document.querySelector('#boot')
const meter=boot.querySelector('progress')
const message=boot.querySelector('label')
const paint=()=>new Promise(resolve=>requestAnimationFrame(resolve))
async function launch(){
 const logo=boot.querySelector('strong').getAnimations().map(a=>a.finished.catch(()=>{}))
 try{
 await paint()
 meter.value=2
 await prepare()
 await import('./main.js')
 message.textContent='Preparing the map…'
 meter.value=3
 await document.fonts.ready
 await paint()
 await Promise.all([...logo,boot.querySelector("img").decode()])
 meter.value=4
 message.textContent='Ready'
 await paint()
 boot.classList.add('loaded')
 document.querySelectorAll('header,main').forEach(el=>el.inert=false)
 document.body.classList.add('ready')
 await Promise.allSettled(boot.getAnimations().map(a=>a.finished))
 boot.remove()
 window.dispatchEvent(new Event("noden-ready"))
 }catch(err){
 console.error(err)
 meter.hidden=true
 message.textContent='Could not load the terminal.'
 const retry=boot.querySelector('button')
 retry.hidden=false
 retry.onclick=()=>location.reload()
 }
}
launch()
