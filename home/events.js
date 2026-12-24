// All positions are in CSS pixels. The scene owns the clock and compositing order.
(() => {
  'use strict';
  const unit = n => Math.min(1, Math.max(0, n));
  const ease = t => unit(t) ** 2 * (3 - 2 * unit(t));
  const fract = n => n - Math.floor(n);

  function glow(ctx, x, y, radius, color) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, color + 'bb');
    g.addColorStop(.22, color + '49');
    g.addColorStop(1, color + '00');
    ctx.fillStyle = g;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  function star(ctx, x, y, r, color) {
    glow(ctx, x, y, 6 * r, color);
    ctx.fillStyle = '#f0fcff';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 2 * Math.PI);
    ctx.fill();
    if (r < 1.7) return;
    ctx.fillStyle = color + 'b0';
    ctx.beginPath();
    ctx.moveTo(x - 4 * r, y);
    ctx.lineTo(x, y - .6 * r);
    ctx.lineTo(x + 4 * r, y);
    ctx.lineTo(x, y + .6 * r);
    ctx.moveTo(x, y - 5 * r);
    ctx.lineTo(x + .5 * r, y);
    ctx.lineTo(x, y + 5 * r);
    ctx.lineTo(x - .5 * r, y);
    ctx.fill();
  }

  window.meteorTrack = (w, h, age, seed) => {
    const t = unit(age / 1.6);
    const flip = seed < .5 ? 1 : -1;
    const x = (.1 + fract(seed * 7.3) * .22) * w;
    const y = (.025 + fract(seed * 31) * .08) * h;
    const dx = (.48 + fract(seed * 19.2) * .19) * w;
    const dy = (.14 + fract(seed * 53.3) * .11) * h;
    const distance = Math.hypot(dx, dy);
    const p = t * (1.12 - .12 * t);
    return {x,y,dx,dy,flip,distance,t,path:p*distance,
      headX:flip < 0 ? w-x-dx*p : x+dx*p,headY:y+dy*p};
  };

  window.drawMeteor = (ctx, w, h, age, seed) => {
    if (age <= 0 || age >= 1.6) return;
    const {x,y,dx,dy,flip,distance,t,path}=window.meteorTrack(w,h,age,seed);
    const tail = Math.min(.48 * distance, 420);
    const k = Math.max(.7, Math.min(1.4, w / 1250));
    const alpha = ctx.globalAlpha * ease(t / .14) * ease((1 - t) / .29);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.translate(flip < 0 ? w - x : x, y);
    ctx.rotate(Math.atan2(dy, flip * dx));
    ctx.translate(path, 0);
    ctx.globalAlpha = alpha;
    const length = Math.min(path, tail);
    const plume = ctx.createLinearGradient(-length, 0, 0, 0);
    plume.addColorStop(0, '#977bff00');
    plume.addColorStop(.55, '#8fbbff68');
    plume.addColorStop(.93, '#9effefeb');
    plume.addColorStop(1, '#fffde9');
    ctx.fillStyle = plume;
    // A razor-thin hot center, surrounded by a wider, dimmer ion trail.
    for (const width of [7, 3, .85]) {
      ctx.globalAlpha = alpha * (width === 7 ? .05 : width === 3 ? .17 : 1);
      ctx.beginPath();
      ctx.moveTo(-length, 0);
      ctx.lineTo(-3 * k, -width * k);
      ctx.lineTo(0, 0);
      ctx.lineTo(-3 * k, width * k);
      ctx.fill();
    }
    // Each grain has a fixed release point and fans out as the head passes.
    for (let i = 1; i <= 88; i++) {
      const u = fract(i * .618034 + seed);
      const lag = (path - distance * u) / tail;
      if (lag <= 0 || lag >= 1) continue;
      const v = fract(i * i * .754878 + seed);
      const size = (.6 + 1.4 * v) * k;
      ctx.globalAlpha = alpha * (1 - lag) ** 2 * (.5 + .4 * Math.sin(i + age * 14));
      ctx.fillStyle = i % 3 ? '#bcdcff' : '#ffe4b7';
      ctx.fillRect(-lag * tail * (.63 + .22 * v), (fract(i * .43837) - .5) * (3 + lag * 25) * k, size, size * .72);
    }
    ctx.globalAlpha = alpha;
    glow(ctx, -2, 0, 26 * k, '#63a6ff');
    star(ctx, 0, 0, (2.35 + .2 * Math.sin(age * 18)) * k, '#c4faff');
    ctx.restore();
  };

  // Each path has a start time, duration, and vertices with optional star size.
  // The spire draws down to Namsan, then branches into the city on both sides.
  const seoul = [
    [0, .65, [[0, 6, 2.5], [0, 20], [0, 32, .95], [0, 47], [0, 53, 1.3]]],
    [.48, .3, [[-3, 53], [-1, 31], [1, 31], [3, 53]]],
    [.62, .55, [[0, 51], [-8, 55, 1], [-12, 60], [-12, 71, 1.35], [-6, 75], [6, 75], [12, 71, 1.4], [12, 60], [8, 55, 1], [0, 51]]],
    [.78, .33, [[-12, 60, 1.2], [0, 62], [12, 60, 1.2]]],
    [.92, .33, [[-12, 66], [0, 68, .9], [12, 66]]],
    [1.04, .6, [[-4, 75], [-5, 113], [-10, 124, 1.6]]],
    [1.04, .6, [[4, 75], [5, 113], [10, 124, 1.55]]],
    [1.35, .42, [[-6, 110], [6, 110]]],
    [1.55, 1.52, [[0, 123], [-16, 124, 1], [-35, 133], [-51, 135, 1.7], [-84, 151], [-125, 157, 1.1], [-155, 171], [-199, 176, 1], [-237, 183]]],
    [1.55, 1.52, [[0, 123], [22, 126], [39, 134, 1.45], [60, 135], [85, 147, 1], [128, 156], [162, 173, 1.8], [193, 178], [230, 183]]],
    [1.82, 1.8, [[-66, 143], [-96, 137, 1.1], [-138, 140], [-181, 123, 1.45], [-236, 133], [-284, 109, 1.6], [-326, 131], [-361, 127], [-390, 139, 1]]],
    [1.82, 1.8, [[78, 144], [111, 136, 1.1], [138, 126], [173, 134], [211, 124, 1.4], [235, 128], [280, 109, 1], [305, 120], [342, 112, 1.6], [391, 137, .9]]],
    [2.28, 1.32, [[-181, 174], [-181, 154], [-204, 154, 1.15], [-204, 162], [-220, 162], [-220, 121, 1.45], [-241, 121], [-241, 176], [-258, 176], [-258, 149], [-280, 149, 1.15], [-280, 167], [-301, 167], [-301, 141], [-320, 141, 1.3], [-320, 179], [-375, 179, .9]]],
    [2.23, 1.44, [[142, 164], [142, 146], [163, 146, 1.2], [163, 158], [187, 158], [187, 175], [209, 175], [209, 139], [229, 139, 1.1], [229, 161], [244, 161], [247, 128], [253, 96], [263, 88, 2], [270, 123], [273, 174], [288, 174], [288, 151], [309, 151, 1.25], [309, 175], [361, 175, 1]]],
    [3.28, .65, [[-298, 186, .9], [-163, 186], [-93, 186, 1.1]]],
    [3.48, .68, [[68, 182], [174, 182, 1.05], [320, 182]]],
    [3.7, .73, [[-70, 191], [-8, 191, 1.25], [89, 191]]]
  ];

  window.drawSeoul = (ctx, w, h, age) => {
    if (age <= 0 || age >= 8) return;
    const height = Math.min(.213 * h, .365 * w, 280);
    const scale = height / 196;
    const span = Math.min(.38 * w, 2.13 * height);
    // Preserve the tower's proportions. Compress only the outer hills on phones.
    const mapX = x => Math.abs(x) <= 40 ? x * scale :
      Math.sign(x) * (40 * scale + (Math.abs(x) - 40) * (span - 40 * scale) / 351);
    const k = Math.max(.6, Math.min(1.25, Math.sqrt(scale)));
    const alpha = ctx.globalAlpha * ease(age / .38);
    ctx.save();
    ctx.beginPath();
    ctx.rect(.1 * w, .655 * h, .8 * w, .24 * h);
    ctx.clip();
    ctx.translate(w * .5, h * .779 - height / 2);
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = ctx.lineJoin = 'round';
    for (const [start, duration, points] of seoul) {
      if (age < start) continue;
      const level = alpha * ease((8 - age - .16 * start) / 1.25);
      if (!level) continue;
      const progress = unit((age - start) / duration) * (points.length - 1);
      const hills = start === 1.82;
      const color = start < 1.8 ? '#85e9ff' : hills ? '#949cff' : '#9fc6ff';
      ctx.beginPath();
      let x = mapX(points[0][0]), y = points[0][1] * scale;
      ctx.moveTo(x, y);
      for (let i = 1; i <= Math.ceil(progress); i++) {
        const fraction = Math.min(1, progress - i + 1);
        x += (mapX(points[i][0]) - x) * fraction;
        y += (points[i][1] * scale - y) * fraction;
        ctx.lineTo(x, y);
      }
      ctx.strokeStyle = color;
      ctx.globalAlpha = level * (hills ? .32 : start > 3 ? .4 : .78);
      ctx.lineWidth = k;
      ctx.stroke();
      ctx.globalAlpha *= .115;
      ctx.lineWidth = 4.5 * k;
      ctx.stroke();
      if (progress < points.length - 1) {
        ctx.globalAlpha = level;
        star(ctx, x, y, 1.35 * k, color);
      }
      for (let i = 0; i <= progress; i++) {
        const [px, py, size] = points[i];
        if (!size) continue;
        const twinkle = .83 + .17 * Math.sin(px * .77 + py + age * (2.2 + size));
        ctx.globalAlpha = level * twinkle;
        star(ctx, mapX(px), py * scale, size * k, py === 6 ? '#ffe1ad' : color);
      }
    }
    ctx.restore();
  };
})();
