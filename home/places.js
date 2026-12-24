// Temporary constellations. Coordinates are measured from the top of a
// 220-unit landscape so the spire and the writing keep their proportions.
(() => {
  'use strict';
  const tau = 2 * Math.PI;
  const unit = x => Math.max(0, Math.min(1, x));
  const smooth = x => unit(x) ** 2 * (3 - 2 * unit(x));
  const noise = n => { const a = Math.sin(n * 7.447 + 1.2) * 157.91; return a - Math.floor(a); };
  const mix = (x, y, k) => x + (y - x) * k;
  function line(c, points, color, width = 1) {
    c.beginPath();
    for (const [x,y] of points) c.lineTo(x,y);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  }
  function fill(c, pts, color) {
    c.beginPath();
    for (const [x,y] of pts) c.lineTo(x,y);
    c.fillStyle = color;
    c.fill();
  }
  function fade(c, y, end, a, b) {
    const gradient = c.createLinearGradient(0,y,0,end);
    gradient.addColorStop(0,a);
    gradient.addColorStop(1,b);
    return gradient;
  }
  function glow(c,x,y,r,color) {
    const g = c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);
    g.addColorStop(1,color.slice(0,7) + '00');
    c.fillStyle = g;
    c.fillRect(x-r,y-r,2*r,2*r);
  }
  function star(c,x,y,r,color) {
    glow(c,x,y,r*6,color+'95');
    if (r>1.35) {
      fill(c,[[x-4*r,y],[x,y-r*.56],[x+4*r,y],[x,y+r*.56]],color+'db');
      fill(c,[[x,y-5*r],[x+r*.47,y],[x,y+5*r],[x-r*.47,y]],color+'db');
    }
    c.fillStyle='#fffde9';
    c.beginPath();
    c.arc(x,y,r,0,tau);
    c.fill();
  }
  // Draw to a moving star, leaving a thin trace behind it.
  function trace(c,pts,k,color,width=1) {
    if (k<=0) return;
    const n=pts.length-1, u=unit(k)*n, j=Math.min(n-1,Math.floor(u));
    const end=pts[j].map((v,i)=>mix(v,pts[j+1][i],u-j));
    const trail=pts.slice(0,j+1).concat([end]);
    line(c,trail,color+'25',width*4);
    line(c,trail,color+'df',width);
    if (k<1) star(c,...end,1.95,color);
  }
  function hangul(c,t) {
    const circle=Array.from({length:33},(_,i)=>[67-23*Math.sin(i*tau/32),56-20*Math.cos(i*tau/32)]);
    // 서 and 울, drawn stroke by stroke without relying on a Korean font.
    const strokes=[
      [[-88,55],[-88,68],[-90,87],[-94,103],[-102,119],[-112,132],[-126,144]],
      [[-93,100],[-83,116],[-69,132],[-56,141]],
      [[-62,94],[-28,94]], [[-28,36],[-28,176]],
      circle, [[4,91],[128,91]], [[66,91],[66,113]],
      [[22,127],[109,127],[109,152]], [[109,152],[23,152],[23,178],[113,178]]
    ];
    for (let i=0;i<strokes.length;i++) {
      const points=strokes[i];
      const k=smooth((t-.16*i)/(i===4?.57:.37));
      if (!k) continue;
      trace(c,points,k,i<4?'#8bdfff':'#92ede1',2.15);
      for (let j=0;j<=k*(points.length-1);j++) {
        if (i===4 ? j%4 || j===32 : (i<2 && j%2 && j<points.length-1)) continue;
        const r=(j===0 ? 2.4 : 1.58)+.35*Math.sin(t*3+i+j);
        star(c,...points[j],r,'#8ad8ff');
      }
    }
  }

  // A chain of ridges, with fixed roughness so individual crags never flicker.
  const summits=[[-423,193],[-330,104],[-276,160],[-212,63],[-150,118],[-80,19],
    [-19,104],[17,83],[59,121],[117,46],[165,129],[233,75],[292,143],[327,124],[420,194]];
  const ridge=[summits[0]];
  for (let i=1;i<summits.length;i++) {
    const [x,y]=summits[i-1], [x2,y2]=summits[i];
    for(let j=1;j<=28;j++) {
      const u=j/28;
      const height=(Math.sin(u*16+i)*6+Math.cos(u*33+i)*3+noise(j+i*17)*8-4)*Math.sin(Math.PI*u);
      ridge.push([mix(x,x2,u),mix(y,y2,u)+height]);
    }
  }
  function flags(c,t) {
    const hues=['#5389ff','#fff7d3','#f44950','#48d9a1','#ffcf47'];
    const cord=u=>[-272+472*u,133+36*u+(126+Math.sin(t*2)*3)*u*(1-u)];
    c.save();
    c.globalAlpha*=smooth((t-4.25)/1.4);
    const cordPath=Array.from({length:33},(_,i)=>cord(i/32));
    for (const [x,y] of [cord(0),cord(1)]) {
      line(c,[[x-1,y-9],[x+3,213]],'#c9d0ecad',1.5);
      star(c,x-1,y-10,1.4,'#ffeab5');
    }
    line(c,cordPath,'#ffe5b39f',1.3);
    for(let i=0;i<25;i++) {
      const [x,y]=cord((i+.12)/25),[x2,y2]=cord((i+.93)/25);
      const a=t*5-i*.85;
      const dx=5+4*Math.cos(a),dy=16+3*Math.sin(a*.6);
      const tip=[x2+dx,y2+dy+Math.cos(a)*3];
      fill(c,[[x,y],[x2,y2],tip,[x+dx,y+dy]],hues[i%5]+'db');
      fill(c,[[x,y],tip,[x+dx,y+dy]],'#201b4455');
      line(c,[[x,y],[x2,y2],tip],'#fffbd28f',.8);
      line(c,[[x+dx*.45+3,y+7],[x2+dx*.45-3,y2+7]],'#fff5d35e',1.3);
    }
    c.restore();
  }
  function nepal(c,t,aspect) {
    const sunrise=smooth((t-2.0)/4.8);
    const sun=156-sunrise*94;
    c.save();
    c.scale(aspect,1);
    for(let i=0;i<summits.length;i++) {
      const [x,y]=summits[i];
      const drop=smooth((t-.07*Math.abs(i-6))/1.5);
      const a=x+(1-drop)*(noise(i)-.5)*160, b=y-(1-drop)*(180+noise(38+i)*280);
      star(c,a,b,i%2 ? 2.1 : 1,'#95c7ff');
    }
    c.save();
    c.globalAlpha*=sunrise;
    glow(c,42,sun,222,'#ff625175');
    glow(c,42,sun,112,'#ffae5ec9');
    glow(c,42,sun,53,'#ffe59cf2');
    for(let i=0;i<22;i++) {
      const a=i*tau/22 + t*.015;
      const r=57+noise(i)*102;
      fill(c,[[31,sun],[42+r*Math.cos(a),sun+r*Math.sin(a)],[54,sun]],'#fff1960d');
    }
    c.beginPath();
    c.ellipse(42,sun,20/aspect,20,0,0,tau);
    c.fillStyle='#fff5c6';
    c.fill();
    c.restore();

    c.save();
    c.globalAlpha*=smooth((t-1.4)/1.8);
    fill(c,ridge.concat([[420,224],[-423,224]]),fade(c,108,224,'#0e2045','#0d1d3e00'));
    // Each flank is split into snow fields that fan out from the ridgeline.
    for (let i=0;i<summits.length-1;i++) {
      const side=i%2 ? -1 : 1;
      const peak=summits[i+(i%2?0:1)];
      const sunward=(peak[0]<42 ? 1 : -1)===-side;
      const light=smooth((t-3.1-Math.abs(peak[0]-42)*.009)/1.6);
      const y0=peak[1];
      const cold=fade(c,y0,209,sunward?'#8db4fb':'#395e9f','#45527900');
      const gold=fade(c,y0,189,sunward?'#fff1a8':'#f98769','#f5687100');
      const edge=ridge.slice(i*28,i*28+29);
      if (i%2) edge.reverse();
      const toes=edge.map(([x,y],j)=>{
        const drift=j/28;
        const v=noise(68*i+j);
        return [x+side*drift*29+v*14-6,Math.min(221,y+(16+v*65)*Math.sqrt(drift+.02))];
      });
      const face=edge.concat(toes.slice().reverse());
      fill(c,face,cold);
      c.save();
      c.globalAlpha*=light;
      fill(c,face,gold);
      if(sunward) line(c,edge,'#fff8ca',1.7);
      c.restore();
      for(let j=1;j<29;j+=2) {
        fill(c,[edge[j-1],toes[j],edge[j+1]],j%4===1?'#16235370':'#d8eaff47');
        line(c,[edge[j],toes[j]],'#18254e6c',1.15);
      }
    }
    c.restore();
    trace(c,ridge.slice(0,169).reverse(),(t-1.1)/2,'#b4dcff',1.3);
    trace(c,ridge.slice(168),(t-1.1)/2,'#b4dcff',1.3);
    for(let i=1;i<summits.length-1;i+=2) {
      const [x,y]=summits[i];
      if(t>2) star(c,x,y,2+.5*Math.sin(i*8+t*3),'#ffe6a4');
    }
    flags(c,t);
    c.restore();
  }

  const maple=[[-1,7],[-7,8],[-6,6],[-11,1],[-9,0],[-10,-4],[-6,-3],[-5,-5],[-3,-2],[-4,-9],[-2,-8],[0,-12],[2,-8],[4,-9],[3,-2],[6,-5],[6,-3],[10,-4],[9,0],[11,1],[6,6],[7,8],[1,7]];
  window.drawMaple=(c,x,y,width,angle=0,roll=1,amber=false)=>{
    c.save();
    c.translate(x,y);
    c.rotate(angle);
    c.scale(width/22*roll,width/22);
    fill(c,maple,fade(c,-10,9,amber?'#fff4b8':'#ffc353',amber?'#ff7d1f':'#c11933'));
    line(c,[[-1,12],[0,4],[0,-9]],'#ffdf89',1);
    if(width>=12) {
      for(const sign of [-1,1]) line(c,[[0,5],[5*sign,0],[8*sign,-2]],'#ffecb480',.8);
    }
    c.restore();
  };
  function leaves(c,t,w,h) {
    for (let i=0;i<24;i++) {
      const u=(t-.2-i*.25)/(3.75+noise(i+7)*2.2);
      if(u<=0 || u>=1) continue;
      const angle=t*1.8+i*44;
      const x=w*(.04+.92*noise(i*17)) + Math.sin(angle)*Math.min(52,w*.06);
      const y=h*(u*1.12-.08)+Math.sin(angle*2.4)*7;
      const size=(.012+noise(i*53)*.023)*Math.min(820,w*1.7,h);
      c.save();
      c.globalAlpha*=.87*smooth(5*(1-u));
      window.drawMaple(c,x,y,size,.8*Math.sin(angle*1.4)+angle*.66,.26+.74*Math.abs(Math.cos(angle*1.28)),i%3===0);
      c.restore();
    }
  }
  function yard(c,t,side,span) {
    c.save();
    c.scale(side,1);
    c.globalAlpha*=smooth((t-2.2)/1.6);
    const end=Math.min(span,388);
    const far=Math.min(end,295);
    const roof=[[72,205],[72,161],[82,142],[97,142],[97,132],[103,132],[103,142],[far-14,142],[far,161],[far,205]];
    fill(c,roof,fade(c,140,211,'#86335090','#55284011'));
    trace(c,roof,(t-2)/2,'#fcaa99',.85);
    line(c,[[72,162],[far,162]],'#ffc983',1.2);
    const count=Math.floor((far-85)/17);
    for(let n=0;n<count;n++) {
      const x=82+n*17;
      if (x<far-16 && n>0) {
        line(c,[[x-5,158],[x-5,151],[x,147],[x+5,151],[x+5,158]],'#ffd29d9d',1);
      }
      for(let j=0;j<3;j++) {
        const y=155+14*j;
        const v=noise(31*n+j+side);
        if (!j && (n===0||x>=far-16)) continue;
        const lit=t>3.1+v*2 && v<.76;
        c.fillStyle=lit?'#ffc273ce':'#9551785c';
        c.fillRect(x-2.5,y-4,5,j?9:6);
        if(lit) glow(c,x,y,12,'#ff944f46');
      }
    }
    // Two irregular fans of light, branches first, then the red and gold canopy.
    function bough(x,y,length,a,depth,seed) {
      const X=x+Math.cos(a)*length, Y=y+Math.sin(a)*length;
      line(c,[[x,y],[X,Y]],depth>=3?'#ffd59dcb':'#ff926ecb',.5+.38*depth);
      if (depth) {
        for(const sign of [-1,1]) {
          bough(X,Y,length*(.58+.34*noise(seed)),a+sign*(.21+.59*noise(seed+sign)),depth-1,seed*3+sign);
        }
      } else {
        const hue=noise(seed)>.4?'#ff9352':'#ff4162';
        glow(c,X,Y,16,hue+'4c');
        star(c,X,Y,.7+noise(seed*4),hue);
        for (let i=0;i<7;i++) {
          const px=X+noise(seed*i+7)*24-12,py=Y+noise(seed+i)*23-11;
          c.fillStyle=i%2 ? hue+'ce' : '#ffcd85ad';
          c.fillRect(px,py,1+noise(seed*i)*2,1.5);
        }
      }
    }
    bough(97,210,42,-1.49,4,8+side);
    if (end>243) bough(far-45,210,49,-1.66,4,17+side);
    line(c,[[40,211],[end,211]],'#fed69d90');
    line(c,[[102,217],[end*.81,217]],'#fed59270');
    for(let i=0;i<3;i++){
      const x=mix(120,end-38,i*.46);
      star(c,x,211,1+noise(i*7), '#ffd49c');
    }
    c.restore();
  }
  function harvard(c,t,span) {
    const gold='#ffda9d';
    const ivory='#fff1cc';
    const rose='#ff8b86';
    const draw=(points,start,duration,color=ivory,width=1.25)=>trace(c,points,(t-start)/duration,color,width);
    for (const side of [-1,1]) yard(c,t,side,span);
    glow(c,0,138,127,'#e8214a50');
    glow(c,0,182,94,'#ffc86447');
    // The white lantern and spire above the portico.
    star(c,0,5,2.6+.45*Math.sin(t*3),gold);
    draw([[0,5],[0,20],[-9,68],[9,68],[0,20]],.05,1);
    draw([[-11,69],[11,69],[11,90],[16,95],[-16,95],[-11,90],[-11,69]],.71,.88);
    draw([[-16,98],[16,98],[16,116],[-16,116],[-16,98]],1.1,.75,gold);
    for(const x of [-7,-2,2,7]) draw([[x,72],[x,90]],1,.36,ivory,.85);
    for(const x of [-11,11]) draw([[x,100],[x,114]],1.4,.4,rose,1.8);
    draw([[-12,75],[12,75]],1,.35);
    draw([[-13,89],[13,89]],1.2,.33);
    if(t>1.6) {
      glow(c,0,106,13,'#ff95449a');
      c.strokeStyle=gold;
      c.lineWidth=1;
      c.beginPath();
      c.arc(0,106,5.5,0,tau);
      c.stroke();
      line(c,[[0,102],[0,106],[3,108]],ivory);
    }
    const pediment=[[0,114],[-65,142],[65,142],[0,114]];
    c.save();
    c.globalAlpha*=smooth((t-1.75)/1.1);
    c.fillStyle=fade(c,143,205,'#781b3eab','#5e2632a8');
    c.fillRect(-58,143,116,62);
    fill(c,pediment,'#a2493780');
    line(c,[[-50,139],[0,119],[50,139]],gold,1);
    c.restore();
    draw(pediment,1.54,1.15);
    draw([[-65,146],[65,146]],2,.7,gold);
    draw([[65,151],[-65,151]],2.24,.7);
    for (const x of [-54,-18,18,54]) {
      const start=2.5+Math.abs(x)*.005;
      draw([[x-4,152],[x+4,152],[x+3,201],[x-3,201],[x-4,152]],start,.69);
      draw([[x-5,203],[x+5,203]],start+.4,.4,gold,2.5);
    }
    for(const x of [-36,0,36]) {
      c.save();
      c.globalAlpha*=smooth((t-3)/.95);
      glow(c,x,188,21,'#ff7a4378');
      c.beginPath();
      c.arc(x,176,8,Math.PI,tau);
      c.lineTo(x+8,202);c.lineTo(x-8,202);c.closePath();
      c.fillStyle=x?'#ffa95c8f':'#10254f';
      c.fill();
      c.strokeStyle=gold;c.lineWidth=1;c.stroke();
      line(c,[[x,169],[x,202]],gold,.9);
      line(c,[[x-8,177],[x+8,177]],gold,.85);
      c.restore();
    }
    for(let n=0;n<4;n++) draw([[-63-5*n,205+4*n],[63+5*n,205+4*n]],3+n*.15,.52,gold);
    for(const [x,y] of [[-10,69],[10,69],[0,114],[-65,142],[65,142],[-73,213],[73,213]]) {
      if(t>y/62) star(c,x,y,1.5+.36*Math.sin(t*3+x+y),gold);
    }
  }
  window.drawPlace=(c,key,{w,h},t)=>{
    const korean=key==='서울';
    const duration=korean?3.4:12;
    if(t<=0||t>=duration) return;
    const height=Math.min(h*.235,w*.435,308);
    const scale=height/220;
    const span=Math.min(.425*w/scale,408);
    c.save();
    c.lineJoin=c.lineCap='round';
    c.globalCompositeOperation='source-over';
    c.globalAlpha*=smooth(t/.28)*smooth((duration-t)/(korean?.56:1.4));
    c.save();
    c.translate(w/2,h*.784-height/2);
    c.scale(scale,scale);
    if (korean) hangul(c,t);
    if (key==='nepal') nepal(c,t,span/421);
    if (key==='harvard') harvard(c,t,span);
    c.restore();
    if (key==='harvard') leaves(c,t,w,h);
    c.restore();
  };
})();
