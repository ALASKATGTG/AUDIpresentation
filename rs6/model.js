// Original RS 6 C8 exterior study. Dimensions in metres, nose on -X.
import * as T from './assets/engine.js';
const {sin,cos,PI,abs,sqrt,max,min,pow,exp}=Math, TAU=2*PI;
const v = p=>new T.Vector3(...p);
const lin=(a,b,t)=>a+(b-a)*t;
const cap=(x,a,b)=>max(a,min(x,b));
function section(points,x){
  let j=0;
  while(j<points.length-2&&points[j+1][0]<x)j++;
  let a=points[j],b=points[j+1],d=points[j-1]||a,c=points[j+2]||b;
  let h=b[0]-a[0],t=cap((x-a[0])/h,0,1);
  return lin(a[1],b[1],t*t*(3-2*t))+t*(1-t)*h*((1-t)*(b[1]-d[1])/(b[0]-d[0])-t*(c[1]-a[1])/(c[0]-a[0]));
}
export function buildModel(){
  const car=new T.Group(), parts=new Map();
  function mat(color,metalness=.6,roughness=.29,props={}){
    return new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide,...props});
  }
  const flat=color=>new T.MeshBasicMaterial({color,side:T.DoubleSide});
  const body=new T.MeshPhysicalMaterial({color:0x777b83,metalness:.76,roughness:.235,clearcoat:1,clearcoatRoughness:.1,side:T.DoubleSide});
  const blk=mat(0x111215,.58,.23),rim=mat(0x3f444c,.82,.22),carbon=mat(0x242629,.68,.32);
  const chrome=mat(0xd2d5da,.88,.13),metal=mat(0x92969a,.82,.28),rubber=mat(0x151519,.08,.72);
  const glass=mat(0x070b12,.78,.135),dark=flat(0x050608),seam=mat(0x080809,.01,.64);
  const red=mat(0xba040e,.42,.27),lens=mat(0x6e0005,.55,.18,{emissive:0x300000});
  const led=flat(0xf4fcff),tail=flat(0xff192b),ice=flat(0x9ccce9);
  function add(g,m,at,rot,scale){
    if(scale)g.scale(...scale);
    if(rot){g.rotateX(rot[0]);g.rotateY(rot[1]);g.rotateZ(rot[2]);}
    if(at)g.translate(...at);
    if(!parts.has(m))parts.set(m,[]);
    parts.get(m).push(g);
  }
  const ball=(at,sz,m)=>add(new T.SphereGeometry(1,sz[0]<.012?7:24,sz[0]<.012?4:14),m,at,null,sz);
  const box=(at,sz,m,rot)=>add(new T.BoxGeometry(...sz),m,at,rot);
  const ring=(at,r,w,m,rot=[0,0,0],sc)=>add(new T.TorusGeometry(r,w,6,r<.03?20:52),m,at,rot,sc);
  function pipe(pts,r,m,loop=false,smooth=true){
    if(!smooth){
      for(let i=0;i<pts.length-1+(loop?1:0);i++){
        let a=v(pts[i]),b=v(pts[(i+1)%pts.length]),len=a.distanceTo(b);
        if(len<.00001)continue;
        let g=new T.CylinderGeometry(r,r,len+r*.6,6,1,true);
        g.rotateX(PI/2); g.lookAt(b.clone().sub(a));add(g,m,a.lerp(b,.5).toArray());
      }
    }else{
      let c=new T.CatmullRomCurve3(pts.map(v),loop);
      add(new T.TubeGeometry(c,max(pts.length,13),r,6,loop),m);
    }
  }
  function surface(n,k,fn,m){
    const p=[],uv=[],ix=[];
    for(let i=0;i<=n;i++)for(let j=0;j<=k;j++){
      p.push(...fn(i/n,j/k));uv.push(i/n,j/k);
      if(i<n&&j<k){let a=i*(k+1)+j,b=a+k+1;ix.push(a,b,a+1,b,b+1,a+1);}
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(ix);geo.computeVertexNormals();add(geo,m);
  }
  const seq=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
  const axles=[-1.49,1.44], sides=[-1,1];
  const wheelDist=x=>min(...axles.map(a=>abs(a-x)));
  const form=x=>section([[-2.5,.84],[-2.36,.898],[-2.13,.923],[-1.58,.953],[-1,.961],[-.65,.964],[.35,.973],[1.3,1.00],[2.1,1.019],[2.5,1.016]],x);
  const width=x=>section([[-2.5,.932],[-2.1,.957],[-1.5,.97],[-.82,.94],[.2,.936],[1.42,.97],[2.1,.953],[2.5,.908]],x);
  const edge=(x,z)=>x+max(0,1-abs(x+2.5)/.65)*(.159*z*z+.24*pow(abs(z),10))-max(0,1-abs(x-2.5)/.6)*(.123*z*z+.17*pow(abs(z),10));
  const shoulder=x=>form(x)-.096+.045*exp(-pow(wheelDist(x)/.42,2));
  function arch(x){
    let d=wheelDist(x);
    return d<=.412?.37+sqrt(max(0,.412*.412-d*d)):max(.14,.37-12*(d-.412));
  }
  const sideW=(x,y)=>{
    let a=shoulder(x),t=cap((y-.14)/(a-.14),0,1);
    let z=section([[0,-.021],[.075,-.019],[.11,-.025],[.17,-.045],[.235,-.046],[.32,-.033],[.75,0],[.89,.004],[.96,-.002],[1,.002]],t);
    let b=cap(1.7-wheelDist(x)*2.5,0,1),rad=Math.hypot(wheelDist(x),max(0,y-.37));
    return width(x)+z*(1-b)+b*section([[.39,.017],[.428,.015],[.438,.011],[.46,.01],[.58,0],[.72,-.005]],rad);
  };
  function sidePt(x,y,s,b=0){
    const z=sideW(x,y)+b;return [edge(x,z),y,z*s];
  }
  function topPt(x,u,s,b=0){
    const w=width(x), y=form(x), k=shoulder(x);
    const crease=cap((-x-.66)*5,0,1);
    let z=lin(0,sideW(x,k),u);
    let dy=section([[0,0],[.31,-.004],[.48,-.012],[.52,-.003],[.57,-.006],[.68,-.019],[.735,-.014],[.79,-.025],[.9,-.04],[.97,(k-y)*.65],[1,k-y]],u);
    let h=lin((k-y)*pow(u,7),dy,crease)+.04*exp(-pow((x+1.55)/.54,2))*exp(-pow((u-.83)/.11,2))*(1-pow(u,12));
    return [edge(x,z),y+h+b,z*s];
  }
  // Body panels, cut-out wheel wells, sills, panel seams.
  for(const s of sides){
    surface(260,34,(a,t)=>{let x=a*5-2.5;return sidePt(x,lin(arch(x),shoulder(x),t),s)},body);
    surface(144,64,(a,t)=>topPt(a*5-2.5,t,s),body);
    for(const axle of axles){
      let arc=(t,r,b)=>{
        let th=lin(-.47,PI+.47,t),x=axle+r*cos(cap(th,0,PI)),y=.37+r*sin(th);
        return sidePt(x,y,s,b);
      };
      surface(75,5,(t,a)=>arc(t,.406+a*.029,.002+sin(a*PI)*.004),body);
      surface(75,2,(t,a)=>arc(t,.409,-a*.22),seam);
      pipe(seq(60,t=>arc(t,.408,-.003)),.004,blk);
    }
    pipe(seq(45,t=>topPt(lin(-2.5,-.91,t),lin(.50,.75,t),s,.001)),.0023,seam);
    for(let [x0,x1] of [[-1.053,-.963],[.23,.225],[1.005,1.373]]){
      const ps=seq(34,t=>{
        let x=lin(x0,x1,t*t)+(x0===1.005?.008:.022)*sin(PI*t);
        let y=lin(max(arch(x)+.012,.224),shoulder(x),t);
        return sidePt(x,y,s,.002);
      });
      pipe(ps,.0036,seam);
    }
    pipe(seq(50,t=>sidePt(lin(-1.04,1.004,t),.225+.008*t,s,.003)),.003,seam);
    for(let x of [.065,1.046]){
      let y=shoulder(x)-.040,z=sideW(x,y);
      ball([x,y,s*(z-.004)],[.104,.026,.014],blk);
      ball([x,y+.004,s*(z+.009)],[.095,.018,.02],body);
      pipe([[x-.07,y+.015,s*(z+.02)],[x+.07,y+.015,s*(z+.02)]],.0025,chrome);
    }
    surface(36,8,(t,a)=>{
      let x=lin(-1.08,1.018,t);return [x,.121+.080*a,s*(.933+.014*sin(a*PI)+.028*pow(2*t-1,4)-.016*a)];
    },carbon);
    pipe([[-1.073,.155,s*.963],[-.89,.153,s*.953],[.74,.153,s*.953],[1.019,.191,s*.97]],.007,metal);
  }
  box([0,.239,0],[4.63,.197,1.59],seam);
  // Greenhouse, curved windscreens and glass roof.
  const belt=x=>.949+.048*(x+1)/3.3;
  const roof=x=>section([[-1,.952],[-.83,1.048],[-.38,1.301],[-.133,1.407],[.08,1.447],[.58,1.457],[1.45,1.444],[1.817,1.411],[1.977,1.356],[2.18,1.195],[2.38,.997]],x);
  const zw=(x,y)=>.867-.12*pow((x-.59)/2.74,2)-.33*(y-belt(x))-.05*pow((y-belt(x))/.48,2);
  function windowPt(x,y,s,b=0){
    return [x,y,s*(zw(x,y)+b)];
  }
  const capPt=(x,t,s,b=0)=>{
    let h=roof(x),r=max(.0,h-belt(x)),u=cap(r/.15,0,1);
    let y=h-(.029*t*t+.029*pow(t,12))*u;
    let dx=(x<0?.153*cap((-x+.035)*4,0,1):-.105*cap((x-1.7)*4,0,1))*t*t;
    const px=x+dx;
    return [px,y+b,zw(px,y)*s*t];
  };
  for(let s of sides){
    surface(136,30,(a,t)=>capPt(lin(-1,2.38,a),t,s),body);
    surface(128,12,(a,t)=>{
      const [x,y]=capPt(lin(-1,2.38,a),1,s);return windowPt(x,lin(form(x)-.08,y,t),s);
    },body);
    for(let [x0,x1] of [[-.978,-.087],[1.882,2.337]]){
      surface(32,38,(a,t)=>capPt(lin(x0,x1,a),t*.952,s,.004),glass);
      pipe(seq(24,t=>capPt(lin(x0,x1,t),.95,s,.004)),.01,blk);
    }
    surface(36,20,(a,t)=>capPt(lin(.04,1.57,a),t*.79,s,.003),glass);
    const upper=x=>section([[-.765,.96],[-.55,1.09],[-.068,1.345],[.113,1.380],[.81,1.384],[1.47,1.352],[1.775,1.308],[1.937,1.224],[2.167,1.004]],x);
    const lower=x=>belt(x)+.007;
    const win=(x,t,b)=>windowPt(x,lin(lower(x),upper(x),t),s,b);
    surface(115,18,(a,t)=>win(lin(-.765,2.167,a),t,.007),glass);
    for(let t of [0,1]){
      pipe(seq(78,u=>win(lin(-.765,2.167,u),t,.007)),.0135,blk);
      pipe(seq(78,u=>win(lin(-.765,2.167,u),t,.019)),.0038,metal);
    }
    for(let [x,dx,w] of [[.25,.126,.055],[1.32,-.106,.037],[1.90,-.16,.024]]){
      surface(6,14,(a,t)=>win(x+dx*t+w*(a*2-1),t,.015),blk);
      pipe(seq(16,u=>win(x+dx*u+w,u,.016)),.004,rim);
    }
    pipe(seq(34,t=>capPt(lin(.06,1.92,t),.891,s,.006+.03*pow(sin(PI*t),.41))),.014,blk);
    pipe([[-.61,.94,.851*s],[-.596,.975,.932*s],[-.577,1.026,1.009*s]],.027,blk);
    ball([-.59,1.048,1.011*s],[.111,.069,.118],carbon);
    ball([-.59,1.028,1.013*s],[.114,.051,.123],blk);
    ball([-.519,1.049,1.014*s],[.04,.046,.09],metal);
    pipe([[-.696,1.041,.991*s],[-.678,1.043,1.081*s],[-.619,1.045,1.131*s]],.004,ice);
  }
  box([1.943,1.406,0],[.234,.032,1.38],blk,[0,0,-.091]);
  box([2.058,1.393,0],[.012,.016,.785],tail);
  ball([1.684,1.46,0],[.086,.043,.027],blk);

  // Front fascia and tailgate, projected onto the end sections.
  function face(z,y,f=-1,b=0){
    return [edge(2.5*f,z)+f*(b-.034*pow((y-.52)/.43,2)),y,z];
  }
  for(const f of sides){
    for(const s of sides){
      surface(84,26,(a,t)=>{
        const x=f*2.5,[,h,z]=topPt(x,a,s), y=lin(.14,h,t);
        const point=face(lin(sideW(x,.14)*s*a,z,t),y,f);
        point[0]=lin(point[0],edge(x,point[2]),pow(t,14)+pow(a,14)*(1-pow(t,14)));
        return point;
      },body);
    }
    surface(84,4,(a,t)=>face((a*2-1)*.92,.109+t*.055,f,.014*sin(t*PI)),blk);
  }
  function panel(path,m,f=-1,b=.017,trim,thick=.008){
    const pts=path.map(([z,y])=>new T.Vector2(z,y));
    const tris=T.ShapeUtils.triangulateShape(pts,[]);
    const vv=[],uv=[];
    function tri(a,c,d,steps){
      if(steps>0){
        const ac=a.clone().lerp(c,.5),ad=a.clone().lerp(d,.5),cd=c.clone().lerp(d,.5);
        for(let t of [[a,ac,ad],[c,cd,ac],[d,ad,cd],[ac,cd,ad]])tri(...t,steps-1);
      }else for(let p of [a,c,d]){vv.push(...face(p.x,p.y,f,b));uv.push(p.x,p.y);}
    }
    for(let ids of tris)tri(...ids.map(i=>pts[i]),3);
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vv,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.computeVertexNormals();add(geo,m);
    if(trim)border(path,f,b+.002,thick,trim,true);
  }
  function border(path,f,b,w,m,close=false){
    let ps=[];
    path.forEach(([z,y],i)=>{
      ps.push(face(z,y,f,b));
      if(i===path.length-1&&!close)return;
      const [z2,y2]=path[(i+1)%path.length];
      let n=Math.ceil(Math.hypot(z2-z,y2-y)*21);
      for(let j=1;j<n;j++)ps.push(face(lin(z,z2,j/n),lin(y,y2,j/n),f,b));
    });pipe(ps,w,m,close,false);
  }
  function pattern(w,h,draw){
    const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'));
    let tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace; tex.anisotropy=4;return tex;
  }
  const honey=pattern(192,112,c=>{
    c.fillStyle='#050608';c.fillRect(0,0,192,112);
    c.lineWidth=7;
    for(let i=0;i<3;i++)for(let j=-1;j<2;j++){
      c.beginPath();for(let n=0;n<6;n++)c.lineTo(i*96+64*cos(n*PI/3),j*112+(i%2)*56+56*sin(n*PI/3));
      c.closePath();c.strokeStyle='#303238';c.stroke();c.lineWidth=2;c.strokeStyle='#666970';c.stroke();c.lineWidth=7;
    }
  });
  honey.wrapS=honey.wrapT=T.RepeatWrapping;honey.repeat.set(8.7,17.4);
  const grille=mat(0xb4b6bb,.32,.5,{map:honey});
  const mirror=(p,s)=>p.map(([x,y])=>[x*s,y]);
  const both=p=>[...p,...mirror(p,-1).reverse()];
  panel(both([[.396,.792],[.432,.775],[.587,.634],[.595,.595],[.448,.278],[.413,.247]]),grille,-1,.03,blk,.021);
  border(both([[.396,.797],[.436,.779],[.604,.638],[.611,.593],[.46,.267],[.415,.238]]),-1,.04,.006,metal,true);
  panel(both([[.421,.214],[.646,.155]]),dark,-1,.044,blk);
  panel(both([[.43,.822],[.401,.797]]),dark,-1,.043);
  panel(both([[.42,.854],[.48,.831],[.863,.812],[.91,.775],[.918,.691],[.861,.678],[.464,.73]]),blk,1,.026);
  panel(both([[.89,.371],[.87,.159],[.555,.153],[.446,.212]]),grille,1,.043,carbon,.018);
  for(let s of sides){
    panel(mirror([[.57,.289],[.726,.564],[.831,.584],[.891,.509],[.901,.256],[.822,.189],[.589,.249]],s),grille,-1,.029,blk,.014);
    panel(mirror([[.811,.575],[.842,.574],[.9,.507],[.903,.254],[.836,.18],[.803,.208],[.848,.29],[.842,.47]],s),carbon,-1,.047);
    border(mirror([[.457,.242],[.824,.158],[.92,.172]],s),-1,.047,.013,carbon);
    // Wrap the light housings around the fender creases.
    const wrap=(u,t,back=false,offset=0)=>{
      const sign=back?1:-1,q=max(0,(u-.45)/.55);
      const x=sign*(2.5-q*(back?.27:.277));
      const h=back?lin(.876,.868,u):lin(.785,.811,u);
      const y=h-(back?.135:.108)*(1-t)*(1-pow(u,3));
      const z=sideW(x,y)+.006+offset;
      if(u<=.45){
        let portion=u/.45;
        return face(lin(back?.866:.843,z,portion)*s,y,sign,.031+offset);
      }
      return [edge(x,z)+sign*(.031-.034*pow((y-.52)/.43,2)+offset)*pow(1-q,3),y,z*s];
    };
    for(let back of [false,true]){
      surface(26,7,(u,t)=>wrap(u,t,back),back?lens:glass);
      pipe(seq(23,u=>wrap(u,1,back,.005)),.006,blk);
      pipe(seq(23,u=>wrap(u,0,back,.005)),.006,blk);
      pipe(seq(21,u=>wrap(u*.92,back?.64:.52,back,.008)),back?.009:.005,back?tail:led);
    }
    for(let [a,b] of [[-2.46,-1.96],[1.9,2.49]]){
      pipe(seq(23,t=>sidePt(lin(a,b,t),.156+.009*sin(t*PI),s,.001)),.012,carbon);
      pipe(seq(23,t=>sidePt(lin(a,b,t),.172+.009*sin(t*PI),s,.001)),.003,metal);
    }
    const lamp=[[.448,.793],[.841,.803],[.889,.77],[.865,.672],[.61,.632],[.563,.65]];
    panel(mirror(lamp,s),glass,-1,.024,blk,.01);
    panel(mirror([[.498,.761],[.859,.774],[.819,.705],[.586,.69]],s),rim,-1,.031);
    border(mirror([[.491,.752],[.57,.683],[.821,.702],[.874,.766]],s),-1,.048,.009,led);
    for(let i=0;i<9;i++){
      let z=.553+i*.029, y=.704+i*.0022;
      border(mirror([[z,y],[z+.035,y+(i===8?.049:.036)]],s),-1,.048,i===8?.009:.006,led);
    }
    border(mirror([[.582,.67],[.82,.687]],s),-1,.04,.003,ice);
    const back=[[.353,.823],[.461,.885],[.842,.899],[.91,.857],[.908,.748],[.824,.718],[.518,.728]];
    panel(mirror(back,s),lens,1,.043,blk,.009);
    border(mirror([[.384,.818],[.837,.83],[.88,.878]],s),1,.066,.013,tail);
    border(mirror([[.849,.752],[.867,.835]],s),1,.068,.015,tail);
    for(let i=0;i<8;i++){
      let z=.499+i*.044;
      border(mirror([[z,.804],[z+.02,.762]],s),1,.06,.008,tail);
    }
    border(mirror([[.514,.734],[.482,.461],[.433,.44],[.02,.437]],s),1,.014,.004,seam);
    const exhaust=face(s*.684,.236,1,.069);
    ball(exhaust,[.055,.084,.162],dark);
    ring([exhaust[0]+.033,.236,s*.684],.081,.011,metal,[0,PI/2,0],[1.84,1,1]);
    ring([exhaust[0]+.037,.236,s*.684],.065,.009,blk,[0,PI/2,0],[1.84,1,1]);
    border(mirror([[.87,.342],[.89,.249]],s),1,.064,.008,tail);
    for(let i=0;i<3;i++)box([2.493,.158,s*(.06+i*.133)],[.115,.098,.014],carbon);
  }
  for(let f of sides){
    for(let i=0;i<4;i++)ring([f*2.552,f===-1?.69:.911,(i-1.5)*.084],.058,.007,chrome,[0,PI/2,0]);
    const plate=pattern(768,176,c=>{
      c.fillStyle='#0a0a0b';c.fillRect(0,0,768,176);c.fillStyle='#f7f7f7';c.font='bold 124px sans-serif';c.textAlign='center';c.fillText('RS 6',384,131);
    });
    let y=f===1?.598:.466;
    box([f*2.535,y,0],[.038,.128,.518],blk);
    add(new T.PlaneGeometry(.496,.112),new T.MeshBasicMaterial({map:plate}),[f*2.556,y,0],[0,f*PI/2,0]);
    const badge=pattern(256,96,c=>{
      c.fillStyle='#16171a';c.fillRect(0,0,256,96);c.fillStyle='#e50922';c.fillRect(6,7,82,82);c.fillStyle='white';c.font='italic bold 75px sans-serif';c.fillText('RS 6',56,76);
    });
    add(new T.PlaneGeometry(.146,.052),new T.MeshBasicMaterial({map:badge}),[f*2.533,f===1?.578:.585,f*.344],[0,f*PI/2,0]);
  }
  // Twenty-two inch forged wheels: stepped tyre, rotor, red fixed caliper, split spokes.
  for(const x of axles)for(const s of sides){
    const place=(z,dx=0,dy=0)=>[x+dx,.37+dy,z*s];
    const hoop=(r,w,z,m)=>ring(place(z),r,w,m);
    const cyl=(r,depth,z,m)=>add(new T.CylinderGeometry(r,r,depth,64),m,place(z),[PI/2,0,0]);
    const profile=[[.275,.679],[.331,.681],[.36,.708],[.367,.722],[.369,.746],[.369,.915],[.364,.94],[.343,.962],[.304,.967],[.28,.96],[.279,.681]];
    add(new T.LatheGeometry(profile.map(([r,z])=>new T.Vector2(r,z*s)),80),rubber,place(0),[PI/2,0,0]);
    for(let z of [.735,.78,.827,.875,.92])hoop(.366,.0039,z,seam);
    hoop(.337,.0018,.963,rubber);hoop(.303,.002,.967,seam);
    cyl(.284,.18,.79,blk);hoop(.281,.009,.958,rim);hoop(.28,.003,.968,chrome);
    const rr=x<0?.21:.185;
    cyl(rr,.024,.91,metal);cyl(.105,.029,.914,carbon);cyl(.064,.062,.934,rim);
    hoop(.063,.004,.964,metal);
    hoop(.036,.004,.969,blk);
    for(let i=0;i<4;i++)ring(place(.971,(i-1.5)*.013),.009,.0015,chrome);
    for(let i=0;i<48;i++){
      const a=i/48*TAU,d=rr-.014-(i%3)*.016;
      ball(place(.923,d*cos(a),d*sin(a)),[.004,.004,.001],seam);
    }
    const sign=x<0?1:-1;
    ball(place(.925,sign*(rr-.023),0),[.046,.102,.018],red);
    box(place(.925,sign*(rr-.006),0),[.044,.152,.036],red);
    for(let i=0;i<5;i++){
      let a=TAU*i/5+.32;
      ball(place(.967,.049*cos(a),.049*sin(a)),[.006,.006,.003],chrome);
      for(let j of [-1,1]){
        function spoke(t,b,z=0){
          let r=.058+t*.22,an=a+j*(.133+t*.207)+.05*sin(t*PI)+b/r;
          return place(.963-.017*sin(t*PI)+z,r*cos(an),r*sin(an));
        }
        surface(9,4,(t,u)=>spoke(t,(u-.5)*(.026+.017*t),-.011),blk);
        surface(9,4,(t,u)=>spoke(t,(u-.5)*(.018+.013*t),.002*sin(PI*u)),rim);
        pipe(seq(8,t=>spoke(t,j*(.008+.005*t),.002)),.0027,metal);
      }
    }
  }
  // Batch once by finish, so changing paint doesn't require rebuilding any panels.
  for(let [material,list] of parts){
    const set=list.map(g=>{const h=g;
      if(!h.index)h.setIndex(Array.from({length:h.attributes.position.count},(_,i)=>i));
      if(!material.map)h.deleteAttribute('uv');
      return h;
    });
    const merged=T.mergeGeometries(set);car.add(new T.Mesh(merged,material));
    for(let g of list)g.dispose();

  }
  return {car,body};
}
