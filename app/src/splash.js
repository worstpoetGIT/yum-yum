// The opening animation: utensils fall (plate-shatter sound), fire, the pan tosses noodles, ramen lands on the plate,
// "Yum Yum" is written, a service bell rings. Always the app's cream, whatever the theme. ~7 s, plays on every cold start.
import splashHtml from './splash.html?raw'
import { sound } from './sound.js'

import { spot } from './sketch.js'
import { bakeSplash } from './bake.js'
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)]
const clamp01 = (x) => Math.max(0, Math.min(1, x)), eo = (t) => 1 - Math.pow(1 - clamp01(t), 3), ei = (t) => Math.pow(clamp01(t), 2)
const seg = (t, a, b) => clamp01((t - a) / (b - a))

const NS='http://www.w3.org/2000/svg',SP=$('#sp');
const FLOOR=770, G=5200, E=.36;
const UT=[{id:'u-fork',x:62,rest:84,a0:-160,d:0,h:null},{id:'u-spoon',x:122,rest:-92,a0:150,d:.1},{id:'u-knife',x:196,rest:96,a0:-140,d:.2},{id:'u-spat',x:268,rest:-86,a0:170,d:.3,hc:'#c8553d'},{id:'u-spat',x:330,rest:82,a0:-150,d:.4,hc:'#5f9a56'}];
const T={fire:1.35,toss:1.75,land:2.75,clear:3.0,cut:3.15,title:3.3,end:7.2};
let sp={built:false,start:0,raf:0,done:false,fired:{}};
function mk(tag,at,parent){const e=document.createElementNS(NS,tag);for(const k in at)e.setAttribute(k,at[k]);parent.appendChild(e);return e}
function fitSplash(){const w=innerWidth||393,h=innerHeight||852,k=Math.min(w/393,h/852),vw=w/k,vh=h/k;
  $('#sp').setAttribute('viewBox',`${196.5-vw/2} ${426-vh/2} ${vw} ${vh}`);$('#sp').setAttribute('preserveAspectRatio','xMidYMid slice')}
addEventListener('resize',()=>{if(!sp.done)fitSplash()});
function buildSplash(){fitSplash();
  $('#uten').innerHTML='';$('#floorSh').innerHTML='';$('#foods').innerHTML='';
  UT.forEach(u=>{u.sh=mk('ellipse',{cx:u.x,cy:FLOOR+34,rx:26,ry:7,fill:'#17130f',opacity:0},$('#floorSh'));
    u.g=mk('g',{},$('#uten'));const use=mk('use',{href:'#sk-'+u.id,x:-24,y:-90,width:48,height:180},u.g);if(u.hc)use.style.setProperty('--h',spot(u.hc))});
  const spots=[[168,436],[222,428],[196,470],[154,482],[238,470],[196,418]],ids=['i-noodle','i-noodle','i-noodle','i-noodle','i-noodle','i-noodle'];
  sp.foods=spots.map((s,i)=>{const g=mk('g',{opacity:0},$('#foods'));mk('use',{href:'#sk-'+ids[i],x:-27,y:-27,width:54,height:54},g);return{g,tx:s[0],ty:s[1],t0:T.toss+.08+i*.07,dur:.92,spin:(i%2?1:-1)*(280+i*60)}});
  $('#plateG').setAttribute('transform','translate(196 452)');
  $('#topG').innerHTML='';sp.tops=[['i-chashu',60,150,486,3.05],['i-naruto',50,158,414,3.15],['i-egg',58,242,432,3.25],['i-scallion',22,214,490,3.38],['i-scallion',22,238,476,3.45],['i-scallion',22,196,500,3.52]].map(a=>{const g=mk('g',{opacity:0},$('#topG'));mk('use',{href:'#sk-'+a[0],x:-a[1]/2,y:-a[1]/2,width:a[1],height:a[1]},g);return{g,tx:a[2],ty:a[3],t0:a[4]}});
  $('#steamG').innerHTML='';sp.steam=[-46,-16,14,44,-2].map((dx,i)=>{const g=mk('g',{opacity:0},$('#steamG'));mk('path',{d:'M0 0C-12 -16 12 -30 0 -46S-12 -76 0 -92',fill:'none',stroke:'#aaa299','stroke-width':5.5,'stroke-linecap':'round'},g);return{g,dx,i}});
}
function bounceH(tau,H){ // height above floor, with impacts counted
  const tf=Math.sqrt(2*H/G);if(tau<tf)return{h:H-.5*G*tau*tau,hit:0};
  let v=G*tf*E,t=tau-tf,hit=1;for(let i=0;i<8;i++){const up=2*v/G;if(t<up)return{h:Math.max(0,v*t-.5*G*t*t),hit};t-=up;v*=E;hit++}return{h:0,hit}}
function frame(ts){
  const t=sp.fixed!=null?sp.fixed:(ts-sp.start)/1000;
  // utensils drop
  UT.forEach((u,i)=>{const tau=Math.max(0,t-u.d);
    if(t<u.d){u.g.setAttribute('transform',`translate(${u.x} -200)`);return}
    const b=bounceH(tau,FLOOR+190);const ang=u.rest+(u.a0-u.rest)*Math.exp(-tau*2.6);
    const slide=eo(seg(t,T.clear,T.clear+.5))*320;const out=1-seg(t,T.clear,T.clear+.5);
    u.g.setAttribute('transform',`translate(${u.x} ${FLOOR-18-b.h+slide}) rotate(${ang})`);u.g.setAttribute('opacity',out);
    u.sh.setAttribute('opacity',(.14*Math.max(0,1-b.h/260))*out);u.sh.setAttribute('rx',22+Math.max(0,(1-b.h/260))*10);
    if(b.hit>(u.hits||0)){u.hits=b.hit;if(!sp.fired.shatter){sp.fired.shatter=1;sound.play('shatter')}}});
  // plate
  const pIn=eo(seg(t,T.fire-.2,T.fire+.3));$('#plateG').setAttribute('opacity',pIn);
  $('#plateG').setAttribute('transform',`translate(196 ${452+(1-pIn)*30}) scale(${.92+.08*pIn})`);
  // fire + pan
  const clearK=seg(t,T.clear,T.clear+.5),fl=eo(seg(t,T.fire,T.fire+.3))*(1-clearK);
  const flick=1+.07*Math.sin(t*28)+.05*Math.sin(t*41);
  $('#flameG').setAttribute('opacity',fl);$('#flameG').setAttribute('transform',`translate(196 ${690+clearK*240}) scale(${fl*.85*flick} ${fl*.85*flick*(1+.05*Math.sin(t*33))})`);
  const panIn=eo(seg(t,T.fire-.05,T.fire+.4));
  const tk=seg(t,T.toss,T.toss+.18),tb=seg(t,T.toss+.18,T.toss+.6);
  const tilt=-16*Math.sin(Math.PI*clamp01(tk*.65+tb*.35)),lift=-34*Math.sin(Math.PI*clamp01(seg(t,T.toss,T.toss+.5)));
  $('#panG').setAttribute('opacity',panIn*(1-clearK));
  $('#panG').setAttribute('transform',`translate(${196-(1-panIn)*260-30} ${622+lift*.7+clearK*240}) rotate(${tilt} 0 0)`);
  // food
  sp.foods.forEach((f,i)=>{const u=seg(t,f.t0,f.t0+f.dur);
    if(t<f.t0){f.g.setAttribute('opacity',0);return}
    const x=196+(f.tx-196)*.4+(f.tx-196)*.6*eo(u)+ (i-2.5)*4*(1-u), base=616+(f.ty-616)*u, y=base-420*4*u*(1-u)*(1-.2*u);
    const land=seg(t,f.t0+f.dur,f.t0+f.dur+.18),sq=u>=1?1+.18*Math.sin(Math.PI*land)*(1-land):1;
    f.g.setAttribute('opacity',u>=1?1-seg(t,f.t0+f.dur,f.t0+f.dur+.22):1);
    f.g.setAttribute('transform',`translate(${u>=1?f.tx:x} ${u>=1?f.ty:y}) rotate(${f.spin*eo(u)}) scale(${u>=1?1/sq:1} ${u>=1?sq:1})`);
    if(u>=1&&!f.hit){f.hit=1}});
  const hp=eo(seg(t,2.8,3.25)),hb=seg(t,3.05,3.4);
  $('#heapG').setAttribute('opacity',hp);
  const bp=eo(seg(t,2.65,3.15));$('#brothG').setAttribute('opacity',bp);$('#brothG').setAttribute('transform',`translate(196 452) scale(${.55+.45*bp})`);
  sp.tops.forEach(o=>{const u=seg(t,o.t0,o.t0+.34);if(t<o.t0){o.g.setAttribute('opacity',0);return}
    const y=o.ty-70*(1-ei(u)),land=seg(t,o.t0+.34,o.t0+.56),sq=1+.16*Math.sin(Math.PI*land)*(1-land);
    o.g.setAttribute('opacity',Math.min(1,u*4));o.g.setAttribute('transform',`translate(${o.tx} ${u>=1?o.ty:y}) scale(${u>=1?1/sq:1} ${u>=1?sq:1}) rotate(${(1-eo(u))*-25})`)});
  $('#heapG').setAttribute('transform',`translate(190 ${462+(1-hp)*10}) scale(${(.82+.18*hp)*.86*(1+.05*Math.sin(Math.PI*hb)*(1-hb))} ${(.82+.18*hp)*.86*(1-.06*Math.sin(Math.PI*hb)*(1-hb))})`);
  sp.steam.forEach(w=>{const k=(t-3.1)*34+w.i*21;if(t<3.1){w.g.setAttribute('opacity',0);return}
    const r=((k%80)+80)%80,env=Math.sin(Math.PI*r/80),fadeIn=seg(t,3.1,3.7);
    w.g.setAttribute('opacity',(.62*env*fadeIn).toFixed(3));
    w.g.setAttribute('transform',`translate(${196+w.dx+5*Math.sin(t*2.2+w.i*1.7)} ${346-r}) scale(${1+r/160} ${1})`)});
  // cutlery slide-in
  const cI=eo(seg(t,T.cut,T.cut+.5));
  $('#cutleryL').setAttribute('opacity',cI);$('#cutleryR').setAttribute('opacity',cI);
  $('#tissueG').setAttribute('transform',`translate(${50-(1-cI)*140} 548) rotate(-6)`);
  $('#forkG').setAttribute('transform',`translate(${46-(1-cI)*140} 478) rotate(3)`);
  $('#spoonG').setAttribute('transform',`translate(${347+(1-cI)*140} 478) rotate(-3)`);
  // title written
  $$('#title .gl').forEach((gp,i)=>{const a=T.title+i*.32,p=seg(t,a,a+1.05),p2=p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2;
    gp.style.strokeDasharray='1 2';gp.style.strokeDashoffset=1-p2;gp.style.strokeOpacity=p>.004?1:0;
    gp.style.fillOpacity=seg(t,T.title+1.4+i*.3,T.title+2.0+i*.3)});
  if(t>T.title+3.35&&!sp.fired.bell){sp.fired.bell=1;sound.play('bell')}
  if(sp.paint)sp.paint();
  if(sp.fixed!=null)return;
  if(t>T.end&&!sp.done){endSplash();return}
  sp.raf=requestAnimationFrame(frame);
}
function playSplash(rebuild=true){
  cancelAnimationFrame(sp.raf);sp.done=false;sp.fired={};UT.forEach(u=>u.hits=0);
  $('#splash').classList.remove('out');if(rebuild)buildSplash();$$('#title .gl').forEach(gp=>{gp.style.strokeOpacity=0;gp.style.fillOpacity=0});
  $('#flameG').setAttribute('opacity',0);$('#panG').setAttribute('opacity',0);$('#plateG').setAttribute('opacity',0);
  sp.fixed=null;const m=location.hash.match(/^#t=([\d.]+)/);if(m){sp.fixed=parseFloat(m[1]);frame(0);return}
  sp.start=performance.now()+120;sp.raf=requestAnimationFrame(frame);
}
// iPhone's WebKit cannot move parts of an SVG on the graphics chip: every frame it repainted the whole screen-sized
// drawing on the CPU (~16 fps). So once the drawings are baked pictures the SVG stays hidden and only keeps the
// positions; each frame is painted onto one canvas from those pictures, which WebKit draws on the GPU.
async function canvasSplash(){
  const svg=$('#sp');if(svg.querySelector('use:not(#title use)'))return false // a drawing failed to bake: keep the SVG
  const els=[...svg.querySelectorAll('image,#floorSh ellipse,#steamG path,#title .gl')];
  const imgs=new Map();
  try{await Promise.all(els.filter(e=>e.tagName==='image').map(e=>{const u=e.getAttribute('href');if(imgs.has(u))return imgs.get(u).p;const i=new Image();i.src=u;const p=i.decode().then(()=>i);imgs.set(u,{i,p});return p}))}catch{return false}
  const ups=(e)=>{const a=[];for(let n=e;n&&n!==svg;n=n.parentNode)if(n.hasAttribute&&n.hasAttribute('opacity'))a.push(n);return a};
  const items=els.map(e=>({e,kind:e.tagName==='image'?'img':e.tagName==='ellipse'?'sh':e.classList.contains('gl')?'gl':'steam',ups:ups(e),
    img:e.tagName==='image'?imgs.get(e.getAttribute('href')).i:null,path:e.tagName==='path'?new Path2D(e.getAttribute('d')):null,len:e.classList.contains('gl')?e.getTotalLength():0}));
  const cv=document.createElement('canvas');cv.id='spc';$('#splash').appendChild(cv);const ctx=cv.getContext('2d');
  let dpr=1,W=0,H=0;const size=()=>{dpr=Math.min(3,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr)};size();addEventListener('resize',size);
  // the title's crayon grain: a fixed speckle rubbed out of the letters (the live filter is what was slow)
  const nz=document.createElement('canvas');nz.width=nz.height=96;const nc=nz.getContext('2d'),nd=nc.createImageData(96,96);
  for(let i=0;i<nd.data.length;i+=4){const r=Math.random();nd.data[i+3]=r<.15?140+r*600:0}nc.putImageData(nd,0,0);const grain=ctx.createPattern(nz,'repeat');
  svg.style.visibility='hidden';
  sp.paint=()=>{ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cv.width,cv.height);
    for(const it of items){const e=it.e;let op=1;for(const u of it.ups)op*=+u.getAttribute('opacity');if(it.kind!=='gl'&&!(op>0.001))continue;
      const m=e.getCTM();if(!m)continue;ctx.setTransform(m.a*dpr,m.b*dpr,m.c*dpr,m.d*dpr,m.e*dpr,m.f*dpr);
      if(it.kind==='img'){ctx.globalAlpha=op;ctx.drawImage(it.img,+e.getAttribute('x'),+e.getAttribute('y'),+e.getAttribute('width'),+e.getAttribute('height'))}
      else if(it.kind==='sh'){ctx.globalAlpha=op;ctx.fillStyle='#17130f';ctx.beginPath();ctx.ellipse(+e.getAttribute('cx'),+e.getAttribute('cy'),+e.getAttribute('rx'),+e.getAttribute('ry'),0,0,7);ctx.fill()}
      else if(it.kind==='steam'){ctx.globalAlpha=op;ctx.strokeStyle='#aaa299';ctx.lineWidth=5.5;ctx.lineCap='round';ctx.setLineDash([]);ctx.stroke(it.path)}
      else{const so=+(e.style.strokeOpacity||0),fo=+(e.style.fillOpacity||0);ctx.fillStyle=ctx.strokeStyle='#1d1b1a';
        if(fo>0.001){ctx.globalAlpha=fo;ctx.fill(it.path)}
        if(so>0.001){ctx.globalAlpha=so;ctx.lineWidth=26;ctx.lineJoin=ctx.lineCap='round';ctx.setLineDash([it.len,it.len*2]);ctx.lineDashOffset=(+e.style.strokeDashoffset||0)*it.len;ctx.stroke(it.path)}}}
    const tb=$('#title').getBoundingClientRect();if(tb.width){ctx.setTransform(dpr/2,0,0,dpr/2,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='destination-out';ctx.fillStyle=grain;ctx.fillRect((tb.left-20)*2,(tb.top-20)*2,(tb.width+40)*2,(tb.height+40)*2);ctx.globalCompositeOperation='source-over'}
    ctx.globalAlpha=1};
  return true
}
function endSplash(){if(sp.done)return;sp.done=true;cancelAnimationFrame(sp.raf);document.documentElement.classList.remove('splashing');$('#splash').classList.add('out');setTimeout(()=>{$('#splash').remove()},500);sp.onDone&&sp.onDone()}

/** Plays the splash once; resolves when it has finished (or straight away with Reduce Motion on). */
export function runSplash() {
  document.body.insertAdjacentHTML('afterbegin', splashHtml)
  document.documentElement.classList.add('splashing')
  return new Promise((resolve) => {
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) { $('#splash').remove(); document.documentElement.classList.remove('splashing'); return resolve() }
    sp.onDone = resolve
    buildSplash()
    // drawings baked into pictures first (bake.js), so the ~7 s of motion only moves pictures
    Promise.all([Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 500))]).then(() => sound.ready()), bakeSplash($('#sp'), 3000).then(canvasSplash)]).then(() => playSplash(false))
  })
}
