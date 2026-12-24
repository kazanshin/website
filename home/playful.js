// Little scenes that share the homepage's clock and CSS-pixel coordinate system.
(() => {
  'use strict';
  const tau = Math.PI*2;
  const unit = n => Math.max(0, Math.min(1, n));
  const smooth = n => unit(n)**2*(3-2*unit(n));
  const frac = n => n - Math.floor(n);
  const rand = n => frac(Math.sin(n*49.37+2.4)*8923.057);
  const dot = (c,x,y,r,fill) => {
    c.beginPath(); c.arc(x,y,r,0,tau); c.fillStyle=fill; c.fill();
  };
  const gradient = (g,stops) => {
    for(const [offset,color] of stops) g.addColorStop(offset,color);
    return g;
  };

  // A damped free surface lags the ball's acceleration, independently of spin.
  const slosh = new WeakMap();
  function glass(c,b,t) {
    const r=b.radius, seed=b.phase;
    const age=t-.5*rand(seed);
    if(age<=0)return;
    let p=slosh.get(b);
    if(!p || p.time>t) {
      p={vx:b.vx,time:t,tilt:0,speed:0};
      slosh.set(b,p);
    }
    const dt=Math.min(.055,t-p.time);
    p.speed+=Math.max(-4,Math.min(4,(b.vx-p.vx)*.013));
    p.speed-=dt*(88*p.tilt+4.1*p.speed);
    p.tilt=Math.min(.6,Math.max(-.6,p.tilt+dt*p.speed));
    p.vx=b.vx; p.time=t;
    const filled=smooth(age/(2.5+.55*rand(seed+1)));
    const head=(.27+.08*rand(seed+2))*smooth(age/2.5)*(1-.3*smooth((t-5)/5));
    const y=1.08-filled*1.62;
    const u=t*3.9+seed;
    const wave=.022+.11*(1-filled)+.045*Math.abs(p.speed)/4;
    const surface=x=>y-.092*x*x+wave*(Math.sin(x*4.6+u)+.44*Math.cos(x*8.2-1.6*u));
    c.save();
    c.translate(b.x,b.y);
    c.scale(r*.927,r*.927);
    c.rotate(p.tilt+.042*Math.sin(u*.65));
    c.beginPath(); c.arc(0,0,1,0,tau); c.clip();
    c.save();
    c.beginPath();c.moveTo(-1,1);
    for(let i=0;i<=28;i++){
      const x=i/14-1;
      c.lineTo(x,surface(x)-.04);
    }
    c.lineTo(1,1); c.closePath(); c.clip();
    const ale=gradient(c.createRadialGradient(.27,.57,0,.03,.09,1.12),[
      [0,'#ffd948eb'],[.28,'#ffa30af9'],[.57,'#d45b00f7'],[.79,'#7a2400dc'],
      [.92,'#ffc139f8'],[1,'#ffe9b6c5']]);
    c.fillStyle=ale; c.fillRect(-1,-1,2,2);
    c.fillStyle=gradient(c.createLinearGradient(0,y,0,1),[
      [0,'#421309c8'],[.05,'#ff93024a'],[.32,'#d8490000'],[1,'#fff17a66']]);
    c.fillRect(-1,-1,2,2);
    if(r>10) {
      // Fine trails from several nucleation sites in each glass.
      const count=Math.min(90,Math.ceil(r*1.3));
      for(let j=0;j<count;j++) {
        const x0=rand(j%9+seed)*1.52-.76;
        const a=frac(rand(j+21)+t*(.25+.33*rand(j+3)));
        const yy=.96-1.62*a,xx=x0+(.08*Math.sin(j+a*9)+.04*Math.sin(u+j))*a;
        if(yy<y-.1 || xx*xx+yy*yy>.92)continue;
        const sz=(.004+.019*rand(j+15))*(.64+a);
        dot(c,xx,yy,sz,'#fff2ada3');
        if(sz*r>1){
          dot(c,xx,yy+.002,sz*.70,'#9d4600a6');
          dot(c,xx-sz*.33,yy-sz*.55,sz*.36,'#fffde2');
        }
      }
    }
    c.restore();

    // Foam head, with an irregular meniscus and clusters of finer bubbles.
    const foam=gradient(c.createLinearGradient(0,y-head,0,y+.04),[
      [0,'#fffef3'],[.45,'#fff2ce'],[.87,'#f5c976'],[1,'#bd6e17']]);
    c.fillStyle=foam;
    c.beginPath();
    for(let i=0;i<=40;i++) {
      const x=i/20-1;
      c.lineTo(x,surface(x)-head*(1+.055*Math.cos(i*1.7+u)));
    }
    for(let i=40;i>=0;i--) {
      const x=i/20-1;
      c.lineTo(x,surface(x)+head*.036*Math.sin(i*.9+u));
    }
    c.fill();
    if(r>10)for(let i=0;i<Math.min(96,1.4*r);i++){
      const x=rand(i+13)*2-1, a=frac(t*.2+rand(i+15));
      dot(c,x,surface(x)-head*a,head*(.019+rand(i+34)*.07),i%3?'#ffffff8c':'#aa60153a');
    }
    c.rotate(-p.tilt);
    c.fillStyle=gradient(c.createLinearGradient(-1,0,1,.18),[
      [0,'#fff8da0a'],[.10,'#fffce845'],[.15,'#ffffff00'],[.8,'#ffffff00'],[1,'#fff8ec55']]);
    c.fillRect(-1.2,-1.2,2.4,2.4);
    c.strokeStyle='#fffceedd';c.lineWidth=.04;c.lineCap='round';
    c.beginPath();c.arc(0,0,.86,3.68,4.12);c.stroke();
    c.strokeStyle='#fffff8ac';c.lineWidth=.019;
    c.beginPath();c.arc(0,0,.77,3.78,4.02);c.stroke();
    c.beginPath();c.arc(0,0,.9,.52,1.32);c.stroke();
    c.restore();
  }

  // The pages are illustrated once at print resolution. Their falling and
  // settling motion is evaluated from the scene clock, so pause is exact.
  const papers=[];
  function sheet(style) {
    if(papers[style])return papers[style];
    const image=document.createElement('canvas');
    image.width=464;image.height=592;
    const c=image.getContext('2d');
    c.scale(2,2); c.translate(16,16);
    c.lineJoin='round';c.lineCap='round';
    const stroke=(path,color,width=1)=>{
      c.strokeStyle=color;c.lineWidth=width;c.stroke(new Path2D(path));
    };
    const red='#d23944', pen='#244783';
    const outline=new Path2D('M1 0 Q95 3 176 0 L200 23 Q198 144 201 261 Q112 257 0 263 Q3 114 1 0Z');
    const paper=gradient(c.createLinearGradient(-25,8,220,250),[
      [0,'#fff8e5'],[.47,'#fffdf9'],[.56,style%2?'#fdf5e0':'#f2efe5'],[1,'#fffbed']]);
    c.shadowColor='#06062283';c.shadowBlur=17;c.shadowOffsetY=8;
    c.fillStyle=paper;c.fill(outline);c.shadowColor='transparent';
    c.save();c.clip(outline);
    c.fillStyle='#669ddd70';
    for(let i=0;i<16;i++)c.fillRect(0,48+i*14,200,1);
    c.fillStyle='#e5949b8a'; c.fillRect(25,0,1.3,263);
    for(const y of [40,130,222]) {
      dot(c,11,y,4,'#aaa79c');dot(c,11,y+.9,3,'#d8d3be');
    }
    // Hand-drawn titles and several alternative notebook sketches.
    c.save(); c.translate(34,17);c.transform(1,0,-.17,1,0,0);
    const homework='M3 1 L2 20 M16 0 L15 19 M1 10 Q6 11 18 9 M27 10 C17 10 19 23 26 19 C31 17 30 7 26 11 Q28 14 33 11 M33 9 L33 20 Q39 0 40 19 Q47 1 46 16 Q46 20 52 17 M51 15 Q61 13 56 10 Q50 9 51 17 Q54 24 63 14 M63 10 Q62 30 70 12 Q72 29 77 10 M87 10 C78 7 76 24 85 19 C90 16 88 8 85 11 Q88 14 93 11 M93 9 L93 20 Q95 8 101 10 M104 1 L104 20 M112 9 L104 15 M107 13 Q112 20 116 18';
    const why='M5 1 Q7 35 14 6 Q17 34 24 1 M29 1 L28 20 Q32 5 35 11 Q34 23 39 18 M39 10 Q40 23 47 11 Q48 27 41 26 Q34 25 46 20 L51 16 M53 5 C55 -5 72 1 60 9 Q56 11 57 14 M57 19 L57 20';
    stroke(style===0||style===3?homework:why,pen,2.45);
    c.restore();
    c.save(); c.translate(33,53);
    // Each phrase has a distinct rhythm of ascenders, joins and descenders.
    for(let j=0;j<12;j++){
      if(j===4||j===9)continue;
      const end=j===3||j===8?84+rand(j+style)*50:150;
      c.save();c.translate(0,j*14);
      c.beginPath();
      let x=0;
      while(x<end-18){
        c.moveTo(x,6);
        const len=Math.min(3+Math.floor(rand(x+style)*7),Math.floor((end-x)/4));
        for(let k=0;k<len;k++){
          const r=rand(x+style*120+j*33);
          c.bezierCurveTo(x+2,4,x+5,1-r*7,x+2,5+r*1.9);
          c.quadraticCurveTo(x+3,8+(r>.76?4:0),x+4,6);
          x+=4;
        }
        x+=5;
      }
      c.strokeStyle='#314e88c2';c.lineWidth=1.15;c.stroke();c.restore();
    }
    c.restore();
    c.fillStyle=style===0?'#fff9e6':'#fdf9ef';c.fillRect(31,184,158,62);
    const doodles=[
      'M59 204 L107 191 L83 228 L77 214 Z M77 214 L107 191 L71 211 M77 214 L73 222 L81 219 M57 215 L45 220 M63 222 L56 226',
      'M87 194 L91 207 L105 207 L94 215 L99 229 L87 220 L76 229 L80 216 L68 207 L82 207Z M59 205L53 201 M110 199L115 192 M115 221L121 224',
      'M41 226L66 208 L77 214 L96 187 L124 224 L141 213 L175 233 L43 231 M90 197L98 203 L101 195 M61 212 L67 216 L70 212',
      'M74 206 C67 188 103 182 107 204 Q108 211 97 219 L96 226 L85 226 Q83 215 74 206 M87 232L95 232 M83 204L89 209L96 201 M61 203L54 202 M113 196L121 190 M116 212L124 215'
    ];
    stroke(doodles[style%4],pen,2);
    if(style===0){
      stroke('M125 213 C136 187 147 238 163 206',red,5.8);
      stroke('M119 214 C121 181 177 185 177 212 C177 242 118 244 118 214 Q118 186 154 190',red,2.35);
    } else {
      stroke(style%2?'M142 80 L152 89 L173 60':'M126 123 Q129 121 165 121',red,3.3);
    }
    c.restore();
    c.fillStyle='#dbd4c2';c.fill(new Path2D('M176 0 L200 23 Q189 21 174 25 Z'));
    c.fillStyle='#f7ecd0';c.fill(new Path2D('M176 0 L200 23 L176 21 Z'));
    if(style%3===0)stroke('M18 27 L18 -3 C18 -10 7 -10 7 -2 L7 23 C7 30 14 30 14 23 L14 2','#b27539',2.8);
    return papers[style]=image;
  }

  function assignment(c,s,t) {
    const {w,h,portrait,centerY,homeSize}=s;
    const width=Math.min(w*(portrait?.35:.162),h*.263,275);
    const cols=portrait?4:Math.ceil(Math.min(w*.76,homeSize*6.6)/(.78*width));
    const n=cols*2;
    for(let j=0;j<=n;j++) {
      const hero=j===n;
      const q=t-.31-j*4.85/n;
      if(q<=0)continue;
      const slide=smooth((t-8.45-j*.73/n)/1.6);
      if(slide===1)continue;
      const u=unit(q/1.65), v=Math.max(0,q-1.65);
      const side=hero?0:((j%cols)/(cols-1)-.5);
      const jitter=hero?0:rand(j+3)-.5;
      const d=width*(hero?1.38:.9+.18*rand(j));
      const x=w/2+side*(cols-1)*width*.78+jitter*width*.3;
      const y=centerY+d*(hero?-.06:(j>=cols?.205:-.205)+jitter*.3);
      const sway=(1-u)*Math.sin(6.9*u+.7*j)*.84*d;
      const offset=-(y+d)*(1-u**1.32)-d*Math.exp(-9*v)*Math.abs(Math.sin(v*11))*.125;
      const angle=hero?-.092:.79*jitter+.13*Math.sin(j);
      c.save();
      c.translate(x+sway+(w*1.3-x)*slide, y+offset-(h*.83+d)*slide*slide);
      c.rotate(angle+(1-u)*Math.sin(9*u+j)*.94+slide*1.74);
      c.transform(1,.18*Math.sin(8*u+j)*(1-u),0,1-.37*Math.sin(u*7.8+j)**2*(1-u),0,0);
      c.drawImage(sheet(hero?0:1+j%5),-.58*d,-.73*d,1.16*d,1.48*d);
      c.restore();
    }
  }

  // A small, self-contained side scroller. The display canvas is enlarged with
  // nearest-neighbor sampling, including the hand-pixelled type and sprites.
  const pixels={
    A:'0e11111f111111',B:'1e11111e11111e',C:'0f10101010100f',D:'1e11111111111e',
    E:'1f10101e10101f',F:'1f10101e101010',G:'0f10101711110f',H:'1111111f111111',
    I:'1f04040404041f',J:'0702020212120c',K:'11121418141211',L:'1010101010101f',
    M:'111b1515111111',N:'11191915131311',O:'0e11111111110e',P:'1e11111e101010',
    Q:'0e11111115120d',R:'1e11111e141211',S:'0f10100e01011e',T:'1f040404040404',
    U:'1111111111110e',V:'11111111110a04',W:'11111115151b11',X:'11110a040a1111',
    Y:'11110a04040404',Z:'1f01020408101f'
  };
  function label(c,text,x,y,k,ink) {
    const left=Math.round(x-(text.length*6-1)*k*.5);
    for(let j=0;j<text.length;j++) {
      const glyph=pixels[text[j]];
      if(!glyph)continue;
      for(let row=0;row<7;row++){
        const bits=parseInt(glyph.slice(row*2,row*2+2),16);
        c.fillStyle=Array.isArray(ink)?ink[row]:ink;
        for(let i=0;i<5;i++)if(bits&(16>>i))
          c.fillRect(left+(j*6+i)*k,y+row*k,k,k);
      }
    }
  }
  const rect=(c,x,y,w,h,color)=>{
    c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
  };
  function disk(c,x,y,r,col) {
    for(let j=-r;j<=r;j++){
      const a=Math.round(Math.sqrt(r*r-j*j));rect(c,x-a,y+j,a*2+1,1,col);
    }
  }
  function star(c,x,y,lit=true) {
    const lines=[1,1,2,5,4,3,3,4,2];
    for(let j=0;j<lines.length;j++) {
      const r=lines[j];
      rect(c,x-r+1,y+j-4,r*2-1,1,lit?j<4?'#fff59c':'#ffb743':'#57567b');
    }
    rect(c,x-1,y+3,3,2,'#2c234e');
    if(lit)rect(c,x-1,y-1,2,2,'#ffffef');
  }
  function roof(c,x,y,w,ht){
    for(let j=0;j<ht;j++){
      const d=(ht-j)*2;
      rect(c,x+d,y+j,w-2*d,1,j%3?'#432655':'#6d3965');
    }
    rect(c,x,y+ht-1,w,1,'#ff9077');rect(c,x,y+ht,w,2,'#3c2048');
  }
  function school(c,x,ground) {
    c.save();c.translate(x,ground);
    // Brickwork and library windows.
    rect(c,-40,-36,81,36,'#662850');
    for(let j=0;j<7;j++) {
      rect(c,-39,-34+j*5,79,1,'#8b3855');
      for(let i=0;i<8;i++)rect(c,-38+i*10+(j%2)*3,j*5-33,6,2,'#74305a');
    }
    roof(c,-44,-43,89,7);
    rect(c,-40,-19,81,2,'#522450');
    rect(c,-40,-4,81,4,'#432145');
    for(const m of [-1,1])for(const k of [17,26,35]) {
      for(const y of [-32,-16]){
        const x=m*k;
        rect(c,x-3,y-1,7,11,'#3c1e44');
        rect(c,x-2,y,5,9,'#ffe995');
        rect(c,x-2,y+4,5,5,'#ff9970');
        rect(c,x,y,1,9,'#8f4652');rect(c,x-2,y+3,5,1,'#8f4652');
        rect(c,x-3,y+9,7,1,'#eda17c');
      }
    }
    // Entrance, clock tower and flag.
    rect(c,-8,-52,17,25,'#ad5156');rect(c,-10,-53,21,2,'#ffd79b');
    roof(c,-11,-59,23,6);
    rect(c,0,-70,1,12,'#ffc493');
    rect(c,1,-70,8,4,'#ec4858');rect(c,6,-69,5,3,'#d93e59');
    disk(c,0,-44,6,'#54274d');disk(c,0,-44,5,'#fff2b1');
    rect(c,0,-47,1,4,'#653350');rect(c,1,-44,3,1,'#653350');
    rect(c,-12,-29,25,29,'#ad5156');
    roof(c,-16,-37,33,8);rect(c,-12,-26,25,2,'#ffbb85');
    for(const i of [-12,10]){
      rect(c,i,-24,3,23,'#ffbd90');rect(c,i,-24,1,23,'#ffeab2');
    }
    disk(c,0,-15,6,'#52264b');
    rect(c,-6,-15,13,15,'#52264b');
    rect(c,-5,-14,11,14,'#f49765');
    rect(c,-4,-13,9,9,'#ffdd8e');
    rect(c,0,-15,1,15,'#52264b');
    rect(c,-14,-2,29,2,'#ed9679');
    c.restore();
  }
  function backdrop(W,H,ground) {
    const bg=document.createElement('canvas');bg.width=W;bg.height=H;
    const c=bg.getContext('2d');
    const dusk=gradient(c.createLinearGradient(0,0,0,ground),[
      [0,'#0c1235'],[.29,'#26205c'],[.54,'#633588'],[.78,'#f9788a'],[1,'#ffbd77']]);
    c.fillStyle=dusk;c.fillRect(0,0,W,ground);
    const moonX=Math.round(W*.77), moonY=Math.round(.181*ground);
    const r=Math.min(13,Math.round(H*.044));
    disk(c,moonX,moonY,r+5,'#ffffff0b');disk(c,moonX,moonY,r+2,'#ffffff1a');
    for(let y=-r;y<=r;y++){
      const right=Math.round(Math.sqrt(r*r-y*y));
      for(let x=-right;x<=right;x++){
        if((x-r*.42)**2+(y+r*.26)**2>r*r*.77)rect(c,moonX+x,moonY+y,1,1,'#fff1b6');
      }
    }
    // Far-away river valley and layers of city lights.
    for(let j=0;j<2;j++)for(let x=0;x<W;x++){
      const ht=ground*(.24-.07*j+.03*Math.sin(x*.04+j*3)+.04*Math.sin(x*.083+j)+.01*rand(x));
      rect(c,x,ground-Math.round(ht),1,Math.ceil(ht),j?'#6a3b83':'#b95786');
    }
    for(let layer=0;layer<2;layer++){
      let x=-7;
      for(let i=0;x<W;i++){
        const n=layer*77+i;
        const w=5+Math.floor(rand(n)*13), h=Math.round(ground*(.05+.14*rand(n+27)-.044*layer));
        const tone=layer?'#312458':'#4f326f';
        rect(c,x,ground-h,w,h,tone);
        rect(c,x+1,ground-h-2,Math.floor(w*.6),2,tone);
        if(i%5===0) {
          rect(c,x+3,ground-h-9,1,8,tone);rect(c,x+3,ground-h-10,1,1,'#ff9672');
        }
        for(let v=4;v<h-3;v+=5)for(let u=2;u<w-1;u+=4) {
          const q=rand(n+v*2+u*3);
          if(q<.55)rect(c,x+u,ground-h+v,2,2,q<.22?'#ffb678':'#a375ae');
        }
        x+=w+Math.floor(rand(n+81)*3);
      }
    }
    const x=Math.round(W*.755);
    school(c,x,ground);
    // Clumps of dusky trees either side of the school.
    for(let i=0;i<W;i+=13){
      if(Math.abs(x-i)<46)continue;
      const y=ground-Math.floor(15+rand(i)*13);
      rect(c,i-1,y,3,ground-y,'#211c41');
      for(const [dx,dy,r] of [[-5,0,6],[1,-5,8],[7,0,5]]){
        disk(c,i+dx,y+dy-1,r,'#5b417e');disk(c,i+dx,y+dy,r,'#332454');
        disk(c,i+dx,y+dy+2,r-2,'#221c43');
      }
    }
    rect(c,0,ground,W,H-ground,'#191831');
    for(let i=0;i<4;i++)rect(c,0,ground+i,W,1,['#95ffce','#45bb9e','#287079','#41375f'][i]);
    for(let i=4;i<9;i++)rect(c,0,ground+i,W,1,i%2?'#54365c':'#6e436a');
    return bg;
  }

  function runner(c,x,feet,t,jumping) {
    const stride=jumping?3:Math.round(Math.sin(t*16)*3);
    const head=feet-20+(jumping?0:Math.round(Math.abs(stride)*.36));
    rect(c,x-4,feet-7,7,3,'#222550');
    for(let leg=0;leg<5;leg++){
      rect(c,x-4-stride*leg/4,feet-5+leg,3,1,'#162345');
      rect(c,x+stride*leg/4,feet-5+leg,3,1,'#233259');
    }
    rect(c,x-4-stride,feet-2,5,2,'#ff8760');
    rect(c,x+stride,feet-2,5,2,'#fff2be');
    rect(c,x-4,head+8,8,7,'#55dfcd');rect(c,x+2,head+9,2,6,'#2f8cab');
    rect(c,x-7,head+8,5,7,'#d75153');rect(c,x-7,head+8,4,3,'#ffa251');
    rect(c,x-1-stride,head+10,3,4,'#ffdd99');
    rect(c,x-4,head+2,9,7,'#54243e');rect(c,x-2,head+4,7,5,'#ffc587');
    rect(c,x+3,head+5,1,2,'#301f42');rect(c,x-3,head+5,2,2,'#f29167');
    rect(c,x-4,head,8,3,'#f43e58');rect(c,x-5,head+2,12,2,'#ff7555');
    rect(c,x-2,head,4,1,'#ffbb73');
  }
  const game={canvas:null,last:-1};
  function start(t) {
    if(t<game.last || game.last<0) {
      game.jump=-2;game.taken=Array(6).fill(null);
    }
    game.last=t;
  }
  window.playfulTap=(_s,t)=>{
    start(t);
    if(t-game.jump>.77)game.jump=t;
  };
  function arcade(ctx,s,t) {
    start(t);
    const k=Math.max(1,Math.floor(Math.min(s.w/147,s.h/155)));
    const W=Math.round(s.w/k), H=Math.round(s.h/k);
    const g=Math.round(H*.793), x=Math.round(W*.31);
    const mid=Math.round(W/2);
    if(!game.canvas||W!==game.canvas.width||H!==game.canvas.height){
      game.canvas=document.createElement('canvas');game.canvas.width=W;game.canvas.height=H;
      game.bg=backdrop(W,H,g);
    }
    const c=game.canvas.getContext('2d');
    c.drawImage(game.bg,0,0);
    for(let i=0;i<W*H/870;i++) {
      const sx=rand(i*3)*W, sy=rand(i*3+7)*g*.61;
      rect(c,sx,sy,1,1,Math.sin(t*4+i)>.35?'#fffed8':'#938dcc');
      if(i%16===0){rect(c,sx-1,sy,3,1,'#e9d4ee');rect(c,sx,sy-1,1,3,'#fdf6da');}
    }
    for(let i=0;i<9;i++){
      const l=12+Math.round(19*rand(i));
      const sx=frac(rand(i+41)-t*.011)*(W+50)-35;
      const sy=g*(.49+.19*rand(i+18));
      rect(c,sx,sy,l,2,'#fc92aa70');rect(c,sx+7,sy-2,Math.floor(l*.4),2,'#ffa19957');
      rect(c,sx-7,sy+3,l+11,1,'#ffb79382');
    }
    const small=W<256&&H>196;
    const rows=small?['JAYSON','PHILLIPS']:['JAYSON PHILLIPS'];
    const z=small?Math.min(4,Math.floor(W/51)):Math.max(1,Math.floor(Math.min(W/93,H/60)));
    const top=Math.round(H*(small?.185:.236));
    for(let i=0;i<rows.length;i++){
      const yy=top+i*10*z;
      label(c,rows[i],mid,yy+z+1,z,'#18153f');
      label(c,rows[i],mid,yy+z,z,'#ad406a');
      label(c,rows[i],mid,yy,z,['#fffef1','#fffce0','#fff4b9','#ffec9c','#ffdc77','#ffc362','#ffae59']);
    }
    const by=top+rows.length*10*z+2;
    label(c,'GETTING BY',mid,by+1,1,'#161830');
    label(c,'GETTING BY',mid,by,1,'#a2ffeb');
    rect(c,mid-47,by+3,10,1,'#eca5b8');rect(c,mid+36,by+3,10,1,'#eca5b8');
    const speed=Math.max(72,W*.44);
    for(let j=-1;j<W/12+1;j++){
      const gx=j*12-(speed*t)%12;
      rect(c,gx,g+5,1,2,'#392e56');rect(c,gx+5,g+7,1,2,'#392e56');
      rect(c,gx+6,g-2,1,2,'#65a778');rect(c,gx+5,g-1,1,1,'#35db97');
      if(j%3===0)rect(c,gx+6,g-3,2,2,'#ffee8c');
    }
    const rise=unit((t-game.jump)/.81);
    const height=Math.round(4*rise*(1-rise)*28);
    rect(c,x-7,g-1,14,2,'#19163989');
    runner(c,x,g-height,t,!!height);
    for(let j=0;j<6;j++){
      const dx=(2.38+1.94*j-t)*speed;
      const sy=g-35+Math.round(Math.sin(5*t+j)*1.5);
      if(game.taken[j]===null && Math.abs(dx)<10 && height>=16)game.taken[j]=t;
      const hit=game.taken[j];
      if(hit===null)star(c,x+dx,sy);
      else if(t-hit<.48){
        const a=(t-hit)/.48;
        for(let i=0;i<10;i++)rect(c,x+Math.cos(i*tau/10)*a*14,sy+Math.sin(i*tau/10)*a*14,1,1,'#ffeda6');
      }
      star(c,mid-30+j*12,g+16,hit!==null);
    }
    const all=game.taken.every(a=>a!==null);
    const hint=matchMedia('(pointer: coarse)').matches?'TAP TO JUMP':'SPACE TO JUMP';
    label(c,all?'YOU GOT THEM ALL':hint,mid,g+24,1,all?'#ffdf96':'#b4f2e2');
    ctx.globalAlpha*=smooth(t/.44)*smooth((14-t)/.9);
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(game.canvas,0,0,s.w,s.h);
  }

  window.drawPlayful=(ctx,key,s,t)=>{
    if(key==='beer'){
      ctx.globalAlpha*=smooth(t/.35)*smooth((12-t)/1.3);
      for(const b of s.orbs)glass(ctx,b,t);
    } else if(key==='gettingby')arcade(ctx,s,t);
    else if(key==='homework')assignment(ctx,s,t);
  };
})();
