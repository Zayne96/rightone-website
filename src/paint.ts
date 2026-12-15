/*
 * A spray can, not a wipe.
 * The can follows the centre line of every stroke at its real width, lifts between strokes, and
 * lingers at the ends. Each pixel remembers when paint reached it, so the whole thing can be
 * played forwards, held or run backwards from one number.
 */
import { strokes, type Strokes } from './strokes';
export interface Field { w: number; h: number; pad: number; px: Uint8Array; path: Float32Array; end: number }
const rand = (s: number) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export interface FieldOpts { pad?: number; speed?: number; lift?: number; drips?: [x: number, y: number, len: number, w: number][]; fog?: number; spit?: number; seed?: number; soft?: number }
/** Works out where the paint lands and when. Time is normalised: the can finishes at `end`, drips may run on to 1. */
export function buildField(o: Strokes, { pad = 130, speed = 1, lift = 70, drips = [], fog = 1, spit = 1, seed = 7, soft = 0 }: FieldOpts = {}): Field {
  const w = o.w + pad * 2, h = o.h + pad * 2, n = w * h, A = new Float32Array(n), T = new Float32Array(n).fill(9), R = rand(seed);
  const gw = (w >> 2) + 1, gh = (h >> 2) + 1, G = new Float32Array(gw * gh), GT = new Float32Array(gw * gh), GM = new Float32Array(gw * gh);
  // 1. the can's journey
  const segs: number[][] = [], path: number[] = []; let clock = 0;
  for (const s of o.s) { let L = 0; for (let i = 3; i < s.length; i += 3) L += Math.hypot(s[i] - s[i - 3], s[i + 1] - s[i - 2]); let run = 0; const t0 = clock, dur = (L * .8 + 46) / speed; const at = (u: number) => t0 + dur * (u - Math.sin(u * Math.PI * 2) * .07);
    for (let i = 3; i < s.length; i += 3) { const d = Math.hypot(s[i] - s[i - 3], s[i + 1] - s[i - 2]), a = at(run / L), b = at((run + d) / L); segs.push([s[i - 3] + pad, s[i - 2] + pad, s[i - 1], s[i] + pad, s[i + 1] + pad, s[i + 2], a, b]); if (i === 3) path.push(a, s[0] + pad, s[1] + pad, s[2]); path.push(b, s[i] + pad, s[i + 1] + pad, s[i + 2]); run += d; } clock = t0 + dur + lift; }
  const canEnd = clock - lift, total = canEnd * (drips.length ? 1.5 : 1.02); const near = (x: number, y: number) => { let b = 1e9, t = 0; for (const s of segs) for (const [X, Y, q] of [[s[0], s[1], s[6]], [s[3], s[4], s[7]]]) { const d = (X - x) ** 2 + (Y - y) ** 2; if (d < b) { b = d; t = q; } } return t; };
  const flicks: number[][] = []; for (const s of o.f) for (let i = 3; i < s.length; i += 3) { const t = near(s[0] + pad, s[1] + pad); flicks.push([s[i - 3] + pad, s[i - 2] + pad, s[i - 1], s[i] + pad, s[i + 1] + pad, s[i + 2], t, t + 8]); }
  // 2. the body of the stroke
  const lay = (s: number[], soft: number, hard = 1) => { const [x0, y0, r0, x1, y1, r1, t0, t1] = s, m = Math.max(r0, r1, 5) * 1.3 + 3 + soft * .6, dx = x1 - x0, dy = y1 - y0, q = dx * dx + dy * dy || 1; const X0 = Math.max(0, Math.floor(Math.min(x0, x1) - m)), X1 = Math.min(w - 1, Math.ceil(Math.max(x0, x1) + m)), Y0 = Math.max(0, Math.floor(Math.min(y0, y1) - m)), Y1 = Math.min(h - 1, Math.ceil(Math.max(y0, y1) + m));
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) { const u = Math.min(1, Math.max(0, ((x - x0) * dx + (y - y0) * dy) / q)), r = Math.max(4.5, r0 + (r1 - r0) * u), d = Math.hypot(x - x0 - dx * u, y - y0 - dy * u); const a = Math.min(1, Math.max(0, (r + soft * .55 - d) / soft)) * hard; if (a <= 0) continue; const i = y * w + x, t = t0 + (t1 - t0) * u; if (soft) { const k = a * a * (3 - 2 * a) * .86; if (R() < k / (A[i] + k)) T[i] = t + (R() - .5) * 40; A[i] += (1 - A[i]) * k; } else if (a > A[i] + .04) { if (A[i] < .5 || t < T[i]) T[i] = t; A[i] = a; } } };
  for (const s of segs) lay(s, soft || 4 + s[2] * .16); for (const s of flicks) lay(s, 4 + s[2] * .16);
  // 3. overspray, gathered coarsely then broken into grain
  for (const s of segs) { const [x0, y0, r0, x1, y1, r1, t0, t1] = s, len = Math.hypot(x1 - x0, y1 - y0), k = Math.max(1, Math.round(len / 14)); for (let j = 0; j < k; j++) { const u = (j + .5) / k, x = (x0 + (x1 - x0) * u) / 4, y = (y0 + (y1 - y0) * u) / 4, r = (Math.max(7, r0 + (r1 - r0) * u) * 1.05 + 13) / 4, t = t0 + (t1 - t0) * u, m = r * 2.6; for (let Y = Math.max(0, Math.floor(y - m)); Y <= Math.min(gh - 1, y + m); Y++) for (let X = Math.max(0, Math.floor(x - m)); X <= Math.min(gw - 1, x + m); X++) { const e = Math.exp(-((X - x) ** 2 + (Y - y) ** 2) / (r * r)) * .34, i = Y * gw + X; G[i] += e; if (e > GM[i]) { GM[i] = e; GT[i] = t; } } } }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (A[i] > .97) continue; const fx = x / 4, fy = y / 4, X = Math.min(gw - 2, fx | 0), Y = Math.min(gh - 2, fy | 0), a = fx - X, b = fy - Y, g = Y * gw + X; const f = (G[g] * (1 - a) + G[g + 1] * a) * (1 - b) + (G[g + gw] * (1 - a) + G[g + gw + 1] * a) * b; if (f < .02) continue; const v = Math.min(.8, 1 - Math.exp(-f * .62 * fog)), z = R(); let c = z < v * .62 ? .5 + R() * .45 : 0; c = Math.max(c, v * .2); if (c > A[i]) { const was = A[i]; A[i] = was + (1 - was) * c; if (T[i] > 8 || was < .4) T[i] = GT[g] + (R() - .35) * 130; } }
  // 4. spit from the cap
  const dot = (x: number, y: number, r: number, t: number, al = 1) => { for (let Y = Math.max(0, Math.floor(y - r - 1)); Y <= Math.min(h - 1, y + r + 1); Y++) for (let X = Math.max(0, Math.floor(x - r - 1)); X <= Math.min(w - 1, x + r + 1); X++) { const a = Math.min(1, Math.max(0, r + .5 - Math.hypot(X - x, Y - y))) * al, i = Y * w + X; if (a > A[i]) { if (A[i] < .5) T[i] = t; A[i] = a; } } };
  for (const s of segs) if (R() < .5 * spit) { const c = 1 + (R() * 3 | 0); for (let j = 0; j < c; j++) { const an = R() * 6.283, d = s[2] * (1.15 + Math.pow(R(), 2.2) * 3.2) + 8; dot(s[0] + Math.cos(an) * d, s[1] + Math.sin(an) * d, .7 + Math.pow(R(), 5) * 3.6, s[6] + 4, .9); } }
  // 5. drips, where the can waited too long
  for (const [dx, dy, len, dw] of drips) { const x = dx + pad, y = dy + pad, t0 = near(x, y) + 120, t1 = Math.min(total * .99, t0 + len * 9 + 300); let wob = 0; const N = Math.ceil(len / 1.5); for (let j = 0; j <= N; j++) { const u = j / N; wob += (R() - .5) * .25; const e = 1 - Math.pow(1 - u, .55); dot(x + wob, y + len * u, dw * (1 - .35 * u) + (u > .93 ? dw * .55 * Math.sin((u - .93) / .07 * 1.9) : 0), t0 + (t1 - t0) * e, 1); } }
  // 6. pack: time in two bytes, density in the third
  const px = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const t = A[i] > 0 ? Math.min(65535, Math.max(1, Math.round(T[i] / total * 65535))) : 65535; px[i * 4] = t >> 8; px[i * 4 + 1] = t & 255; px[i * 4 + 2] = Math.round(Math.min(1, A[i]) * 255); px[i * 4 + 3] = 255; }
  const P = new Float32Array(path); for (let i = 0; i < P.length; i += 4) P[i] /= total; return { w, h, pad, px, path: P, end: canEnd / total };
}
const VS = `attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}`;
const FS = `precision highp float;varying vec2 v;uniform sampler2D F,M;uniform float t,mode,seed;uniform vec2 sz;uniform vec4 can;uniform vec4 mr;uniform vec3 ink;
float n(vec2 q){q=fract(q*vec2(.1031,.1030));q+=dot(q,q.yx+33.33);return fract((q.x+q.y)*q.x*7.31);}
void main(){vec4 f=texture2D(F,v);float T=(f.r*65280.+f.g*255.)/65535.;float dt=t-T;
float on=smoothstep(0.,.006,dt)*.62+smoothstep(0.,.03,dt)*.38;float a=f.b*on;
vec2 px=v*sz;float d=length(px-can.xy)/(can.z*2.+16.);float mist=exp(-d*d*1.6)*can.w;float g=n(floor(px)+seed);a=max(a,step(g,mist*.34-.004)*.6+mist*.1);
if(mode>.5){vec2 m=(v-mr.xy)/mr.zw;float k=(m.x<0.||m.y<0.||m.x>1.||m.y>1.)?0.:texture2D(M,m).a;a=mode<1.5?k*max(on,0.)*step(.01,f.b):a*(1.-k);}
gl_FragColor=vec4(ink*a,a);}`;
export interface Paint { set(t: number): void; destroy(): void }
/** Draws a field. mode 0: paint on the wall. 1: only inside the mask. 2: only outside it. */
export function createPaint(c: HTMLCanvasElement, f: Field, o: { mode?: 0 | 1 | 2; mask?: HTMLImageElement; rect?: [number, number, number, number]; ink?: [number, number, number] } = {}): Paint | null {
  c.width = f.w; c.height = f.h; const gl = c.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false }); if (!gl || gl.getParameter(gl.MAX_TEXTURE_SIZE) < Math.max(f.w, f.h)) return null;
  const sh = (k: number, s: string) => { const x = gl.createShader(k)!; gl.shaderSource(x, s); gl.compileShader(x); return x; }; const pr = gl.createProgram()!; gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null; gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const l = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
  const tex = (u: number, near: boolean) => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, near ? gl.NEAREST : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, near ? gl.NEAREST : gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); };
  const U = (n: string) => gl.getUniformLocation(pr, n); tex(0, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, f.w, f.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, f.px); tex(1, false); if (o.mask) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, o.mask); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  gl.uniform1i(U('F'), 0); gl.uniform1i(U('M'), 1); gl.uniform1f(U('mode'), o.mode ?? 0); gl.uniform2f(U('sz'), f.w, f.h); gl.uniform4f(U('mr'), ...(o.rect ?? [0, 0, 1, 1])); gl.uniform3f(U('ink'), ...(o.ink ?? [.031, .031, .031])); const ut = U('t'), uc = U('can'), us = U('seed'); gl.viewport(0, 0, f.w, f.h);
  let last = -1, dead = false; const P = f.path; return {
    set(t) { if (dead || t === last) return; let x = 0, y = 0, r = 10, on = 0; if (t > 0 && t < f.end) for (let i = 4; i < P.length; i += 4) if (P[i] >= t) { const a = i - 4, k = (t - P[a]) / (P[i] - P[a] || 1); if (k >= 0) { x = P[a + 1] + (P[i + 1] - P[a + 1]) * k; y = P[a + 2] + (P[i + 2] - P[a + 2]) * k; r = P[a + 3] + (P[i + 3] - P[a + 3]) * k; on = Math.hypot(P[i + 1] - P[a + 1], P[i + 2] - P[a + 2]) > 70 && P[i] - P[a] < .004 ? 0 : 1; } break; }
      last = t; gl.uniform1f(ut, t <= 0 ? -1 : t >= 1 ? 2 : t); gl.uniform4f(uc, x, y, r, on); gl.uniform1f(us, Math.floor(t * 900) % 97); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3); },
    destroy() { dead = true; gl.getExtension('WEBGL_lose_context')?.loseContext(); }
  };
}

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ramp = (v: number, a: number, b: number) => clamp((v - a) / (b - a)), ease = (t: number) => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
const layer = (host: HTMLElement, cls: string, w = 0, h = 0) => { const c = document.createElement('canvas'); c.className = cls; if (w) { c.width = w; c.height = h; } host.append(c); return c; };
/** A roller going over old paint: up and down, overlapping, ragged where each pass starts and stops. */
function roller(c: HTMLCanvasElement, seed: number, cover: number) {
  const { width: w, height: h } = c, x = c.getContext('2d')!, src = document.createElement('canvas'); src.width = w; src.height = h; const s = src.getContext('2d')!, R = rand(seed), N = Math.round(w / 165), step = (w - 190) / (N - 1), band = 190, cut = 5, nap: number[][] = [], ends: number[][] = [];
  for (let i = 0; i < N; i++) { const top = 6 + R() * h * .085, bot = h - 6 - R() * h * .085, x0 = i * step, v = (R() - .5) * 3.4; ends.push([top, bot]); nap.push(Array.from({ length: band / cut }, () => R())); for (let j = 0; j < band; j += 2) { const e = Math.min(j, band - j) / 16, k = (R() - .5) * 5 + v; s.fillStyle = `rgba(${247 + k},${238 + k},${224 + k},${Math.min(1, .35 + e) * (cover - R() * .03)})`; const a = R() * 13, z = R() * 13; s.fillRect(x0 + j, top + a, 2.3, bot - top - a - z); } }
  let last = -1; return (p: number) => { if (p === last) return; last = p; x.clearRect(0, 0, w, h); if (p <= 0) return; if (p >= 1) { x.drawImage(src, 0, 0); return; } for (let i = 0; i < N; i++) { const k = ease(ramp(p, i / (N + .6), (i + 1.6) / (N + .6))); if (k <= 0) continue; const [top, bot] = ends[i], L = (bot - top + 40) * k, x0 = Math.round(i * step); nap[i].forEach((n, j) => { const l = Math.max(0, L - 34 * n * (1 - k) - 10 * Math.abs(j - 19) / 19); if (l < 1) return; const X = x0 + j * cut; i % 2 ? x.drawImage(src, X, bot - l, cut, l, X, bot - l, cut, l) : x.drawImage(src, X, top, cut, l, X, top, cut, l); }); } };
}
/** The stencil card: oiled board with the supplied logo cut out of it, and tape at the corners. */
function board(c: HTMLCanvasElement, logo: HTMLImageElement, m: number, rect: [number, number, number, number]) {
  const x = c.getContext('2d')!, R = rand(5), w = c.width - m * 2, h = c.height - m * 2; x.translate(m, m); x.fillStyle = '#C9B48A'; x.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { x.fillStyle = R() > .5 ? `rgba(255,240,205,${R() * .13})` : `rgba(90,66,28,${R() * .1})`; x.fillRect(R() * w, R() * h, 10 + R() * 70, .9); } x.strokeStyle = 'rgba(88,64,26,.35)'; x.lineWidth = 2; x.strokeRect(1, 1, w - 2, h - 2);
  x.globalCompositeOperation = 'destination-out'; x.drawImage(logo, rect[0] * w, rect[1] * h, rect[2] * w, rect[3] * h); x.globalCompositeOperation = 'source-over'; for (const [tx, a] of [[58, -.09], [w - 58, .07]] as const) { x.save(); x.translate(tx, 2); x.rotate(a); x.fillStyle = 'rgba(236,224,196,.93)'; x.fillRect(-72, -27, 144, 54); x.fillStyle = 'rgba(120,96,52,.12)'; for (let i = 0; i < 9; i++) x.fillRect(-72, -27 + i * 6 + R() * 2, 144, 1); x.restore(); } x.setTransform(1, 0, 0, 1, 0, 0);
}
/**
 * RytOne goes up freehand. Scrolling rolls over it, sprays Righteous One, then sets up the stencil
 * that turns a name into a logo. `section` is the tall element, `host` the stage inside it.
 */
export async function mountTag(section: HTMLElement, host: HTMLElement, logoSrc: string, onStep: (n: number) => void): Promise<(() => void) | null> {
  const wait = () => new Promise(r => setTimeout(r, 30)); const logo = new Image(); if (/^https?:/.test(new URL(logoSrc, document.baseURI).href)) logo.crossOrigin = 'anonymous'; logo.src = logoSrc; await logo.decode();
  const c1 = layer(host, 'tag-a'), p1 = createPaint(c1, buildField(strokes.ryt, { drips: [[153, 345, 150, 4.2], [565, 300, 100, 3.4], [884, 345, 158, 4.8], [1216, 330, 120, 3.8]] })); if (!p1) { c1.remove(); return null; }
  let raf = 0, dead = false, auto = 0, t0 = 0, cur = 0, first = true, step = -1; const goal = () => { const b = section.getBoundingClientRect(); return clamp(-b.top / Math.max(1, b.height - innerHeight)); };
  let draw: (q: number) => void = q => p1.set(Math.max(auto, ramp(q, .01, .06)));
  const tick = (n: number) => { if (dead) return; t0 ||= n; auto = clamp((n - t0 - 250) / 6200); const g = goal(); if (first) { cur = g; first = false; } cur += (g - cur) * .14; if (Math.abs(g - cur) < .0004) cur = g; draw(cur); const s = cur < .16 ? 0 : cur < .55 ? 1 : 2; if (s !== step) onStep(step = s); raf = cur === g && auto >= 1 ? 0 : requestAnimationFrame(tick); };
  const kick = () => { if (!raf && !dead) raf = requestAnimationFrame(tick); }; kick(); addEventListener('scroll', kick, { passive: true }); addEventListener('resize', kick); await wait();
  const b1 = roller(layer(host, 'tag-roll', 1500, 640), 21, .965); await wait(); const p2 = createPaint(layer(host, 'tag-b'), buildField(strokes.righteous, { pad: 110, fog: .8, lift: 45 })); await wait(); const b2 = roller(layer(host, 'tag-roll tag-roll-2', 1640, 560), 8, .992);
  const CW = 1600, CH = 660, rect: [number, number, number, number] = [.07, (1 - 1376 * logo.naturalHeight / logo.naturalWidth / CH) / 2, .86, 1376 * logo.naturalHeight / logo.naturalWidth / CH], zig: number[] = []; for (let i = 0; i < 7; i++) { const y = 96 + i * 78, l = [150, y, 46], r = [CW - 150, y + 14, 46]; zig.push(...(i % 2 ? [...r, ...l] : [...l, ...r])); }
  await wait(); const pass = buildField({ w: CW, h: CH, s: [zig], f: [] }, { pad: 0, fog: 1.5, spit: .8, seed: 3, soft: 92 }); const p3 = createPaint(layer(host, 'tag-c'), pass, { mode: 1, mask: logo, rect });
  const card = document.createElement('div'); card.className = 'tag-card'; host.append(card); const M = 40, base = layer(card, 'tag-board', CW + M * 2, CH + M * 2); board(base, logo, M, rect); const p4 = createPaint(layer(card, 'tag-over'), pass, { mode: 2, mask: logo, rect, ink: [.045, .042, .04] }); const done = new Image(); done.src = logoSrc; done.alt = ''; done.className = 'tag-logo'; host.append(done); if (!p2 || !p3 || !p4 || dead) return null;
  draw = q => { p1.set(Math.max(auto, ramp(q, .01, .06))); b1(ramp(q, .07, .17)); p2.set(ramp(q, .19, .42)); b2(ramp(q, .49, .57)); const on = ease(ramp(q, .57, .63)), sp = ramp(q, .645, .83), up = ramp(q, .86, .97), lift = up * up * (3 - 2 * up); p3.set(sp); p4.set(sp); const end = q >= .985; done.style.opacity = end ? '1' : '0';
    card.style.visibility = on <= 0 || lift >= 1 ? 'hidden' : 'visible'; card.style.opacity = String(ramp(on, 0, .35)); const peel = Math.sin(Math.min(1, lift * 1.6) * Math.PI / 2); card.style.transform = `translateY(${(1 - on) * -9 - Math.pow(lift, 2.2) * 165}%) rotate(${(1 - on) * -2.4 + lift * 1.6}deg) rotateX(${-peel * 30}deg) scale(${1 + (1 - on) * .07 + lift * .05})`; card.style.setProperty('--up', String((1 - on) * 1 + lift * 1.4)); };
  kick(); return () => { dead = true; cancelAnimationFrame(raf); removeEventListener('scroll', kick); removeEventListener('resize', kick); [p1, p2, p3, p4].forEach(p => p.destroy()); host.replaceChildren(); };
}
