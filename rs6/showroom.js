import * as T from './assets/engine.js';
import {buildModel} from './model.js';
const PI=Math.PI, clamp=T.MathUtils.clamp;
function lighting(renderer){
  // Procedural HDR strip lights reflected by the paint, wheels and glass.
  const w=1024,h=512, pixels=new Float32Array(w*h*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    let lon=(x/w-.5)*2*PI, lat=(y/h-.5)*PI;
    const a=Math.sin(lat), b=Math.cos(lon)*Math.cos(lat), c=Math.sin(lon)*Math.cos(lat);
    let z=.024+.087*Math.max(0,-a)+.18*Math.max(0,a);
    const band=(d,span)=>Math.exp(-((d/span)**2));
    z+=band(a-.075,.082)*.28+band(a+.35,.20)*.17;
    if(a>.16){
      let u=b/a,v=c/a;
      if(Math.abs(u)<3.9){
        z+=band(Math.abs(v)-1.04,.085)*4;
        z+=band(v+.49,.022)*8;
        z+=band(v-.16,.41)*.53;
      }
      if(Math.abs(v)<2.5)z+=band(u+1.6,.11)*5+band(u-1.6,.27)*2.2;
    }
    z+=band(a-.23,.044)*(c<.5?3.4:1.55)+band(a-.43,.015)*3.9;
    if(Math.abs(a)<.46)z+=band(b+.52,.066)*2.1;
    const r=band(a-.027,.028)*Math.max(0,b)*3;
    let offset=(x+y*w)*4;
    pixels[offset]=z*.96+r; pixels[offset+1]=z; pixels[offset+2]=z*1.08; pixels[offset+3]=1;
  }
  const panorama=new T.DataTexture(pixels,w,h,T.RGBAFormat,T.FloatType);
  panorama.mapping=T.EquirectangularReflectionMapping;panorama.needsUpdate=true;
  const gen=new T.PMREMGenerator(renderer),map=gen.fromEquirectangular(panorama);
  panorama.dispose();gen.dispose();return map.texture;
}
function shadow(w,d,x,z,alpha){
  const c=document.createElement('canvas');c.width=512;c.height=256;
  const ctx=c.getContext('2d');ctx.scale(2,1);
  const grad=ctx.createRadialGradient(128,128,0,128,128,128);
  grad.addColorStop(0,'rgba(0,0,0,1)');grad.addColorStop(.55,'rgba(0,0,0,.92)');grad.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=grad;ctx.fillRect(0,0,256,256);
  const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,opacity:alpha,depthWrite:false}));
  m.position.set(x,0,z);m.rotation.x=-PI/2;return m;
}
export function createViewer(canvas,stopAuto=()=>{}){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
  renderer.setClearColor(0,0);
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(29,1,.05,110);
  scene.environment=lighting(renderer);
  const {car,body}=buildModel();scene.add(car,shadow(7.5,3.8,0,0,.8),shadow(6.6,2.95,0,0,.89));
  for(let x of [-1.49,1.44])for(let s of [-1,1])scene.add(shadow(1.46,.86,x,.842*s,1),shadow(.6,.58,x,.842*s,1));
  let view={az:-.88,el:.155,zoom:1,tx:0,ty:.708,tz:0},target={...view},start={...view};
  let active=false,auto=false,req=0,last=0,dirty=true;
  const gl=renderer.getContext();
  let fence=null;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  if(!reduced.matches){view.az=-.35;view.el=.28;}
  const paint=new T.Color().copy(body.color);
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,2,1950/w,Math.sqrt(2350000/(w*h))));
    renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();dirty=true;kick();
  }
  function draw(){
    const {az,el,zoom,tx,ty,tz}=view;
    const w=canvas.clientWidth;
    const frac=w<700?.98:.78;
    const radius=Math.max(2.74/Math.tan(camera.fov*PI/360)/camera.aspect/frac,7.36)/zoom;
    camera.position.set(tx+radius*Math.cos(el)*Math.sin(az),ty+Math.sin(el)*radius,tz+radius*Math.cos(el)*Math.cos(az));camera.lookAt(tx,ty,tz);
    renderer.render(scene,camera);dirty=false;
  }
  function tick(now){
    req=0;if(!active||document.hidden)return;
    // Do not queue more frames than the GPU can actually display.
    if(fence){
      if(gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED){kick();return}
      gl.deleteSync(fence);fence=null;
    }
    const dt=last?Math.min(.85,(now-last)/1000):.016;last=now;
    let moving=auto;
    if(auto)target.az+=Math.min(.18,dt)*.32;
    const k=reduced.matches||dt>.35?1:1-Math.exp(-dt*11);
    for(let key in target){
      const diff=target[key]-view[key];
      if(Math.abs(diff)>.0001){view[key]+=diff*k;moving=true;}else view[key]=target[key];
    }
    if(!body.color.equals(paint)){
      body.color.lerp(paint,k);
      if(Math.abs(body.color.r-paint.r)+Math.abs(body.color.g-paint.g)+Math.abs(body.color.b-paint.b)<.0008)body.color.copy(paint);
      moving=true;
    }
    if(dirty||moving){draw();fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush()}
    if(moving)kick();else last=0;
  }
  function kick(){if(!req&&active)req=requestAnimationFrame(tick)}
  const pointers=new Map();
  const gap=()=>{let [a,b]=pointers.values();return a&&b?Math.hypot(b.x-a.x,b.y-a.y):0};
  const stop=()=>{if(auto){auto=false;stopAuto()}};
  function turn(dx,dy=0){stop();target.az+=dx;target.el=clamp(target.el+dy,.029,1.42);kick()}
  function zoom(r){stop();target.zoom=clamp(target.zoom*r,.8,2.25);kick()}
  canvas.addEventListener('pointerdown',e=>{
    canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e);stop();
  });
  canvas.addEventListener('pointermove',e=>{
    let prev=pointers.get(e.pointerId);if(!prev)return;
    const before=gap();pointers.set(e.pointerId,e);
    if(before){zoom(gap()/before);return}
    turn((prev.x-e.x)*5.5/Math.min(990,canvas.clientWidth),(e.y-prev.y)*.005);
  });
  canvas.addEventListener('lostpointercapture',e=>pointers.delete(e.pointerId));
  canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-clamp(e.deltaY,-110,110)*.002))},{passive:false});
  canvas.addEventListener('keydown',e=>{
    const f={ArrowLeft:()=>turn(.27),ArrowRight:()=>turn(-.27),ArrowDown:()=>turn(0,-.12),ArrowUp:()=>turn(0,.12),'+':()=>zoom(1.15),'-':()=>zoom(1/1.15)};
    if(f[e.key]){e.preventDefault();e.stopPropagation();f[e.key]()}
  });
  const obs=new ResizeObserver(resize);obs.observe(canvas);
  document.addEventListener('visibilitychange',kick);
  const reset=()=>{
    stop();target={...start,az:view.az+Math.atan2(Math.sin(start.az-view.az),Math.cos(start.az-view.az))};kick();
  };
  canvas.addEventListener('dblclick',reset);
  return {
    active(on){active=on;if(on){resize();kick()}},
    color(hex){paint.set(hex);kick()},
    rotate(on){auto=on;kick()},reset,zoom,turn,
    pose(az,el=.216,scale=1){target={...start,az,el,zoom:scale};view={...target};resize();draw()}
  };
}
