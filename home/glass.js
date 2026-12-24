// A quad per sphere. The sky used as the environment map is also the
// page background, so a star bends as a moving sphere passes over it.
(() => {
  'use strict';
  const variants = [
    [[.11,.40,1.0], [.21,.94,1.0], [.57,.32,1.0]],
    [[.46,.24,.98], [.97,.46,.86], [.24,.54,1.0]],
    [[.035,.62,.76], [.38,1.,.83], [.17,.36,1.]],
    [[.93,.42,.28], [1.,.82,.42], [.82,.19,.6]],
    [[.23,.37,.85], [.75,.72,1.], [.12,.74,1.]],
    [[.86,.042,.109], [1.,.48,.38], [.95,.085,.26]]
  ];

  const vertex = `#version 300 es
    precision highp float;
    uniform vec2 viewport;
    uniform vec3 ball;
    out vec2 point;
    void main(){
      vec2 corner = vec2(gl_VertexID & 1, (gl_VertexID >> 1) & 1);
      point = (corner*2.0-1.0)*1.84;
      vec2 clip = 2.0*(ball.xy+point*ball.z)/viewport-1.0;
      gl_Position = vec4(clip.x,-clip.y,0.,1.);
    }`;

  const fragment = `#version 300 es
    precision highp float;
    in vec2 point;
    out vec4 color;
    uniform sampler2D sky;
    uniform vec2 crop, offset, viewport;
    uniform vec3 ball, base, ice, fire;
    uniform float phase, energy, focus;

    float sq(float x){return x*x;}
    float beam(float d, float width){return exp(-sq(d / width));}
    vec3 sampleSky(vec2 uv){
      return texture(sky,(uv+offset)*crop + (.5-.5*viewport*crop)).rgb;
    }
    void main(){
      float d = length(point);
      if (d>1.83) discard;
      float aa = max(.002, fwidth(d)*.68) + focus;
      float outer = max(d-1.,0.);
      vec3 glow = base*(.16 + .22*energy)*beam(outer,.36);
      glow += ice*(.083+.13*energy)*beam(outer,.095);
      if (d>1.+aa) {color=vec4(glow,0.);return;}
      vec2 p = point / max(1., d);
      float z = sqrt(max(0.,1.-dot(p,p)));
      vec3 n = vec3(p,z);
      vec2 q = p / max(.001,d);
      vec2 key = normalize(vec2(-.58 + .17*sin(phase),-.80));
      float lit = dot(q,key);
      float side = dot(q,vec2(-key.y,key.x));
      float facing = dot(n,vec3(key*.82,.572));
      float fresnel = .018 + .982*pow(1.-z,3.6);
      float edge = pow(d,3.5);
      // Achromatic center and increasingly split rays toward the edge.
      vec2 bent = p * ball.z * (.54 - 2.28*pow(1.-z,1.45));
      vec2 center = ball.xy + key*ball.z*(.17-.5*z);
      vec2 split = p * ball.z * .044*edge;
      vec3 field = vec3(sampleSky(center+bent+split).r,
                        sampleSky(center+bent).g,
                        sampleSky(center+bent-split).b);
      vec3 reflection = sampleSky(ball.xy - p*(1.55+z)*ball.z);
      float film = .5+.5*sin(phase + 4.*side - 8.*z + .8*sin(q.y*3.));
      vec3 rim = mix(ice,fire,film);
      vec3 col = field * (.78+.23*edge) + reflection*(.21+.65*fresnel);
      col += base*(.088 + .18*edge + .105*(1.-facing));
      // Colors refracted through the back wall collect opposite the key.
      float back = max(0.,-lit);
      float arc = d - (.76+.09*side+.04*sin(phase));
      col += mix(base,ice,.72)*back*back*(.36*beam(arc,.21)+.44*beam(arc-.092,.058));
      col += ice*.48*pow(back,6.)*beam(arc-.095,.017+aa);
      col += fire*.44*max(0.,side)*beam(d-.91,.085);
      col += rim*(.09*edge+.43*fresnel+.23*beam(d-.952,.018+aa));
      col += fire*(.5+.5*sin(phase+side*2.))*beam(d-.62+.15*side,.31)*.105;
      // Fine interference lines and two elongated reflections.
      col += ice*max(0.,lit)*(.37*beam(d-.87-.04*side,.033+aa)+.09*beam(d-.77,.015+aa));
      col += base*.16*pow(max(0.,facing),6.);
      float spot = length((p-key*.73)*vec2(1.,1.1));
      float sheen = max(0.,lit);
      col += vec3(.82,.91,1.)*(.35*beam(spot,.22)+.28*beam(spot,.085));
      col += vec3(.87,.94,1.)*pow(sheen,30.)*beam(d-.76,.030+aa);
      col += vec3(1.)*.72*pow(max(0.,dot(q,normalize(key+vec2(.27,-.12)))),150.)*beam(d-.83,.024+aa);
      col += mix(vec3(1.),rim,.47)*(.29+.46*abs(lit))*beam(d-.99,.009+aa);
      col += energy*(base*.16+ice*.4*edge);
      col = mix(col, base*.52+ice*.14, min(.74,focus*6.));
      float alpha = 1.0-smoothstep(1.-aa,1.+aa,d);
      color = vec4(col*alpha + (1.-alpha)*glow, alpha*.96);
    }`;

  function gpuRenderer(gl, image) {
    const program = gl.createProgram();
    for (const [kind, source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
      const shader = gl.createShader(kind);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const u = {};
    for (const name of ['viewport','ball','crop','offset','base','ice','fire','phase','focus','energy']) {
      u[name] = gl.getUniformLocation(program,name);
    }
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const sky = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,sky);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([6,12,30,255]));
    if (image.naturalWidth) {
      try { gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image); }
      catch { /* Cross-origin or local-file restrictions. Keep a dark environment. */ }
    }
    return (orbs,w,h,t,dx,dy) => {
      gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
      gl.clear(gl.COLOR_BUFFER_BIT);
      const aspect = (image.naturalWidth || 1586)/(image.naturalHeight || 992);
      const cover = 1.04*Math.max(w/aspect,h);
      gl.uniform2f(u.viewport,w,h);
      gl.uniform2f(u.offset,-dx,-dy);
      gl.uniform2f(u.crop,1/(cover*aspect),1/cover);
      for(const o of orbs) {
        const colors = variants[o.crimson?5:o.tint];
        gl.uniform3f(u.ball,o.x,o.y,o.radius);
        gl.uniform3fv(u.base,colors[0]);
        gl.uniform3fv(u.ice,colors[1]);
        gl.uniform3fv(u.fire,colors[2]);
        gl.uniform1f(u.phase,o.phase + o.angle + t*.17);
        gl.uniform1f(u.energy,o.flash);
        gl.uniform1f(u.focus,o.soft);
        gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
      }
    };
  }

  // Keep the same movement and hit targets on devices without WebGL.
  function spriteRenderer(canvas) {
    const c = canvas.getContext('2d');
    const sprites = variants.map(([base,ice,fire])=>{
      const img = document.createElement('canvas');
      img.width = img.height = 480;
      const ctx = img.getContext('2d');
      ctx.translate(240,240);
      const rgb = (v,a)=>'rgba('+v.map(x=>Math.round(x*255)).join(',')+','+a+')';
      const wash = (x,y,r,stops) => {
        const grad = ctx.createRadialGradient(x,y,0,x,y,r);
        for(const [k,color] of stops) grad.addColorStop(k,color);
        ctx.fillStyle=grad;
        ctx.fillRect(-240,-240,480,480);
      };
      wash(0,0,240,[[0,rgb(base,.05)],[.62,rgb(base,.15)],[.66,rgb(base,.35)],[1,rgb(base,0)]]);
      ctx.beginPath();ctx.arc(0,0,154,0,Math.PI*2);ctx.clip();
      wash(-7,-8,164,[[0,'#080e2888'],[.65,rgb(base,.22)],[.90,rgb(ice,.7)],[1,rgb(fire,.72)]]);
      wash(75,100,124,[[0,rgb(ice,.66)],[1,rgb(ice,0)]]);
      wash(-76,-85,78,[[0,'#fff'],[.15,'#dbedffbb'],[1,rgb(ice,0)]]);
      wash(0,0,154,[[0,'#0000'],[.95,'#0000'],[1,'#ddfaff']]);
      ctx.strokeStyle='#ffffffe0';ctx.lineWidth=6;
      ctx.beginPath();ctx.arc(0,0,119,3.84,4.21);ctx.stroke();
      return img;
    });
    return (orbs,w,h) => {
      c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
      c.clearRect(0,0,w,h);
      for (const b of orbs) {
        const r=b.radius*240/154;
        c.drawImage(sprites[b.crimson?5:b.tint],b.x-r,b.y-r,r*2,r*2);
      }
    };
  }
  window.createOrbRenderer = (canvas,image) => {
    const gl = canvas.getContext('webgl2',{alpha:true, antialias:false, depth:false, powerPreference:'low-power'});
    if(!gl) return spriteRenderer(canvas);
    let draw;
    try { draw=gpuRenderer(gl,image); }
    catch (error) {
      console.warn('Using canvas spheres.',error);
      const next=canvas.cloneNode();
      canvas.replaceWith(next);
      return spriteRenderer(next);
    }
    canvas.addEventListener('webglcontextlost',e=>e.preventDefault());
    canvas.addEventListener('webglcontextrestored',()=>{draw=gpuRenderer(gl,image);window.dispatchEvent(new Event('resize'));});
    return (...args)=>draw(...args);
  };
})();
