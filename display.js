export let gpu
export async function prepare(){
 if(navigator.deviceMemory<=2||navigator.hardwareConcurrency<=2||navigator.connection?.saveData||new URLSearchParams(location.search).has('lite'))return
 try{
 const canvas=document.createElement('canvas')
 const context=canvas.getContext('webgl2',{alpha:true,antialias:navigator.hardwareConcurrency>4,powerPreference:'low-power'})
 if(!context)return
 const {Renderer}=await import('./webgl.js')
 gpu=new Renderer({canvas,context,alpha:true})
 }catch{/* The same camera can render the floor plan on Canvas. */}
}
