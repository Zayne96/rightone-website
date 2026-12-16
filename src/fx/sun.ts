/*
 * Low sun on the stone. The heading stands off the wall and throws a real shadow, worked out from
 * its own letters. The sun comes in low when the page opens, then follows the scroll and the pointer.
 */
import { quad, live, canvas, fit, clamp, load, still } from './quad';
const FS = `uniform sampler2D W,M;uniform vec2 res,wr,sun;uniform float len,asp,t,px;
float arch(vec2 p){p.x=mod(p.x,1.)-.5;float r=.34;float b=smoothstep(r+.035,r-.035,abs(p.x));float top=smoothstep(r+.035,r-.035,length(vec2(p.x,min(p.y,0.))));return p.y>0.?b:top;}
void main(){
  vec2 uv=v; vec2 w=(uv-.5)*wr+.5; vec3 base=texture2D(W,vec2(mix(w.x,1.-wr.x*.5-.5+w.x,0.),w.y)).rgb;
  vec2 a=vec2(1./asp,1.); vec3 m=texture2D(M,uv).rgb;
  vec2 s=uv*vec2(asp,1.);
  float lit=arch(vec2(s.x*.92-t*.55+s.y*sun.x*.55,(s.y-.30)*1.15+sun.y*.12)); lit=mix(.0,1.,lit);
  float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453); /* a little noise between steps, so shadows never show as ripples */
  float sh=0.,ss=0.; for(int i=0;i<44;i++){float k=(float(i)+j)/44.; vec3 q=texture2D(M,uv+sun*a*len*k).rgb; sh=max(sh,mix(q.r,q.b,k*.85)*(1.-.42*k)); float n=k*.34; ss=max(ss,texture2D(M,uv+sun*a*len*n).g*(1.-n*1.4));}
  float shade=clamp(max(sh,ss*.75),0.,1.);
  vec3 cool=base*vec3(.70,.655,.625), warm=base*vec3(1.09,1.02,.90)+vec3(.02,.012,0.);
  vec3 col=mix(cool,warm,lit*(1.-shade)); col=mix(col,col*vec3(.86,.85,.87),shade*(1.-lit)*.5);
  float rim=clamp(m.r-texture2D(M,uv+sun*a*px*2.4).r,0.,1.), back=clamp(m.r-texture2D(M,uv-sun*a*px*3.).r,0.,1.);
  vec3 ink=vec3(.030,.028,.027)+vec3(.05,.042,.032)*lit; ink+=rim*mix(vec3(.16,.13,.09),vec3(1.,.80,.46),lit); ink*=1.-back*.5;
  vec3 gold=mix(vec3(.40,.28,.08),vec3(.60,.42,.13),lit); float gr=clamp(m.g-texture2D(M,uv+sun*a*px*1.5).g,0.,1.); gold+=gr*vec3(.55,.42,.2)*(.3+lit);
  col=mix(col,gold,m.g); col=mix(col,ink,m.r); gl_FragColor=vec4(col,1.);
}`;
/** Puts every letter exactly where the browser put it. */
function letters(el: HTMLElement, box: DOMRect, x: CanvasRenderingContext2D, d: number, stroke: number) {
  const st = getComputedStyle(el), f = parseFloat(st.fontSize); x.font = `${f * d}px ${st.fontFamily}`; x.textBaseline = 'alphabetic'; x.lineJoin = 'round'; x.lineWidth = f * d * stroke; const r = document.createRange(), m = x.measureText('x');
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); for (let n = walk.nextNode(); n; n = walk.nextNode()) { const s = n.textContent!; for (let i = 0; i < s.length; i++) { if (!s[i].trim()) continue; r.setStart(n, i); r.setEnd(n, i + 1); const b = r.getBoundingClientRect(); const asc = m.fontBoundingBoxAscent ?? f * d * .9, desc = m.fontBoundingBoxDescent ?? f * d * .3; const X = (b.left - box.left) * d, Y = (b.top - box.top + b.height / 2) * d + (asc - desc) / 2; x.fillText(s[i], X, Y); if (stroke) x.strokeText(s[i], X, Y); } }
}
export function mountSun(host: HTMLElement, wall: string): () => void {
  if (still()) return () => {}; const c = canvas(host, 'fx-fill'), q = quad(c, FS); if (!q) { c.remove(); return () => {}; }
  const title = host.querySelector<HTMLElement>('[data-face="title"]')!, sub = host.querySelector<HTMLElement>('[data-face="sub"]'); const mask = document.createElement('canvas'); let img: HTMLImageElement | null = null, ready = false, dead = false, t0 = 0, mx = .5, my = .5, cx = .5, cy = .5, len = 0, asp = 1;
  const build = () => { const d = c.width / c.clientWidth, box = host.getBoundingClientRect(); asp = c.width / c.height; mask.width = c.width; mask.height = c.height; const x = mask.getContext('2d')!; x.fillStyle = '#000'; x.fillRect(0, 0, mask.width, mask.height); x.globalCompositeOperation = 'lighter'; const f = parseFloat(getComputedStyle(title).fontSize); x.fillStyle = x.strokeStyle = '#f00'; letters(title, box, x, d, .014); if (sub) { x.fillStyle = x.strokeStyle = '#0f0'; letters(sub, box, x, d, .012); }
    x.filter = `blur(${f * d * .035}px)`; x.fillStyle = x.strokeStyle = '#00f'; letters(title, box, x, d, .014); x.filter = 'none'; q.tex('M', mask); len = f * .34 / host.clientHeight; const ia = img!.naturalWidth / img!.naturalHeight; q.set({ res: [c.width, c.height], wr: ia > asp ? [asp / ia, 1] : [1, ia / asp], asp, px: 1 / c.height * d }); };
  const run = live(host, n => { if (!ready || dead) return false; if (fit(c)) build(); t0 ||= n; const i = clamp((n - t0) / 3400), e = 1 - Math.pow(1 - i, 3); const b = host.getBoundingClientRect(), s = clamp(-b.top / b.height, -.2, 1); cx += (mx - cx) * .05; cy += (my - cy) * .05;
    const az = 2.62 - e * .42 + (cx - .5) * -.95 + s * -.9, lift = 2.6 - e * 1.5 + (cy - .5) * -.7 + s * 1.5; q.set({ sun: [Math.cos(az), -Math.abs(Math.sin(az))], len: len * Math.max(.35, lift), t: -1.1 + e * 1.1 + (cx - .5) * .35 + s * .9 }); q.draw(); return i < 1 || Math.abs(mx - cx) + Math.abs(my - cy) > .002; });
  const move = (e: PointerEvent) => { const b = host.getBoundingClientRect(); mx = (e.clientX - b.left) / b.width; my = (e.clientY - b.top) / b.height; }; host.addEventListener('pointermove', move);
  Promise.all([load(wall), document.fonts.load('40px "Manufacturing Consent"'), document.fonts.load('40px "MonteCarlo"')]).then(([i]) => { if (dead) return; img = i; q.tex('W', i); ready = true; fit(c); build(); host.classList.add('is-sunlit'); run.wake(); }).catch(() => off());
  const re = () => { if (ready) { c.width = 1; run.wake(); } }; addEventListener('resize', re);
  const off = () => { if (dead) return; dead = true; run.stop(); q.destroy(); c.remove(); host.classList.remove('is-sunlit'); host.removeEventListener('pointermove', move); removeEventListener('resize', re); }; return off;
}
