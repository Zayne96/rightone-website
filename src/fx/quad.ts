/* One full-canvas WebGL pass (kept transparent: opaque canvases leave a black strip under the sticky header in Chrome). Every light effect on the site is one small shader drawn through this. */
export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const ease = (t: number) => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
export const load = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); if (/^https?:/.test(new URL(src, document.baseURI).href)) i.crossOrigin = 'anonymous'; i.decoding = 'async'; i.onload = () => ok(i); i.onerror = no; i.src = src; });
type Src = HTMLImageElement | HTMLCanvasElement;
export interface Quad { gl: WebGLRenderingContext; set(v: Record<string, number | number[]>): void; tex(n: string, s: Src, near?: boolean): void; draw(): void; destroy(): void }
export function quad(c: HTMLCanvasElement, fs: string, alpha = true): Quad | null {
  const gl = c.getContext('webgl', { alpha, premultipliedAlpha: true, antialias: false }); if (!gl) return null;
  const sh = (t: number, s: string) => { const x = gl.createShader(t)!; gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(x)); return x; };
  const p = gl.createProgram()!; gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}')); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, 'precision highp float;varying vec2 v;' + fs)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null; gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const l = gl.getAttribLocation(p, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
  const loc: Record<string, WebGLUniformLocation | null> = {}, U = (n: string) => n in loc ? loc[n] : (loc[n] = gl.getUniformLocation(p, n)), units: Record<string, [number, WebGLTexture]> = {}; let dead = false;
  return { gl,
    set(v) { for (const k in v) { const x = v[k], u = U(k); if (typeof x === 'number') gl.uniform1f(u, x); else if (x.length === 2) gl.uniform2f(u, x[0], x[1]); else if (x.length === 3) gl.uniform3f(u, x[0], x[1], x[2]); else gl.uniform4f(u, x[0], x[1], x[2], x[3]); } },
    tex(n, s, near = false) { units[n] ??= [Object.keys(units).length, gl.createTexture()!]; const [i, t] = units[n]; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s); const f = near ? gl.NEAREST : gl.LINEAR; for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, f], [gl.TEXTURE_MAG_FILTER, f]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.uniform1i(U(n), i); },
    draw() { if (dead) return; gl.viewport(0, 0, c.width, c.height); gl.drawArrays(gl.TRIANGLES, 0, 3); },
    destroy() { dead = true; gl.getExtension('WEBGL_lose_context')?.loseContext(); } };
}
/** Calls f on every frame while host is on screen, and stops completely when it is not. f returns false to rest until the next scroll, pointer move or wake(). */
export function live(host: HTMLElement, f: (now: number, dt: number) => boolean | void) {
  let raf = 0, on = false, last = 0, dead = false;
  const tick = (n: number) => { const dt = last ? Math.min(50, n - last) : 16; last = n; raf = 0; if (f(n, dt) === false) { last = 0; return; } if (on && !dead) raf = requestAnimationFrame(tick); };
  const wake = () => { if (on && !raf && !dead) raf = requestAnimationFrame(tick); };
  const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on) wake(); else { cancelAnimationFrame(raf); raf = 0; last = 0; } }, { rootMargin: '10% 0px' }); io.observe(host); const ro = new ResizeObserver(() => wake()); ro.observe(host);
  addEventListener('scroll', wake, { passive: true }); addEventListener('resize', wake); host.addEventListener('pointermove', wake, { passive: true });
  return { wake, stop() { dead = true; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); removeEventListener('scroll', wake); removeEventListener('resize', wake); host.removeEventListener('pointermove', wake); } };
}
export const canvas = (host: HTMLElement, cls: string, first = true) => { const c = document.createElement('canvas'); c.className = cls; c.setAttribute('aria-hidden', 'true'); first ? host.prepend(c) : host.append(c); return c; };
/** Matches a canvas to its box. Returns true when the size changed. */
export const fit = (c: HTMLCanvasElement, max = 1.75) => { const d = Math.min(devicePixelRatio || 1, max), w = Math.round(c.clientWidth * d), h = Math.round(c.clientHeight * d); if (!w || !h || (c.width === w && c.height === h)) return false; c.width = w; c.height = h; return true; };
