/*
 * One engine, three hands. It blends a "before" picture into an "after" picture
 * using a map that stores WHEN each pixel should change.
 *   sew    the supplied embroidery photo, uncovered one stitch at a time
 *   spray  the supplied lettering, built up in soft passes with overspray
 *   stitch plain lettering, filled in one black thread at a time
 *   print  the supplied back print, laid onto the same shirt without its print
 * At 1 every version shows the client's own artwork, untouched.
 */
export type Kind = 'sew' | 'spray' | 'print' | 'stitch';
const VS = `attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
const FS = `precision highp float;varying vec2 v;
uniform sampler2D A,B,M;uniform float P,K,S,F;uniform vec2 sc,of,ms;
void main(){
  vec2 u=vec2(v.x,1.-v.y)*sc+of; vec2 c=clamp(u,0.,1.);
  vec4 m=texture2D(M,c);
  if(K<.5){
    vec3 a=texture2D(A,c).rgb,b=texture2D(B,c).rgb;
    float t=(m.r*65280.+m.g*255.)/65535.;
    float on=step(t,P);
    float fresh=on*smoothstep(P-.02,P,t)*step(.004,t)*step(P,.995);
    vec3 col=mix(a,b,on); col+=col*fresh*.55;
    float band=1.-smoothstep(0.,.16,abs((c.x*.8+c.y*.6)-S));
    col+=m.b*b*band*.9*step(.99,P);
    float e=smoothstep(0.,.16,u.y+F)*smoothstep(0.,.16,1.+F-u.y);
    if(F>.5)e=1.;
    gl_FragColor=vec4(mix(vec3(.0314),col,e),1.);
  }else if(K<1.5){
    float t=m.r,q=P*1.12;
    float l=m.g*smoothstep(t,t+.07,q);
    float s=m.b*smoothstep(t-.02,t+.05,q)*(1.-smoothstep(t+.1,t+.55,q*1.25)*.93);
    float al=clamp(l+s*.85*(1.-l),0.,1.); vec3 ink=vec3(.0314);
    gl_FragColor=vec4(ink*al,al);
  }else if(K>2.5){
    vec2 q=floor(c*ms)+.5; vec4 k=texture2D(M,q/ms); float t=(k.r*65280.+k.g*255.)/65535.;
    float on=step(t,P),age=P-t; vec2 e=c*ms; float w=(.2419*e.x+.9703*e.y)/14.; float thread=sqrt(max(0.,1.-pow(2.*fract(w)-1.,2.)));
    float fresh=1.-smoothstep(.03,.22,age); float al=m.b*on*mix(1.,smoothstep(.12,.62,thread),fresh);
    vec3 ink=vec3(.0314)+vec3(.40,.36,.29)*pow(thread,4.)*fresh; gl_FragColor=vec4(ink*al,al);
  }else{
    vec4 a=texture2D(A,c),b=texture2D(B,c);
    float t=m.r; gl_FragColor=mix(a,b,t<.004?1.:smoothstep(t,t+.035,P*1.04));
  }
}`;
const load = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); if (/^https?:/.test(new URL(src, document.baseURI).href)) i.crossOrigin = "anonymous"; i.decoding = 'async'; i.onload = () => ok(i); i.onerror = no; i.src = src; });

export interface RevealOpts { kind: Kind; before?: string; after?: string; map: string; focus?: [number, number, number, number] }

export async function createReveal(canvas: HTMLCanvasElement, o: RevealOpts) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const [m, a, b] = await Promise.all([load(o.map), o.before ? load(o.before) : null, o.after ? load(o.after) : null]);
  if (gl.isContextLost()) return null;
  const sh = (t: number, s: string) => { const x = gl.createShader(t)!; gl.shaderSource(x, s); gl.compileShader(x); return x; };
  const pr = gl.createProgram()!; gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = (n: string) => gl.getUniformLocation(pr, n);
  const tex = (unit: number, name: string, img: HTMLImageElement | null, near: boolean, pre: boolean) => {
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.uniform1i(U(name), unit);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, pre ? 1 : 0); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    if (img) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, near ? gl.NEAREST : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, near ? gl.NEAREST : gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  };
  tex(0, 'M', m, o.kind === 'sew', false); tex(1, 'A', a, false, true); tex(2, 'B', b, false, true);
  gl.uniform1f(U('K'), { sew: 0, spray: 1, print: 2, stitch: 3 }[o.kind]); gl.uniform2f(U('ms'), m.naturalWidth, m.naturalHeight);
  const uP = U('P'), uS = U('S'), uSc = U('sc'), uOf = U('of'), uF = U('F');
  let progress = 0, sheen = -1, dead = false;
  const draw = () => { if (dead) return; gl.uniform1f(uP, progress); gl.uniform1f(uS, sheen); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  const size = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight, d = Math.min(devicePixelRatio || 1, 2); if (!w || !h) return;
    canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); gl.viewport(0, 0, canvas.width, canvas.height);
    if (o.kind === 'sew') {
      // cover the frame, but never let the emblem itself be cropped
      const [fx0, fy0, fx1, fy1] = o.focus ?? [0, 0, 1, 1]; const iw = m.width, ih = m.height;
      let s = Math.max(w / iw, h / ih); const cap = Math.min(w * .92 / ((fx1 - fx0) * iw), h * .9 / ((fy1 - fy0) * ih)); let free = true;
      if (s > cap) s = Math.max(cap, w / iw);
      const sx = w / (iw * s), sy = h / (ih * s); free = sy > 1.001;
      const cx = (fx0 + fx1) / 2, cy = (fy0 + fy1) / 2;
      const ox = sx >= 1 ? (1 - sx) / 2 : Math.min(1 - sx, Math.max(0, cx - sx / 2)); const oy = free ? cy - sy * .42 : Math.min(1 - sy, Math.max(0, cy - sy / 2));
      gl.uniform2f(uSc, sx, sy); gl.uniform2f(uOf, ox, oy); gl.uniform1f(uF, free ? 0 : 1);
    } else { gl.uniform2f(uSc, 1, 1); gl.uniform2f(uOf, 0, 0); }
    draw();
  };
  const ro = new ResizeObserver(size); ro.observe(canvas); size();
  return {
    set(p: number) { const n = Math.min(1, Math.max(0, p)); if (n !== progress) { progress = n; draw(); } },
    sheen(s: number) { sheen = s; draw(); },
    destroy() { dead = true; ro.disconnect(); gl.getExtension('WEBGL_lose_context')?.loseContext(); }
  };
}
export type Reveal = NonNullable<Awaited<ReturnType<typeof createReveal>>>;
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
