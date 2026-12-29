import * as T from './three.module.js'
export function mount(host,reduce){

 // Parameter-space mesh. The vertex shader moves both the braid and its fluted surface.
 const light=navigator.hardwareConcurrency<=4||navigator.deviceMemory<=4
 const orbit=new T.PlaneGeometry(1,1,light?256:416,light?72:112)
 orbit.boundingSphere=new T.Sphere(new T.Vector3(),4)
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
 renderer.setSize(light?384:640,light?384:640,false)
 const canvas=renderer.domElement
 canvas.setAttribute('aria-label','Drag to rotate the flowing chrome knot around a spinning sphere')
 host.replaceChildren(canvas)
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-4.25,4.25,4.25,-4.25,.1,30)
 camera.position.z=10
 const metal=new T.ShaderMaterial({uniforms:{clock:{value:0},core:{value:0}},
 vertexShader:`varying vec3 n,local,pos;

 uniform float core,clock;
 vec3 path(float a){
   float w=3.*a+.16*sin(2.*a-clock*.83);
   float r=2.14+.69*cos(w)+.085*sin(5.*a+clock);
   return vec3(r*cos(2.*a),r*sin(2.*a),.91*sin(w));
 }
 vec3 surface(float a,float b){
   vec3 tangent=normalize(path(a+.001)-path(a-.001));
   vec3 u=normalize(cross(tangent,vec3(0.,0.,1.)));
   vec3 v=cross(tangent,u);
   float twist=b+3.*a-clock*1.22+.52*sin(5.*a-clock);
   float thickness=.645+.052*cos(3.*twist)+.021*cos(6.*twist+.7)+.04*sin(7.*a-clock*1.6);
   return path(a)+thickness*(cos(b)*u+sin(b)*v);
 }
 void main(){
   vec3 p=position;
   local=normal;
   if(core<.5){
     float a=uv.x*6.2831853,b=uv.y*6.2831853;
     p=surface(a,b);
     vec3 da=surface(a+.002,b)-surface(a-.002,b);
     vec3 db=surface(a,b+.003)-surface(a,b-.003);
     local=normalize(cross(db,da));
   }
   pos=p;n=normalMatrix*local;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
 fragmentShader:`varying vec3 n,local,pos;

 uniform float core;

 void main(){
   vec3 N=normalize(n),r=reflect(vec3(0.,0.,-1.),N);
   float edge=1.-abs(N.z);
   float h=r.y+.24*r.x;
   float key=exp(-7.*pow(abs(h-.53),2.));
   float side=exp(-18.*pow(abs(r.x+.22*r.z+.65),2.));
   float rim=exp(-32.*pow(abs(h+.71),2.));
   vec3 c=vec3(.075,.08,.113)+vec3(.47,.46,.46)*key
      +vec3(.29,.31,.35)*side+vec3(.22,.235,.28)*rim;
   c*=.76+.24*r.z;
   c+=.16*pow(edge,4.);
   float inward=max(0.,dot(normalize(local),-normalize(pos)));
   float bounce=inward*min(1.,2.2/dot(pos,pos));
   c+=vec3(.46,.365,.84)*bounce;
   if(core>.5){
     c=mix(vec3(1.,.99,1.),vec3(.72,.64,1.),edge*.85+.04*local.x);
   }
 gl_FragColor=vec4(c,1.);
 }`})
 metal.side=T.DoubleSide
 const knot=new T.Mesh(orbit,metal)
 const sphere=new T.Mesh(new T.SphereGeometry(.37,96,64),metal.clone())
 sphere.material.uniforms.core.value=1
 scene.add(sphere)
 const halo=new T.Mesh(new T.PlaneGeometry(2.65,2.65),new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:'varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 v;void main(){gl_FragColor=vec4(.53,.36,1.,.68*exp(-21.*dot(v,v)));}'
 }))
 scene.add(halo)
 const spin=new T.Group()
 scene.add(spin);spin.add(knot)
 let drag,vx=0,vy=0,time=0,last=0,visible=false,frame
 function draw(now){
  frame=0
  if(!reduce&&!drag&&now-last<(light?31:15)){request();return}
  const dt=Math.min(.08,(now-last)/1000);last=now
  if(!reduce){sphere.rotation.y+=dt*.88;metal.uniforms.clock.value+=dt*.28}
  if(!drag&&!reduce){
   time+=dt
   spin.rotateOnWorldAxis(x,vx*dt).rotateOnWorldAxis(y,vy*dt)
   vx*=Math.exp(-4*dt);vy*=Math.exp(-4*dt)
  }
  knot.rotation.set(.33*Math.sin(time*.71),.32*Math.cos(time*.54),time*.45+.32)
  renderer.render(scene,camera)
  if(!reduce)request()
 }
 function request(){if(visible&&!frame)frame=requestAnimationFrame(draw)}
 const x=new T.Vector3(1,0,0),y=new T.Vector3(0,1,0)
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;request()}).observe(host)
 canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId);drag=e;vx=vy=0
 }
 canvas.onpointermove=e=>{
  if(!drag||drag.pointerId!==e.pointerId)return
  const k=3.2/canvas.clientWidth,dx=(e.clientX-drag.clientX)*k,dy=(e.clientY-drag.clientY)*k
  const rate=1000/Math.max(12,e.timeStamp-drag.timeStamp)
  spin.rotateOnWorldAxis(x,dy).rotateOnWorldAxis(y,dx)
  vx=2*Math.tanh(dy*rate/2);vy=2*Math.tanh(dx*rate/2)
  drag=e;request()
 }
 canvas.onlostpointercapture=e=>{
  if(drag&&e.timeStamp-drag.timeStamp>100)vx=vy=0
  drag=null;request()
 }
}
