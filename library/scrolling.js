(()=>{
// Match object-fit:cover on the same measured card used by the camera.
window.cardTexture=(image,card)=>{
 const canvas=document.createElement('canvas'),r=card.getBoundingClientRect()
 const w=image.naturalWidth,h=image.naturalHeight,aspect=r.width/r.height
 const cw=Math.min(w,h*aspect),ch=Math.min(h,w/aspect)
 canvas.width=Math.round(cw);canvas.height=Math.round(ch)
 canvas.getContext('2d').drawImage(image,(w-cw)/2,(h-ch)/2,cw,ch,0,0,canvas.width,canvas.height)
 return canvas
}
const q=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches
const deck=q('#deck'),cards=all('.still'),dialog=q('#cinema'),v=q('#screening'),movie=q('.movie'),hero=q('#play-reel')
let target=cards.findIndex(c=>c.id==='reel'),pos=target,grab,over=null,raf,skip=false,initial=performance.now()
let lastTick=0,resumeAt=initial+1100,visibleDeck=true
const drift=()=>!reduce&&visibleDeck&&!document.hidden&&!dialog.open&&!over&&!grab&&!deck.querySelector(':focus-visible')
new IntersectionObserver(([entry])=>{visibleDeck=entry.isIntersecting;redraw()}).observe(deck)
document.addEventListener('visibilitychange',redraw)
deck.addEventListener('focusout',redraw)
let entering=document.documentElement.classList.contains('intro')
function fit(){redraw()}
const observer=new MutationObserver(()=>{
 if(entering&&!document.documentElement.classList.contains('intro')){
 entering=false;initial=performance.now();resumeAt=initial+1200;redraw();observer.disconnect()
 }
})
if(entering)observer.observe(document.documentElement,{attributes:true,attributeFilter:['class']})
const short=(n,l)=>((n+l/2)%l+l)%l-l/2
function redraw(){if(!raf)raf=requestAnimationFrame(paint)}
function paint(t){
 raf=null
 if(entering)return
 const dt=Math.max(0,Math.min(t-lastTick,60))
 lastTick=t
 if(drift()&&t>=resumeAt)target+=dt/7200
 const mobile=innerWidth<=760,enter=reduce?1:Math.min(1,(t-initial)/1100)
 if(enter===1)q('#fan').classList.add('ready'); pos+=(target-pos)*(reduce||grab?1:.145)
 if(Math.abs(target-pos)<.001)pos=target
 cards.forEach((c,i)=>{
  const d=short(i-pos,cards.length),a=Math.abs(d),focus=over===c&&!grab
  const reveal=1-(1-Math.min(1,Math.max(0,(enter-a*.05)*1.24)))**4
  let x=d*(mobile?31:11.4)*reveal,y=d*d*(mobile?4:.42)*reveal
  let fade=Math.min(1,Math.max(0,((mobile?2.5:4)-a)*2))
  c.style.opacity=fade*(a<.5?1:reveal)
  c.style.pointerEvents=fade>.4?'auto':'none'
  c.tabIndex=a<.51?0:-1
  c.style.zIndex=focus?28:Math.round(20-4*a)
  c.style.transform='translate(-50%,-50%) translate('+x+'vw,'+y+'vw) translateY('+(a<.5?0:(1-reveal)*20)+'%) rotate('+(d*(mobile?10:8)*reveal)+'deg) scale('+(a<.5?1:.78+.22*reveal)+')'
 })
 if(enter<1||pos!==target||drift())redraw()
}
addEventListener('resize',fit);document.fonts.ready.then(fit);redraw()
let preview,timer
function stop(){
 clearTimeout(timer)
 if(preview){preview.pause();preview.removeAttribute('src');preview.load();preview.remove();preview=null}
 over=null;redraw()
}
function peek(el){
 if(entering||performance.now()<initial+1100||grab||dialog.open||reduce||!matchMedia('(hover:hover)').matches)return
 stop()
 if(el.classList.contains('still'))over=el
 timer=setTimeout(()=>{
 const video=document.createElement('video');preview=video;video.muted=true;video.loop=true;video.playsInline=true;el.append(video);video.src=el.dataset.url
 video.onplaying=()=>video.style.opacity=1;video.play().catch(()=>{})
 },280)
}
for(const el of all('.still,.frame')){
 el.addEventListener('pointerenter',()=>peek(el))
 el.onpointerleave=()=>{if(over===el||!el.classList.contains('still'))stop()}
 el.onclick=()=>{if(!skip)playFilm(el)}
}
deck.onpointerdown=e=>{
 if(entering||e.button!==0)return
 stop();skip=false;grab={x:e.clientX,start:pos,id:e.pointerId,el:e.target.closest('button')};deck.style.cursor='grabbing'
}
deck.onpointermove=e=>{
 if(!grab)return
 const dx=e.clientX-grab.x
 if(Math.abs(dx)>6&&!skip){skip=true;deck.setPointerCapture(e.pointerId)}
 if(skip){target=grab.start-dx/(innerWidth*(innerWidth<=760?.31:.117));redraw()}
}
function drop(){if(!grab)return;resumeAt=performance.now()+1600;grab=null;deck.style.cursor='';target=Math.round(target);redraw();setTimeout(()=>skip=false,100)}
addEventListener('pointerup',drop);addEventListener('pointercancel',drop)
function step(by){resumeAt=performance.now()+1800;stop();target=Math.round(target)+by;redraw()}
q('#prev').onclick=()=>step(-1);q('#next').onclick=()=>step(1)
addEventListener('keydown',e=>{if(!dialog.open&&scrollY<innerHeight*.8&&['ArrowLeft','ArrowRight'].includes(e.key)){step(e.key==='ArrowRight'?1:-1)}})
const paused=[]
function playFilm(el){
 stop()
 for(const video of all('main video')){
  if(!video.paused){paused.push(video);video.pause()}
 }
 movie.classList.toggle('vertical',el.dataset.format==='vertical')
 q('.movieTop strong').textContent=el.dataset.title
 v.poster=el.dataset.cover;v.src=el.dataset.url;v.muted=true
 dialog.showModal();v.play().catch(()=>{})
}
hero.onclick=()=>playFilm(hero)
for(const row of all('.list-entry'))row.onclick=()=>playFilm(row)
q('#dismiss').onclick=()=>dialog.close()
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()})
dialog.onclose=()=>{
 v.pause();v.removeAttribute('src');v.load()
 for(const n of paused.splice(0))if(!n.dataset.held)n.play().catch(()=>{})
 resumeAt=performance.now()+900;redraw()
}
q('#audio').onclick=()=>v.muted=!v.muted
v.onvolumechange=()=>q('#audio').textContent=v.muted?'Sound on':'Sound off'
q('#pause').onclick=v.onclick=()=>v.paused?v.play():v.pause()
v.onplay=()=>q('#pause').textContent='Pause';v.onpause=()=>q('#pause').textContent='Play'
v.onerror=()=>{if(v.getAttribute('src'))q('.movieTop strong').textContent='Unable to load film'}
for(const btn of all('.switcher button')){
 btn.onclick=()=>{
  const listing=btn.id==='index',start=btn.getBoundingClientRect().top
  q('#list').hidden=!listing
  q('#work').classList.toggle('listing',listing)
  all('.switcher button').forEach(n=>n.setAttribute('aria-pressed',String(n===btn)))
  window.dispatchEvent(new Event('resize'))
  scrollBy({top:btn.getBoundingClientRect().top-start,behavior:'instant'})
  if(!reduce)(listing?q('#list'):q('article')).animate([{opacity:0,translate:'0 18px'},{opacity:1,translate:'0 0'}],{duration:370})
 }
}
})()

;(()=>{
const q=s=>document.querySelector(s),reduce=matchMedia('(prefers-reduced-motion:reduce)').matches
const sculpture=q('.coil')
 const loadArt=new IntersectionObserver(entries=>{
  if(!entries.some(e=>e.isIntersecting))return
  loadArt.disconnect()
  import('./knot.js').then(m=>m.mount(sculpture,reduce)).catch(()=>sculpture.classList.add('fallback'))
 },{rootMargin:'900px'})
 loadArt.observe(sculpture)
const hero=q('.hero'),lead=q('.lead .player')
let queued=false
function update(){
 queued=false
 if(reduce)return
 const height=innerHeight
 const amount=Math.max(0,Math.min(1,scrollY/(hero.offsetHeight*.72)))
 hero.style.filter=amount>0&&amount<1?'blur('+amount*13+'px)':'none'
 hero.style.opacity=1-amount
 if(lead){
 const progress=Math.min(1,Math.max(0,(height-lead.getBoundingClientRect().top)/(height*.28)))
 lead.style.opacity=progress
 }
}
function queue(){if(!queued){queued=true;requestAnimationFrame(update)}}
addEventListener('scroll',queue,{passive:true});addEventListener('resize',queue)
addEventListener('load',queue)
document.fonts.ready.then(queue);queue()
})()




// Project the wide face of a thin ribbon along the existing animated path.
window.shadeLine=function(ctx,x,y,X,Y){
 const end=x.length-1
 const step=Math.max(1,Math.ceil(end/520))
 const edge=[],far=[]
 for(let i=0;i<end+step;i+=step){
  const j=Math.min(i,end),a=Math.max(0,j-step),b=Math.min(end,j+step)
  const dx=x[b]+X[b]-x[a]-X[a],dy=y[b]+Y[b]-y[a]-Y[a]
  const tilt=(dx-.55*dy)/(Math.hypot(dx,dy)||1)
  const lift=.5*(1-Math.cos(.83*tilt))
  const u=(X[j]-x[j])*lift,v=(Y[j]-y[j])*lift
  edge.push([x[j]+u,y[j]+v])
  far.push([X[j]-u,Y[j]-v])
  if(j===end)break
 }
 ctx.save()
 const w=ctx.canvas.width/ctx.getTransform().a
 const h=ctx.canvas.height/ctx.getTransform().d
 ctx.clearRect(0,0,w,h)
 const face=new Path2D()
 for(const [a,b] of edge)face.lineTo(a,b)
 for(let i=far.length-1;i>=0;i--)face.lineTo(far[i][0],far[i][1])
 face.closePath()
 // A single narrow cut edge, with broad reflections across the flat face.
 ctx.save()
 ctx.translate(.35,1.15)
 ctx.fillStyle='#064797'
 ctx.fill(face)
 ctx.restore()
 const light=ctx.createLinearGradient(0,h*.8,w,h*.2)
 light.addColorStop(0,'#1161db')
 light.addColorStop(.24,'#1987ff')
 light.addColorStop(.39,'#45bbff')
 light.addColorStop(.51,'#167aff')
 light.addColorStop(.72,'#0b69e8')
 light.addColorStop(.89,'#36acff')
 light.addColorStop(1,'#1a82ff')
 ctx.fillStyle=light
 ctx.fill(face)
 ctx.restore()
}
