// Three short performances. All geometry is a function of scene time so a
// paused frame, a resize or a replay never leaves a separate animation running.
(() => {
  'use strict';
  const tau = 2 * Math.PI;
  const { sin, cos, hypot, min, max } = Math;
  const sat = x => min(1, max(0, x));
  const fade = (a,b,t) => {const n=sat((t-a)/(b-a));return n*n*(3-2*n);};
  const mix = (a,b,t) => a+(b-a)*t;

  function gradient(c,x,y,u,v,...colors) {
    const g=c.createLinearGradient(x,y,u,v);
    colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));
    return g;
  }
  function glow(c,x,y,r,col) {
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,col+'e0');g.addColorStop(.24,col+'4a');g.addColorStop(1,col+'00');
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
  }
  function circle(c,x,y,r,col) {
    c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=col;c.fill();
  }
  function flare(c,x,y,r,col) {
    glow(c,x,y,7*r,col);
    c.fillStyle=col;
    c.beginPath();
    c.moveTo(x-r*5,y);c.quadraticCurveTo(x,y,x,y-r*7);
    c.quadraticCurveTo(x,y,x+5*r,y);c.quadraticCurveTo(x,y,x,y+r*7);
    c.quadraticCurveTo(x,y,x-r*5,y);c.fill();
    circle(c,x,y,r,'#fffef6');
  }
  function art(c,d,fill,outline,width=1) {
    const p=new Path2D(d);
    if(fill){c.fillStyle=fill;c.fill(p);}
    if(outline){c.strokeStyle=outline;c.lineWidth=width;c.stroke(p);}
  }
  function line(c,x,y,u,v,color,size=1) {
    c.strokeStyle=color;c.lineWidth=size;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
  }

  // A seed grows into a canopy. Build the branch hierarchy once in a
  // 1000 × 720 coordinate system, with a break in the crown for the three stars.
  let tree;
  function growTree() {
    let seed=6173;
    const random=()=>((seed=seed*16807%2147483647)/2147483647);
    const stems=[],seeds=[],edges=[];
    function branch(x,y,u,v,bend,thick,start,time) {
      const len=hypot(u-x,v-y), n=thick>3?18:7;
      const path=[];
      const side=random()*tau;
      for(let i=0;i<=n;i++){
        const t=i/n;
        const a=sin(t*Math.PI)*(bend+len*.035*sin(8*t+side))/len;
        path.push([mix(x,u,t)-(v-y)*a,mix(y,v,t)+(u-x)*a]);
      }
      stems.push({path,thick,start,time});
      return path;
    }
    function sprig(x,y,a,len,depth,t) {
      const u=x+cos(a)*len,v=y+sin(a)*len;
      if(v<4 || Math.abs(u)>506 || v>465 || (Math.abs(u)<83 && v<176))return;
      const dur=.28+.25*random();
      const path=branch(x,y,u,v,(random()-.5)*len*.4,.64+depth*.4,t,dur);
      if(depth>0){
        const j=random()>.5?5:4;
        const sign=random()>.5?1:-1;
        sprig(u,v,a+sign*(.15+.52*random()),len*(.56+.30*random()),depth-1,t+dur);
        sprig(...path[j],a-sign*(.35+.56*random()),len*(.6+.34*random()),depth-1,t+dur*j/7+.035);
      }
      if(!depth || random()<.28){
        const j=seeds.length;
        for(let i=j-1;i>=max(0,j-16);i--){
          const other=seeds[i],d=hypot(u-other.x,v-other.y);
          if(d>20&&d<66){edges.push([other.x,other.y,u,v,max(t+dur,other.start)]);break;}
        }
        seeds.push({x:u,y:v,start:t+dur,size:1.1+random()**2*2.6,phase:random()*tau,
          leave:8.1+v*.004+random()*.8,dx:(random()-.37)*390+u*.3,dy:125+random()*525});
      }
    }
    // Multiple parallel strands wind up the trunk and part at each fork.
    for(let side of [-1,1]){
      for(let i=0;i<14;i++){
        const ex=side*(36+random()*235);
        branch(0,621,ex,638+random()*51,-side*random()*21,1+random()**2*4,.45+i*.037,.85);
      }
      for(let i=0;i<7;i++){
        branch(side*i*3.1,636,side*i*1.7+9,466,15-i*3,2+random()*2,.66+i*.035,1.3);
      }
      const ends=[[9,466]];
      const leaders=[
        [0,198,389,23],[0,168,300,15],[0,74,262,-13],
        [1,327,334,21],[1,255,262,8],[2,117,182,-25],
        [2,229,165,14],[3,56,195,1]
      ];
      for(const [parent,x,y,bend] of leaders){
        const [x0,y0]=ends[parent];
        const endX=side*(x+random()*18-9),endY=y+random()*14-7;
        ends.push([endX,endY]);
        const t=parent?2.9:1.94;
        const arm=branch(x0,y0,endX,endY,bend*side,parent?4:7,t,.96);
        for(let i=1;i<4;i++)branch(x0+side*i*1.8,y0,endX,endY,(bend+(i%2?1:-1)*4*i)*side,1.3,t+.07*i,.96);
        for(let j=0;j<4;j++){
          const k=[9,14,18,18][j];
          const alpha=(x>280?0:x>190?.58:x>150?.88:1.38)+(j===0?.75:j===1?-.55:j===2?.4:-.48);
          const len=(x===56?37:x>220?67:55)*(1+.2*random());
          sprig(...arm[k],side===1?-alpha:Math.PI+alpha,len,3,t+.96*k/18);
        }
      }
    }
    return {stems,seeds,edges};
  }

  function seedScene(c,{w,h},t) {
    tree??=growTree();
    const sx=min(w*.00092,h*.00148),sy=min(h*.00116,w*.00202);
    const k=1/Math.sqrt(min(1,sx,sy));
    c.translate(w*.5,h*.5-340*sy);c.scale(sx,sy);
    c.globalCompositeOperation='lighter';
    c.lineCap=c.lineJoin='round';
    const alive=1-fade(8.7,11.3,t);
    const halo=fade(1,5,t)*alive;
    c.globalAlpha=halo*.24;
    glow(c,0,343,408,'#008771');
    c.globalAlpha=halo*.27;
    glow(c,-238,248,234,'#009b5b');glow(c,250,250,280,'#006e87');
    const birth=fade(0,.4,t)*(1-fade(8.2,10,t));
    c.save();c.scale(1,sx/sy);
    c.globalAlpha=birth;
    const r=5+sin(t*5)*.8+3*fade(.3,1,t)*(1-fade(1,2,t));
    glow(c,0,635*sy/sx,r*16,'#00e58b');flare(c,0,635*sy/sx,r,'#83ffad');
    c.restore();
    if(alive){
      c.globalAlpha=.23*halo;
      c.strokeStyle='#53ffe3';c.lineWidth=.55*k;c.beginPath();
      for(const [x,y,u,v,start] of tree.edges){
        if(start<t){c.moveTo(x,y);c.lineTo(u,v);}
      }
      c.stroke();
      for(const {path,thick,start,time} of tree.stems){
        if(start>=t)continue;
        const f=sat((t-start)/time)*(path.length-1);
        const tip=Math.ceil(f);
        c.beginPath();c.moveTo(...path[0]);
        for(let j=1;j<tip;j++) c.lineTo(...path[j]);
        const z=f-tip+1,prev=path[tip-1],next=path[tip];
        const tx=mix(prev[0],next[0],z),ty=mix(prev[1],next[1],z);
        c.lineTo(tx,ty);
        if(thick>2.9){
          c.lineWidth=thick*4;c.strokeStyle='#17ff8e';c.globalAlpha=alive*.048;c.stroke();
        }
        c.lineWidth=thick*k;c.strokeStyle=thick>2?'#52f4b1':'#79ffcd';
        c.globalAlpha=alive*(.38+.1*sin(start*128+3*t));c.stroke();
        if(f<path.length-1){
          c.globalAlpha=alive;circle(c,tx,ty,k*(thick*.5+1.35),'#c7fff6');
        }
      }
    }
    // Keep seeds and flares round even with the taller crown on narrow screens.
    c.scale(1,sx/sy);
    for(const p of tree.seeds){
      if(t<p.start)continue;
      const a=t-p.leave,flight=max(0,a);
      const pulse=.69+.31*sin(p.phase+t*3);
      const light=pulse*fade(p.start,p.start+.26,t)*(1-fade(10.65,12.94,t));
      const x=p.x+flight*(p.dx*.24+28*sin(p.phase+flight));
      const y=(p.y-p.dy*(flight**1.42)*.18)*sy/sx;
      const radius=p.size*k;
      c.globalAlpha=light;
      const hue=p.phase<1.3?'#eeff8a':p.phase<3.2?'#1efc95':'#50f5ec';
      if(p.size>2.3 || a>0)glow(c,x,y,6*radius,hue);
      if(a>0)line(c,x,y,x-p.dx*.009,y+2+7*flight,hue,.85*k);
      if(p.phase<.45)flare(c,x,y,radius,hue);
      else circle(c,x,y,radius,p.size>2.2?'#ffffff':hue);
    }
    // ∴
    for(const [x,py,delay] of [[0,56,0],[-52,146,.19],[52,146,.38]]){
      const y=py*sy/sx;
      const n=fade(5.32+delay,6.22+delay,t)*(1-fade(8.45,9.9,t));
      if(!n)continue;
      c.globalAlpha=.63*n;glow(c,x,y,92,'#97ff90');
      c.globalAlpha=n;flare(c,x,y,7.6+.7*sin(t*4+delay*2),'#dcffb0');
    }
  }

  // The little repair arm. Positive rotation makes the top of the l lean
  // right. The pad follows the serif on its arc back to vertical.
  window.clankerAngle=t=>.21*fade(.02,.66,t)*(1-fade(2.61,3.24,t))
    -.035*fade(3.12,3.31,t)*(1-fade(3.31,3.53,t));

  function bearing(c,x,y,r) {
    const tone=gradient(c,x-r,y-r,x+r,y+r,'#e1ffff','#6d949f','#1b3446','#102136');
    circle(c,x,y,r+1.4,'#051127');circle(c,x,y,r,tone);
    circle(c,x,y,.81*r,'#0e2035');circle(c,x,y,.65*r,'#d0e2e5');
    circle(c,x,y,.54*r,'#224952');circle(c,x,y,.43*r,'#68ffda');
    circle(c,x,y,.31*r,'#225968');
    for(let i=0;i<3;i++)circle(c,x+.89*r*cos(i*tau/3),y+.89*r*sin(i*tau/3),.86,'#13242e');
  }
  function capsule(c,x,y,w,h,r,color){
    c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill();
  }
  function link(c,x,y,u,v){
    const len=hypot(u-x,v-y);
    c.save();c.translate(x,y);c.rotate(Math.atan2(v-y,u-x));
    // Return hose, floating piston, rail and enamel fairing.
    c.beginPath();c.moveTo(8,-4);c.bezierCurveTo(.24*len,-35,.78*len,-27,len-2,-5);
    c.strokeStyle='#03112a';c.lineWidth=5;c.stroke();c.strokeStyle='#54849b';c.lineWidth=2;c.stroke();
    line(c,4,9,len-7,9,'#0b1930',7);line(c,4,9,len-7,9,'#90bed3',3);
    const finish=gradient(c,0,-7,0,7,'#152533','#e8f9fa','#799ba6','#1b3449');
    capsule(c,0,-8,len,16,6,finish);
    const size=len*.65;
    capsule(c,9,-12,size,24,7,'#051832');
    capsule(c,10,-11,size-2,22,6,gradient(c,0,-11,0,11,'#cde8fa','#f8faf3','#ccd8d7','#71909e','#3a4c69'));
    capsule(c,16,-10,6,20,1,'#ec8d47');capsule(c,18,-10,3,20,1,'#ffd372');
    capsule(c,size-7,-9,11,18,3,'#26495c');
    capsule(c,size-4,-5,4,10,1,'#66ffdb');
    for(let i=0;i<4;i++)line(c,29+4*i,3,31+4*i,-3,'#344a55',1.65);
    c.restore();
  }
  function hand(c,gap,t) {
    for(let side of [-1,1]){
      c.save();c.scale(side,1);
      line(c,11,-27,gap+5,-10,'#08182d',9);
      line(c,11,-27,gap+5,-10,'#a1bfcc',5);
      circle(c,gap+5,-10,4.3,'#3d566b');
      line(c,gap+5,-10,gap+4,0,'#0f1c35',9);
      line(c,gap+5,-10,gap+4,0,'#b0cccf',6.5);
      capsule(c,gap,-5,7,10,2.6,'#985b40');capsule(c,gap,-5,4,9,2,'#ffd479');
      c.restore();
    }
    const shell=gradient(c,-8,-62,8,-21,'#b5dcea','#fffef3','#cedcdc','#517286');
    capsule(c,-24,-60,48,39,14,'#0b1a31');capsule(c,-22,-58,44,35,12,shell);
    capsule(c,-18,-53,36,23,9,'#668893');capsule(c,-17,-52,34,21,8,'#05182a');
    const blink=1-.94*Math.max(...[2.1,3.86,5.2].map(x=>max(0,1-Math.abs(t-x)*10)));
    const gaze=2*(fade(1.63,2.07,t)-fade(4.7,5.15,t));
    for(let side of [-1,1]){
      const x=side*6.5;
      glow(c,x,-41+gaze,8,'#076e68');
      capsule(c,x-2.15,-42+gaze-4.2*blink,4.3,8.4*blink,2,'#77ffde');
    }
    capsule(c,-6,-28,12,2.2,1,'#35586b');
    capsule(c,-25,-46,4,10,2,'#ffc55e');
    capsule(c,21,-46,4,10,2,'#ffc55e');
  }

  function armScene(c,{letters,w,h,homeSize,contactY,portrait},t) {
    const b=letters.filter(l=>l.home?.char==='l')[1];
    if(!b)return;
    const s=homeSize/100;
    const leave=fade(5.35,6.98,t);
    if(t<7.08) {
      const angle=window.clankerAngle(t);
      const travel=1-fade(.51,2.06,t)+leave;
      const close=fade(2.04,2.45,t)-fade(3.42,3.69,t);
      const lift=fade(3.46,3.91,t);
      const pat=max(0,1-Math.abs(t-4.2)*4.2)**2+max(0,1-Math.abs(t-4.72)*4.2)**2;
      const gap=16-11.4*close-15.2*fade(3.8,4.09,t);
      c.save();
      c.translate(b.x,b.y);c.scale(s,s);c.lineCap=c.lineJoin='round';
      const border=(w-b.x)/s;
      const handX=mix(31*sin(angle),border+45,travel);
      const handY=-31*cos(angle)-34*lift+pat*16-33*travel-16*fade(.9,1.8,t)*(1-fade(1.82,2.05,t));
      const shoulderX=border+94,shoulderY=-94;
      const wristX=handX+48*sin(angle),wristY=handY-48*cos(angle);
      // Equal length rigid links, elbow on the upper side of the axis.
      const dist=hypot(shoulderX-wristX,shoulderY-wristY);
      const length=Math.hypot(shoulderX*.5+3,71);
      const rise=Math.sqrt(max(0,length*length-dist*dist*.25))/dist;
      const elbowX=(wristX+shoulderX)/2+(shoulderY-wristY)*rise;
      const elbowY=(wristY+shoulderY)/2-(shoulderX-wristX)*rise;
      link(c,shoulderX,shoulderY,elbowX,elbowY);
      link(c,elbowX,elbowY,wristX,wristY);
      bearing(c,elbowX,elbowY,17);
      c.save();c.translate(handX,handY);c.rotate(angle);hand(c,gap,t);c.restore();
      for(let tap of [3.39,4.2,4.72]){
        const age=(t-tap)/.46;
        if(age<0||age>1)continue;
        c.globalAlpha=1-age;
        for(let i=0;i<5;i++){
          const a=Math.PI*(1+.25*i),len=14+32*age;
          const x=cos(a)*len,y=-43+sin(a)*len;
          flare(c,x,y,1.1+1.2*sin(Math.PI*age),'#ffe583');
        }
      }
      c.restore();
    }
    const show=fade(5.55,6.28,t)*(1-fade(7.83,8.49,t));
    if(!show)return;
    const size=max(20,min(34,h*.043,w*.06));
    c.globalAlpha=show;
    c.translate(w*.5,min(max(contactY+size*2.7,h*(portrait?.67:.76)),h*.82)+7*(1-show));
    c.textAlign='center';c.textBaseline='middle';
    c.font='460 '+size+'px Newsreader, Georgia, serif';
    c.save();c.scale(3.8,1);glow(c,0,0,size*2.3,'#010a1a');c.restore();
    c.lineWidth=3;c.strokeStyle='#04152cba';c.strokeText('you’re welcome.',0,0);
    c.fillStyle='#a3ffe6';c.shadowBlur=13;c.shadowColor='#00bc9a';
    c.fillText('you’re welcome.',0,0);
  }

  // A tiny evening migration. The flukes move from their base while the
  // lower fin pivots independently of the body.
  function whale(c,t) {
    const fin=sin(t*5.6),wave=sin(t*5.6+1.4);
    const blue=gradient(c,-16,-34,5,28,'#5bdeff','#3862bf','#202e74','#121f57');
    c.save();c.translate(-60,3);c.rotate(.31*fin-.05);
    art(c,'M 7 -7 Q -14 -1 -27 -12 Q -31 -33 -59 -30 Q -51 -20 -37 -9 Q -58 -11 -71 -1 Q -43 11 -25 -3 Q -14 9 8 6 Z',blue,'#8adfff',1.25);
    for(let i=0;i<4;i++)circle(c,-50+7*i,-3+i*.3,1,'#9debff');
    c.restore();
    art(c,'M -69 -3 Q -51 -6 -49 -18 Q -43 -15 -42 -11 C -15 -31 36 -43 72 -21 Q 88 -13 83 1 C 76 40 6 40 -30 19 Q -53 7 -69 9',
        blue,'#87ddff',1.2);
    art(c,'M -34 13 C -11 18 35 26 83 1 C 73 40 4 40 -34 13',
      gradient(c,0,7,3,35,'#9ce5f8','#ebf9ff','#83addb'),'#ecfbff',.8);
    for(let i=1;i<8;i++){
      const x=83-i*5;
      art(c,'M '+x+' '+(1+i*2.36-i*i*.057)+' q -6 '+(15-i*.2)+' -'+(22+i*3)+' '+(22-i*.79),null,'#6292c1',.85);
    }
    c.save();c.translate(1,10);c.rotate(-.1+.2*wave);
    art(c,'M 13 3 C 7 17 -17 33 -39 32 Q -29 23 -15 6',
      gradient(c,1,2,3,30,'#222d73','#437ac0','#7ed6ec'),'#a4eaff',1);
    c.restore();
    circle(c,46,-1,3,'#04132e');circle(c,47,-2,1,'#b2fcff');
    const points=[[-50,0],[-34,-5],[-13,-18],[8,-13],[18,-24],[41,-18],[64,-16]];
    for(let i=1;i<points.length;i++)line(c,...points[i-1],...points[i],'#fafff8ac',.8);
    for(let i=0;i<points.length;i++)flare(c,...points[i],i%2?1.35:1,'#eafffd');
    for(let i=0;i<46;i++){
      const x=6+cos(i*2.4)*(15+i*1.03),y=-8+sin(i*2.4)*(8+i*.1);
      circle(c,x,y,.36+(i%4)*.18,'#cefbffac');
    }
  }
  function flowers(c,t) {
    c.rotate(.78*t-.63);
    for(let i=0;i<7;i++){
      const a=i*1.18;
      const x=19*cos(a),y=10*sin(a)-20;
      line(c,0,0,x,y,'#71f8b8',2.3);
      c.save();c.translate(x,y);c.rotate(i+t*.28);
      art(c,'M 0 0 Q 5 -18 -6 -17 Q -8 -6 0 0','#98ffb0');
      for(let p=0;p<5;p++){
        c.rotate(tau/5);
        circle(c,0,4.6,4.3,i%2?'#ff84c7':'#c09aff');
      }
      circle(c,0,0,3,'#fff0a0');c.restore();
    }
    art(c,'M -24 -4 Q -23 20 -11 22 L 11 22 Q 23 20 24 -4 Z',
      gradient(c,-21,0,23,-4,'#ffcf95','#f28b55','#98374f'),'#ffd38f',1.3);
    capsule(c,-26,-7,52,7,3,'#ffc97d');
    line(c,-16,15,16,15,'#ad4551',2);
  }
  function journey(c,{w,h,portrait},t) {
    const p=t/4.2;
    const s=min(w/545,h/570,1.52);
    const y=h*(portrait?.211:.208)+sin(t*2.8-.6)*s*11;
    const travel=.54*p+.46*fade(0,1,p);
    const x=mix(-92*s,w+254*s,travel);
    c.translate(x,y);c.scale(s,s);
    c.globalAlpha=fade(0,.32,t)*(1-fade(3.85,4.2,t));
    c.lineJoin=c.lineCap='round';
    c.save();c.globalCompositeOperation='lighter';
    c.globalAlpha*=.45;glow(c,0,0,142,'#2b79ed');
    glow(c,-174,12,64,'#ff90b2');
    for(let i=0;i<70;i++){
      const lag=i/70;
      const py=sin(25*lag+t*3)*14+cos(i*9)*(11+18*lag);
      const px=-80-300*lag;
      circle(c,px,py,1.6*(1-lag),i%3?'#edffff':'#ffbaff');
    }
    c.restore();
    c.save();c.translate(-178,14+11*cos(t*4));flowers(c,t);c.restore();
    c.rotate(.07*sin(5.6*t-1.3));whale(c,t);
  }

  window.drawVignette=(ctx,key,s,t)=>{
    if(key==='seed' && t>0 && t<13)seedScene(ctx,s,t);
    else if(key==='clanker' && t>0 && t<8.5)armScene(ctx,s,t);
    else if(key==='42' && t>0 && t<4.2)journey(ctx,s,t);
  };
})();
