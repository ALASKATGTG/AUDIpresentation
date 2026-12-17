const $=q=>document.querySelector(q);
const PI=Math.PI, clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const point=(r,t)=>[270+Math.cos((140+t*260)*PI/180)*r,260+Math.sin((140+t*260)*PI/180)*r];
const arc=(r,a,b)=>'M'+point(r,a)+' A'+r+' '+r+' 0 '+(b-a>180/260?1:0)+' 1 '+point(r,b);
const stroke=(d,color,size,other='')=>'<path d="'+d+'" stroke="'+color+'" stroke-width="'+size+'" fill="none" '+other+'/>';
function createGauge(){
  let svg='<defs><radialGradient id="face"><stop offset="0" stop-color="#16191e"/><stop offset=".62" stop-color="#0b0d12"/><stop offset=".9" stop-color="#17181e"/><stop offset="1" stop-color="#090a0d"/></radialGradient><linearGradient id="steel" x2="0" y2="100%"><stop stop-color="#a1a1ab"/><stop offset=".48" stop-color="#292a32"/><stop offset="1" stop-color="#55565b"/></linearGradient></defs>';
  svg+='<circle cx="270" cy="260" r="238" fill="url(#face)" stroke="url(#steel)" stroke-width="2"/>';
  svg+=stroke(arc(245,0,1),'#ffffff32',1)+stroke(arc(234,0,1),'#000',6);
  svg+=stroke(arc(221,0,1),'#3b3e45',11)+stroke(arc(221,6.65/8,1),'#a20a1e',11);
  svg+=stroke(arc(221,0,1),'#ff1437',11,'id="tach" pathLength="8000" stroke-dasharray="850 8000"');
  svg+=stroke(arc(173,0,1),'#4a4b51',1)+stroke(arc(163,0,1),'#fff',3,'id="distance" pathLength="320" stroke-dasharray="0 320"');
  const label=(r,t,value,col,size)=>{
    let [x,y]=point(r,t);return '<text x="'+x+'" y="'+(y+size*.35)+'" font-size="'+size+'" fill="'+col+'" text-anchor="middle" font-weight="570">'+value+'</text>';
  };
  for(let i=0;i<=80;i++){
    const major=i%10===0,mid=i%5===0,c=i>=67?'#ff3e53':major?'white':'#a0a0a8';
    svg+=stroke('M'+point(232,i/80)+' L'+point(major?205:mid?214:220,i/80),c,major?2.7:1.2);
    if(major)svg+=label(191,i/80,i/10,c,24);
  }
  for(let i=0;i<=64;i++){
    let big=i%8===0;svg+=stroke('M'+point(168,i/64)+' L'+point(big?155:163,i/64),big?'white':'#888b91',big?1.8:1);
    if(big)svg+=label(141,i/64,i*5,'#c7c9d0',13);
  }
  svg+='<path id="tachNeedle" fill="#ff2442" d="M266 42 270 16 274 42 270 58Z" style="filter:drop-shadow(0 0 7px #ff1234)"/><path id="speedNeedle" fill="#fff" d="M266 100 270 86 274 100 270 111Z"/>';
  svg+='<text x="270" y="431" text-anchor="middle" font-size="12" letter-spacing="2" fill="#aaadb3">×1000 ОБ/МИН</text>';
  for(let i=0;i<13;i++)svg+='<rect class="shift" x="'+(198+i*11.2)+'" y="451" width="9" height="6" rx="1" fill="#414247"/>';
  $('#gauge').innerHTML=svg;
}
// A low rumble and the main firing orders of a V8. Synthesized locally after opt-in.
export function engineAudio(){
  let ctx,bus,filter,master,enabled=false,sources=[],rev=850;
  function build(){
    ctx=new AudioContext();master=ctx.createGain();master.gain.value=0;
    filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=460;filter.Q.value=1.1;
    bus=ctx.createGain();bus.gain.value=.185;bus.connect(filter);filter.connect(master);master.connect(ctx.destination);
    for(let [order,amp] of [[1,.28],[2,.54],[3,.22],[4,1],[4.02,.37],[6,.26],[8,.38],[10,.15],[12,.23],[16,.12],[24,.06]]){
      const o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';g.gain.value=amp;
      o.frequency.value=order*rev/60;o.connect(g);g.connect(bus);o.start();sources.push([o,order]);
    }
    const noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),data=noise.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    const source=ctx.createBufferSource(),g=ctx.createGain();source.buffer=noise;source.loop=true;g.gain.value=.23;source.connect(g);g.connect(bus);source.start();
  }
  function update(rpm){
    rev=rpm;if(!enabled||!ctx)return;
    for(let [o,order] of sources)o.frequency.setTargetAtTime(order*rev/60,ctx.currentTime,.034);
    filter.frequency.setTargetAtTime(330+rpm*.26,ctx.currentTime,.06);
    bus.gain.setTargetAtTime(.144+.035*(rpm/7000),ctx.currentTime,.038);
  }
  function volume(){if(ctx)master.gain.setTargetAtTime(!document.hidden&&enabled?.55:0,ctx.currentTime,.045)}
  document.addEventListener('visibilitychange',volume);
  $('#sound').addEventListener('click',async()=>{
    try{
      if(!ctx)build();await ctx.resume();enabled=!enabled;update(rev);volume();
      $('#sound').setAttribute('aria-pressed',String(enabled));$('#soundLabel').textContent=enabled?'Звук вкл.':'Звук выкл.';
      if(enabled&&rev<=890){
        for(let [o,n] of sources){
          o.frequency.setTargetAtTime(2550*n/60,ctx.currentTime+.06,.13);
          o.frequency.setTargetAtTime(rev*n/60,ctx.currentTime+.36,.26);
        }
      }
    }catch{$('#soundLabel').textContent='Нет звука';$('#sound').disabled=true}
  });
  return update;
}
export function instruments(sound,reduced){
  createGauge();
  let active=false,playing=false,elapsed=0,previous=0,frame=0,finished=false;
  const speed=$('#speed'),rpm=$('#rpm'),gear=$('#gear'),arc1=$('#tach'),arc2=$('#distance'),needle1=$('#tachNeedle'),needle2=$('#speedNeedle'),leds=[...document.querySelectorAll('.shift')];
  const canvas=$('#tunnel'),ctx=canvas.getContext('2d');
  const sparks=Array.from({length:94},()=>({a:Math.random()*2*PI,s:.24+Math.random()*.54,d:Math.random(),w:Math.random()**3*2+.45}));
  function trails(t,v){
    if(reduced.matches)return;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    ctx.clearRect(0,0,w,h);
    const portrait=w<=h;
    ctx.save();ctx.translate(w*(portrait?.5:.294),h*(portrait?.303:.5));ctx.scale(1,portrait?.58:.61);
    const size=Math.max(w,h)*.86;
    for(let {a,s,d,w:weight} of sparks){
      const k=(d+t*s)%1,r=k*size;
      const end=r*(1.02+.32*v/305);
      ctx.strokeStyle='rgba(235,12,43,'+(.34*Math.sin(PI*k)**2)+')';
      ctx.lineWidth=weight;ctx.beginPath();ctx.moveTo(r*Math.cos(a),r*Math.sin(a));ctx.lineTo(end*Math.cos(a),end*Math.sin(a));ctx.stroke();
    }
    ctx.restore();
  }
  function show(v,r,g,t){
    speed.textContent=Math.round(v);rpm.textContent=String(Math.round(r/10)*10).replace(/(\d)(\d{3})/,'$1 $2');gear.textContent=g;
    arc1.setAttribute('stroke-dasharray',r+' 8000');arc2.setAttribute('stroke-dasharray',v+' 320');
    needle1.setAttribute('transform','rotate('+(-130+260*r/8000)+' 270 260)');
    needle2.setAttribute('transform','rotate('+(-130+260*v/320)+' 270 260)');
    leds.forEach((rect,i)=>rect.setAttribute('fill',r>3850+236*i?i<6?'#eeeeee':'#ff163b':'#414247'));
    trails(t,v);if(active)sound(r);
  }
  function state(){
    $('#play span').textContent=finished?'Ещё раз':playing?'Пауза':elapsed?'Продолжить':'Запустить разгон';
    $('#play use').setAttribute('href',playing?'#pause':'#play-icon');
  }
  const limits=[64,96,144,182,236,305];
  // First 100 in 3.4 s, then time is compressed for the visualisation.
  function tick(now){
    if(!playing||!active||document.hidden)return;
    if(previous)elapsed+=(now-previous)/1000;
    previous=now;
    const t=elapsed,s=clamp((t-3.4)/7.6,0,1);
    const v=t<3.4?100*(t/3.4)**.94:100+205*(1.29*s-.29*s*s);
    const g=limits.findIndex(limit=>v<=limit+.001);
    let r=Math.max(850,7000*v/limits[g]);
    if(g===0)r=Math.min(7000,r+(1-v/64)*2200*Math.min(1,t*3));
    else r+=(7000-r)*Math.exp(-(v-limits[g-1])*.54);
    if(t>=11)r=7000-230*(.5+.5*Math.sin(t*35));
    if(t>12.25)r=7000-1010*clamp((t-12.25)*3,0,1);
    show(v,r,t>12.25?7:g+1,t);
    if(t>=12.62){playing=false;finished=true;state();sound(850);return}
    frame=requestAnimationFrame(tick);
  }
  function run(again){
    cancelAnimationFrame(frame);
    if(again||finished){elapsed=0;finished=false}
    playing=true;previous=0;state();frame=requestAnimationFrame(tick);
  }
  $('#play').onclick=()=>{
    if(playing){playing=false;cancelAnimationFrame(frame);sound(850);state()}else run(false);
  };
  $('#restart').onclick=()=>run(true);
  document.addEventListener('visibilitychange',()=>{
    cancelAnimationFrame(frame);previous=0;
    if(active&&playing&&!document.hidden)frame=requestAnimationFrame(tick);
  });
  show(0,850,1,0);
  return on=>{
    active=on;cancelAnimationFrame(frame);elapsed=0;playing=finished=false;
    if(on){show(0,850,1,0);state();if(!reduced.matches)run(true)}else sound(850);
  };
}
