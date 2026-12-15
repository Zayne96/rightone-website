/*
 * Three values cut into black stone. Each letter is a V-shaped cut made from Wayne's own lettering,
 * so one low light picks out its facets. The light stays level with the middle of the screen: as you
 * scroll, the stone moves through it and each value has its turn. A mouse can take the light.
 */
const VS = `attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}`;
const FS = `precision highp float;varying vec2 v;uniform vec2 sz,org;uniform vec3 L;uniform float gain;uniform sampler2D A,B,C;uniform vec4 ra,rb,rc;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float rock(vec2 p){return n(p*.012)*.5+n(p*.05)*.28+n(p*.21)*.16+n(p*.9)*.12;}
vec3 cut(sampler2D t,vec4 r,vec2 p){vec2 u=(p-r.xy)/r.zw;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)return vec3(.5,.5,0.);return texture2D(t,u).rgb;}
void main(){vec2 p=v*sz,w=p+org;vec3 a=cut(A,ra,p)+cut(B,rb,p)+cut(C,rc,p)-vec3(1.,1.,0.);float m=a.b;vec2 g=(a.rg-.5)*2./max(m,.35);
float e=1.2;float r0=rock(w),rx=rock(w+vec2(e,0.)),ry=rock(w+vec2(0.,e));vec2 b=vec2(rx-r0,ry-r0)/e;
vec3 face=normalize(vec3(-b*5.5,1.)),vee=normalize(vec3(g*1.05-b*6.,.86));vec3 N=normalize(mix(face,vee,smoothstep(.15,.85,m)));
vec3 l=vec3(L.xy-p,L.z);float d=length(l);l/=d;float R=L.z*3.1;float fall=1./(1.+d*d/(R*R));fall*=fall*1.35;
float dif=max(dot(N,l),0.);vec3 H=normalize(l+vec3(0.,0.,1.));float sp=pow(max(dot(N,H),0.),38.);
float grain=.82+.36*h(floor(w*.9));vec3 skin=vec3(.034,.032,.030)*(.6+r0*.9)*grain,raw=vec3(.80,.76,.69)*(.88+.16*r0+.05*grain);
vec3 warm=vec3(1.,.865,.66);vec3 alb=mix(skin,raw,m);float edge=1.-.35*smoothstep(0.,.5,m)*(1.-smoothstep(.5,1.,m));
vec3 amb=mix(vec3(1.),vec3(.235+.15*max(dot(N,normalize(vec3(-.5,-.75,.5))),0.)),m);
vec3 c=alb*amb*edge+alb*mix(vec3(1.),warm,mix(.8,.8,m))*dif*fall*mix(3.4,1.02,m)*gain+warm*sp*fall*mix(.05,.10,m)*gain;
gl_FragColor=vec4(c,1.);}`;
const load = (s: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); if (/^https?:/.test(new URL(s, document.baseURI).href)) i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = no; i.src = s; });
export function mountStone(host: HTMLElement, words: HTMLElement[], maps: string[], rows: HTMLElement[]): () => void {
  const c = document.createElement('canvas'); c.className = 'stone'; c.setAttribute('aria-hidden', 'true'); let dead = false, raf = 0, off = () => { /* not started */ };
  const io = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; io.disconnect(); Promise.all(maps.map(load)).then(ims => { if (!dead) off = start(ims); }).catch(() => c.remove()); }, { root: host.ownerDocument, rootMargin: '80% 0px' }); io.observe(host);
  function start(ims: HTMLImageElement[]) {
    host.prepend(c); const gl = c.getContext('webgl', { alpha: false, antialias: false }); if (!gl) { c.remove(); return off; } const sh = (k: number, s: string) => { const x = gl.createShader(k)!; gl.shaderSource(x, s); gl.compileShader(x); return x; }; const pr = gl.createProgram()!; gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(pr)); c.remove(); return off; } gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const l = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); const U = (n: string) => gl.getUniformLocation(pr, n);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); ims.forEach((im, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.uniform1i(U('ABC'[i]), i); });
    const uL = U('L'), uG = U('gain'), uO = U('org'), uS = U('sz'), uR = ['ra', 'rb', 'rc'].map(U); let w = 0, h = 0, vh = 0, s = 1, x = -1, y = 0, mx = 0, my = 0, has = false, rects: number[][] = [], gain = 0;
    // the canvas is one screen tall and rides along inside the section, so a long section stays cheap
    const size = () => { const b = host.getBoundingClientRect(); w = b.width; h = b.height; vh = Math.min(h, innerHeight); s = Math.min(devicePixelRatio || 1, 1.5, 2200 / w); c.width = Math.round(w * s); c.height = Math.round(vh * s); c.style.height = `${vh}px`; gl.viewport(0, 0, c.width, c.height); rects = words.map((e, i) => { const r = e.getBoundingClientRect(), P = 12 * r.width / (ims[i].naturalWidth - 24); return [r.left - b.left - P, r.top - b.top - P, r.width + P * 2, r.height + P * 2]; }); kick(); };
    const frame = () => { raf = 0; const b = host.getBoundingClientRect(), top = Math.min(h - vh, Math.max(0, -b.top)); if (b.bottom < -50 || b.top > innerHeight + 50) { c.style.transform = `translateY(${top}px)`; return; } const q = Math.min(1, Math.max(0, (innerHeight - b.top) / (innerHeight + h)));
      const gx = has ? mx - b.left : w * (.16 + q * .46), gy = has ? my - b.top : innerHeight * .46 - b.top, G = 1; if (x < 0) { x = gx; y = gy; } x += (gx - x) * .11; y += (gy - y) * .13; gain += (G - gain) * .06; const z = Math.max(110, Math.min(w, 1500) * .115);
      c.style.transform = `translateY(${top}px)`; gl.uniform2f(uS, w, vh); gl.uniform2f(uO, 0, top); gl.uniform3f(uL, x, y - top, z); gl.uniform1f(uG, gain * (w < 700 ? 1.4 : 1)); rects.forEach((r, i) => gl.uniform4f(uR[i], r[0], r[1] - top, r[2], r[3])); gl.drawArrays(gl.TRIANGLES, 0, 3);
      rows.forEach((e, i) => { const r = rects[i], d = Math.abs(y - (r[1] + r[3] / 2)) / (r[3] * .9); e.style.setProperty('--lit', String(Math.max(0, Math.min(1, 1.35 - d)).toFixed(3))); }); if (Math.abs(gx - x) + Math.abs(gy - y) > .4 || gain < .995) kick(); };
    const kick = () => { if (!raf && !dead) raf = requestAnimationFrame(frame); }; const move = (e: PointerEvent) => { if (e.pointerType === 'touch') return; has = true; mx = e.clientX; my = e.clientY; kick(); }, leave = () => { has = false; kick(); };
    const ro = new ResizeObserver(size); ro.observe(host); size(); host.classList.add('is-stone'); addEventListener('scroll', kick, { passive: true }); host.addEventListener('pointermove', move); host.addEventListener('pointerleave', leave);
    return () => { ro.disconnect(); cancelAnimationFrame(raf); removeEventListener('scroll', kick); host.removeEventListener('pointermove', move); host.removeEventListener('pointerleave', leave); host.classList.remove('is-stone'); c.remove(); gl.getExtension('WEBGL_lose_context')?.loseContext(); };
  }
  return () => { dead = true; io.disconnect(); off(); };
}
