// All positions and speeds are in CSS pixels and seconds. Rendering can
// slow down independently of the fixed-step contact solver.
(() => {
  'use strict';
  const el = id => document.getElementById(id);
  const stage = el('stage'), sky = el('sky'), dust = el('dust'), type = el('type');
  const ctx = dust.getContext('2d'), measure = document.createElement('canvas').getContext('2d');
  const contact = el('contact'), hint = el('hint'), pause = el('pause'), gravity = el('gravity');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const tau = Math.PI * 2;
  const dt = 1/120;
  const clamp = (value,min,max) => Math.max(min,Math.min(value,max));
  const now = () => performance.now()/1000;
  const title = el('title').textContent.trim();
  const alias = 'me@';
  const email = alias + title.replace(' ','').toLowerCase() + '.com';
  const greeting = matchMedia('(pointer: coarse)').matches ?
    'Drag a letter or tap the stars.' : 'Drag a letter or click the stars.';
  let w,h,scale,short,portrait,homeSize,mailSize,centerY,contactY;
  let bodies=[], letters=[], orbs=[], stars=[], trails=[], waves=[], meteors=[];
  let drag=null, press=null, well=null, renderer, noticeTimer;
  let clock=0, accumulator=0, last=0, nextMeteor=6, seoul=-20;
  let paused=reduce.matches, inMail=false, started=false;
  let mouseX=-1000, mouseY=-1000, parallaxX=0, parallaxY=0;
  let field=0, gravityMode, nextGravityCheck=0;
  let tapTimes=[], frame=0, impactUntil=0, resetUntil=0;
  let chart,reading=false,scenePointer=null,returnToPause=false;
  let activity=0,roamAt=24,roamed=false;
  const effects=window.createDiscoveries({finish:finishScene});

  function notice(message, duration=2600) {
    clearTimeout(noticeTimer);
    hint.textContent=message;
    hint.classList.remove('quiet');
    if (duration) noticeTimer=setTimeout(()=>hint.classList.add('quiet'),duration);
  }

  function changeGravity(announce=false) {
    const hour=new Date().getHours();
    const local = hour<6 || hour>=19 ? 3 : hour<12 ? 1 : 2;
    gravityMode=field || local;
    nextGravityCheck=clock+60;
    const mode=['','Low gravity','Weightless','Orbit'][gravityMode];
    const description=field ? mode : 'Auto · '+mode;
    gravity.title='Change gravity (G) · '+description;
    gravity.setAttribute('aria-label','Change gravity. Current setting: '+description);
    if(announce) notice(description);
  }

  function body(shape,x,y,r,mass) {
    return { shape,x,y,homeX:x,homeY:y,radius:r,mass,halfW:r,halfH:r,
      angle:0,spin:0,vx:0,vy:0,hit:0,flash:0,cooldown:0,
      fixed:false,ghost:false,group:'',release:0,held:false };
  }

  // Use the actual font metrics for both the wordmark and its hit boxes.
  // Only the extra characters of the address come from the @.
  function glyphs(text,size,address,y) {
    measure.font = address ? '440 '+size+'px "DM Sans",Arial' : '410 '+size+'px Newsreader,Georgia';
    const gap = (address ? -.023 : -.019)*size;
    const set = Array.from(text,char=>({char, width:measure.measureText(char).width}));
    const width = set.reduce((sum,item)=>sum+item.width+gap,0)-gap;
    let x=(w-width)/2;
    const row=[];
    for (const {char,width} of set) {
      if(char!==' ') {
        const mt=measure.measureText(char);
        const halfH=Math.max(size*.105,(mt.actualBoundingBoxAscent+mt.actualBoundingBoxDescent)*.47);
        const halfW=Math.max(size*.065,(width+gap)*.45);
        row.push({char,x:x+width/2,y,size,halfW,halfH});
      }
      x+=width+gap;
    }
    return row;
  }

  function makeLetters() {
    type.replaceChildren();
    const lines = portrait ? title.split(' ') : [title];
    const first=lines.flatMap((text,i)=>glyphs(text,homeSize,false,
      centerY+(i-(lines.length-1)/2)*homeSize*.97));
    const address=glyphs(email,mailSize,true,centerY);
    letters=address.map((mail,index)=>{
      const home=first[index-alias.length];
      const origin=home || {x:w/2,y:contactY,halfW:5,halfH:5};
      const b=body('letter',origin.x,origin.y,0,home ? .7+1.4*home.halfW/homeSize : .8);
      b.node=document.createElement('span');
      b.home=home;
      b.mail=mail;
      b.dest=home;
      b.fixed=true;
      b.group='title';
      type.appendChild(b.node);
      return b;
    });
    setText(true);
  }

  function setText(snap=false) {
    for(const b of letters) {
      const was=b.dest;
      b.dest=inMail ? b.mail : b.home;
      const glyph=b.dest;
      b.node.hidden=!glyph;
      b.ghost=!glyph;
      if(!glyph) {b.node.className='';continue;}
      if(!was){b.x=w/2;b.y=contactY;}
      b.node.className='letter'+(inMail?' address':'')+(glyph.char==='@'?' accent':'');
      b.node.textContent=glyph.char;
      b.node.style.fontSize=glyph.size+'px';
      b.halfW=glyph.halfW; b.halfH=glyph.halfH;
      b.fixed=snap; b.ghost=!snap; b.group='title'; b.release=0;
      b.vx=b.vy=b.spin=0;
      b.angle=Math.atan2(Math.sin(b.angle),Math.cos(b.angle));
      if(snap) { b.x=glyph.x; b.y=glyph.y; b.angle=0; }
    }
  }

  function arrange() {
    // Nearer objects subtend a larger angle and have a longer parallax arc.
    // The two compositions leave space for the wordmark and contact target.
    const layout=portrait ? [
      [.14,.20,.110,0], [.80,.74,.137,1], [.83,.253,.061,2],
      [.23,.79,.070,2], [.62,.126,.034,3], [.088,.62,.03,4],
      [.55,.87,.017,0], [.40,.255,.018,1], [.94,.545,.026,0],
      [.09,.39,.014,3], [.35,.68,.016,4]
    ] : [
      [.154,.702,.094,0], [.802,.235,.098,1], [.722,.789,.050,2],
      [.272,.206,.042,2], [.918,.605,.046,4], [.072,.364,.029,1],
      [.600,.148,.022,3], [.41,.835,.021,1], [.912,.815,.013,3],
      [.08,.856,.014,2], [.393,.273,.014,4], [.927,.334,.012,0],
      [.618,.69,.011,0], [.135,.151,.012,3]
    ];
    orbs=layout.map(([x,y,size,tint],i)=>{
      const r=Math.max(4,size*short);
      return Object.assign(body('orb',w*x,h*y,r,.55+Math.min(3.4,2.2*(size/.09)**1.5)),
        { tint,phase:i*3.72,soft:i>8?.085:0 });
    }).sort((a,b)=>a.radius-b.radius);
    stars=Array.from({length:Math.min(190,Math.ceil(w*h/9000)+30)},(_,i)=>({
      x:Math.random()*w,y:Math.random()*h,phase:Math.random()*tau,
      r:i%16===0 ? 1.4+Math.random()*.55 : .3+Math.random()*.85
    }));
    trails=[];waves=[];meteors=[];
    makeLetters();
    bodies=[...orbs,...letters];
  }

  function layout() {
    if(effects.drawing)stopScene();
    w=stage.clientWidth; h=stage.clientHeight;
    if(w<2 || h<2) return;
    short=Math.min(w,h);
    scale=clamp(short/830,.52,1.35);
    portrait=w/h<.88;
    homeSize=portrait ? Math.min(w*.217,h*.122) : Math.min(w*.108,h*.171,214);
    mailSize=Math.min(w*.076,h*.096,110);
    centerY=portrait?h*.438:h*.47;
    contactY=centerY+(portrait?1.31:.71)*homeSize+Math.min(short*.032,25);
    contact.style.top=contactY+'px';
    const dpr=Math.min(devicePixelRatio||1,2,Math.sqrt(4200000/(w*h)));
    for(const c of [dust,el('glass'),el('overlay')]){
      c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);
    }
    ctx.setTransform(dust.width/w,0,0,dust.height/h,0,0);
    drag=null;press=null;well=null;parallaxX=parallaxY=0;
    arrange();
    paint();
  }

  function place(b,x,y,stop=false) {
    b.x=x;b.y=y;
    if(stop) b.vx=b.vy=b.spin=b.angle=0;
  }

  function attract(b,x,y,spring,drag) {
    b.vx+=((x-b.x)*spring-b.vx*drag)*dt;
    b.vy+=((y-b.y)*spring-b.vy*drag)*dt;
  }

  function loosen(b,amount=2.45) {
    if(b.ghost || b.held || (b.dest && inMail)) return;
    b.fixed=false;
    b.group='';
    b.release=clock+amount;
  }

  function pullHome(b) {
    b.group='title';
    b.ghost=true;
    const {x,y}=b.dest;
    attract(b,x,y,165,21);
    const angle=Math.atan2(Math.sin(b.angle),Math.cos(b.angle));
    b.spin+=(-angle*140-b.spin*19)*dt;
    if(Math.hypot(x-b.x,y-b.y)<.45 && Math.abs(angle)<.008 && Math.hypot(b.vx,b.vy)<14){
      b.fixed=true;b.ghost=false;place(b,x,y,true);
    }
  }

  function gravityForce(b) {
    const loose=b.shape==='letter' ? 1 : .6;
    if(gravityMode===1) b.vy+=440*dt*scale*loose;
    if(gravityMode===2) b.vy+=Math.sin(clock*1.7+b.x*.01)*dt*23;
    if(gravityMode===3) {
      const dx=w/2-b.x,dy=h/2-b.y;
      const m=dt*loose*.87;
      b.vx+=(dx*.85+dy*.7)*m;
      b.vy+=(dy*.85-dx*.7)*m;
    }
    const drag=1-dt*(gravityMode===2?.105:.235);
    b.vx*=drag;b.vy*=drag;b.spin*=1-.48*dt;
  }

  function float(b) {
    const depth=b.radius/short;
    const arc=short*(.017+depth*.17);
    const t=clock*(.24+depth*.7)+b.phase;
    let x=b.homeX+Math.sin(t)*arc-parallaxX*(1+depth*6);
    let y=b.homeY+Math.cos(t*1.23)*arc-parallaxY*(1+depth*6);
    // Clear the skyline while the constellation is drawn.
    const skyline=(clock-seoul<7.7 || effects.skyline) && y>h*.65;
    if(skyline) {
      if (b.radius>short*.04) {
        x=x<w/2?b.radius+12:w-b.radius-12;
        y=h*.674;
      } else y=h*.915;
    }
    if(clock<resetUntil)attract(b,x,y,43,12);
    else if(skyline)attract(b,x,y,12,6);
    else attract(b,x,y,2.7,2.75);
    b.spin*=.99;
  }

  function shock(x,y,force=1) {
    if(paused || inMail) return;
    impactUntil=clock+1.42;
    waves.push({x,y,force,r:0,age:0,touched:new Set()});
    if(waves.length>6)waves.shift();
    burst(x,y,force*27,180*force,180);
  }

  function waveForces() {
    for(const a of waves) {
      a.age+=dt;
      a.r+=dt*(Math.max(w,h)*1.5+220);
      for(const b of bodies) {
        if(b.held||b.ghost||a.touched.has(b)||(!b.dest && b.shape==='letter')) continue;
        let dx=b.x-a.x,dy=b.y-a.y;
        const d=Math.hypot(dx,dy);
        if(d>a.r+(b.radius||b.halfW)) continue;
        a.touched.add(b);
        loosen(b,2.05+Math.random()*.55);
        if(b.fixed) continue;
        const angle=Math.atan2(dy,dx)+(Math.random()-.5)*.5;
        const power=scale*(410+320*Math.random())*a.force/(1+d/short*.93);
        b.vx+=Math.cos(angle)*power;
        b.vy+=Math.sin(angle)*power;
        b.spin+=(Math.random()-.5)*13;
        b.flash=.75;
      }
    }
    while(waves[0] && waves[0].age>1.1) waves.shift();
  }

  function tick() {
    if(effects.step(dt))return;
    clock+=dt;
    if(!roamed && !effects.key && !inMail && !press && !reduce.matches &&
       activity>=3 && clock>=roamAt && letters.every(b=>!b.home||b.fixed))play('dot');
    if(clock>nextGravityCheck) changeGravity();
    if(press && !drag && !well && clock-press.start>.40) {
      well={x:press.x,y:press.y,start:clock};
      burst(well.x,well.y,32,110,235);
    }
    if(waves.length)waveForces();
    for(const b of bodies) {
      if(b.shape==='letter' && !b.dest) continue;
      b.flash=Math.max(0,b.flash-dt*2.7);
      if(b.held){
        // A held rigid body has infinite effective mass but a real velocity.
        const dx=drag.x-b.x,dy=drag.y-b.y;
        const f=Math.min(1,2200*dt/Math.max(.001,Math.hypot(dx,dy)));
        b.vx=dx*f/dt; b.vy=dy*f/dt;
        b.x+=dx*f; b.y+=dy*f;
        continue;
      }
      if(well && !b.ghost && !inMail) {
        loosen(b);
        const dx=well.x-b.x,dy=well.y-b.y;
        const length=Math.max(45,Math.hypot(dx,dy));
        const v=dt*scale*1550/length;
        b.vx+=(dx+dy*.55)*v - b.vx*dt*1.85;
        b.vy+=(dy-dx*.55)*v - b.vy*dt*1.85;
        b.spin+=dt*(2-b.spin);
      }
      if(b.fixed)continue;
      if(b.release>clock) gravityForce(b);
      else if(b.shape==='orb')float(b);
      else pullHome(b);
      const speed=Math.hypot(b.vx,b.vy);
      const maxSpeed=b.ghost?2600:1700*scale;
      if(speed>maxSpeed){b.vx*=maxSpeed/speed;b.vy*=maxSpeed/speed;}
      b.x+=b.vx*dt;b.y+=b.vy*dt;
      b.spin=clamp(b.spin,-10,10); b.angle+=b.spin*dt;
    }
    solveBodies(bodies,w,h,.85);
    for(const b of bodies) {
      if(b.hit<110*scale || b.held || b.ghost || inMail) continue;
      // A returning orb can graze the name. Only a fresh user impulse
      // should detach a letter once it has snapped back into place.
      if(b.fixed && b.hit>155*scale && clock<impactUntil) {
        loosen(b,1.45);
        b.vx=(Math.random()-.5)*b.hit*.55;
        b.vy=-Math.min(330,b.hit*.5);
        b.spin=(Math.random()-.5)*7;
      }
      if(clock>b.cooldown) {
        b.cooldown=clock+.20;
        b.flash=clamp(b.hit/610,.14,1);
        burst(b.x,b.y,Math.min(12,b.hit/70),65+b.hit*.08,b.tint===1?258:190);
      }
    }
    if(clock>nextMeteor && !effects.key) {
      meteorShower(Math.random()<.16 ? 5 : 1);
      nextMeteor=clock+16+Math.random()*32;
    }
    const tx=mouseX<0?0:(mouseX/w-.5)*Math.min(18,w*.03);
    const ty=mouseY<0?0:(mouseY/h-.5)*Math.min(18,h*.03);
    parallaxX+=(tx-parallaxX)*.035;parallaxY+=(ty-parallaxY)*.035;
  }
  function sparkle(x,y,r,light) {
    ctx.globalAlpha=light;
    ctx.fillStyle='#e3f6ff';
    ctx.beginPath();ctx.arc(x,y,r*.74,0,tau);ctx.fill();
    if(r<1.25)return;
    const halo=ctx.createRadialGradient(x,y,0,x,y,r*6);
    halo.addColorStop(0,'#b4e4ffb0');halo.addColorStop(.25,'#64baff30');halo.addColorStop(1,'#346fff00');
    ctx.fillStyle=halo;
    ctx.fillRect(x-r*6,y-r*6,r*12,r*12);
    ctx.strokeStyle='#daf7ffb0';ctx.lineWidth=.66;
    ctx.beginPath();ctx.moveTo(x-r*3.2,y);ctx.lineTo(x+r*3.2,y);
    ctx.moveTo(x,y-r*4.6);ctx.lineTo(x,y+r*4.6);ctx.stroke();
  }

  function burst(x,y,count,speed,hue) {
    for(let i=0;i<count && trails.length<420;i++){
      const a=Math.random()*tau,v=Math.random()*speed;
      trails.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,
        start:clock,life:.22+Math.random()*.62, size:.45+Math.random()*1.5,
        color:'hsl('+(hue+Math.random()*35)+' 92% '+(70+Math.random()*22)+'%)'});
    }
  }

  function meteorShower(count) {
    for(let i=0; i<count; i++) meteors.push({start:clock+i*.22,seed:Math.random()});
    if(meteors.length>18)meteors.splice(0,meteors.length-18);
  }

  function drawDust() {
    ctx.clearRect(0,0,w,h);
    ctx.globalCompositeOperation='lighter';
    for(const s of stars) {
      const brightness=.56+.36*Math.sin(s.phase+clock*1.33);
      sparkle(s.x-parallaxX*s.r,s.y-parallaxY*s.r,s.r,brightness);
    }
    ctx.globalAlpha=1;
    for(let i=meteors.length-1;i>=0;i--) {
      const m=meteors[i],age=clock-m.start;
      if(age>1.6)meteors.splice(i,1);
      else if(age>=0)window.drawMeteor(ctx,w,h,age,m.seed);
    }
    if(clock-seoul<8)window.drawSeoul(ctx,w,h,clock-seoul);
    for (const a of waves) {
      const r=a.r;
      if(r<1)continue;
      const alpha=Math.max(0,1-a.age*1.14);
      ctx.globalAlpha=alpha*.79;
      ctx.strokeStyle='#aedfff';ctx.lineWidth=1.5;
      ctx.beginPath();ctx.arc(a.x,a.y,r,0,tau);ctx.stroke();
      const halo=ctx.createRadialGradient(a.x,a.y,r*.74,a.x,a.y,r+6);
      halo.addColorStop(0,'#353fee00');halo.addColorStop(.74,'#704afe18');
      halo.addColorStop(.95,'#5cfaff44');halo.addColorStop(1,'#70beff00');
      ctx.fillStyle=halo;ctx.fillRect(a.x-r-6,a.y-r-6,2*r+12,2*r+12);
    }
    if(well) {
      ctx.save();
      ctx.translate(well.x,well.y);
      const r=Math.min(1,3*(clock-well.start))*48*scale;
      ctx.globalAlpha=1;
      for(let i=0;i<55;i++){
        const angle=clock*(1.5+i%8)*.9+i*2.31;
        ctx.strokeStyle=i%3 ? '#5d82ff78' : '#8cffe29c';
        ctx.lineWidth=.6+(i%3)*.8;
        ctx.beginPath();ctx.arc(0,0,r*(.40+(i%17)/10),angle,angle+.2+(i%7)/10);ctx.stroke();
      }
      ctx.restore();
    }
    for(const b of bodies){
      if(b.ghost||b.fixed&&!b.held)continue;
      const speed=Math.hypot(b.vx,b.vy);
      if(speed<105*scale) continue;
      const length=Math.min(.105,155/speed);
      const tailX=b.x-b.vx*length, tailY=b.y-b.vy*length;
      const streak=ctx.createLinearGradient(b.x,b.y,tailX,tailY);
      streak.addColorStop(0,b.tint===1?'#bb90ff75':'#8adfff65');
      streak.addColorStop(1,'#5b9cff00');
      ctx.lineWidth=Math.max(1.4,Math.min(9,(b.radius||b.halfW)*.13));
      ctx.globalAlpha=Math.min(1,speed/570);
      ctx.strokeStyle=streak;
      ctx.beginPath();ctx.moveTo(b.x,b.y);ctx.lineTo(tailX,tailY);ctx.stroke();
    }
    for(let i=trails.length-1;i>=0;i--){
      const p=trails[i],age=clock-p.start,k=1-age/p.life;
      if(k<=0){trails.splice(i,1);continue;}
      const x=p.x+p.vx*age,y=p.y+p.vy*age;
      ctx.globalAlpha=k;ctx.fillStyle=p.color;
      ctx.beginPath();ctx.arc(x,y,p.size*k,0,tau);ctx.fill();
    }
    ctx.globalAlpha=1;
    ctx.globalCompositeOperation='source-over';
  }

  function paint() {
    sky.style.transform='translate('+parallaxX+'px,'+parallaxY+'px)';
    drawDust();
    effects.place(ctx);
    renderer(orbs,w,h,clock,parallaxX,parallaxY);
    for(const b of letters) {
      if(!b.dest)continue;
      const hover=b.fixed && !inMail && !paused && !press && !effects.locked &&
        Math.abs(b.x-mouseX)<b.halfW+4 && Math.abs(b.y-mouseY)<b.halfH+9;
      const lift=hover ? -Math.min(7,homeSize*.06) : 0;
      b.node.style.transform='translate3d('+b.x+'px,'+(b.y+lift)+'px,0) translate(-50%,-50%) rotate('+
        (b.angle+effects.rotation(b)+(hover?.038:0))+'rad)';
    }
    effects.paint();
  }

  function animate(time) {
    frame=0;
    if(document.hidden || paused || reading)return;
    const elapsed=last ? Math.min((time-last)*.001,.075) : dt;
    last=time;
    accumulator+=elapsed;
    while(accumulator>=dt){tick();accumulator-=dt;}
    paint();
    schedule();
  }
  function schedule(){
    if(!paused&&!reading&&!document.hidden&&!frame)frame=requestAnimationFrame(animate);
  }

  function hitAt(x,y) {
    let closest=null,dist=Infinity;
    const pad=portrait?8:4;
    for(const b of bodies) {
      if(b.ghost || b.held)continue;
      const dx=x-b.x,dy=y-b.y;
      const d=Math.hypot(dx,dy);
      let match;
      if(b.shape==='orb')match=d<b.radius+pad;
      else {
        const c=Math.cos(b.angle),s=Math.sin(b.angle);
        match=Math.abs(c*dx+s*dy)<b.halfW+pad && Math.abs(c*dy-s*dx)<b.halfH+pad+homeSize*.09;
      }
      if(match && d<dist){closest=b;dist=d;}
    }
    return closest;
  }

  function down(e) {
    if(press||!e.isPrimary||e.button!==0)return;
    if(inMail){showEmail(false);contact.blur();return;}
    if(paused){notice('Motion paused. Press play to explore.');return;}
    const x=e.clientX,y=e.clientY;
    if(effects.down(x,y)){
      if(effects.key==='dot'){stage.setPointerCapture(e.pointerId);scenePointer=e.pointerId;}
      return;
    }
    if(effects.locked && effects.key!=='dot')return;
    if(effects.key==='dot')stopScene();
    activity++;roamAt=Math.max(roamAt,clock+4.3);
    stage.setPointerCapture(e.pointerId);
    press={id:e.pointerId,x,y,start:clock,ox:x,oy:y};
    const b=hitAt(x,y);
    if(!b)return;
    drag={b,x:b.x,y:b.y,offX:b.x-x,offY:b.y-y,vx:0,vy:0,time:now()};
    b.fixed=b.held=true;b.group='';
    b.vx=b.vy=b.spin=0;
    b.flash=1;
    stage.style.cursor='grabbing';
  }
  function move(e){
    const x=e.clientX,y=e.clientY;
    if(scenePointer===e.pointerId){effects.move(x,y);return;}
    if(e.pointerType!=='touch'){mouseX=x;mouseY=y;}
    if(!press) {
      stage.style.cursor=paused?'default':hitAt(x,y)?'grab':'crosshair';
      return;
    }
    if(e.pointerId!==press.id)return;
    press.x=x;press.y=y;
    if(drag) {
      const {b}=drag;
      const edge=b.radius || Math.hypot(b.halfW,b.halfH);
      const targetX=clamp(x+drag.offX,edge,w-edge),targetY=clamp(y+drag.offY,edge,h-edge);
      const time=now(),step=Math.max(.005,time-drag.time);
      const weight=1-Math.exp(-step*28);
      drag.vx+=(clamp((targetX-drag.x)/step,-1800,1800)-drag.vx)*weight;
      drag.vy+=(clamp((targetY-drag.y)/step,-1800,1800)-drag.vy)*weight;
      Object.assign(drag,{x:targetX,y:targetY,time});
      burst(x,y,2,35,188);
    } else if(well) {
      well.x=x;well.y=y;
    } else burst(x,y,3,60,207);
  }

  function release(e,cancel=false) {
    if(scenePointer===e.pointerId){effects.up();scenePointer=null;return;}
    if(!press || e.pointerId!==press.id)return;
    const {x,y,ox,oy}=press;
    const moved=Math.hypot(x-ox,y-oy)>6;
    if(drag) {
      const b=drag.b, fade=Math.exp(-Math.max(0,now()-drag.time-.04)*18);
      b.held=false;b.fixed=false;
      if(!cancel)impactUntil=clock+1.65;
      loosen(b);
      b.vx=drag.vx*fade;b.vy=drag.vy*fade;
      b.spin=clamp(b.vx*.009-b.vy*.002,-9,9);
      if(!cancel&&!moved){
        b.vx=(x>w/2?-1:1)*330*scale;
        b.vy=-420*scale; b.spin=b.vx*.016;
        burst(x,y,15,160,215);
      }
      if(cancel)b.release=0;
    } else if(!cancel) {
      shock(x,y,well?1.72:1);
      if(!well&&!moved){
        tapTimes=tapTimes.filter(t=>clock-t<1);
        tapTimes.push(clock);
        if(tapTimes.length===3){tapTimes=[];press=null;play('seoul');}
      }
    }
    stage.style.cursor='crosshair';
    drag=press=well=null;
    hint.classList.add('quiet');
  }

  function cancelPress() {
    if(press)release({pointerId:press.id},true);
    if(scenePointer!==null){effects.up();scenePointer=null;}
  }

  function finishScene(key) {
    for(const o of orbs)o.crimson=false;
    scenePointer=null;
    if(key==='gravity'){
      setText(false);
      resetUntil=clock+1.7;
      for(const o of orbs){o.vx=o.vy=o.spin=o.release=0;}
    }
    if(key==='~')resetUntil=clock+1.5;
    if(key==='why')hint.classList.add('quiet');
    if(returnToPause){
      returnToPause=false;
      setText(true);
      for(const o of orbs)place(o,o.homeX,o.homeY,true);
      togglePause(true);
    }
    roamAt=Math.max(roamAt,clock+8);
  }

  function stopScene(){
    const key=effects.key;
    effects.stop();
    seoul=-20;
    if(key)finishScene(key);
  }

  function play(key){
    cancelPress();
    if(inMail){contact.blur();showEmail(false);}
    stopScene();
    if(paused){returnToPause=true;togglePause(false);}
    hint.classList.add('quiet');
    chart.remember(key);
    tapTimes=[];waves=[];meteors=[];trails=[];impactUntil=0;
    if(key==='dot')roamed=true;
    if(key!=='meteor' && key!=='42' && key!=='beer'){
      setText(true);
      for(const o of orbs)o.release=0;
    }
    if(key==='seoul'||key==='서울'){
      seoul=clock+(key==='seoul'?.55:2.9);
      meteorShower(3);
    }
    if(key==='meteor')meteorShower(12);
    if(key==='harvard')for(const o of orbs)o.crimson=true;
    if(key==='why')notice(matchMedia('(pointer: coarse)').matches?'Tap a question.':'Click a question or press Space.',4200);
    effects.start(key,{w,h,scale,portrait,short,centerY,contactY,homeSize,letters,orbs});
  }

  function shortcut(k){
    if(k==='escape'||k==='r'){contact.blur();reset();}
    if(k==='p'){togglePause(!paused);notice(paused?'Motion paused':greeting);}
    if(k==='g')cycle();
    if(k===' '&&!paused&&!effects.interact()){
      if(effects.locked)stopScene();
      shock(w*.5,h*.5);
      activity++;roamAt=Math.max(roamAt,clock+4.3);
    }
  }

  function showEmail(on) {
    if(!started || inMail===on || press || reading)return;
    if(on)stopScene();
    inMail=on;
    document.body.classList.toggle('email',on);
    waves=[];impactUntil=0;
    setText(paused);
    // Release the address back into space before the original name reforms.
    if(!on&&!paused) {
      for(const b of letters) if(b.home) {
        b.ghost=false;
        loosen(b,.36+Math.random()*.24);
        const angle=Math.random()*tau;
        b.vx=scale*235*Math.cos(angle);
        b.vy=scale*305*Math.sin(angle);
        b.spin=(Math.random()-.5)*4;
      }
    }
    if(paused) paint();
    if(on && matchMedia('(pointer: coarse)').matches)notice('Tap the sky to go back.',0);
    else hint.classList.add('quiet');
  }

  function reset() {
    cancelPress();
    chart?.clear();
    stopScene();
    activity=0;roamAt=clock+24;
    showEmail(false);
    field=0;changeGravity();
    waves=[];meteors=[];trails=[];tapTimes=[];seoul=-20;
    impactUntil=0;resetUntil=clock+1.5;
    for(const o of orbs){
      o.release=0;
      o.vx=o.vy=o.spin=0;
      if(paused)place(o,o.homeX,o.homeY,true);
    }
    setText(paused);
    if(paused)paint();
    notice(paused?'Motion paused':greeting,3900);
  }
  function togglePause(on) {
    paused=on;
    document.body.classList.toggle('paused',on);
    const label=on?'Play motion':'Pause motion';
    pause.setAttribute('aria-label',label);
    pause.title=label+' (P)';
    last=0;
    if(paused) {
      cancelPress();
    } else schedule();
  }
  function cycle() {
    if(effects.locked)stopScene();
    if(paused)togglePause(false);
    field=(field+1)%4;
    changeGravity(true);
    shock(w*.5,h*.39,.73);
    meteorShower(2);
  }

  function listen() {
    stage.addEventListener('pointerdown',down);
    stage.addEventListener('pointermove',move);
    stage.addEventListener('pointerup',e=>release(e));
    stage.addEventListener('pointercancel',e=>release(e,true));
    stage.addEventListener('lostpointercapture',e=>release(e,true));
    stage.addEventListener('pointerleave',()=>{mouseX=mouseY=-1000;});
    stage.addEventListener('contextmenu',e=>e.preventDefault());
    let touch=false, armed=false;
    contact.addEventListener('pointerenter',e=>{
      touch=e.pointerType!=='mouse';
      if(!touch && effects.key!=='gravity' && scenePointer===null)showEmail(true);
    });
    contact.addEventListener('pointerdown',e=>{
      touch=e.pointerType!=='mouse';armed=inMail;
    });
    contact.addEventListener('pointerleave',e=>{
      if(e.pointerType==='mouse'&&!contact.matches(':focus-visible'))showEmail(false);
    });
    contact.addEventListener('focus',()=>{if(!touch||contact.matches(':focus-visible'))showEmail(true);});
    contact.addEventListener('blur',()=>showEmail(false));
    contact.addEventListener('click',e=>{
      if(touch && !armed && e.detail!==0){e.preventDefault();showEmail(true);}
    });
    gravity.addEventListener('click',cycle);
    pause.addEventListener('click',()=>{togglePause(!paused);notice(paused?'Motion paused':greeting);});
    el('reset').addEventListener('click',reset);
    chart=window.createChart({run:play,shortcut,hold(on){
      if(on){cancelPress();showEmail(false);}
      reading=on;last=0;
      if(!on)schedule();
    }});
    window.addEventListener('resize',layout);
    window.addEventListener('blur',cancelPress);
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden){cancelPress();cancelAnimationFrame(frame);frame=0;}
      else{last=0;changeGravity();schedule();}
    });
    reduce.addEventListener('change',e=>togglePause(e.matches));
  }

  async function init() {
    await Promise.allSettled([document.fonts.load('410 96px Newsreader'),
      document.fonts.load('440 48px "DM Sans"'),sky.decode()]);
    renderer=window.createOrbRenderer(el('glass'),sky);
    el('overlay').hidden=true;
    started=true;
    layout();
    document.body.classList.add('ready');
    for(const b of [pause,gravity,el('reset')])b.hidden=false;
    changeGravity();
    togglePause(paused);
    listen();
    notice(paused?'Press play to explore':greeting,11500);
  }
  init();
})();
