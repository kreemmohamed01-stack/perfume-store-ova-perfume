// The footer wordmark fills with liquid, like crz.studio: the level rises with a wavy surface,
// and the pointer (or a finger) pushes ripples through it.
const VERT = `attribute vec2 p; varying vec2 vUv; void main(){ vUv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;
const FRAG = `
precision highp float;
uniform vec2 uRes; uniform float uTime, uFill, uPush, uRing; uniform vec2 uPointer; uniform sampler2D uMask;
varying vec2 vUv;
float ripple(vec2 px){
  vec2 d = (px - uPointer) / uRes.y; float r = length(d);
  return exp(-r * r * 22.) * uPush + sin(r * 34. - uRing * 10.) * exp(-r * 4.5) * uPush * .6;
}
float swell(vec2 q, float t){ return sin(q.x * 3.1 + t * .9) * .5 + sin(q.y * 4.3 - t * 1.3) * .35 + sin((q.x + q.y) * 6.7 + t * 1.7) * .15; }
void main(){
  vec2 px = vUv * uRes, q = (vUv - .5) * vec2(uRes.x / uRes.y, 1.) * 2.2;
  float e = 2.;
  float rx = ripple(px + vec2(e, 0.)) - ripple(px - vec2(e, 0.));
  float ry = ripple(px + vec2(0., e)) - ripple(px - vec2(0., e));
  float h = swell(q, uTime);
  float nx = swell(q + vec2(.004, 0.), uTime) - h, ny = swell(q + vec2(0., .004), uTime) - h;
  vec2 slope = vec2(nx, ny) / .004 * .05 + vec2(rx, ry) * 1.6;
  vec3 n = normalize(vec3(-slope, 1.));
  vec2 bend = n.xy * .012 + vec2(rx, ry) * .02;
  float mask = texture2D(uMask, vec2(vUv.x, 1. - vUv.y) + bend).a;
  float wave = sin(vUv.x * 26. + uTime * 5.) * .035 + sin(vUv.x * 9. - uTime * 3.) * .025;
  float level = uFill * 1.25 - .1 + wave * (1. - smoothstep(.85, 1., uFill));
  float poured = 1. - smoothstep(level - .015, level + .015, vUv.y);
  // liquid colour: deep burgundy below, lit wine at the surface, a beige glint where it catches the light
  vec3 deep = vec3(.21, .04, .1), lit = vec3(.55, .07, .2), cream = vec3(.96, .92, .88);
  vec3 col = mix(deep, lit, smoothstep(0., 1., vUv.y + n.y * .3));
  float spec = pow(max(dot(n, normalize(vec3(.4, .6, 1.))), 0.), 40.);
  col += cream * spec * .9 + cream * smoothstep(.02, 0., abs(vUv.y - level)) * .35 * poured;
  float glass = mask * (1. - poured) * .16;
  float a = mask * poured;
  gl_FragColor = vec4(col * a + cream * glass, a + glass);
}`;

export function mountLiquid(canvas, maskSrc) {
  const gl = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: true });
  if (!gl) return null;
  const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const u = (n) => gl.getUniformLocation(prog, n);
  const U = { res: u("uRes"), time: u("uTime"), fill: u("uFill"), push: u("uPush"), ring: u("uRing"), pointer: u("uPointer") };

  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  const img = new Image();
  img.onload = () => {
    // centre the mark on a canvas the size of the drawing area, so it is never stretched
    const c = document.createElement("canvas");
    c.width = canvas.width || 1200; c.height = canvas.height || 400;
    const g = c.getContext("2d"), s = Math.min(c.width * .96 / img.width, c.height * .92 / img.height);
    g.drawImage(img, (c.width - img.width * s) / 2, (c.height - img.height * s) / 2, img.width * s, img.height * s);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
  };
  const size = () => {
    const r = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio);
    canvas.width = Math.round(r.width * d); canvas.height = Math.round(r.height * d);
    gl.viewport(0, 0, canvas.width, canvas.height);
    if (img.complete && img.naturalWidth) img.onload(); else img.src = maskSrc;
  };
  size();
  new ResizeObserver(size).observe(canvas);

  const state = { fill: 0, target: 0, push: 0, ring: 0, x: -999, y: -999 };
  const aim = (e) => {
    const r = canvas.getBoundingClientRect(), d = canvas.width / r.width;
    state.x = (e.clientX - r.left) * d; state.y = (r.bottom - e.clientY) * d;
    state.push = Math.min(1, state.push + .35);
  };
  canvas.addEventListener("pointermove", aim);
  canvas.addEventListener("pointerdown", (e) => { aim(e); state.push = 1; state.ring = 0; });

  let on = false, raf = 0;
  const t0 = performance.now();
  const frame = () => {
    raf = requestAnimationFrame(frame);
    state.fill += (state.target - state.fill) * .022;
    state.push *= .95; state.ring += .016;
    gl.uniform2f(U.res, canvas.width, canvas.height);
    gl.uniform1f(U.time, (performance.now() - t0) / 1000);
    gl.uniform1f(U.fill, state.fill);
    gl.uniform1f(U.push, state.push);
    gl.uniform1f(U.ring, state.ring);
    gl.uniform2f(U.pointer, state.x, state.y);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !on) { on = true; state.target = 1; frame(); }
    else if (!e.isIntersecting && on) { on = false; cancelAnimationFrame(raf); }
  }).observe(canvas);
  return state;
}
