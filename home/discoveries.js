// Time in the foreground runs independently of the main scene. The arm and
// the whale can stop the entire sky without stopping their own animation.
(() => {
  'use strict';
  const clamp=n=>Math.max(0,Math.min(1,n));
  const ease=n=>clamp(n)**2*(3-2*clamp(n));
  const mix=(a,b,p)=>a+(b-a)*p;
  const tau=2*Math.PI;
  const duration={seoul:8.55,'서울':10.9,meteor:4.2,nepal:12,harvard:12,
    seed:13,clanker:8.5,'42':4.2,homework:11,beer:12,gettingby:14,
    '~':12,why:23,dot:27,gravity:8.5};
  function bead(c,x,y,r,color) {
    c.fillStyle=color;c.beginPath();c.arc(x,y,Math.max(.01,r),0,tau);c.fill();
  }
  function shine(c,x,y,r,color) {
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color+'dc');g.addColorStop(.3,color+'55');g.addColorStop(1,color+'00');
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  }

  // Partition the sky into successively smaller cells. Every new pair
  // of questions starts at the parent star, then flies to its own cell.
  function questions(s){
    const {w,h,short}=s;
    function cell(x,y,width,height,born=0,parent) {
      const cx=x+width/2,cy=y+height/2;
      return {x,y,width,height,cx,cy,px:parent?.cx??cx,py:parent?.cy??cy,
        r:Math.min(width*.4,height*.34,short*.21),born,depth:parent?parent.depth+1:0};
    }
    let marks=[cell(w*.05,h*.15,w*.9,h*.7)],next=Infinity;
    const split=(m,t)=>{
      const {x,y,width:w,height:h}=m;
      return w>h ? [cell(x,y,w/2,h,t,m),cell(x+w/2,y,w/2,h,t,m)] :
                   [cell(x,y,w,h/2,t,m),cell(x,y+h/2,w,h/2,t,m)];
    };
    function more(t,x,y) {
      const keyboard=x==null;
      const nearest=(a,b)=>Math.hypot(x-a.cx,y-a.cy)-Math.hypot(x-b.cx,y-b.cy);
      const hit=keyboard?null:marks.filter(m=>m.depth<6).sort(nearest)[0];
      if(marks.length>=64)return false;
      marks=marks.flatMap(m=>(keyboard||m===hit)&&m.depth<6?split(m,t):[m]);
      if(marks.length>=8)next=t+1;
      return true;
    }
    const path=[];
    for(let i=0;i<=20;i++){
      const a=Math.PI+i*1.37*Math.PI/20;
      path.push([.618*Math.cos(a),-.38+.58*Math.sin(a)]);
    }
    path.push([.136,.207],[.052,.272],[.009,.378],[0,.53]);
    return {more,draw(c,t,left){
      if(t>next){next=Infinity;more(t);}
      c.save();c.globalCompositeOperation='lighter';c.lineCap=c.lineJoin='round';
      for(const m of marks){
        const age=t-m.born,k=ease(age/.52),r=m.r*(.25+k*.75);
        const x=mix(m.px,m.cx,k),y=mix(m.py,m.cy,k)+Math.sin(t*2+m.cx)*r*.03;
        const color=['#93efff','#ffbc94','#a3aaff','#95ffdb','#d9acff'][m.depth%5];
        const a=ease(age/.18)*ease(left/1.25);
        c.save();c.translate(x,y);c.rotate(.057*Math.sin(t*1.7+m.cy));
        const len=Math.min(path.length,Math.ceil((age+.02)*path.length/(m.depth?.28:1)));
        c.beginPath();
        for(let i=0;i<len;i++)c.lineTo(path[i][0]*r,path[i][1]*r);
        c.strokeStyle=color;c.globalAlpha=a*.22;c.lineWidth=r*.055;c.stroke();
        c.globalAlpha=a*.88;c.lineWidth=Math.min(2,.023*r);c.stroke();
        const step=r<50?4:2;
        for(let i=0;i<len;i+=step){
          const [x,y]=path[i],sz=clamp(r/90)*1.75+.74+.35*Math.cos(t*2+i);
          if(i%(step*2)===0)shine(c,x*r,y*r,sz*6,color);
          c.globalAlpha=a;bead(c,x*r,y*r,sz,'#edfbff');
        }
        if(len===path.length){
          shine(c,0,r*.88,r*.28,color);bead(c,0,r*.88,r*.066,'#f0fbff');
        }
        c.restore();
      }
      c.restore();
    }};
  }

  // One renegade globe draws the line. Its neighbours eventually fall in behind it.
  function squiggle(s){
    const {w,h,orbs,portrait}=s;
    const items=orbs.slice().reverse(),lead=items.splice(2,1)[0];
    const initial=[...items,lead].map(o=>[o.x,o.y]);
    const height=portrait?.48:.5,amp=portrait?.108:.126;
    function wave(t) {
      const a=t<6 ? .5+.29*Math.sin((t-2)*Math.PI/2) : .5+.407*Math.sin((t-6)*1.11);
      return [w*a,h*(height+amp*(.8*Math.sin(a*tau*2.15-.5)+.21*Math.sin(3*t)))];
    }
    function step(t){
      const u=ease(t/1.85);
      items.forEach((o,i)=>{
        const side=i%2,j=Math.floor(i/2),n=Math.floor((items.length+1-side)/2);
        const angle=j*tau/n+t*.29*(side?1:-1);
        const x=w*(.235+.53*side+Math.cos(angle)*.157);
        const y=h*(height+.23*Math.sin(angle));
        const k=ease((t-5.85-j*.24-side*.18)/1.42);
        const [px,py]=wave(t-(i+1)*.133);
        o.x=mix(initial[i][0],mix(x,px,k),u);o.y=mix(initial[i][1],mix(y,py,k),u);
        o.vx=o.vy=0;
      });
      const [x,y]=wave(Math.max(2,t));
      lead.x=mix(initial.at(-1)[0],x,u);lead.y=mix(initial.at(-1)[1],y,u);
      lead.flash=.66;lead.vx=lead.vy=0;
    }
    function draw(c,t){
      const z=s.short*.045;
      c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
      for(let i=0;i<2;i++){
        const x=w*(.235+.53*i),y=h*height,col=i?'#ff918b':'#81ffdc';
        c.globalAlpha=ease(t)*ease((7-t)/1.45);
        shine(c,x,y,2.1*z,col);
        c.lineWidth=2.2+z*.056;c.strokeStyle=col;
        c.beginPath();c.moveTo(x-z*.7,y);c.lineTo(x+z*.7,y);
        if(!i){c.moveTo(x,y-z*.7);c.lineTo(x,y+z*.7);} c.stroke();
      }
      const end=Math.min(10,t);
      for(let i=0;i<90;i++){
        const at=end-i*.022;if(at<2)break;
        c.globalAlpha=ease((12-t)/1.6)*(1-i/90);
        const [x,y]=wave(at),[a,b]=wave(at-.022);
        c.beginPath();c.moveTo(x,y);c.lineTo(a,b);
        c.lineWidth=2;c.strokeStyle='#fff7c5';c.stroke();
        c.lineWidth=8;c.strokeStyle='#ffbc5531';c.stroke();
        if(i%6===0)bead(c,x,y,1.8,'#feffc1');
      }
      c.restore();
    }
    return {step,draw};
  }

  // The dot of the second i travels on its own. Clipping only the tittle
  // keeps the original font, kerning, baseline and physics of the stem.
  function wanderer(s) {
    const {w,h,orbs,homeSize:size,letters}=s;
    const host=letters.filter(b=>b.home?.char==='i')[1];
    const hide=letters.find(b=>b.home?.char==='P');
    host.node.style.clipPath='inset(20% -60% -60%)';
    const r=size*.065, ox=host.x,oy=host.y-size*.424;
    const friend=orbs.at(-1),friend2=orbs.at(-2);
    let x=ox,y=oy,held=false,back=-10,phase=0,home=true;
    const trail=[];
    const move=(a,b)=>{x=Math.min(w-r,Math.max(r,a));y=Math.min(h-r,Math.max(r,b));};
    return {
      clear(){host.node.style.clipPath='';},
      down(px,py){if(Math.hypot(px-x,py-y)>Math.max(25,r*2.5))return false;held=true;home=false;return true;},
      move,
      up(t){
        held=false;
        if(Math.hypot(x-ox,y-oy)<Math.max(40,r*5)){back=t;home=true;}
        else {back=-10;home=false;}
      },
      draw(c,t,left,dt) {
        const a=t-back,rest=a<2.65;
        if(rest)phase=0;
        else if(!held)phase+=dt;
        const k=phase%18;
        let tx=ox,ty=oy,peek=false;
        if(rest || left<1.45)home=true;
        else if(k<1.7){
          home=true;tx+=Math.sin(k*25)*r*.42*ease(k);
          ty-=r*ease(k-.7);
        }else{
          home=false;
          if(k<6.7){
            const u=(k-1.7)*1.4,dist=friend.radius+r*2.4;
            tx=friend.x+dist*Math.cos(u+1);ty=friend.y+dist*Math.sin(u+1);
          }else if(k<10.1) {
            // Trail the same meteor we draw, then coast past its last spark.
            const seed=.708, flight=k-6.98;
            if(flight>0)window.drawMeteor(c,w,h,flight,seed);
            const star=window.meteorTrack(w,h,flight,seed);
            tx=star.headX-Math.max(0,flight-1.56)*w*.08;
            ty=star.headY+Math.sin(k*9)*r;
          }else if(k<13.8) {
            tx=hide.x-size*.17+Math.sin(k*6)*r*1.16;
            ty=hide.y+Math.sin(k*4)*r*2;
            peek=true;
          }else if(k<17.1){
            const u=(k-13.8)*1.94,dist=friend2.radius+r*2.4;
            tx=friend2.x+dist*Math.cos(u);ty=friend2.y+dist*Math.sin(u);
          }else {home=true;}
        }
        if(!held){
          const rate=home?12:8.6;
          const f=1-Math.exp(-rate*dt);
          move(mix(x,tx,f),mix(y,ty,f));
        }
        const grow=home?0:ease((k-1.7)/.4);
        const radius=r+grow*Math.max(1.5,7-r);
        if(!home && dt>0){trail.unshift({x,y});trail.length=Math.min(17,trail.length);}
        else if(dt>0)trail.pop();
        for(let i=1;i<trail.length;i++)bead(c,trail[i].x,trail[i].y,radius*(1-i/18)*.62,'#82ddff25');
        c.save();
        if(peek&&!held&&!home && Math.abs(x-hide.x)<size*.4){
          c.beginPath();c.rect(0,0,w,h);c.rect(hide.x-size*.245,hide.y-size*.38,size*.128,size*.66);c.clip('evenodd');
        }
        shine(c,x,y,radius*3.2,held?'#6cfadd':'#8dcaff');
        bead(c,x,y,radius,'#fffefa');
        if((k>.68||held)&&!rest&&left>1.35){
          const dx=(held?0:Math.cos(t*3.5))*.16;
          for(const z of [-1,1]){
            c.beginPath();c.fillStyle='#182348';
            c.ellipse(x+radius*(.36*z+dx),y-radius*.09,radius*.14,radius*((t%2.6)<.12?.045:.257),0,0,tau);c.fill();
          }
        }
        c.restore();
        if(held){c.strokeStyle='#85ffdfbb';c.lineWidth=1.5;c.beginPath();c.arc(ox,oy,r*1.3,0,tau);c.stroke();}
      }
    };
  }
  function fall(s){
    const {w,h,scale,letters,orbs}=s;
    const widgets=['gravity','legend','portfolio','contact','reset','pause'].map(id=>{
      const node=document.getElementById(id),r=node.getBoundingClientRect();
      const x=r.left+r.width/2,y=r.top+r.height/2;
      return {node,x,y,homeX:x,homeY:y,halfW:r.width/2+2,halfH:r.height/2+2,
        shape:'button',mass:3,angle:0,spin:0};
    });
    const all=[...widgets,...orbs,...letters.filter(b=>b.home)];
    all.forEach((b,i)=>{
      b.vx=scale*(155*Math.sin(i*9.5)+47*Math.cos(i*4));
      b.vy=-(90+Math.random()*190)*scale;b.spin=Math.sin(i*7.1)*2;
      b.fixed=b.ghost=false;b.group='';
    });
    return {
      step(dt,t){
        for(const b of all){
          b.vy+=dt*h*1.76;
          b.vx*=.996;
          if(b.shape==='button'){
            b.spin*=.8;b.angle*=.88;
          }
          b.x+=b.vx*dt;b.y+=b.vy*dt;
          b.angle+=b.spin*dt;
        }
        solveBodies(all,w,h,.42);
        for(const b of all){
          if(b.shape!=='button')continue;
          b.angle=0;b.spin=0;
        }
      },
      paint(left){
        const f=ease(left/1.18);
        for(const b of widgets)b.node.style.translate=((b.x-b.homeX)*f)+'px '+((b.y-b.homeY)*f)+'px';
      },
      clear(){for(const b of widgets)b.node.style.translate='';}
    };
  }

  function autumn(s) {
    const {w,h,homeSize:size}=s;
    const b=s.letters.find(b=>b.home?.char==='l');
    let time=0,away=0;
    return {
      knock(){away=1;},
      draw(c,dt){
        time+=dt;
        if(!b.fixed&&!away)away=1;
        if(away)away+=dt;
        const sizeLeaf=Math.max(22,size*.32);
        const u=ease((time-.9)/4.15),v=away?away-1:0;
        const x=mix(w*.6,b.home.x,u)+(1-u)*Math.sin(time*3.25)*w*.1+v*96;
        const y=mix(-sizeLeaf,b.home.y-size*.445,u)+v*(v*h*.85-120);
        window.drawMaple(c,x,y,sizeLeaf,(1-u)*time*2.7-.48+3*v);
        return y<h+sizeLeaf;
      }
    };
  }

  window.createDiscoveries=({finish})=>{
    const canvas=document.getElementById('overlay'), c=canvas.getContext('2d');
    const glass=document.getElementById('glass'),type=document.getElementById('type');
    let key='',age=0,lastAge=0,end=0,leaf=null,animation,s,armLetter;
    const clean=()=>{
      animation?.clear?.();
      animation=null;key='';armLetter=null;
      delete document.body.dataset.scene;
      glass.style.opacity=type.style.opacity='';
      canvas.hidden=true;
    };
    const start=(name,state)=>{
      clean();leaf=null;
      key=name;s=state;age=lastAge=0;end=duration[key];
      document.body.dataset.scene=key;
      canvas.hidden=false;
      if(key==='dot')animation=wanderer(s);
      if(key==='why')animation=questions(s);
      if(key==='~')animation=squiggle(s);
      if(key==='gravity')animation=fall(s);
      if(key==='clanker')armLetter=s.letters.filter(b=>b.home?.char==='l')[1];
      if(key==='harvard')leaf=autumn(s);
    };
    function step(dt){
      if(!key){
        if(leaf)age+=dt;
        return false;
      }
      age+=dt;
      if(age>=end) {
        const old=key;clean();finish(old);
        return false;
      }
      if(key==='gravity') {
        animation.step(dt,age);
        return true;
      }
      if(key==='~' && age<10.1){animation.step(age);return true;}
      return key==='clanker'||key==='42';
    }
    function interact(x,y) {
      if(key==='gettingby'){window.playfulTap(s,age,x,y);return true;}
      if(key==='why'){
        if(animation.more(age,x,y))end=age+12;
        else end=Math.min(end,age+1.5);
        return true;
      }
      return false;
    }
    function paint(){
      if(!key && !leaf)return;
      canvas.hidden=false;
      const {w,h}=s;
      const dt=age-lastAge;
      lastAge=age;
      c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
      c.clearRect(0,0,w,h);
      c.save();
      if(key==='seed'||key==='~'||key==='gettingby'){
        const k=ease(age/.95)*ease((end-age)/1.35);
        type.style.opacity=1-k*(key==='gettingby'?1:.87);
        if(key!=='~')glass.style.opacity=1-k*.87;
      }
      switch(key){
        case 'seed':case 'clanker':case '42':window.drawVignette(c,key,s,age);break;
        case 'beer':case 'gettingby':case 'homework':window.drawPlayful(c,key,s,age);break;
        case 'dot':case 'why':case '~':animation.draw(c,age,end-age,dt);break;
        case 'gravity':animation.paint(end-age);break;
      }
      if(leaf && !leaf.draw(c,dt)){leaf=null;if(!key)canvas.hidden=true;}
      c.restore();
    }
    return {
      start,step,paint,interact,
      stop(){clean();leaf=null;},
      get key(){return key;},
      get locked(){return ['clanker','42','~','gravity','dot','seed','gettingby','why'].includes(key);},
      get skyline(){return ['nepal','harvard','서울'].includes(key)&&age<end-.48;},
      get drawing(){return !!(key||leaf);},
      place(c){
        if(!['nepal','harvard','서울'].includes(key))return;
        c.save();window.drawPlace(c,key,s,age);c.restore();
      },
      rotation(b){return b===armLetter?window.clankerAngle(age):0;},
      down(x,y){
        if(interact(x,y))return true;
        if(key==='dot')return animation.down(x,y);
        if(leaf)leaf.knock();
        return false;
      },
      move(x,y){if(key==='dot')animation.move(x,y);},
      up(){if(key==='dot')animation.up(age);}
    };
  };
})();
