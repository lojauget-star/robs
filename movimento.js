(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const stage = $('.stage'), track = $('.journey'), art = $('.art');
  const header = $('#topo'), oven = $('.oven'), counter = $('.counter');
  const cue = $('.scroll-cue'), notes = $('.notes'), menu = $('.menu');
  const steps = $$('.progress button'), chapters = $$('.chapter');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const portrait = matchMedia('(max-width:800px) and (orientation:portrait), (max-width:650px)');
  const layers = $$('.layer').map(el => ({el, name:el.dataset.obj}));
  const clamp = (v, a=0, b=1) => Math.max(a, Math.min(v,b));
  const mix = (a,b,t) => a+(b-a)*t;
  const smooth = v => (v=clamp(v), v*v*(3-2*v));
  // Cada coluna representa uma parada. Valores em milésimos do palco.
  // Centro X, centro Y, largura, giro, opacidade e inclinação 3D.
  const keys = {
    sombra:[[503,858,890,0,1],[560,858,900,0,1],[431,858,870,0,1],[560,858,920,0,.84],[447,840,870,0,.6],[404,778,941,0,.72]],
    tabua:[[500,785,593,0,1],[568,785,610,0,1],[432,785,598,0,1],[562,785,625,0,1],[435,1040,540,0,0],[418,995,550,0,0]],
    'fatia-a':[[653,168,306,0,1,-3],[629,403,172,72,0,54],[444,431,180,22,0],[557,425,170,20,0],[445,438,262,-33,0,75],[285,190,269,3,1,6]],
    'fatia-b':[[348,231,330,17,1,2],[497,416,260,-56,0,-72],[435,452,270,27,0],[570,446,270,0,0],[398,450,202,-55,0,-62],[213,310,253,15,1,6]],
    copalombo:[[516,502,615,0,1],[568,441,600,23,0,1],[428,515,590,13,0],[570,429,570,27,.54],[438,477,633,7,1,-7],[231,508,338,8,1,7]],
    corte:[[516,502,615,0,0],[568,441,600,23,1,1],[428,515,590,13,1],[570,429,570,27,1],[438,477,633,7,0,-7],[259,534,399,8,0]],
    'alecrim-a':[[348,372,139,0,1],[736,286,158,144,1],[588,294,145,282,1],[613,434,56,379,0],[478,413,66,407,0],[228,654,118,321,1]],
    'alecrim-b':[[702,611,113,0,1],[345,622,143,-139,1],[195,659,112,-183,1],[388,671,75,-204,0],[481,474,65,-226,0],[618,153,110,-264,1]],
    colher:[[200,-240,233,20,0],[240,-220,292,10,0],[305,204,243,-5,1],[100,-270,240,0,0],[90,-330,209,0,0],[100,-280,251,0,0]],
    'lenha-a':[[521,780,50,0,0],[501,773,64,0,0],[412,685,92,-62,0],[374,650,129,57,1],[398,856,105,137,0],[254,902,115,162,0]],
    'lenha-b':[[521,780,50,0,0],[505,777,50,0,0],[431,683,85,84,0],[760,620,156,-8,1],[620,856,115,-118,0],[569,914,98,-150,0]],
    'lenha-c':[[522,780,50,0,0],[490,779,60,0,0],[438,675,112,67,0],[550,699,170,-29,1],[455,877,138,-95,0],[450,917,121,-105,0]],
    fumaca:[[547,415,880,-19,.24],[513,414,650,-5,0],[501,430,731,-1,0],[551,461,939,-25,.71],[457,496,945,-34,.86],[411,421,890,-12,.1]],
    nevoa:[[640,390,472,15,.12],[650,423,768,14,0],[514,413,719,15,0],[589,454,780,-31,.39],[488,461,1005,-2,.46],[437,425,810,24,0]],
    copa:[[534,493,180,0,0],[583,471,187,3,0],[452,474,228,-4,0],[532,444,235,1,0],[436,465,206,64,0,67],[582,355,303,9,1,-9]],
    linguica:[[501,437,180,0,0],[635,473,190,0,0],[451,538,180,0,0],[513,415,210,0,0],[446,472,176,-98,0,-62],[500,610,224,-30,1,-2]]
  };
  const canvas = $('canvas');
  let ctx=null;
  try{ctx=canvas.getContext('2d')}catch{}
  let stageHeight=0,artWidth=0;
  const grain = ['pimenta','rosa','sal'].map(name => {
    const im = new Image(); im.src = 'assets/' + name + '.png'; return im;
  });
  const spice = [
    [250,383,16,0],[294,422,13,1],[320,350,10,2],[233,428,9,2],[272,468,11,2],
    [462,374,12,0],[689,276,12,1],[641,319,10,2],[708,319,18,0],[754,284,13,2],
    [791,326,10,1],[775,360,12,2],[775,571,13,0],[779,651,14,1],[718,692,13,2],
    [619,632,14,1],[573,665,10,0],[643,679,9,2],[249,577,9,2],[330,146,11,0],
    [300,126,8,2],[393,164,13,1],[641,264,8,0],[196,328,8,1],[805,497,9,2]
  ];
  let seed = 37;
  function random(){seed = seed*16807%2147483647; return seed/2147483647}
  const bits = Array.from({length:92},()=>[random(),random(),random(),random()]);
  function scatter(j, t, p, seconds, moveX, moveY) {
    if(!ctx)return;
    ctx.clearRect(0,0,1100,1100);
    ctx.save(); ctx.translate(50 + moveX + centerX, 50 + moveY + centerY);
    const opacity = mixParticles([1,.7,.9,.08,0,1],j,t);
    if(opacity>.005)spice.forEach(([x,y,w,type], i) => {
      const r = bits[i], im = grain[type];
      if(!im.naturalWidth)return;
      let a = r[0]*6.283;
      const pt = [
        [x,y],[570+Math.cos(a)*346,444+Math.sin(a)*238],[435+Math.cos(a)*335,480+Math.sin(a)*265],
        [550+Math.cos(a)*310,520+Math.sin(a)*168],[436,498],[404+Math.cos(a)*370,409+Math.sin(a)*290]
      ];
      let px = mix(pt[j][0],pt[j+1][0],t), py = mix(pt[j][1],pt[j+1][1],t);
      ctx.globalAlpha=opacity;
      ctx.save();
      ctx.translate(px+Math.sin(seconds*.82+a)*4,py+Math.cos(seconds*.79+a)*7);
      ctx.rotate(a+p*2.8); ctx.drawImage(im,-w/2,-w/2,w,w); ctx.restore();
    });
    const salt = smooth(1-Math.abs(p-2)*1.48);
    const fire = smooth((p-2.89)*1.55)*smooth((4.8-p)*1.9);
    if(salt+fire>.01)bits.forEach(([u,v,r,s],i)=>{
      if(salt>0 && grain[2].naturalWidth){
        const age=(seconds*.71+u)%1, size=4+v*7;
        ctx.globalAlpha = salt*(.4+.6*r)*smooth((1-age)*6);
        ctx.drawImage(grain[2],397+age*(v-.38)*228,285+age*age*190+age*45,size,size);
      }
      if(fire>0&&ctx.ellipse){
        const life=(seconds*(.15+r*.26)+v)%1;
        ctx.globalAlpha=fire*Math.sin(life*Math.PI)*s;
        ctx.fillStyle=r>.5?'#ffb14d':'#ff783a'; ctx.beginPath();
        ctx.ellipse(474+(u-.5)*870+Math.sin(life*4)*54,805-life*683,1+r,1.2+2*s,r,0,Math.PI*2);ctx.fill();
      }
    });
    ctx.restore();ctx.globalAlpha=1;
  }
  function mixParticles(values, j, t){ return mix(values[j], values[j+1], t) }
  let centerX = 0,centerY = 0, unit = 1, travel = 1, pos = 0, current = -1;
  let x = 0, y = 0, tx = 0, ty = 0, raf = 0, prevTime = 0, particleTime = -200, phase = 0;
  let navLock = false, snapId = 0, touching = false;
  const raw = () => clamp(scrollY/unit,0,5);
  function measure(){
    stageHeight=stage.offsetHeight||innerHeight;
    artWidth=art.offsetWidth||Math.min(innerWidth,stageHeight);
    travel=Math.max(5,track.offsetHeight-stageHeight);
    unit=travel/5;
    pos=raw();
    paint(performance.now(), true);
  }
  function advance(next){
    if(current===next)return;
    current=next;
    chapters.forEach((el,i)=>{
      el.inert=i!==current;
      el.toggleAttribute('inert',i!==current);
      el.setAttribute('aria-hidden',String(i!==current));
      if(i!==current) el.style.visibility='hidden';
    });
    steps.forEach((b,i)=>{
      if(i===current)b.setAttribute('aria-current','step');
      else b.removeAttribute('aria-current');
    });
    counter.textContent='0'+(next+1);
    cue.hidden=next!==0;
  }
  function paint(now, sync=false){
    const still=reduced.matches, value=raw();
    const dt=clamp(now-prevTime,0,64);
    prevTime=now;
    if(!still && !document.querySelector('dialog[open]'))phase+=dt*.001;
    const seconds=still?0:phase, mobile=portrait.matches;
    pos=sync||still?value:mix(pos,value,1-Math.exp(-dt/70));
    if(Math.abs(pos-value)<.00045)pos=value;
    const p=still?Math.round(pos):pos;
    const j=Math.min(4,Math.floor(p)), fraction=p-j, t=smooth((fraction-.065)/.87);
    const next=Math.round(p), offset=p-next;
    advance(next);
    const dark = smooth((p-3.03)*1.38)*smooth((4.98-p)*1.5);
    header.classList.toggle('solid',scrollY>travel+6);
    stage.classList.toggle('dark',dark>.5);
    header.classList.toggle('dark',dark>.5);
    oven.style.opacity=dark;
    oven.style.transform='scale('+(1.23-.23*dark)+')';
    const appear=1-smooth((Math.abs(offset)-.122)*2.7);
    const ch=chapters[next];
    ch.style.opacity=appear;ch.style.visibility='visible';
    const align=!mobile&&next>0?'translateY(-50%) ':'';
    ch.style.transform=align+'translate3d(0,'+(-offset*96)+'px,0)';
    counter.style.opacity=appear;
    notes.style.opacity=next===5?appear:0;
    notes.style.transform='translate3d(0,'+((1-appear)*60)+'px,0) rotate('+((1-appear)*7)+'deg)';
    x=still?0:mix(x,tx,.075);y=still?0:mix(y,ty,.075);
    centerX=mobile?mixParticles([-20,-94,45,-90,36,55],j,t):0;
    centerY=mobile?mixParticles([15,63,47,59,59,70],j,t):0;
    for(let i=0;i<layers.length;i++){
      const {el,name}=layers[i], k=keys[name];
      let a=k[j], b=k[j+1];
      const at=(n)=>mix(a[n]||0,b[n]||0,t);
      let alpha=at(4);
      // A peça crua permanece atrás da defumada durante a transição.
      if(name==='corte' && j===0) alpha=smooth(t*3);
      if(name==='corte' && j===3) alpha=1-smooth((t-.6)*2.5);
      if(alpha<.001||(mobile&&name==='nevoa')){
        if(!el.hidden){el.style.opacity=0;el.hidden=true;}
        continue;
      }
      if(el.hidden)el.hidden=false;
      const fixed=i<2, z=i*.6;
      const drift=still||fixed?0:Math.sin(seconds*1.33+i*1.49)*(i<8?4:7);
      const spin=still||fixed?0:Math.sin(seconds*.91+i*.9)*(i<8 ? .47 : 1.22);
      let px=at(0)-500+centerX+x*z, py=at(1)-500+centerY+y*z+drift;
      let rot=at(3)+spin, yaw=at(5);
      const inAir=Math.sin(t*Math.PI);
      if(name==='copalombo' || name==='corte'){
        py-=inAir*56;
        rot+=inAir*[21,-14,-14,11,-24][j];
        yaw+=inAir*[49,-23,35,-41,50][j];
        if(name==='corte')py+=1;
      }
      if(name==='copalombo'&&!mobile)el.style.filter=dark>0?'brightness('+(1-dark*.18)+') saturate('+(1+.44*dark)+') drop-shadow(0 -3px 5px rgba(255,142,24,'+dark*.65+'))':'none';
      if(name==='copalombo'&&mobile&&el.style.filter)el.style.filter='';
      el.style.opacity=alpha;
      el.style.transform='translate(-50%,-50%) translate3d('+px*artWidth/1000+'px,'+py*artWidth/1000+'px,0) rotate('+rot+'deg) rotateY('+yaw+'deg) scale('+at(2)/1000+')';
    }
    if(sync||Math.abs(pos-value)>.001||now-particleTime>32||still){
      scatter(j,t,p,seconds,x*13,y*13);particleTime=now;
    }
  }
  const openMenu = (open) => {
    header.classList.toggle('open',open);
    menu.setAttribute('aria-expanded',open);
    menu.setAttribute('aria-label',open?'Fechar menu':'Abrir menu');
  };
  menu.addEventListener('click',()=>openMenu(!header.classList.contains('open')));
  document.addEventListener('click',e=>{
    if(!e.target.closest('.menu'))openMenu(false);
  });
  function jump(n) {
    clearTimeout(snapId);
    navLock=true;
    const top = typeof n==='number'? unit*n : n.getBoundingClientRect().top+scrollY;
    if(reduced.matches||!('scrollBehavior' in document.documentElement.style))window.scrollTo(0,top);
    else window.scrollTo({top,behavior:'smooth'});
    clearTimeout(jump.unlock);
    jump.unlock=setTimeout(()=>{navLock=false;},1400);
  }
  $$('[data-step]').forEach(b=>b.addEventListener('click',e=>{
    e.preventDefault();jump(Number(b.dataset.step));
  }));
  $$('a[href^="#"]:not([data-step])').forEach(a=>a.addEventListener('click',e=>{
    const section=$(a.getAttribute('href'));if(!section)return;
    e.preventDefault();jump(section);
    section.setAttribute('tabindex','-1');
    section.focus({preventScroll:true});
  }));
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape')openMenu(false);
    if(e.altKey||e.metaKey||e.ctrlKey||$('dialog[open]')||scrollY>travel+5)return;
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      e.preventDefault();const n=Math.round(raw())+(e.key==='ArrowDown'?1:-1);
      jump(n===6?$('#produtos'):Math.max(n,0));
    }
  });
  const snap = ()=>{
    clearTimeout(snapId);
    if(touching || navLock || scrollY>travel || scrollY<=0)return;
    const d=raw(), movement=d-current;
    snapId=setTimeout(()=>{
      if(touching||navLock||$('dialog[open]')||Math.abs(movement)<.018||scrollY>travel)return;
      const end=raw(), low=Math.floor(end), r=end-low;
      const destination=direction>0?(r>.09?low+1:low):(r<.91?low:low+1);
      jump(clamp(destination,0,5));
    },200);
  };
  let previous=scrollY, direction=1;
  function frame(now){
    raf=0;
    if(document.hidden)return;
    if(scrollY<=travel+stageHeight){
      paint(now);
      if(!reduced.matches && !$('dialog[open]'))requestFrame();
    }else header.classList.add('solid');
  }
  function requestFrame(){if(!raf)raf=requestAnimationFrame(frame)}
  window.addEventListener('scroll',()=>{
    if(scrollY!==previous)direction=Math.sign(scrollY-previous);
    previous=scrollY;
    requestFrame();snap();
  },{passive:true});
  window.addEventListener('wheel',()=>{navLock=false},{passive:true});
  window.addEventListener('touchstart',()=>{touching=true;navLock=false;clearTimeout(snapId)},{passive:true});
  window.addEventListener('touchend',()=>{touching=false;snap()},{passive:true});
  window.addEventListener('pointermove',e=>{
    if(e.pointerType==='mouse'){
      tx=clamp(e.clientX/innerWidth*2-1,-1,1);
      ty=clamp(e.clientY/innerHeight*2-1,-1,1);
    }
  },{passive:true});
  document.addEventListener('pointerleave',()=>{tx=ty=0});
  window.addEventListener('touchcancel',()=>{touching=false;clearTimeout(snapId)},{passive:true});
  window.addEventListener('resize',measure);
  document.addEventListener('visibilitychange',requestFrame);
  window.addEventListener('pageshow',()=>{measure();requestFrame()});
  if(reduced.addEventListener)reduced.addEventListener('change',requestFrame);
  else if(reduced.addListener)reduced.addListener(requestFrame);
  $$('dialog').forEach(dialog=>dialog.addEventListener('close',requestFrame));
  grain.forEach(im=>im.addEventListener('load',requestFrame));
  measure();requestFrame();
})();
