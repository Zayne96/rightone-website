/*
 * The wall the Righteous List signs. Soft, slow light leaks, the kind old film lets in.
 * Every letter typed lets a little more light in. Joining floods the wall.
 */
import { quad, live, canvas, fit, load, still } from './quad';
const FS = `uniform sampler2D W;uniform vec2 wr,ptr;uniform float t,asp,heat,flood;
float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.31);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return n(p)*.55+n(p*2.03+7.)*.28+n(p*4.1+3.)*.17;}
void main(){
  vec3 b=texture2D(W,(v-.5)*wr+.5).rgb; vec2 p=vec2(v.x*asp,v.y);
  float w=fbm(p*.9+vec2(t*.05,-t*.03)); vec2 q=p+vec2(w,fbm(p*.8-t*.04))*.55;
  float a=exp(-pow((q.x-.34-sin(t*.21)*.16+q.y*.55)*2.9,2.));
  float c=exp(-pow((q.x-asp*.62+cos(t*.17)*.20-q.y*.42)*2.6,2.))*.95;
  float e=exp(-pow(length((q-vec2(asp*.05+sin(t*.13)*.1,1.02))*vec2(.8,1.25))*1.25,2.));
  float g=exp(-pow(length((v-ptr)*vec2(asp,1.))*1.9,2.))*.55;
  float k=.78+heat*.5+flood*1.1; a*=k;c*=k;e*=k;g*=k;
  float I=a+c*.8+e*.9+g; vec3 film=mix(vec3(.86,.22,.07),vec3(1.,.56,.17),smoothstep(.04,.42,I)); film=mix(film,vec3(1.,.90,.66),smoothstep(.42,1.05,I));
  vec3 dusk=b*vec3(.80,.735,.68); vec3 col=1.-(1.-dusk)*(1.-clamp(film*min(I,1.15)*.80,0.,.97)); col=mix(col,col*vec3(1.,.90,.80),smoothstep(0.,.35,I)*(1.-smoothstep(.35,.9,I)));
  col=mix(col,vec3(1.,.90,.66),flood*.30); col+=(h(v*917.+fract(t))-.5)*.022; gl_FragColor=vec4(col,1.);
}`;
export interface Leak { touch(): void; flood(on: boolean): void; off(): void }
export function mountLeak(host: HTMLElement, wall: string): Leak {
  const none = { touch() {}, flood() {}, off() {} }; const c = canvas(host, 'fx-fill'), q = quad(c, FS); if (!q) { c.remove(); return none; } const calm = still();
  let ready = false, dead = false, heat = 0, fl = 0, want = 0, t = 14, px = .3, py = .4, gx = .3, gy = .4, ia = 1;
  const run = live(host, (_, dt) => { if (!ready) return false; if (fit(c, .75)) { const a = c.width / c.height; q.set({ asp: a, wr: ia > a ? [a / ia, 1] : [1, ia / a] }); } t += calm ? 0 : dt * .001; heat *= Math.pow(.9986, dt); fl += (want - fl) * .03; gx += (px - gx) * .04; gy += (py - gy) * .04; q.set({ t, heat, flood: fl, ptr: [gx, gy] }); q.draw(); return calm ? false : undefined; });
  const move = (e: PointerEvent) => { const b = host.getBoundingClientRect(); px = (e.clientX - b.left) / b.width; py = (e.clientY - b.top) / b.height; }; host.addEventListener('pointermove', move);
  load(wall).then(i => { if (dead) return; ia = i.naturalWidth / i.naturalHeight; q.tex('W', i); ready = true; host.classList.add('is-leaking'); run.wake(); }).catch(() => { c.remove(); });
  return { touch() { heat = Math.min(1.5, heat + .5); run.wake(); }, flood(on) { want = on ? 1 : 0; run.wake(); }, off() { dead = true; run.stop(); q.destroy(); c.remove(); host.classList.remove('is-leaking'); host.removeEventListener('pointermove', move); } };
}

/** Puts a name on the wall, a puff of paint per new letter, as large as the wall allows. Nothing is sent anywhere. */
export function signWall(name: HTMLElement, value: string) {
  const c = [...value].slice(0, 14), old = name.childElementCount; if (!c.length) { name.textContent = ''; return; }
  name.replaceChildren(...c.map((ch, i) => { const s = document.createElement('span'); s.className = i >= old ? 'js-puff' : ''; s.textContent = ch === ' ' ? '\u00a0' : ch; return s; }));
  const wall = name.parentElement!; name.style.fontSize = '160px'; name.style.fontSize = `${Math.min(wall.clientHeight * .6, 160 * wall.clientWidth * .86 / Math.max(300, name.offsetWidth)).toFixed(0)}px`;
}
