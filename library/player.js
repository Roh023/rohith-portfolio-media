const players=document.querySelectorAll('.player')
function syncFull(){
 for(const p of players)p.querySelector('[data-act=full]').textContent=(document.fullscreenElement||document.webkitFullscreenElement)===p?'Exit full screen':'Full screen'
}
for(const p of players){
 const movie=p.querySelector('video'),bar=document.createElement('input')
 bar.type='range';bar.className='seek';bar.min=0;bar.max=100;bar.step='any';bar.value=0
 bar.setAttribute('aria-label','Video timeline')
 p.append(bar)
 function progress(){
  const amount=movie.duration?100*movie.currentTime/movie.duration:0
  bar.value=amount;bar.style.setProperty('--played',amount+'%')
 }
 bar.oninput=()=>{if(Number.isFinite(movie.duration))movie.currentTime=movie.duration*bar.value/100;progress()}
 for(const event of ['loadedmetadata','timeupdate','seeked'])movie.addEventListener(event,progress)
 const sound=p.querySelector('[data-act=sound]'),play=p.querySelector('[data-act=play]')
 movie.addEventListener('volumechange',()=>{
  sound.setAttribute('aria-pressed',String(!movie.muted))
  sound.querySelector('.lbl').textContent=movie.muted?'Sound on':'Sound off'
 })
 sound.addEventListener('click',event=>{
  event.stopImmediatePropagation()
  if(movie.muted)for(const other of document.querySelectorAll('main video'))if(other!==movie)other.muted=true
  movie.muted=!movie.muted
 },true)
 play.addEventListener('click',event=>{
  event.stopImmediatePropagation()
  if(!movie.getAttribute('src'))movie.src=movie.dataset.src
  if(movie.paused){delete movie.dataset.held;movie.play().catch(()=>{})}
  else{movie.dataset.held='1';movie.pause()}
 },true)
 const v=p.querySelector('video')
 p.querySelector('[data-act=full]').addEventListener('click',async e=>{
  e.stopImmediatePropagation()
  if(!v.getAttribute('src'))v.src=v.dataset.src
  try{
   if(document.fullscreenElement)await document.exitFullscreen()
   else if(document.webkitFullscreenElement)document.webkitExitFullscreen()
   else if(p.requestFullscreen)await p.requestFullscreen()
   else if(p.webkitRequestFullscreen)p.webkitRequestFullscreen()
   else v.webkitEnterFullscreen?.()
  syncFull()
  }catch{syncFull()}
 },true)
}
document.addEventListener('fullscreenchange',syncFull)
document.addEventListener('webkitfullscreenchange',syncFull)
const tileWatch=new IntersectionObserver(entries=>entries.forEach(({target:v,isIntersecting})=>{
 if(isIntersecting){v.src||=v.dataset.src;v.muted=true;if(!matchMedia('(prefers-reduced-motion:reduce)').matches)v.play().catch(()=>{})}
 else v.pause()
}))
document.querySelectorAll('.quad video:not(#reel)').forEach(v=>tileWatch.observe(v))
const showcase=document.querySelector('.solo #reel')
if(showcase)showcase.addEventListener('loadedmetadata',()=>{
 showcase.closest('.stage').classList.toggle('portraitReel',showcase.videoHeight>showcase.videoWidth)
})
// Let the browser loop normally. Recover only a stopped, visible video.
for(const v of document.querySelectorAll('main video')){
 v.loop=true
 const resume=()=>{
  if(document.hidden||v.dataset.held||!v.currentSrc||v.seeking||v.error||matchMedia('(prefers-reduced-motion:reduce)').matches)return
  if(document.fullscreenElement&&!document.fullscreenElement.contains(v))return
  const box=v.getBoundingClientRect()
  if(box.bottom<=0||box.top>=innerHeight||getComputedStyle(v).visibility==='hidden')return
  if(v.ended)v.currentTime=0
  if(v.paused)v.play().catch(()=>{})
 }
 v.addEventListener('ended',resume)
 v.addEventListener('canplay',resume)
 document.addEventListener('visibilitychange',resume)
 document.addEventListener('fullscreenchange',resume)
}
function alignFrame(){
 for(const el of document.querySelectorAll('[data-align]')){
  if(!el.offsetWidth||el.matches(':fullscreen'))continue
  el.style.setProperty('--align-shift','0px')
  let x=0;for(let a=el;a;a=a.offsetParent)x+=a.offsetLeft;const r={width:el.offsetWidth,left:x},w=document.documentElement.clientWidth
  const left=el.dataset.align==='left'?w*.05:el.dataset.align==='right'?w*.95-r.width:(w-r.width)/2
  el.style.setProperty('--align-shift',(left-r.left)+'px')
 }
}
addEventListener('resize',alignFrame)
addEventListener('load',alignFrame)
document.fonts.ready.then(alignFrame)
alignFrame()
