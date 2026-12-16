/*
 * Stay True. Stay Righteous. Wayne's own script, cast in gold: it runs hot through every stroke in
 * the order a pen would, then cools and sets. After that the pointer carries the light across it.
 */
import { quad, live, canvas, fit, clamp, load, still } from './quad';
const FS = `uniform sampler2D M,N;uniform float P,flo,tm;uniform vec2 part,L,ts;
float T(vec4 m){return (m.r*65280.+m.g*255.)/65535.;}
float cov(vec2 u){vec2 q=u*ts-.5,f=fract(q);q=(floor(q)+.5)/ts;vec2 d=1./ts;return mix(mix(texture2D(M,q).b,texture2D(M,q+vec2(d.x,0.)).b,f.x),mix(texture2D(M,q+vec2(0.,d.y)).b,texture2D(M,q+d).b,f.x),f.y);}
vec3 ramp(float x){return x<.45?mix(vec3(.13,.075,.015),vec3(.70,.47,.14),x/.45):x<.8?mix(vec3(.70,.47,.14),vec3(.98,.82,.46),(x-.45)/.35):mix(vec3(.98,.82,.46),vec3(1.,.98,.90),(x-.8)/.2);}
vec4 gold(vec2 u){
  vec4 m=texture2D(M,u); vec3 r=texture2D(N,u).rgb; float t=T(m),c=cov(u),dt=P-t,on=smoothstep(0.,.004,dt);
  vec2 n=(r.rg-.5)*2.; vec2 l=normalize(L-vec2(u.x,u.y*.35)+1e-4); float fl=length((L-vec2(u.x,u.y*.35))*vec2(1.,1.6));
  float s=dot(-n,l)*.5+.5; float spec=pow(clamp(dot(-n,normalize(l+vec2(0.,-.35))),0.,1.),2.2);
  float flat_=.64+.12*sin(u.x*19.+u.y*7.+L.x*5.)+.30*exp(-fl*fl*9.); float x=mix(flat_,s*.80+spec*.62+.10,clamp(length(n)*1.15,0.,.82)); x+=.22*exp(-fl*fl*7.);
  vec3 col=ramp(clamp(x,0.,1.)); float hot=exp(-max(dt,0.)*13.)*on*step(P,1.4); vec3 fire=mix(vec3(1.,.28,.02),vec3(1.,.92,.66),smoothstep(.45,1.,hot)); col=mix(col,fire,clamp(hot*1.25,0.,1.));
  float glow=r.b*(1.-c)*exp(-abs(dt)*11.)*step(.0001,t)*step(P,1.4)*smoothstep(-.06,.01,dt); vec3 g=vec3(1.,.42,.07)*glow*.95;
  float al=c*on; return vec4(col*al+g,max(al,glow*.75));
}
void main(){ vec2 u=vec2(part.x+v.x*(part.y-part.x),v.y*(1.+flo)); if(u.y<=1.){gl_FragColor=gold(u);return;}
  float k=(u.y-1.)/flo; vec2 q=vec2(u.x+sin(u.y*90.+tm)*.0006*k,0.87-(u.y-1.)*1.05); vec4 a=gold(q)+gold(q+vec2(0.,.004+.014*k))+gold(q-vec2(0.,.004+.014*k)); gl_FragColor=a/3.*.42*pow(1.-k,1.5); }`;
export function mountPour(host: HTMLElement, img: (n: string) => string): () => void {
  if (still()) return () => {}; const words = host.querySelector<HTMLElement>('[data-cast]')!; let qs: { c: HTMLCanvasElement; q: ReturnType<typeof quad> }[] = [], dead = false, P = 0, go = false, mx = .22, my = -.1, lx = -.3, ly = -.1, wide: boolean | null = null, art: [HTMLImageElement, HTMLImageElement] | null = null; 
  const build = () => { const w = innerWidth > 767; if (w === wide) return; wide = w; qs.forEach(x => { x.q?.destroy(); x.c.remove(); }); qs = (w ? [[0, 1]] : [[.022, .4205], [.4225, .984]]).map(([a, b], i, all) => { const c = canvas(words, 'cast-gold', false), q = quad(c, FS, true); const flo = i === all.length - 1 ? .6 : 0; if (q) { q.tex('M', art![0], true); q.tex('N', art![1]); q.set({ part: [a, b], flo, ts: [art![0].naturalWidth, art![0].naturalHeight] }); } if (!w && !i) c.style.width = '80%'; c.style.aspectRatio = String((b - a) * art![0].naturalWidth / (art![0].naturalHeight * (1 + flo))); return { c, q }; }); if (qs.some(x => !x.q)) off(); };
  const run = live(host, (n, dt) => { if (!art || dead) return false; const b = words.getBoundingClientRect(); if (!go && b.top < innerHeight * .78) go = true; if (go && P < 1.6) P += dt / (P < 1 ? 3600 : 1500) ; const idle = P >= 1.6; const sx = clamp((innerHeight - b.top) / (innerHeight + b.height)); const tx = P < 1.1 ? P : mx, ty = my + (sx - .5) * -.3; lx += (tx - lx) * .07; ly += (ty - ly) * .07;
    for (const { c, q } of qs) { fit(c, 2); q!.gl.clearColor(0, 0, 0, 0); q!.gl.clear(q!.gl.COLOR_BUFFER_BIT); q!.set({ P, L: [lx, ly], tm: n * .0016 }); q!.draw(); } return !(idle && Math.abs(tx - lx) + Math.abs(ty - ly) < .002); });
  const move = (e: PointerEvent) => { const b = words.getBoundingClientRect(); mx = (e.clientX - b.left) / b.width; my = (e.clientY - b.top) / b.width - .05; }; host.addEventListener('pointermove', move); const re = () => { if (art) { build(); run.wake(); } }; addEventListener('resize', re);
  Promise.all([load(img('pour-map.webp')), load(img('pour-relief.webp'))]).then(a => { if (dead) return; art = a as [HTMLImageElement, HTMLImageElement]; build(); if (!dead) { host.classList.add('is-cast'); run.wake(); } }).catch(() => off());
  const off = () => { if (dead) return; dead = true; run.stop(); qs.forEach(x => { x.q?.destroy(); x.c.remove(); }); host.classList.remove('is-cast'); host.removeEventListener('pointermove', move); removeEventListener('resize', re); }; return off;
}
