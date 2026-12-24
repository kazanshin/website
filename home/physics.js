// Narrow phase for circles and rotating rectangular letter bounds.
// The caller has already integrated one 1/120 s step in CSS pixels.
(() => {
  'use strict';
  const dt = 1 / 120;
  const cache = new WeakMap();
  const active = [];
  const wall = { x: 0, y: 0, vx: 0, vy: 0, spin: 0, im: 0, ii: 0, hit: 0 };
  let bounce;

  // Unit normal points from A to B. Both contact velocities include spin.
  function contact(a, b, nx, ny, depth, x, y) {
    const ax = x - a.x, ay = y - a.y;
    const bx = x - b.x, by = y - b.y;
    const an = ax * ny - ay * nx, bn = bx * ny - by * nx;
    const mass = a.im + b.im;
    const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny + a.spin * an - b.spin * bn;
    if (closing > 0) {
      a.hit = Math.max(a.hit, closing);
      b.hit = Math.max(b.hit, closing);
      // Suppress little repeated bounces as a body comes to rest.
      const e = bounce * Math.min(1, Math.max(0, (closing - 12) / 30));
      const j = (1 + e) * closing / (mass + an * an * a.ii + bn * bn * b.ii);
      a.vx -= nx * j * a.im;
      a.vy -= ny * j * a.im;
      a.spin -= an * j * a.ii;
      b.vx += nx * j * b.im;
      b.vy += ny * j * b.im;
      b.spin += bn * j * b.ii;

      // Coulomb friction along (-ny, nx) turns a glancing hit into a tumble.
      const at = ax * nx + ay * ny, bt = bx * nx + by * ny;
      const slip = (a.vy - b.vy) * nx - (a.vx - b.vx) * ny + a.spin * at - b.spin * bt;
      const friction = slip / (mass + at * at * a.ii + bt * bt * b.ii);
      const f = Math.max(-0.16 * j, Math.min(0.16 * j, friction));
      a.vx += ny * f * a.im;
      a.vy -= nx * f * a.im;
      a.spin -= at * f * a.ii;
      b.vx -= ny * f * b.im;
      b.vy += nx * f * b.im;
      b.spin += bt * f * b.ii;
    }
    // Resolve overlap separately so a dragged object cannot inject energy
    // merely by being placed on top of another.
    const shift = depth / mass;
    a.x -= nx * shift * a.im;
    a.y -= ny * shift * a.im;
    b.x += nx * shift * b.im;
    b.y += ny * shift * b.im;
  }

  function circles(a, b, dx, dy) {
    const r = a.r + b.r;
    const d2 = dx * dx + dy * dy;
    if (d2 >= r * r) return false;
    const d = Math.sqrt(d2);
    const nx = d ? dx / d : 1, ny = d ? dy / d : 0;
    contact(a, b, nx, ny, r - d, a.x + nx * a.r, a.y + ny * a.r);
    return true;
  }

  function boxCircle(a, b) {
    // Work in the letter's frame and find the closest point on its outline.
    const dx = b.x - a.x, dy = b.y - a.y;
    const u = dx * a.c + dy * a.s, v = dy * a.c - dx * a.s;
    const du = u - Math.max(-a.w, Math.min(a.w, u));
    const dv = v - Math.max(-a.h, Math.min(a.h, v));
    const d2 = du * du + dv * dv;
    if (d2 >= b.r * b.r) return false;
    let d, nx, ny;
    if (d2 > 0) {
      d = Math.sqrt(d2);
      nx = (du * a.c - dv * a.s) / d;
      ny = (dv * a.c + du * a.s) / d;
    } else if (a.w - Math.abs(u) < a.h - Math.abs(v)) {
      d = Math.abs(u) - a.w;
      nx = u < 0 ? -a.c : a.c;
      ny = u < 0 ? -a.s : a.s;
    } else {
      d = Math.abs(v) - a.h;
      nx = v < 0 ? a.s : -a.s;
      ny = v < 0 ? -a.c : a.c;
    }
    contact(a, b, nx, ny, b.r - d, b.x - nx * d, b.y - ny * d);
    return true;
  }

  // Clip the incident edge of B against A's contact face. Using the midpoint
  // of the overlap avoids choosing an arbitrary corner on square-on hits.
  function face(a, b, nx, ny, plane, extent, depth) {
    const u = b.c * nx + b.s * ny, v = b.c * ny - b.s * nx;
    const horizontal = Math.abs(u) >= Math.abs(v);
    const side = horizontal ? b.h : b.w;
    const offset = horizontal ? Math.sign(u) * b.w : Math.sign(v) * b.h;
    const ux = horizontal ? b.c : -b.s, uy = horizontal ? b.s : b.c;
    const x = b.x - ux * offset, y = b.y - uy * offset;
    const dx = x - a.x, dy = y - a.y;
    const tangent = dy * nx - dx * ny;
    const slope = ux * nx + uy * ny; // magnitude >= sqrt(1/2)
    const center = -tangent / slope;
    const span = extent / Math.abs(slope);
    let lo = Math.max(-side, center - span), hi = Math.min(side, center + span);
    const tilt = ux * ny - uy * nx;
    const gap = plane - (dx * nx + dy * ny);
    if (tilt > 1e-7) hi = Math.min(hi, gap / tilt);
    if (tilt < -1e-7) lo = Math.max(lo, gap / tilt);
    const mid = (lo + hi) / 2;
    contact(a, b, nx, ny, depth, x - uy * mid, y + ux * mid);
  }

  function boxes(a, b) {
    // The shallowest of the four separating axes determines the reference face.
    let ref, other, nx, ny, plane, extent, best = Infinity;
    for (let i = 0; i < 4; i++) {
      const p = i < 2 ? a : b, q = i < 2 ? b : a;
      const x = i % 2 ? -p.s : p.c, y = i % 2 ? p.c : p.s;
      const limit = i % 2 ? p.h : p.w;
      const center = (q.x - p.x) * x + (q.y - p.y) * y;
      const radius = q.w * Math.abs(x * q.c + y * q.s) + q.h * Math.abs(y * q.c - x * q.s);
      const depth = limit + radius - Math.abs(center);
      if (depth <= 0) return false;
      if (depth < best) {
        best = depth;
        ref = p;
        other = q;
        nx = center < 0 ? -x : x;
        ny = center < 0 ? -y : y;
        plane = limit;
        extent = i % 2 ? p.w : p.h;
      }
    }
    face(ref, other, nx, ny, plane, extent, best);
    return true;
  }

  function boundary(b, nx, ny, plane, depth) {
    if (b.orb) contact(wall, b, nx, ny, depth, b.x - b.r * nx, b.y - b.r * ny);
    else face(wall, b, nx, ny, plane, Infinity, depth);
  }

  function bounds(b, width, height) {
    if (!b.im) return;
    if (2 * b.ex >= width) { b.x = width / 2; b.vx = 0; }
    else if (b.x < b.ex) boundary(b, 1, 0, 0, b.ex - b.x);
    else if (b.x > width - b.ex) boundary(b, -1, 0, -width, b.ex + b.x - width);
    if (2 * b.ey >= height) { b.y = height / 2; b.vy = 0; }
    else if (b.y < b.ey) boundary(b, 0, 1, 0, b.ey - b.y);
    else if (b.y > height - b.ey) boundary(b, 0, -1, -height, b.ey + b.y - height);
  }

  window.solveBodies = (bodies, width, height, restitution = 0.84) => {
    bounce = Math.max(0, Math.min(1, restitution));
    active.length = 0;
    let steps = 1;
    for (const body of bodies) {
      body.hit = 0;
      const orb = body.shape === 'orb';
      if (body.ghost || !(orb ? body.radius > 0 : body.halfW > 0 && body.halfH > 0)) {
        cache.delete(body);
        continue;
      }
      let b = cache.get(body);
      if (!b) {
        b = {
          x: body.x - body.vx * dt, y: body.y - body.vy * dt,
          angle: (body.angle || 0) - (body.spin || 0) * dt
        };
        cache.set(body, b);
      }
      b.body = body;
      b.hit = 0;
      b.orb = orb;
      b.w = body.halfW;
      b.h = body.halfH;
      b.r = body.radius;
      b.im = body.fixed ? 0 : 1 / (body.mass || 1);
      b.ii = b.orb ? 2 * b.im / (b.r * b.r) : 3 * b.im / (b.w * b.w + b.h * b.h);
      b.vx = b.vx0 = body.vx;
      b.vy = b.vy0 = body.vy;
      b.spin = b.spin0 = body.spin || 0;
      b.dx = body.x - b.x;
      b.dy = body.y - b.y;
      b.da = (body.angle || 0) - b.angle;
      if (Math.abs(b.da) > Math.PI) {
        b.da = Math.atan2(Math.sin(b.da), Math.cos(b.da));
        b.angle = body.angle - b.da;
      }
      const sweep = Math.sqrt(b.dx * b.dx + b.dy * b.dy) + (b.orb ? 0 : Math.abs(b.da) * (b.w + b.h));
      const thickness = b.orb ? b.r : Math.min(b.w, b.h);
      steps = Math.min(16, Math.max(steps, Math.ceil(sweep / Math.max(1, thickness))));
      active.push(b);
    }

    // Replay large displacements in small steps, carrying any new impulses
    // through the remainder of the frame. Slow scenes need only one pass.
    for (let step = 0; step < steps; step++) {
      for (const b of active) {
        b.x += (b.dx + (b.vx - b.vx0) * dt) / steps;
        b.y += (b.dy + (b.vy - b.vy0) * dt) / steps;
        b.angle += (b.da + (b.spin - b.spin0) * dt) / steps;
        if (b.orb) {
          b.ex = b.ey = b.r;
        } else {
          b.c = Math.cos(b.angle);
          b.s = Math.sin(b.angle);
          b.ex = Math.abs(b.c) * b.w + Math.abs(b.s) * b.h;
          b.ey = Math.abs(b.s) * b.w + Math.abs(b.c) * b.h;
        }
        bounds(b, width, height);
      }
      for (let pass = 0; pass < 3; pass++) {
        let collided = false;
        for (let i = 0; i < active.length; i++) {
          const a = active[i];
          for (let j = i + 1; j < active.length; j++) {
            const b = active[j];
            const dx = b.x - a.x, dy = b.y - a.y;
            if (Math.abs(dx) >= a.ex + b.ex || Math.abs(dy) >= a.ey + b.ey) continue;
            if (!(a.im + b.im) || (a.body.group && a.body.group === b.body.group)) continue;
            const hit = a.orb
              ? (b.orb ? circles(a, b, dx, dy) : boxCircle(b, a))
              : (b.orb ? boxCircle(a, b) : boxes(a, b));
            if (hit) collided = true;
          }
        }
        if (!collided) break;
        for (const b of active) bounds(b, width, height);
      }
    }
    for (const b of active) {
      const body = b.body;
      body.hit = b.hit;
      if (body.fixed) continue;
      body.x = b.x;
      body.y = b.y;
      body.angle = b.angle;
      body.vx = b.vx;
      body.vy = b.vy;
      body.spin = b.spin;
    }
  };
})();
