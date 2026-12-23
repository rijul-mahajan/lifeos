type Rgb = [number, number, number];

/** What the sky looks like at one moment. `p` runs from 0 (dawn) to 1 (night). */
interface Moment { p: number; top: Rgb; mid: Rgb; low: Rgb; sun: Rgb; x: number; y: number; night: number; horizon: number }

const rgb = (hex: string) => [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as Rgb;
const at = (p: number, colors: string, x: number, y: number, night: number, horizon: number): Moment => {
  const [top, mid, low, sun] = colors.split(" ").map(rgb);
  return { p, top, mid, low, sun, x, y, night, horizon };
};

const DAY = [
  at(0, "1a2154 7d4d8a dd6a52 ff8f4c", 0.5, 0.05, 0.25, 0.36),
  at(0.1, "2f6db4 9db7e0 ffd9b0 fff2d0", 0.56, 0.24, 0, 0.24),
  at(0.24, "4d9be0 9fd0f2 fff0d6 fffbe8", 0.68, 0.55, 0, 0.12),
  at(0.45, "3c8de0 86c3f3 e4f4fc ffffff", 0.8, 0.82, 0, 0.08),
  at(0.6, "6d93c4 f0b57a ffd58a fff0c0", 0.3, 0.42, 0, 0.13),
  at(0.65, "6d86b8 efb067 ffd080 ffeab0", 0.26, 0.34, 0, 0.15),
  at(0.71, "2c285f 86355c b04738 f58a4a", 0.14, 0.17, 0, 0.2),
  at(0.84, "15163f 47265f 85395a d06a55", 0.2, -0.2, 0.4, 0.2),
  at(1, "03050f 0a1330 1c3a5e 8df0bf", 0.5, 0.17, 1, 0.24),
];

export function skyAt(p: number): Moment {
  const i = Math.max(1, DAY.findIndex((m) => m.p >= p));
  const a = DAY[i - 1], b = DAY[i], t = (p - a.p) / (b.p - a.p);
  const n = (x: number, y: number) => x + (y - x) * t;
  const c = (x: Rgb, y: Rgb) => x.map((v, k) => n(v, y[k])) as Rgb;
  return {
    p, top: c(a.top, b.top), mid: c(a.mid, b.mid), low: c(a.low, b.low), sun: c(a.sun, b.sun),
    x: n(a.x, b.x), y: n(a.y, b.y), night: n(a.night, b.night), horizon: n(a.horizon, b.horizon),
  };
}

const css = (c: Rgb) => `rgb(${c.map((v) => Math.round(v * 255)).join(" ")})`;

/** The same sky without the sea or sun, for browsers that can't draw it. */
export const skyGradient = (m: Moment) => `linear-gradient(${css(m.top)}, ${css(m.mid)} 55%, ${css(m.low)})`;

const FRAGMENT = `precision highp float;
uniform vec2 size, mouse;
uniform vec3 top, mid, low, sun;
uniform float sunX, sunY, night, horizon, time;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float clouds(vec2 p) { float v = 0., a = .5; for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 7.1; a *= .5; } return v; }

vec3 sky(vec2 u, float aspect) {
  float y = clamp((u.y - horizon) / (1. - horizon), 0., 1.);
  vec3 c = mix(low, mid, smoothstep(0., .42, y));
  c = mix(c, top, smoothstep(.25, 1., y));
  vec2 s = vec2(sunX + mouse.x * .01, horizon + sunY * (1. - horizon));
  float d = length((u - s) * vec2(aspect, 1.));
  c += sun * (.24 * exp(-d * 3.2) + .24 * exp(-d * 12.)) * (1. - .5 * night);
  float cloud = clouds(vec2(u.x * aspect * 1.4 + time * .012, y * 6. + time * .004) + mouse * .05);
  float band = smoothstep(.47, .82, cloud) * smoothstep(0., .18, y) * (1. - smoothstep(.55, 1., y) * .6);
  c = mix(c, mix(low, sun, .55) * (1.05 - .2 * y), band * .5 * (1. - night * .85));
  float r = .088 - .05 * smoothstep(.6, 1., night);
  c = mix(c, max(c, sun) + vec3(.1, .09, .06), smoothstep(r, r - .004, d));
  vec2 cell = floor(u * vec2(aspect, 1.) * 300.);
  float star = step(.9972, hash(cell)) * smoothstep(.05, .4, y);
  return c + star * night * (.5 + .5 * sin(time * 2. + hash(cell + 3.) * 40.)) * .9;
}

void main() {
  vec2 u = gl_FragCoord.xy / size;
  float aspect = size.x / size.y;
  vec3 c;
  if (u.y > horizon) c = sky(u, aspect);
  else {
    // The sea is the sky upside down, pushed about by waves that grow towards the viewer.
    float d = (horizon - u.y) / horizon, z = 1. / (d + .045);
    float big = noise(vec2((u.x - .5) * aspect * z * 5., z * 7. + time * .9)) - .5;
    float small = noise(vec2((u.x - .5) * aspect * z * 14., z * 18. - time * 1.4)) - .5;
    vec2 m = vec2(u.x + (big * .05 + small * .02) * (.35 + d), horizon + (horizon - u.y) * 1.05 + (big + small) * .05 * (.3 + d));
    c = sky(m, aspect) * mix(.92, .5, d);
    c = mix(c, top * .55, d * .45);
    float glint = smoothstep(.09 + .34 * d, 0., abs(u.x - sunX) * aspect + big * .16) * smoothstep(-.12, .3, small + big * .6);
    c += sun * glint * (1. - d * .55) * .75 * (1. - smoothstep(.35, .75, sunY) * .8);
    c += sun * exp(-abs(u.y - horizon) * 240.) * .14;
  }
  gl_FragColor = vec4(c + (hash(gl_FragCoord.xy + fract(time)) - .5) * .035, 1.);
}`;

const UNIFORMS = ["size", "mouse", "top", "mid", "low", "sun", "sunX", "sunY", "night", "horizon", "time"] as const;

/** Returns a function that draws one frame, or null when the browser has no WebGL. */
export function createSky(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
  const program = gl?.createProgram();
  if (!gl || !program) return null;
  const attach = (type: number, source: string) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  };
  attach(gl.VERTEX_SHADER, "attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }");
  attach(gl.FRAGMENT_SHADER, FRAGMENT);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const point = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(point);
  gl.vertexAttribPointer(point, 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(UNIFORMS.map((name) => [name, gl.getUniformLocation(program, name)])) as Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>;

  return (m: Moment, mouse: [number, number], time: number) => {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(u.size, canvas.width, canvas.height);
    gl.uniform2f(u.mouse, ...mouse);
    for (const name of ["top", "mid", "low", "sun"] as const) gl.uniform3fv(u[name], m[name]);
    gl.uniform1f(u.sunX, m.x);
    gl.uniform1f(u.sunY, m.y);
    gl.uniform1f(u.night, m.night);
    gl.uniform1f(u.horizon, m.horizon);
    gl.uniform1f(u.time, time);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}
