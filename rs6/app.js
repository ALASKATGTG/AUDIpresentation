import {instruments,engineAudio} from './performance.js';
const $=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)];
const pages=$$('.page'),links=$$('nav a');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const drive=instruments(engineAudio(),reduced);
const selected=()=>Math.max(0,pages.findIndex(p=>'#'+p.id===location.hash));
const tool=name=>$('[data-tool="'+name+'"]');
const pressed=(button,on)=>button.setAttribute('aria-pressed',String(on));
const stopped=()=>pressed(tool('rotate'),false);
let current=-1,viewer,pending;

// A turntable rendered from the same geometry keeps 360° inspection available without WebGL2.
async function turntable(){
  const old=$('#car'),canvas=old.cloneNode();
  old.replaceWith(canvas);
  canvas.setAttribute('aria-label','Осмотр 360°. Тяните влево или вправо, чтобы вращать автомобиль.');
  const img=new Image();img.src='./assets/orbit.webp';await img.decode();
  $('.finishes').hidden=true;
  const ctx=canvas.getContext('2d');
  let angle=0,zoom=1,hold=null,rotating=false,active=false,timer;
  function paint(){
    if(!active)return;
    const w=canvas.width=Math.min(1920,Math.round(canvas.clientWidth*devicePixelRatio));
    const h=canvas.height=Math.round(w*canvas.clientHeight/canvas.clientWidth);
    const size=Math.min(w*(w/h<1?1.07:.95),h*2)*zoom,i=(Math.round(angle)%36+36)%36;
    ctx.drawImage(img,800*(i%6),450*Math.floor(i/6),800,450,(w-size)/2,(h-size*9/16)/2,size,size*9/16);
  }
  function spin(yes){rotating=yes;clearInterval(timer);if(rotating&&active)timer=setInterval(()=>{if(!document.hidden){angle++;paint()}},155)}
  function stop(){stopped();spin(false)}
  canvas.onpointerdown=e=>{stop();hold=e.clientX;canvas.setPointerCapture(e.pointerId)};
  canvas.onpointermove=e=>{if(hold===null)return;angle+=(hold-e.clientX)/canvas.clientWidth*26;hold=e.clientX;paint()};
  canvas.onlostpointercapture=()=>hold=null;
  const api={
    active(on){active=on;spin(rotating);paint()},
    rotate:spin,reset(){stop();angle=0;zoom=1;paint()},
    zoom(r){zoom=Math.max(.8,Math.min(2.2,r*zoom));paint()},
    turn(dx){stop();angle+=Math.sign(dx);paint()}
  };
  canvas.onkeydown=e=>{
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.stopPropagation();api.turn(e.key==='ArrowRight'?-1:1)}
  };
  canvas.onwheel=e=>{e.preventDefault();api.zoom(e.deltaY<0?1.1:1/1.1)};
  new ResizeObserver(paint).observe(canvas);
  return api;
}
async function loadCar(){
  if(viewer){viewer.active(true);return}
  if(pending)return;
  pending=true;
  try{
    let canvas=$('#car');
    try{
      if(!window.WebGL2RenderingContext)throw Error('WebGL2');
      const {createViewer}=await import('./showroom.js');
      viewer=createViewer(canvas,stopped);
      canvas.addEventListener('webglcontextlost',async e=>{
        e.preventDefault();viewer.active(false);stopped();
        viewer=await turntable();viewer.active(current===1);
      },{once:true});
    }catch{viewer=await turntable()}
    viewer.active(current===1);
    $('#loading').hidden=true;
    $$('#model button').forEach(el=>el.disabled=false);
  }catch{
    $('#loading').textContent='Не удалось загрузить модель. Нажмите, чтобы повторить.';
    $('#loading').style.pointerEvents='auto';
    $('#loading').onclick=loadCar;
  }finally{pending=false}
}
$$('#model button').forEach(el=>el.disabled=true);
tool('zoomIn').onclick=()=>viewer.zoom(1.2);
tool('zoomOut').onclick=()=>viewer.zoom(1/1.2);
tool('reset').onclick=()=>viewer.reset();
tool('rotate').onclick=()=>{
  const btn=tool('rotate'),on=btn.getAttribute('aria-pressed')!=='true';
  pressed(btn,on);viewer.rotate(on);
};
$$('.swatches button').forEach(btn=>btn.onclick=()=>{
  viewer.color(btn.style.getPropertyValue('--swatch'));
  $('#paintName').textContent=btn.getAttribute('aria-label');
  $$('.swatches button').forEach(b=>pressed(b,b===btn));
});
function menu(open){
  $('header').classList.toggle('open',open);
  $('#hamburger').setAttribute('aria-expanded',String(open));
  $('#hamburger use').setAttribute('href',open?'#close':'#menu');
}
$('#hamburger').onclick=()=>menu(!$('header').classList.contains('open'));
document.addEventListener('pointerdown',e=>{if(!e.target.closest('header'))menu(false)});
$('#full').hidden=!document.fullscreenEnabled;
$('#full').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
  catch{$('#full').hidden=true}
};
document.addEventListener('fullscreenchange',()=>{
  const on=document.fullscreenElement;
  $('#full use').setAttribute('href',on?'#shrink':'#expand');
  $('#full').setAttribute('aria-label',on?'Выйти из полноэкранного режима':'На весь экран');
});
let transition=[];
function show(index,direction){
  menu(false);
  if(current===index)return;
  const outgoing=pages[current],next=pages[index];
  const dir=direction||Math.sign(index-current)||1;
  transition.forEach(a=>a.cancel());transition=[];
  const lost=outgoing?.contains(document.activeElement);
  pages.forEach((p,i)=>{
    p.inert=i!==index;p.classList.toggle('current',i===index);p.classList.remove('leaving');
    if(i===index)links[i].setAttribute('aria-current','page');else links[i].removeAttribute('aria-current');
  });
  current=index;
  if(outgoing&&!reduced.matches){
    outgoing.classList.add('leaving');
    const timing={duration:720,easing:'cubic-bezier(.25,.78,.2,1)'};
    const out=outgoing.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translate3d('+(-dir*38)+'%,0,-350px) rotateY('+(dir*19)+'deg)',filter:'blur(8px)'}],timing);
    out.onfinish=()=>outgoing.classList.remove('leaving');
    const into=next.animate([{opacity:0,transform:'translate3d('+(dir*44)+'%,0,-285px) rotateY('+(-dir*20)+'deg)'},{opacity:1,transform:'none'}],timing);
    transition=[out,into];
  }
  $('#index').textContent='0'+(index+1);$('.line i').style.transform='translateX('+(index*100)+'%)';
  $('#announce').textContent=next.getAttribute('aria-label');
  if(index===1)loadCar();else viewer?.active(false);
  drive(index===2);
  if(lost){next.tabIndex=-1;next.focus({preventScroll:true})}
}
function go(i,dir){
  const n=(i+pages.length)%pages.length;
  if(n!==current)history.pushState(null,'','#'+pages[n].id);
  show(n,dir);
}
$$('a[href^="#"]').forEach(a=>a.onclick=e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey)return;
  e.preventDefault();go(pages.findIndex(p=>p.id===a.hash.slice(1)));
});
$('.prev').onclick=()=>go(current-1,-1);
$('.next').onclick=()=>go(current+1,1);
addEventListener('hashchange',()=>show(selected()));
addEventListener('keydown',e=>{
  if(e.key==='Escape'){menu(false);return}
  if(e.metaKey||e.altKey||e.ctrlKey||e.repeat)return;
  if(['ArrowRight','ArrowDown','PageDown'].includes(e.key))go(current+1,1);
  if(['ArrowLeft','ArrowUp','PageUp'].includes(e.key))go(current-1,-1);
});
let wheelTime=-900;
addEventListener('wheel',e=>{
  if(e.defaultPrevented||e.ctrlKey||e.target.closest('nav')||Math.abs(e.deltaY)<14)return;
  let now=performance.now();if(now-wheelTime<780)return;
  wheelTime=now;let dir=Math.sign(e.deltaY);
  if(current+dir>=0&&current+dir<pages.length)go(current+dir,dir);
},{passive:true});
let touch;
$('main').addEventListener('touchstart',e=>{
  touch=e.touches.length===1&&!e.target.closest('button,a,#car')?e.touches[0]:null;
},{passive:true});
$('main').addEventListener('touchend',e=>{
  if(!touch)return;
  let x=touch.clientX-e.changedTouches[0].clientX,y=touch.clientY-e.changedTouches[0].clientY;
  touch=null;
  if(Math.max(Math.abs(x),Math.abs(y))<55)return;
  const dir=Math.sign(Math.abs(x)>Math.abs(y)?x:y);go(current+dir,dir);
},{passive:true});
show(selected());
if(!navigator.connection?.saveData&&window.WebGL2RenderingContext){
  const preload=()=>import('./showroom.js').catch(()=>{});
  if('requestIdleCallback' in window)requestIdleCallback(preload,{timeout:3500});else setTimeout(preload,1800);
}
