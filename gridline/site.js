"use strict";
(() => {
  // src/reveal.ts
  var VS = `attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
  var FS = `precision highp float;varying vec2 v;
uniform sampler2D A,B,M;uniform float P,K,S,F;uniform vec2 sc,of;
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
  }else{
    vec4 a=texture2D(A,c),b=texture2D(B,c);
    float t=m.r; gl_FragColor=mix(a,b,t<.004?1.:smoothstep(t,t+.035,P*1.04));
  }
}`;
  var load = (src) => new Promise((ok, no) => {
    const i = new Image();
    if (/^https?:/.test(new URL(src, document.baseURI).href)) i.crossOrigin = "anonymous";
    i.decoding = "async";
    i.onload = () => ok(i);
    i.onerror = no;
    i.src = src;
  });
  async function createReveal(canvas, o) {
    const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) return null;
    const [m, a, b] = await Promise.all([load(o.map), o.before ? load(o.before) : null, o.after ? load(o.after) : null]);
    if (gl.isContextLost()) return null;
    const sh = (t, s) => {
      const x = gl.createShader(t);
      gl.shaderSource(x, s);
      gl.compileShader(x);
      return x;
    };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.bindAttribLocation(pr, 0, "p");
    const loc = gl.getAttribLocation(pr, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = (n) => gl.getUniformLocation(pr, n);
    const tex = (unit, name, img, near, pre) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.uniform1i(U(name), unit);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, pre ? 1 : 0);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      if (img) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, near ? gl.NEAREST : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, near ? gl.NEAREST : gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    };
    tex(0, "M", m, o.kind === "sew", false);
    tex(1, "A", a, false, true);
    tex(2, "B", b, false, true);
    gl.uniform1f(U("K"), o.kind === "sew" ? 0 : o.kind === "spray" ? 1 : 2);
    const uP = U("P"), uS = U("S"), uSc = U("sc"), uOf = U("of"), uF = U("F");
    let progress = 0, sheen = -1, dead = false;
    const draw = () => {
      if (dead) return;
      gl.uniform1f(uP, progress);
      gl.uniform1f(uS, sheen);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const size = () => {
      const w = canvas.clientWidth, h = canvas.clientHeight, d = Math.min(devicePixelRatio || 1, 2);
      if (!w || !h) return;
      canvas.width = Math.round(w * d);
      canvas.height = Math.round(h * d);
      gl.viewport(0, 0, canvas.width, canvas.height);
      if (o.kind === "sew") {
        const [fx0, fy0, fx1, fy1] = o.focus ?? [0, 0, 1, 1];
        const iw = m.width, ih = m.height;
        let s = Math.max(w / iw, h / ih);
        const cap = Math.min(w * 0.92 / ((fx1 - fx0) * iw), h * 0.9 / ((fy1 - fy0) * ih));
        let free = true;
        if (s > cap) s = Math.max(cap, w / iw);
        const sx = w / (iw * s), sy = h / (ih * s);
        free = sy > 1.001;
        const cx = (fx0 + fx1) / 2, cy = (fy0 + fy1) / 2;
        const ox = sx >= 1 ? (1 - sx) / 2 : Math.min(1 - sx, Math.max(0, cx - sx / 2));
        const oy = free ? cy - sy * 0.42 : Math.min(1 - sy, Math.max(0, cy - sy / 2));
        gl.uniform2f(uSc, sx, sy);
        gl.uniform2f(uOf, ox, oy);
        gl.uniform1f(uF, free ? 0 : 1);
      } else {
        gl.uniform2f(uSc, 1, 1);
        gl.uniform2f(uOf, 0, 0);
      }
      draw();
    };
    const ro = new ResizeObserver(size);
    ro.observe(canvas);
    size();
    return {
      set(p) {
        const n = Math.min(1, Math.max(0, p));
        if (n !== progress) {
          progress = n;
          draw();
        }
      },
      sheen(s) {
        sheen = s;
        draw();
      },
      destroy() {
        dead = true;
        ro.disconnect();
        gl.getExtension("WEBGL_lose_context")?.loseContext();
      }
    };
  }
  var calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  // gridline-src/site.ts
  var A = (n) => window.RO_ASSETS?.[n] ?? `img/${n}`;
  var $ = (s, r = document) => r.querySelector(s);
  var $$ = (s, r = document) => [...r.querySelectorAll(s)];
  var still = calm();
  var clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  var tween = (ms, delay, f, done) => {
    let t0 = 0;
    const e = (t) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    const step = (n) => {
      t0 ||= n + delay;
      const t = clamp((n - t0) / ms);
      f(e(t));
      t < 1 ? requestAnimationFrame(step) : done?.();
    };
    requestAnimationFrame(step);
  };
  var canvasIn = (host) => {
    const c = document.createElement("canvas");
    c.className = "js-canvas";
    c.setAttribute("aria-hidden", "true");
    host.append(c);
    return c;
  };
  var scrolls = [];
  var queued = false;
  var run = () => {
    queued = false;
    scrolls.forEach((f) => f());
  };
  var onScroll = (f) => {
    scrolls.push(f);
    f();
  };
  addEventListener("scroll", () => {
    if (!queued) {
      queued = true;
      requestAnimationFrame(run);
    }
  }, { passive: true });
  addEventListener("resize", run);
  {
    const h = $("[data-head]");
    let last = scrollY;
    h && onScroll(() => {
      const y = scrollY;
      if (Math.abs(y - last) < 6) return;
      h.classList.toggle("js-up", y > last && y > 160);
      last = y;
    });
  }
  {
    const host = $("[data-spray]"), im = host?.querySelector("img"), script = $("[data-script]");
    if (host && im && !still) {
      const c = canvasIn(host);
      im.style.opacity = "0";
      if (script) script.style.clipPath = "inset(-20% 100% -20% 0)";
      let ok = false;
      const end = () => {
        im.style.opacity = "";
        c.remove();
        if (script) script.style.clipPath = "";
      };
      const safe = setTimeout(() => ok || end(), 3500);
      createReveal(c, { kind: "spray", map: A("spray-map.png") }).then((r) => {
        if (!r) return end();
        ok = true;
        clearTimeout(safe);
        tween(2300, 350, (v) => r.set(v), () => {
          im.style.opacity = "";
          c.remove();
          r.destroy();
        });
        if (script) tween(1200, 2e3, (v) => {
          script.style.clipPath = `inset(-20% ${100 - v * 100}% -20% 0)`;
        }, () => {
          script.style.clipPath = "";
        });
      }).catch(end);
    }
  }
  {
    const o = $("[data-orn]");
    if (o && !still) {
      o.style.clipPath = "inset(-10% 50%)";
      tween(1100, 3e3, (v) => {
        o.style.clipPath = `inset(-10% ${50 - v * 50}%)`;
      }, () => {
        o.style.clipPath = "";
      });
    }
  }
  {
    const sec = $("[data-sew]"), im = sec?.querySelector("img"), txt = $(".sewn-text") ?? sec?.querySelector("div > div");
    if (sec && im && !still) {
      const pin = im.parentElement;
      const io = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        const c = document.createElement("canvas");
        c.className = "js-canvas";
        im.after(c);
        const h0 = sec.offsetHeight, above = sec.getBoundingClientRect().top < 0;
        sec.classList.add("js-live");
        if (above) scrollBy(0, sec.offsetHeight - h0);
        const off = () => {
          sec.classList.remove("js-live");
          c.remove();
        };
        createReveal(c, { kind: "sew", before: A("emblem-chalk.webp"), after: A("emblem-sewn.webp"), map: A("emblem-map.png"), focus: [0.335, 0.055, 0.725, 0.885] }).then((r) => {
          if (!r) return off();
          let cur = 0, raf = 0, shone = false;
          const goal = () => {
            const b = sec.getBoundingClientRect();
            return clamp((-b.top + innerHeight * 0.25) / ((b.height - innerHeight) * 0.9 + innerHeight * 0.25));
          };
          const tick = () => {
            const g = goal();
            cur += (g - cur) * 0.16;
            if (Math.abs(g - cur) < 6e-4) cur = g;
            r.set(cur);
            txt?.classList.toggle("is-in", cur > 0.9);
            if (cur > 0.995 && !shone) {
              shone = true;
              tween(1500, 0, (v) => r.sheen(-0.1 + v * 1.6), () => r.sheen(-1));
            }
            if (cur < 0.9) shone = false;
            raf = cur === g ? 0 : requestAnimationFrame(tick);
          };
          onScroll(() => {
            const b = sec.getBoundingClientRect();
            if (b.top < innerHeight && b.bottom > 0 && !raf) raf = requestAnimationFrame(tick);
            else if (b.bottom <= 0 && cur !== 1 && !raf) raf = requestAnimationFrame(tick);
          });
        }).catch(off);
        void pin;
      }, { root: document, rootMargin: "120% 0px" });
      io.observe(sec);
    }
  }
  if (!still) $$("[data-write]").forEach((p) => {
    p.classList.add("js-write");
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        io.disconnect();
        p.classList.add("is-in");
      }
    }, { threshold: 0.38 });
    setTimeout(() => io.observe(p), scrollY < 40 && $("[data-spray]") ? 2600 : 0);
  });
  $$("[data-threads]").forEach((host) => {
    const c = document.createElement("canvas");
    c.className = "js-threads";
    c.setAttribute("aria-hidden", "true");
    host.prepend(c);
    const x = c.getContext("2d");
    const level = parseFloat(host.dataset.threads || ".5");
    let w = 0, h = 0, raf = 0, on = false, t = 0, mx = 0.5, my = 0.5, pull = 0, want = 0;
    const N = 9;
    const draw = () => {
      x.clearRect(0, 0, w, h);
      pull += (want - pull) * 0.07;
      const small = w < 760, base0 = level + (small ? 0.08 : 0);
      for (let i = 0; i < N; i++) {
        const k = i / (N - 1) - 0.5;
        x.beginPath();
        for (let px = -10; px <= w + 10; px += 8) {
          const u = px / w, loose = 35e-4 + Math.pow(Math.max(u, 0), 2.2) * 0.05;
          const base = base0 + (small ? 0.07 : 0.2) * Math.sin(u * 3.4 + 0.5 + t * 0.05) * (1 - 0.25 * u) + 0.03 * Math.sin(u * 8 + t * 0.11);
          const bow = Math.exp(-Math.pow((u - mx) * 5, 2)) * (my - base) * 0.55 * pull;
          const y = (base + bow + k * loose * 2 + Math.sin(px * 0.035 + i * 1.7) * 22e-4 + k * u * 0.04 * Math.sin(t * 0.13 + i)) * h;
          px < -5 ? x.moveTo(px, y) : x.lineTo(px, y);
        }
        x.lineWidth = i % 3 === 1 ? 1.5 : 1;
        x.strokeStyle = ["#C9A74C", "#E3C778", "#8F7330"][i % 3];
        x.globalAlpha = 0.55 + 0.4 * (1 - Math.abs(k) * 1.4);
        x.stroke();
      }
      x.globalAlpha = 1;
    };
    const size = () => {
      const d = Math.min(devicePixelRatio || 1, 2);
      w = c.clientWidth;
      h = c.clientHeight;
      c.width = w * d;
      c.height = h * d;
      x.setTransform(d, 0, 0, d, 0, 0);
      draw();
    };
    new ResizeObserver(size).observe(c);
    const tick = () => {
      t += 0.03;
      draw();
      raf = on ? requestAnimationFrame(tick) : 0;
    };
    new IntersectionObserver(([e]) => {
      on = e.isIntersecting;
      if (on && !raf && !still) raf = requestAnimationFrame(tick);
    }).observe(c);
    host.addEventListener("pointermove", (e) => {
      const r = c.getBoundingClientRect();
      mx = (e.clientX - r.left) / r.width;
      my = (e.clientY - r.top) / r.height;
      want = 1;
    });
    host.addEventListener("pointerleave", () => {
      want = 0;
    });
  });
  {
    const host = $("[data-arch]"), path = host?.querySelector("textPath"), text = path?.parentElement;
    if (host && path) {
      const phrase = "Stay True. Stay Righteous.   ";
      const src = path.textContent.trim();
      const unit = src.startsWith("Stay True. Stay Righteous.") ? phrase : src + "   ";
      document.fonts.ready.then(() => {
        path.textContent = unit;
        const step = text.getComputedTextLength();
        if (!step) return;
        path.textContent = unit.repeat(Math.ceil(1800 / step) + 2);
        let off = -step * 0.4, v = 0, last = scrollY, raf = 0;
        const put = () => path.setAttribute("startOffset", `${(off % step + step) % step - step}px`);
        put();
        if (still) return;
        const tick = () => {
          v *= 0.93;
          off -= v;
          put();
          raf = Math.abs(v) > 0.02 ? requestAnimationFrame(tick) : 0;
        };
        onScroll(() => {
          const d = scrollY - last;
          last = scrollY;
          const b = host.getBoundingClientRect();
          if (b.top > innerHeight || b.bottom < 0) return;
          v = clamp(v + d * 0.045, -26, 26);
          if (!raf) raf = requestAnimationFrame(tick);
        });
      });
    }
  }
  {
    const sec = $("[data-shift]");
    if (sec && !still) {
      const p = $("p.bl", sec), logo = $(".shift-logo", sec), cap = $(".shift-caption", sec), caps = (sec.dataset.captions || "").split("|");
      const parts = [["R", [1, 1, 1]], ["y", [1, 0, 0]], ["igh", [0, 1, 1]], ["t", [1, 1, 1]], ["eous ", [0, 1, 0]], ["One", [1, 1, 1]]];
      p.setAttribute("aria-hidden", "true");
      p.style.display = "flex";
      p.innerHTML = "";
      const el = parts.map(([c, on], i) => {
        const o = document.createElement("span");
        o.className = "js-part";
        const n = document.createElement("span");
        n.textContent = c;
        o.append(n);
        if (on[0]) {
          o.classList.add("js-tag");
          o.style.animationDelay = `${0.25 + i * 0.16}s`;
        }
        p.append(o);
        return o;
      });
      const NS = "http://www.w3.org/2000/svg";
      const svg = document.createElementNS(NS, "svg");
      svg.setAttribute("class", "js-defs");
      svg.setAttribute("aria-hidden", "true");
      svg.innerHTML = '<filter id="js-spray" x="-12%" y="-25%" width="124%" height="160%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4" result="n"/><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="9" result="w"/><feDisplacementMap in="SourceGraphic" in2="w" scale="5" xChannelSelector="R" yChannelSelector="G" result="d"/><feGaussianBlur in="d" stdDeviation="1.1" result="core"/><feGaussianBlur in="SourceAlpha" stdDeviation="15" result="fog"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0.03 0 0 0 0 0.03 0 0 0 0 0.03 0 0 0 11 -5.6" result="dots"/><feComposite in="dots" in2="fog" operator="arithmetic" k1="1.5" k2="0" k3="0" k4="0" result="mist"/><feMerge><feMergeNode in="mist"/><feMergeNode in="core"/></feMerge></filter>';
      sec.append(svg);
      {
        const k = clamp(parseFloat(getComputedStyle(p).fontSize) / 230, 0.3, 1.1), q = (t, at, v) => svg.querySelector(t)?.setAttribute(at, v.toFixed(2));
        q("feDisplacementMap", "scale", 5 * k + 1);
        q("feGaussianBlur[result=core]", "stdDeviation", 1.1 * k);
        q("feGaussianBlur[result=fog]", "stdDeviation", 15 * k);
      }
      const drips = document.createElement("i");
      drips.className = "js-drips";
      drips.innerHTML = [[7.5, 11, 1], [27, 16, 1.5], [43.5, 8, 0.9], [60, 19, 1.7], [88, 13, 1.1]].map(([x, h, w], i) => `<b style="left:${x}%;--h:${h}cqw;width:${w * 0.55}cqw;transition-delay:${i * 0.12}s"></b>`).join("");
      p.append(drips);
      sec.classList.add("js-live");
      let s = -1;
      onScroll(() => {
        const b = sec.getBoundingClientRect(), q = -b.top / Math.max(1, b.height - innerHeight), n = q < 0.3 ? 0 : q < 0.68 ? 1 : 2;
        if (n === s) return;
        s = n;
        el.forEach((o, i) => o.classList.toggle("is-on", !!parts[i][1][n]));
        sec.dataset.step = String(n);
        if (cap) cap.textContent = caps[n] || "";
      });
      void logo;
    }
  }
  {
    const sec = $("[data-walk]"), pin = sec?.firstElementChild;
    if (sec && pin && !still && matchMedia("(min-width: 992px) and (min-height: 600px)").matches) {
      const items = $$(".rail-item", sec), ims = items.map((i) => i.querySelector("img")), tx = items.map((i) => i.querySelector(".rail-text"));
      sec.classList.add("js-walk");
      const big = ims.map((im) => {
        const c = im.cloneNode();
        c.className = "js-walker";
        c.alt = "";
        c.style.cssText = "";
        c.setAttribute("aria-hidden", "true");
        pin.append(c);
        return c;
      });
      let W = 0, slot = [], pw = 0, ph = 0, cur = -1, raf = 0, skip = false;
      const size = () => {
        const b = pin.getBoundingClientRect();
        pw = b.width;
        ph = b.height;
        W = Math.min(ph * 1.5, pw * 0.95);
        items.forEach((i) => {
          i.style.transition = "none";
          i.style.transform = i.classList.contains("rail-low") ? "" : "none";
        });
        slot = ims.map((im) => {
          const r = im.getBoundingClientRect();
          return { x: r.left - b.left + r.width / 2, y: r.top - b.top + r.height / 2, s: r.width / W };
        });
        items.forEach((i) => {
          i.style.transition = "";
          i.style.transform = "";
        });
        big.forEach((c) => {
          c.style.width = `${W}px`;
        });
        cur = -1;
      };
      const io = (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, out = (t) => 1 - Math.pow(1 - t, 3);
      const N = items.length, gap = 0.22, len = 0.33;
      const goal = () => {
        const b = sec.getBoundingClientRect();
        return skip ? 1 : clamp(-b.top / Math.max(1, b.height - ph));
      };
      const put = (q) => {
        big.forEach((c, i) => {
          let t = clamp((q - i * gap) / len);
          if (i === 0) t = 0.48 + t * 0.52;
          const a = out(clamp(t / 0.42)), r = io(clamp((t - 0.5) / 0.5));
          const x = pw * 1.75 + (pw / 2 - pw * 1.75) * a, y = ph * 0.66;
          const X = x + (slot[i].x - x) * r, Y = y + (slot[i].y - y) * r, S = 1 + (slot[i].s - 1) * r;
          const home = r > 0.998;
          c.style.transform = `translate(${X}px,${Y}px) translate(-50%,-50%) scale(${S}) rotate(${(1 - a) * 5 - Math.sin(r * Math.PI) * 2.2}deg)`;
          c.style.visibility = home || t <= 0 ? "hidden" : "visible";
          ims[i].style.opacity = home ? "1" : "0";
          tx[i].style.opacity = String(clamp((r - 0.85) / 0.15));
          items[i].classList.toggle("is-home", home);
        });
      };
      const tick = () => {
        const g = goal();
        if (cur < 0) cur = g;
        cur += (g - cur) * 0.17;
        if (Math.abs(g - cur) < 5e-4) cur = g;
        put(cur);
        raf = cur === g ? 0 : requestAnimationFrame(tick);
      };
      const kick = () => {
        const b = sec.getBoundingClientRect();
        if (!raf && b.top < innerHeight && (b.bottom > 0 || cur < 1)) raf = requestAnimationFrame(tick);
      };
      const start = () => {
        size();
        put(goal());
        cur = goal();
        onScroll(kick);
      };
      Promise.all(ims.map((i) => i.decode().catch(() => 0))).then(start);
      addEventListener("resize", () => {
        if (slot.length) {
          size();
          put(goal());
          cur = goal();
        }
      });
      sec.addEventListener("focusin", () => {
        skip = true;
        kick();
      });
      sec.addEventListener("focusout", () => {
        skip = false;
        kick();
      });
    }
  }
  if (!still) $$("[data-word]").forEach((h) => {
    const id = h.dataset.word;
    if (id === "loyalty") return;
    const L = $$("path", h);
    L.forEach((s) => s.classList.add("js-letter"));
    if (id === "respect") {
      const lift = (hot) => L.forEach((s, i) => {
        const r = Math.max(0, 1 - Math.abs(i - hot) * 0.38);
        s.style.transform = r ? `translateY(${-44 * r}px)` : "";
      });
      L.forEach((s, i) => s.addEventListener("pointerenter", () => lift(i)));
      h.addEventListener("pointerleave", () => lift(-9));
    } else {
      const k = [-0.9, 0.6, -0.4, 1, -0.7, 0.5, -1, 0.8, -0.3];
      L.forEach((s) => {
        s.style.transitionDuration = ".12s";
      });
      onScroll(() => {
        const o = clamp((h.getBoundingClientRect().top - innerHeight * 0.3) / (innerHeight * 0.6));
        L.forEach((s, i) => {
          const d = o * k[i % 9];
          s.style.transform = d ? `translateY(${d * 78}px) rotate(${d * 7}deg)` : "";
        });
      });
    }
  });
  {
    const host = $("[data-print]"), im = host?.querySelector("img");
    if (host && im && !still) {
      const c = canvasIn(host), s = host.dataset.print;
      createReveal(c, { kind: "print", before: A(`${s}-blank.webp`), after: A(`${s}-back.webp`), map: A(`${s}-map.png`) }).then((r) => {
        if (!r) {
          host.classList.add("is-inked");
          return c.remove();
        }
        im.style.opacity = "0";
        host.classList.add("is-inked");
        r.set(0);
        tween(1900, 650, (v) => r.set(v), () => {
          im.style.opacity = "";
          c.remove();
          r.destroy();
        });
      }).catch(() => {
        c.remove();
        host.classList.add("is-inked");
      });
      setTimeout(() => host.classList.add("is-inked"), 2500);
    } else host?.classList.add("is-inked");
    $$(".rail-link, .item-pic, .next").forEach((a) => a.addEventListener("pointerenter", () => {
      new Image().src = A(a.getAttribute("href").replace(".html", "-blank.webp"));
    }, { once: true }));
    const turn = $("[data-turn]"), inn = turn?.firstElementChild;
    if (turn && inn) {
      let a = 0, v = 0, to = 0, raf = 0, last = 0, g = null;
      const btn = $$("[data-face]");
      const put = () => {
        inn.style.transform = `rotateY(${a}deg)`;
        turn.style.filter = `brightness(${0.55 + 0.45 * Math.abs(Math.cos(a * Math.PI / 180))})`;
      };
      const isF = (d) => Math.abs(Math.round(d / 180)) % 2 === 1;
      const mark = () => btn.forEach((b) => {
        const on = b.dataset.face === "front" === isF(to);
        b.setAttribute("aria-pressed", String(on));
        b.classList.toggle("seg-on", on);
      });
      const tick = (n) => {
        const dt = Math.min(0.032, (n - (last || n)) / 1e3);
        last = n;
        for (let i = 0; i < 2; i++) {
          v += ((to - a) * 54 - v * 13) * dt / 2;
          a += v * dt / 2;
        }
        if (Math.abs(to - a) < 0.05 && Math.abs(v) < 0.5) {
          a = to;
          v = 0;
          raf = 0;
          last = 0;
          put();
          turn.style.filter = "";
          return;
        }
        put();
        raf = requestAnimationFrame(tick);
      };
      const go = (t, vel = v) => {
        to = t;
        mark();
        if (still) {
          a = to;
          put();
          turn.style.filter = "";
          return;
        }
        v = vel;
        if (!raf) raf = requestAnimationFrame(tick);
      };
      const snap = (d) => Math.round(d / 180) * 180;
      btn.forEach((b) => b.addEventListener("click", () => {
        if (b.dataset.face === "front" !== isF(to)) go(isF(to) ? to - 180 : to + 180);
      }));
      turn.addEventListener("dragstart", (e) => e.preventDefault());
      turn.addEventListener("pointerdown", (e) => {
        if (e.button) return;
        turn.setPointerCapture(e.pointerId);
        cancelAnimationFrame(raf);
        raf = 0;
        last = 0;
        g = { x: e.clientX, b: a, m: false, v: 0, t: performance.now(), l: a };
      });
      turn.addEventListener("pointermove", (e) => {
        if (!g) return;
        const d = e.clientX - g.x;
        if (!g.m && Math.abs(d) < 6) return;
        g.m = true;
        const n = performance.now();
        a = g.b + d / turn.clientWidth * 200;
        g.v = (a - g.l) / Math.max(8, n - g.t) * 1e3;
        g.l = a;
        g.t = n;
        put();
      });
      const up = () => {
        if (!g) return;
        const q = g;
        g = null;
        q.m ? go(snap(a + q.v * 0.14), q.v) : go(isF(to) ? to - 180 : to + 180, 0);
      };
      turn.addEventListener("pointerup", up);
      turn.addEventListener("pointercancel", up);
    }
  }
  {
    const list = $("[data-items]"), q = $("[data-search]"), none = $("[data-none]");
    if (list && q) {
      let grid = false;
      const show = () => {
        const w = q.value.trim().toLowerCase();
        let n = 0;
        for (const li of list.children) {
          const hit = (li.dataset.words || "").includes(w);
          li.hidden = !hit;
          n += +hit;
        }
        list.classList.toggle("is-grid", grid || !!w);
        if (none) none.hidden = n > 0;
      };
      q.addEventListener("input", show);
      $("[data-clear]")?.addEventListener("click", () => {
        q.value = "";
        show();
        q.focus();
      });
      const bs = $$("[data-layout]");
      bs.forEach((b) => b.addEventListener("click", () => {
        grid = b.dataset.layout === "grid";
        bs.forEach((x) => {
          x.setAttribute("aria-pressed", String(x === b));
          x.classList.toggle("seg-on", x === b);
        });
        show();
      }));
      $$("[data-side]", list).forEach((b) => b.addEventListener("click", () => {
        const f = b.closest("li").querySelector(".item-pic").classList.toggle("is-front");
        b.textContent = f ? "See the back" : "See the front";
      }));
    }
  }
  var links = [["Home", "index.html"], ["Shop", "shop.html"], ["About", "about.html"], ["Values", "values.html"], ["Contact", "contact.html"]];
  var here = location.pathname.split("/").pop() || "index.html";
  var dialog = (cls, label) => {
    const d = document.createElement("dialog");
    d.className = cls;
    d.setAttribute("aria-label", label);
    document.body.append(d);
    d.addEventListener("click", (e) => {
      const t = e.target;
      if (t === d || t.closest("[data-x]") || t.closest("a")) d.close();
    });
    return d;
  };
  {
    const b = $("[data-menu]");
    if (b) {
      const d = dialog("js-menu", "Menu");
      d.innerHTML = `<button class="js-close" type="button" data-x>Close</button><nav>${links.map(([n, h]) => `<a href="${h}"${h === here ? ' aria-current="page"' : ""}>${n}</a>`).join("")}</nav>`;
      const s = $(".socials");
      if (s) {
        const c = s.cloneNode(true);
        c.className = "socials";
        d.append(c);
      }
      b.addEventListener("click", () => d.showModal());
    }
  }
  {
    const btn = $("[data-cart]");
    if (btn) {
      const KEY = "rightone-cart";
      let lines = [];
      try {
        const v = JSON.parse(localStorage.getItem(KEY) || "[]");
        if (Array.isArray(v)) lines = v;
      } catch {
      }
      const d = dialog("js-cart", "Your cart");
      const mk = (tag, cls = "", text = "") => {
        const e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text) e.textContent = text;
        return e;
      };
      const render = () => {
        try {
          localStorage.setItem(KEY, JSON.stringify(lines));
        } catch {
        }
        const n = lines.reduce((a, l) => a + l.qty, 0);
        const c = $("[data-count]");
        if (c) c.textContent = String(n);
        btn.classList.toggle("has-items", n > 0);
        const box = mk("div", "js-cart-in"), top = mk("div", "js-cart-top"), x = mk("button", "js-close", "Close");
        x.dataset.x = "";
        top.append(mk("h2", "bl", "Your cart"), x);
        box.append(top);
        if (!lines.length) {
          const e = mk("div", "js-cart-empty"), a = mk("a", "btn", "Shop the Collection");
          a.href = "shop.html";
          e.append(mk("p", "", "Nothing in here yet."), a);
          box.append(e);
        } else {
          const ul = mk("ul", "js-cart-lines");
          lines.forEach((l, i) => {
            const li = mk("li"), im = document.createElement("img");
            im.src = A(`${l.slug}-back.webp`);
            im.alt = "";
            im.width = im.height = 96;
            const mid = mk("div"), a = mk("a", "st", l.name);
            a.href = `${l.slug}.html`;
            const q = mk("div", "qty");
            const step = (t, by, lab) => {
              const b2 = mk("button", "qty-btn", t);
              b2.setAttribute("aria-label", lab);
              b2.addEventListener("click", (e) => {
                e.stopPropagation();
                l.qty = Math.min(9, l.qty + by);
                if (l.qty < 1) lines.splice(i, 1);
                render();
              });
              return b2;
            };
            q.append(step("−", -1, l.qty > 1 ? `One less ${l.name}` : `Remove ${l.name}`), mk("span", "qty-num", String(l.qty)), step("+", 1, `One more ${l.name}`));
            mid.append(a, mk("p", "", `${l.colour}, size ${l.size}`), q);
            const r = mk("div", "js-cart-right"), pr = mk("p", "price");
            pr.append(mk("span", l.note ? "price-amount" : "", l.price));
            if (l.note) pr.append(mk("span", "price-note", l.note));
            const rm = mk("button", "st plain", "Remove");
            rm.setAttribute("aria-label", `Remove ${l.name}, size ${l.size}`);
            rm.addEventListener("click", (e) => {
              e.stopPropagation();
              lines.splice(i, 1);
              render();
            });
            r.append(pr, rm);
            li.append(im, mid, r);
            ul.append(li);
          });
          const f = mk("div", "js-cart-foot"), b = mk("button", "btn btn-off", "Checkout opens when the shop is connected");
          b.disabled = true;
          f.append(mk("p", "", "Delivery and the order total will show here before anyone pays."), b);
          box.append(ul, f);
        }
        d.replaceChildren(box);
      };
      render();
      btn.addEventListener("click", () => d.showModal());
      const p = $("[data-product]"), add = $("[data-add]");
      if (p && add) {
        const num = $("[data-qty]"), err = $("[data-size-error]");
        let q = 1;
        const set = (n) => {
          q = clamp(n, 1, 9);
          num.textContent = String(q);
        };
        $("[data-less]")?.addEventListener("click", () => set(q - 1));
        $("[data-more]")?.addEventListener("click", () => set(q + 1));
        $$("input[name=size]").forEach((r) => r.addEventListener("change", () => {
          if (err) err.hidden = true;
        }));
        add.addEventListener("click", () => {
          const s = $("input[name=size]:checked");
          if (!s) {
            if (err) err.hidden = false;
            return;
          }
          const { product: slug = "", title = "", colour = "" } = p.dataset;
          const old = lines.find((l) => l.slug === slug && l.size === s.value);
          if (old) old.qty = Math.min(9, old.qty + q);
          else lines.push({ slug, name: title, colour, size: s.value, qty: q, price: $(".price-amount", p)?.textContent || $(".price", p)?.textContent || "", note: $(".price-note", p)?.textContent || "", img: "" });
          render();
          d.showModal();
        });
      }
    }
  }
  {
    const name = $("[data-name]"), first = $("[data-form=list] [name=first]");
    if (name && first) {
      const hint = name.textContent;
      first.addEventListener("input", () => {
        const c = [...first.value].slice(0, 14), old = name.querySelectorAll("span").length;
        name.classList.toggle("has-name", !!c.length);
        name.style.fontSize = c.length ? `min(${Math.min(19, 92 / Math.max(4, c.length * 0.62)).toFixed(1)}cqw, 15rem)` : "";
        if (!c.length) {
          name.textContent = hint;
          return;
        }
        name.replaceChildren(...c.map((ch, i) => {
          const s = document.createElement("span");
          s.className = i >= old ? "js-puff" : "";
          s.textContent = ch === " " ? " " : ch;
          return s;
        }));
      });
    }
    $$("[data-form]").forEach((f) => {
      const done = f.parentElement.querySelector("[data-done]");
      f.addEventListener("submit", (e) => {
        e.preventDefault();
        f.querySelectorAll(".err").forEach((x) => x.remove());
        let bad = null;
        f.querySelectorAll("[data-need]").forEach((i) => {
          const ok = i.type === "checkbox" ? i.checked : i.type === "email" ? /^\S+@\S+\.\S+$/.test(i.value) : !!i.value.trim();
          i.toggleAttribute("aria-invalid", false);
          if (ok) return;
          i.setAttribute("aria-invalid", "true");
          const m = document.createElement("em");
          m.className = "err";
          m.id = `err-${i.name}`;
          m.textContent = i.dataset.need;
          i.setAttribute("aria-describedby", m.id);
          i.type === "checkbox" ? i.closest("label").after(m) : i.after(m);
          bad ??= i;
        });
        if (bad) return bad.focus();
        f.hidden = true;
        if (done) done.hidden = false;
        if (f.dataset.form === "list") name?.classList.add("is-gold");
      });
      done?.querySelector("[data-again]")?.addEventListener("click", () => {
        f.reset();
        f.hidden = false;
        done.hidden = true;
        name?.classList.remove("is-gold");
        first?.dispatchEvent(new Event("input"));
      });
    });
  }
})();
