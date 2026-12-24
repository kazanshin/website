// One early finisher takes the long way back to the question mark.
(() => {
  'use strict';
  const project = document.getElementById('research-interests');
  const summary = project.querySelector('summary');
  const globe = summary.querySelector('.globe');
  const question = summary.querySelector('.question');
  const quiet = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)');
  let timer, frame, canvas;

  function stop() {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    canvas?.remove();
    canvas = null;
  }

  const ease = x => x*x*(3-2*x);
  const mix = (from, to, t) => from + (to-from)*t;
  const unit = n => Math.min(1, Math.max(0, n));

  function trip() {
    const text = question.lastChild;
    if (!project.open || quiet.matches || !text?.data?.endsWith('?')) return;

    // Keep the original text, wrapping and accessible name intact. Locate
    // the final glyph in its actual line, including on narrow phones.
    const range = document.createRange();
    range.setStart(text, text.length-1);
    range.setEnd(text, text.length);
    const mark = range.getBoundingClientRect();
    const globeBox = globe.getBoundingClientRect();
    const style = getComputedStyle(question);
    const em = parseFloat(style.fontSize);
    canvas = document.createElement('canvas');
    canvas.className = 'early-trip';
    canvas.setAttribute('aria-hidden', 'true');
    summary.append(canvas);
    const box = canvas.getBoundingClientRect();
    const c = canvas.getContext('2d');
    if (!box.width || !c) return stop();
    const dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(box.width*dpr);
    canvas.height = Math.round(box.height*dpr);
    c.scale(canvas.width/box.width, canvas.height/box.height);
    c.font = style.fontWeight+' '+style.fontSize+' '+style.fontFamily;
    const ascent = c.measureText('?').fontBoundingBoxAscent || mark.height*.76;
    const x = mark.left-box.left + mark.width*.4;
    const y = mark.top-box.top + ascent - em*.057;
    const ground = box.height-12;
    const size = globe.offsetWidth;
    const gx = globeBox.left-box.left+globeBox.width/2-size*.045;
    const gy = globeBox.top-box.top+globeBox.height/2-size*.08;
    const paper = style.getPropertyValue('--paper');
    const blue = style.getPropertyValue('--blue');
    const gold = style.getPropertyValue('--gold');
    const theme = document.documentElement.dataset.theme;
    const radius = Math.min(6, em*.35);

    // Two inclined laps. On the far side the dot disappears behind the globe.
    function orbit(u) {
      const a = .45 + Math.PI*4*u;
      const dx = size*.55*Math.cos(a), dy = size*.30*Math.sin(a);
      const depth = Math.sin(a);
      const visible = depth<0 ? unit((Math.hypot(dx,dy)/size-.305)/.065) : 1;
      return [gx+dx*.95+dy*.31, gy-dx*.31+dy*.95, visible, 1+depth*.12];
    }
    const [entryX, entryY] = orbit(0);
    function route(t) {
      if (t>=1.46 && t<=3.94) return orbit((t-1.46)/2.48);
      const outbound = t<1.46;
      const p = unit(outbound ? t/1.46 : (5.08-t)/1.14);
      const u = ease(unit((p-.23)/.77));
      const lift = ease(unit(p/.22));
      const px = mix(x,entryX,u) + Math.sin(p*29)*(1-lift)*1.6;
      // The open lane below the text keeps the trip out of the way of readers.
      const py = mix(mix(y,ground,lift),entryY,ease(unit((u-.82)/.18)));
      return [px,py-Math.abs(Math.sin(u*Math.PI*3))*4,1,lift];
    }
    function disc(px,py,r,color) {
      c.fillStyle=color;
      c.beginPath();c.arc(px,py,r,0,Math.PI*2);c.fill();
    }
    const start = performance.now();
    function draw(now) {
      const t = (now-start)/1000;
      if (t>=5.08 || theme!==document.documentElement.dataset.theme) return stop();
      c.clearRect(0,0,box.width,box.height);
      // Only the period is masked, leaving the printed hook exactly where it was.
      c.fillStyle=paper;
      c.fillRect(x-em*.16,y-em*.104,em*.32,em*.235);
      const [px,py,visible,z] = route(t);
      const r = mix(em*.063,radius,z);
      if (t>.4 && t<4.83) {
        for(let i=1;i<=5;i++){
          const [tx,ty,alpha]=route(t-i*.026);
          c.globalAlpha=alpha*z*(6-i)*.13;
          disc(tx,ty,(6-i)*.32,i%2 ? gold : blue);
        }
      }
      c.globalAlpha = visible;
      if (z>.4) disc(px,py,r+1.15,gold);
      disc(px,py,r,z>.3 ? blue : style.color);
      if (z>.67) {
        const look = Math.sign(route(t+.017)[0]-px)*.13;
        for (const eye of [-.34,.34]) disc(px+r*(eye+look),py-r*.13,r*.17,paper);
      }
      c.globalAlpha=1;
      frame=requestAnimationFrame(draw);
    }
    frame=requestAnimationFrame(draw);
  }

  project.addEventListener('toggle', () => {
    stop();
    if (project.open && !quiet.matches) timer = setTimeout(trip, 500);
  });
  quiet.addEventListener('change', stop);
  window.addEventListener('resize', stop);
  window.addEventListener('pagehide', stop);
})();
