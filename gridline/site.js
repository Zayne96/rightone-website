"use strict";
(() => {
  // src/reveal.ts
  var VS = `attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
  var FS = `precision highp float;varying vec2 v;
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
  var load = (src) => new Promise((ok, no) => {
    const i = new Image();
    if (/^https?:/.test(new URL(src, document.baseURI).href)) i.crossOrigin = "anonymous";
    i.decoding = "async";
    i.onload = () => ok(i);
    i.onerror = no;
    i.src = src;
  });
  async function createReveal(canvas2, o) {
    const gl = canvas2.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });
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
    gl.uniform1f(U("K"), { sew: 0, spray: 1, print: 2, stitch: 3 }[o.kind]);
    gl.uniform2f(U("ms"), m.naturalWidth, m.naturalHeight);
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
      const w = canvas2.clientWidth, h = canvas2.clientHeight, d = Math.min(devicePixelRatio || 1, 2);
      if (!w || !h) return;
      canvas2.width = Math.round(w * d);
      canvas2.height = Math.round(h * d);
      gl.viewport(0, 0, canvas2.width, canvas2.height);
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
    ro.observe(canvas2);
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

  // src/strokes.ts
  var strokes = { "ryt": { "w": 1400, "h": 431, "s": [[25, 64, 5.4, 27, 57, 5.7, 36, 44, 7.9, 42, 40, 9.7, 49, 36, 12, 56, 34, 14.3, 63, 34, 16.9, 71, 35, 19.9, 78, 37, 22.7, 91, 46, 28.9, 95, 52, 30.9, 98, 59, 31.5, 99, 74, 31.9, 99, 127, 32.3, 99, 165, 32.5, 95, 180, 36, 96, 187, 35.7, 99, 202, 32.4, 99, 255, 32.3, 99, 286, 32.3, 100, 293, 33.3], [26, 233, 1.7, 22, 227, 5.1, 22, 219, 7.2, 23, 212, 9.4, 30, 198, 15.5, 34, 192, 18.8, 40, 188, 21.5, 48, 185, 23.6, 63, 183, 25.3, 78, 183, 28.1, 93, 183, 36.7], [101, 294, 33.2, 115, 302, 28, 129, 308, 27.4, 145, 311, 29.4, 159, 317, 30.7], [213, 56, 31.9, 245, 101, 32.2], [245, 102, 31.5, 241, 134, 10.3, 238, 142, 6.7, 220, 158, 6.5, 216, 165, 9.3, 215, 173, 14.4, 216, 189, 27.5], [217, 191, 29.3, 229, 201, 30.5, 237, 214, 30.6, 243, 227, 29.9, 257, 278, 29.3, 268, 306, 30.8, 272, 313, 31, 278, 316, 27.6, 301, 318, 12.7, 308, 318, 8, 315, 315, 5.8, 333, 301, 5.4, 338, 295, 4.1, 341, 288, 1.2], [0, 360, 1.5, 6, 356, 5.1, 27, 334, 8.7, 39, 325, 10.7, 52, 317, 13, 74, 310, 17.3, 88, 304, 23.2, 100, 295, 32.6], [101, 88, 31.3, 124, 88, 10.6, 132, 87, 6.9, 144, 78, 5.9, 151, 74, 8.3], [155, 26, 6.5, 155, 48, 6.5, 156, 63, 8.1, 154, 70, 7.4, 154, 78, 7.5, 155, 108, 6.5, 155, 161, 6.5, 155, 198, 6.6, 157, 206, 8.5, 156, 213, 7.4, 154, 243, 6.5, 154, 280, 6.5, 153, 288, 8.9, 149, 302, 21.5, 146, 309, 28.3], [158, 63, 7.9, 165, 60, 5.5, 172, 54, 5.3, 179, 52, 7.9, 210, 55, 30.6], [159, 207, 8.6, 167, 203, 6.2, 174, 198, 6.7, 181, 195, 9.5, 198, 192, 18.1, 215, 191, 28.2], [160, 317, 30.3, 175, 315, 22.8, 206, 313, 5.3, 212, 310, 3.9, 230, 296, 4.2, 238, 293, 8.5, 245, 290, 15.3, 256, 280, 28], [436, 151, 1.5, 466, 156, 21.3, 474, 158, 25.6, 483, 169, 26.8, 487, 176, 28.4, 489, 183, 30.1, 489, 221, 30.1, 489, 228, 30.1, 489, 281, 30.1, 489, 312, 30.6, 493, 326, 31.1, 498, 340, 30, 494, 355, 20.2, 484, 375, 9.2, 474, 387, 5.4, 468, 391, 5, 461, 395, 6.1, 454, 396, 9.3, 431, 395, 22.4, 424, 396, 26.5, 416, 394, 26.8, 402, 390, 24.1, 387, 389, 20.8, 372, 392, 17, 358, 397, 12.4, 346, 406, 8.1, 340, 411, 6.1, 333, 414, 1.5], [368, 157, 25.6, 377, 169, 26.7, 380, 176, 27.2, 381, 183, 26.9, 380, 206, 26.9, 380, 259, 26.9, 381, 289, 28.1], [382, 290, 28.2, 393, 300, 27.1, 412, 313, 27.4, 419, 316, 26.7, 450, 316, 10, 457, 316, 6.8, 465, 315, 8.7, 488, 312, 29.5], [319, 170, 1.5, 323, 163, 5.3, 329, 158, 5.7, 336, 155, 6.6, 343, 154, 9.4, 366, 156, 24.9], [622, 88, 4.9, 600, 141, 27.6, 598, 149, 31.3, 593, 156, 33.3], [593, 157, 33.4, 596, 172, 31.2, 596, 225, 30.1, 597, 270, 30.1, 596, 292, 30.1, 595, 300, 30.3], [596, 301, 30.1, 605, 314, 27.2, 611, 319, 25.8, 643, 324, 7.5, 650, 322, 5.2, 658, 319, 5.3, 661, 312, 1.5], [544, 313, 5, 557, 306, 5.8, 564, 304, 8.3, 572, 304, 12.7, 587, 303, 23.3, 594, 301, 29.3], [600, 148, 30.1, 616, 148, 17.2, 624, 148, 13.5, 648, 148, 12.9, 655, 146, 11.3, 677, 136, 1.4], [805, 0, 1.7, 801, 6, 6.1, 777, 24, 10.1, 751, 52, 14.9, 747, 58, 16.2, 744, 65, 18.1, 735, 77, 18.5, 728, 91, 20.2, 720, 112, 22.6, 713, 142, 25.5, 711, 172, 27.9, 714, 209, 29.9, 721, 238, 31.5, 726, 253, 31.5, 736, 273, 32, 749, 292, 32.2, 764, 309, 32.2, 782, 322, 31, 796, 330, 29.8, 810, 334, 28.2, 825, 337, 26.6, 848, 336, 22.7, 862, 333, 20.1, 884, 326, 16.1, 903, 315, 13.5, 916, 306, 12.5, 926, 295, 11.7, 941, 278, 12.1, 956, 251, 13.8, 963, 230, 16.5, 969, 200, 20.8, 970, 185, 22.7, 969, 178, 24.3, 969, 163, 25.4, 965, 140, 27.2, 958, 119, 28.7, 952, 105, 29.4, 936, 80, 29.9, 921, 63, 30, 903, 48, 29.2, 891, 39, 28.3, 876, 38, 22.6, 846, 37, 9.4, 838, 38, 7, 832, 42, 8.5, 811, 73, 28.4, 810, 80, 29, 811, 103, 29, 810, 156, 29, 810, 179, 29, 808, 186, 27.1, 792, 211, 10.4, 786, 216, 7.1, 780, 220, 6.2, 752, 232, 6.3, 745, 235, 10.4, 738, 238, 17, 727, 248, 29.6], [746, 65, 16.8, 753, 68, 11.3, 760, 69, 7.7, 768, 67, 6.3, 782, 62, 7, 789, 63, 10.7, 796, 66, 16, 809, 74, 28.3], [880, 41, 22.8, 875, 46, 16.6, 870, 52, 10.8, 867, 59, 7.3, 866, 89, 6.5, 867, 142, 6.5, 866, 157, 6.5, 866, 164, 6.5, 868, 172, 8.1, 866, 186, 6.5, 867, 209, 6.5, 868, 216, 7.9, 866, 239, 6.5, 866, 291, 6.5, 867, 314, 7.2, 868, 321, 11.4, 869, 329, 18], [870, 172, 8, 877, 170, 6.3, 926, 146, 6.5, 932, 142, 6.6, 939, 139, 8.2, 947, 137, 13.6, 954, 134, 20.4, 960, 129, 26.5], [870, 219, 8.4, 877, 217, 6.6, 925, 193, 6.3, 945, 183, 6.5, 952, 182, 9.8, 967, 179, 23.1], [1059, 174, 28.5, 1074, 171, 15.2, 1082, 170, 10.3, 1089, 167, 7.9, 1101, 158, 7.7, 1108, 154, 9.3, 1115, 153, 12.8, 1130, 154, 22, 1137, 156, 24.4, 1160, 177, 25.3, 1164, 182, 26.1], [1058, 175, 29.4, 1058, 198, 29, 1058, 206, 29, 1058, 260, 29, 1059, 306, 29.7, 1059, 314, 31, 1062, 321, 27.7, 1063, 344, 10.5], [1125, 317, 1.5, 1156, 316, 22.9, 1164, 314, 29, 1171, 318, 30, 1187, 320, 20.9, 1195, 320, 16.3, 1202, 321, 11.3, 1210, 319, 8, 1224, 311, 7.6], [1165, 184, 26.1, 1164, 237, 25.8, 1165, 290, 25.8, 1165, 305, 27.2, 1166, 313, 30.1], [994, 172, 1.5, 998, 165, 5.4, 1005, 160, 5.7, 1012, 157, 7.1, 1029, 157, 16.3, 1045, 158, 27.1], [1166, 183, 25, 1181, 174, 10.4, 1189, 171, 6.6, 1202, 159, 6.2], [1359, 181, 26.7, 1342, 157, 26.4, 1320, 151, 12.1, 1312, 150, 7.8, 1305, 151, 5.5, 1298, 154, 5.7, 1293, 160, 7.9, 1273, 192, 27.2, 1272, 199, 29, 1272, 252, 29, 1272, 275, 29, 1273, 282, 29.9], [1274, 285, 30.1, 1286, 297, 28.5, 1315, 317, 29.5], [1232, 313, 5.9, 1244, 302, 6.5, 1251, 298, 8.7, 1264, 288, 21, 1271, 285, 28.3], [1274, 243, 28.5, 1289, 243, 14.7, 1297, 243, 9.2, 1304, 241, 6.8, 1349, 212, 7.1, 1354, 206, 9.9, 1360, 184, 25.7], [1318, 318, 28.4, 1326, 318, 23.5, 1349, 316, 9.7, 1357, 313, 7.1, 1400, 279, 6.1]], "f": [[160, 318, 29.9, 161, 351, 3.6], [218, 11, 1.5, 212, 53, 30.6], [246, 101, 31.5, 285, 106, 3.6], [25, 65, 5.4, 25, 65, 5.4], [155, 25, 6.5, 155, 25, 6.5], [372, 126, 3.4, 369, 148, 19.8, 367, 156, 25], [355, 305, 1.9, 363, 299, 9.8, 380, 290, 27.2], [421, 398, 26.3, 418, 431, 1.5], [314, 163, 1.4, 320, 164, 4.8], [546, 163, 1.9, 552, 158, 6.5, 560, 157, 10.7, 576, 156, 21, 592, 156, 32.9], [891, 9, 1.6, 890, 37, 26.8], [804, 5, 5.1, 810, 6, 1.4], [1050, 129, 5.8, 1046, 158, 26.9], [1046, 159, 27.8, 1058, 174, 29.3], [1064, 318, 29.2, 1088, 319, 12, 1097, 318, 6.4, 1105, 318, 1.3], [989, 165, 1.2, 996, 167, 4.8], [1204, 152, 1.4, 1203, 158, 5.7], [1203, 159, 5.9, 1211, 160, 1.4], [1226, 300, 1.4, 1224, 310, 7.4], [1362, 183, 25.2, 1387, 188, 7.5, 1395, 191, 1.8], [1316, 320, 28, 1317, 354, 1.5], [1224, 312, 1.4, 1230, 313, 5.5], [1231, 314, 5.5, 1231, 320, 1.4]] }, "righteous": { "w": 1400, "h": 232, "s": [[13, 34, 2.9, 17, 27, 3.6, 22, 21, 5.2, 30, 19, 7.7, 34, 18, 9.1, 42, 20, 12.2, 49, 25, 15.5, 51, 28, 16.6, 53, 32, 16.9, 53, 89, 17.5, 51, 97, 19.4, 54, 154, 17.4, 54, 158, 17.9], [14, 126, 0.9, 12, 122, 2.8, 12, 114, 5, 16, 107, 8.3, 18, 104, 10.1, 22, 101, 11.6, 34, 99, 13.6, 42, 99, 15.1, 50, 99, 19.8], [54, 159, 17.9, 66, 164, 14.6, 78, 167, 15.8, 85, 170, 16.5, 110, 169, 3.1, 114, 167, 2.1, 124, 159, 2.2, 128, 158, 4.4, 132, 156, 8.1, 138, 151, 15.1], [115, 30, 17.2, 132, 54, 17.3], [132, 55, 17, 130, 72, 5.6, 128, 76, 3.6, 118, 85, 3.5, 116, 89, 5, 116, 97, 11.1, 116, 102, 14.8], [117, 103, 15.8, 123, 108, 16.4, 130, 118, 16.3, 142, 161, 16.4, 146, 168, 16.7, 150, 170, 14.9, 166, 171, 4.3, 179, 162, 2.9, 182, 159, 2.2, 184, 155, 0.7], [0, 194, 0.8, 6, 189, 3.6, 18, 177, 5.2, 32, 169, 7.8, 43, 165, 10.6, 54, 159, 17.6], [54, 48, 16.9, 67, 47, 5.7, 71, 47, 3.7, 78, 42, 3.2, 81, 40, 4.5], [83, 14, 3.5, 83, 30, 3.6, 84, 34, 4.4, 83, 38, 4, 83, 95, 3.5, 83, 107, 3.6, 85, 111, 4.6, 83, 151, 3.5, 82, 155, 5, 80, 163, 11.8, 78, 166, 15.2], [85, 34, 4.2, 89, 32, 3, 92, 29, 2.8, 96, 28, 4.2, 113, 30, 16.5], [86, 111, 4.7, 90, 109, 3.3, 93, 107, 3.6, 107, 103, 9.7, 116, 103, 15.2], [185, 171, 2.6, 192, 166, 3.4, 205, 166, 11.5, 209, 164, 14.9], [205, 85, 14.4, 210, 92, 15.1, 211, 100, 15.1, 210, 159, 15.1, 210, 163, 15.5], [210, 164, 15.7, 216, 171, 14.5, 232, 172, 4.9, 242, 166, 3.6, 246, 165, 2.3], [175, 87, 0.8, 179, 87, 3, 187, 83, 3.5, 203, 84, 13.8], [323, 100, 16.4, 322, 157, 16.8, 323, 169, 16.6, 325, 177, 16.7, 327, 180, 16.6, 328, 184, 15.5, 319, 203, 4.5, 314, 209, 2.8, 307, 213, 3.6, 286, 213, 14.6, 275, 210, 12.7, 267, 209, 10.9, 255, 212, 7.5, 245, 219, 4.1, 242, 222, 2.9], [323, 99, 16.4, 304, 83, 15.8, 279, 83, 3.8, 276, 85, 4, 265, 102, 13.9, 265, 156, 15.1], [265, 156, 15.2, 281, 169, 14.8, 285, 170, 14.4, 306, 170, 3.7, 310, 170, 5, 322, 169, 16], [323, 99, 15.8, 335, 92, 4.9, 338, 90, 3.4, 345, 84, 3.3], [358, 34, 1, 362, 33, 3.7, 371, 32, 8.1, 384, 34, 17.3], [358, 169, 3.3, 366, 164, 3.9, 380, 163, 12, 384, 162, 15.8], [401, 4, 1, 385, 33, 16.9, 386, 90, 16.2, 386, 148, 16.2, 385, 161, 16.5], [387, 96, 15.6, 399, 96, 4.6, 403, 95, 2.8, 416, 85, 3.4, 432, 83, 13.4], [386, 162, 16.5, 391, 169, 14.7, 395, 171, 12.7, 408, 172, 4.6, 416, 168, 3.2, 421, 168, 0.8], [445, 97, 15.7, 445, 155, 15.6, 444, 175, 15.3, 439, 191, 13.8, 432, 201, 10.9, 422, 208, 7, 410, 212, 3.9, 406, 213, 3.2], [449, 96, 11.8, 456, 91, 5.2, 460, 89, 3.5, 466, 83, 3.3], [516, 48, 3.1, 503, 80, 16.9, 501, 84, 17.9], [501, 85, 18, 503, 141, 16.2, 502, 161, 16.3], [502, 162, 16.2, 507, 169, 14.6, 511, 172, 13.9, 528, 174, 4, 532, 174, 2.8, 536, 172, 2.8, 538, 168, 0.8], [472, 169, 1.6, 476, 168, 2.9, 484, 164, 3.8, 497, 163, 12.3, 501, 162, 15.8], [504, 80, 16.2, 513, 80, 9.3, 517, 80, 7.3, 530, 80, 7, 546, 73, 0.8], [546, 168, 3.2, 552, 163, 3.5, 556, 160, 4.8, 567, 153, 15.8], [614, 98, 14.4, 605, 84, 14.2, 593, 81, 6.4, 585, 81, 3, 578, 86, 4.4, 568, 104, 14.8, 567, 149, 15.6, 568, 153, 16.2], [568, 131, 15.4, 580, 131, 4.9, 584, 130, 3.7, 609, 114, 3.9, 611, 111, 5.3, 614, 99, 13.8], [568, 154, 16.2, 588, 169, 15.8, 592, 171, 15.1, 609, 170, 5.1, 613, 169, 3.8, 636, 150, 3.3], [642, 167, 3.3, 649, 162, 3.5, 652, 160, 4.8, 664, 154, 15.2], [664, 153, 15.9, 665, 104, 15.9, 677, 83, 3.8, 680, 80, 2.8, 684, 80, 3.9, 700, 80, 12.5, 704, 82, 13.6, 720, 94, 13.9, 722, 97, 14.8, 723, 146, 15, 722, 150, 13.9, 710, 171, 2.4, 706, 172, 2.7, 686, 172, 13.5, 670, 160, 14.1, 664, 154, 15.8], [741, 86, 1.8, 753, 82, 4, 765, 82, 10.4, 769, 82, 13.2, 772, 85, 14.6, 774, 89, 14.7, 775, 147, 14.5, 775, 160, 15.5], [776, 160, 15.6, 785, 169, 15, 802, 171, 5, 806, 170, 3.2, 813, 165, 3, 816, 163, 3.6, 829, 161, 13.8], [804, 86, 0.8, 825, 86, 14.5], [829, 88, 14.6, 842, 83, 4.1, 849, 78, 3.3], [828, 89, 15.3, 830, 101, 13.9, 830, 159, 14, 831, 167, 14.4, 832, 171, 14.6, 836, 173, 12.8, 848, 174, 4.8, 852, 174, 3.3, 858, 168, 3.6], [890, 127, 15, 890, 139, 6, 889, 143, 4, 877, 155, 3.3, 875, 158, 3.6, 874, 162, 5.3, 875, 166, 8.2, 876, 170, 11.4], [876, 171, 11.6, 872, 178, 9.1, 870, 182, 7.7, 871, 190, 5.4, 876, 196, 3.2, 877, 200, 0.9], [928, 126, 15.1, 937, 134, 16.4, 938, 151, 15.6, 937, 155, 14.9, 927, 172, 5, 924, 175, 4.2, 920, 176, 5.1, 912, 175, 10.5, 908, 174, 12.8, 901, 169, 13.4, 893, 167, 12.8, 881, 170, 11, 877, 170, 11.7], [890, 126, 15.4, 884, 120, 16.3, 883, 104, 15.6, 895, 82, 3.6, 898, 79, 2.7, 902, 79, 4.6, 914, 82, 12.9, 926, 87, 11.5, 935, 96, 1.5, 938, 99, 2.8], [891, 126, 15, 904, 127, 5.8, 909, 126, 4.7, 927, 126, 14.8], [938, 87, 9.7, 940, 91, 6.8, 940, 95, 4.3, 938, 99, 3.5, 930, 108, 3.6, 928, 112, 5.5, 928, 125, 14.5], [953, 66, 1, 950, 69, 3.4, 944, 80, 6.6, 938, 86, 10.1], [1080, 0, 0.9, 1078, 3, 3.2, 1056, 22, 6.9, 1048, 31, 8.7, 1046, 35, 9.8, 1038, 49, 10.9, 1031, 72, 13.4, 1029, 92, 15, 1032, 121, 16.5, 1043, 147, 17.2, 1055, 163, 17.6, 1068, 174, 16.7, 1082, 180, 15.2, 1103, 181, 12.2, 1122, 176, 8.6, 1142, 162, 6.5, 1157, 142, 6.9, 1166, 120, 9.4, 1168, 100, 12.3, 1166, 75, 14.7, 1159, 56, 15.8, 1147, 39, 16, 1126, 21, 15.2, 1101, 20, 4.9, 1097, 20, 3.8, 1094, 23, 4.7, 1083, 40, 15.4, 1082, 96, 15.6, 1081, 100, 14.4, 1072, 114, 5.4, 1066, 119, 3.3, 1051, 125, 3.5, 1043, 128, 9.3, 1038, 134, 16.1], [1048, 35, 9.1, 1052, 37, 6.1, 1056, 37, 4.1, 1067, 33, 3.8, 1071, 34, 5.7, 1075, 35, 8.6, 1082, 40, 15.2], [1121, 22, 12.5, 1115, 28, 6.1, 1113, 32, 4, 1113, 88, 3.5, 1114, 92, 4.3, 1113, 112, 3.5, 1113, 169, 3.9, 1114, 177, 9.7], [1115, 93, 4.3, 1148, 77, 3.5, 1152, 75, 4.4, 1160, 72, 11, 1163, 70, 14.3], [1115, 118, 4.5, 1122, 115, 3.5, 1155, 99, 3.5, 1159, 98, 5.3, 1167, 96, 12.4], [1217, 94, 15.3, 1228, 91, 5.5, 1236, 88, 4.1, 1242, 83, 5, 1255, 83, 11.9, 1258, 84, 13.2, 1273, 98, 14], [1216, 94, 15.8, 1216, 152, 15.6, 1216, 168, 16.6], [1273, 99, 14, 1273, 156, 13.9, 1274, 164, 14.7, 1274, 168, 16.2], [1183, 89, 3, 1191, 84, 3.6, 1200, 84, 8.6, 1209, 85, 14.6], [1274, 98, 13.5, 1282, 94, 5.6, 1286, 92, 3.5, 1293, 86, 3.3], [1278, 172, 15.7, 1295, 173, 5.3, 1299, 171, 4.1, 1306, 166, 3.3, 1306, 162, 0.8], [1379, 98, 14, 1369, 85, 14.4, 1357, 81, 6.9, 1349, 81, 3, 1342, 86, 4.1, 1332, 103, 14.5, 1331, 107, 15.6, 1331, 148, 15.6, 1332, 152, 16.1], [1332, 154, 16.2, 1354, 171, 15.9], [1309, 168, 3.2, 1316, 163, 3.5, 1320, 160, 4.7, 1327, 155, 11.4, 1330, 153, 15.2], [1332, 131, 15.4, 1344, 131, 4.9, 1348, 130, 3.7, 1373, 114, 3.9, 1375, 111, 5.4, 1379, 99, 13.6], [1356, 171, 15.3, 1373, 170, 5.2, 1377, 169, 3.8, 1400, 150, 3.3]], "f": [[118, 6, 0.8, 114, 29, 16.5], [133, 55, 16.9, 150, 56, 4.4], [13, 35, 2.9, 13, 35, 2.9], [84, 14, 3.5, 84, 14, 3.5], [210, 34, 14.8, 210, 35, 14.8], [211, 34, 14.6, 231, 36, 0.8], [210, 35, 14.5, 208, 51, 3.2], [207, 67, 1.9, 204, 83, 13.7], [181, 170, 0.6, 184, 172, 2.5], [184, 172, 2.5, 184, 174, 0.6], [250, 164, 1, 264, 157, 14.1], [286, 214, 14.2, 285, 232, 0.8], [432, 68, 2.4, 432, 83, 13.2], [432, 83, 13.7, 442, 93, 14.7, 445, 96, 15.6], [450, 95, 11, 449, 96, 12.2], [447, 96, 14.5, 448, 96, 13.3], [447, 98, 14.5, 445, 99, 15.6], [447, 98, 14.5, 448, 98, 13.3], [354, 168, 0.8, 358, 169, 3.1], [358, 170, 3, 357, 173, 0.7], [406, 213, 3.1, 406, 213, 3.1], [467, 79, 0.8, 466, 83, 3], [467, 83, 3.1, 471, 84, 0.8], [476, 88, 1, 479, 85, 3.5, 487, 84, 8.3, 500, 84, 17.7], [616, 98, 13.6, 633, 103, 1], [591, 172, 15.1, 591, 190, 0.8], [541, 168, 0.8, 545, 168, 3], [545, 169, 3, 545, 172, 0.8], [686, 173, 13, 685, 188, 0.8], [724, 148, 14.1, 737, 156, 1], [754, 162, 0.7, 771, 162, 11.9, 775, 160, 15.3], [826, 70, 3.6, 826, 85, 14.4], [826, 86, 15.2, 828, 88, 15.6], [859, 164, 0.8, 859, 167, 2.8], [859, 168, 3, 863, 169, 0.8], [868, 94, 1, 882, 104, 15.2], [877, 157, 2.3, 880, 160, 2.4, 887, 167, 11.6], [908, 176, 12.1, 906, 190, 0.8], [926, 87, 11.7, 937, 86, 10.4], [938, 153, 15.2, 953, 162, 1], [940, 154, 13.3, 941, 154, 12.2], [876, 196, 3.3, 879, 195, 0.6], [1126, 5, 0.8, 1125, 20, 14.5], [1079, 3, 2.7, 1082, 3, 0.8], [1211, 70, 3.1, 1210, 85, 14.5], [1210, 86, 14.9, 1216, 94, 15.8], [1216, 168, 16.7, 1218, 171, 16], [1196, 170, 3.1, 1210, 169, 12.6, 1215, 168, 16.4], [1219, 171, 15.7, 1241, 172, 0.7], [1218, 171, 15.8, 1218, 185, 5.6], [1252, 170, 0.8, 1269, 170, 12.7, 1274, 169, 16.1], [1257, 70, 3.2, 1257, 82, 12.8], [1274, 169, 16.4, 1277, 172, 16.4], [1277, 173, 15.6, 1276, 189, 3.2], [1178, 89, 0.6, 1182, 89, 2.9], [1183, 90, 2.6, 1181, 93, 0.6], [1294, 82, 0.8, 1294, 85, 3], [1294, 86, 3.2, 1298, 86, 0.8], [1326, 155, 10.4, 1327, 155, 11.6], [1379, 99, 13.6, 1397, 103, 1], [1355, 172, 15.1, 1355, 190, 0.8], [1305, 168, 0.8, 1309, 168, 3], [1309, 169, 3, 1309, 172, 0.8]] } };

  // src/paint.ts
  var rand = (s) => () => {
    s = s + 1831565813 | 0;
    let t = Math.imul(s ^ s >>> 15, 1 | s);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  function buildField(o, { pad = 130, speed = 1, lift = 70, drips = [], fog = 1, spit = 1, seed = 7, soft = 0 } = {}) {
    const w = o.w + pad * 2, h = o.h + pad * 2, n = w * h, A2 = new Float32Array(n), T = new Float32Array(n).fill(9), R = rand(seed);
    const gw = (w >> 2) + 1, gh = (h >> 2) + 1, G = new Float32Array(gw * gh), GT = new Float32Array(gw * gh), GM = new Float32Array(gw * gh);
    const segs = [], path = [];
    let clock = 0;
    for (const s of o.s) {
      let L = 0;
      for (let i = 3; i < s.length; i += 3) L += Math.hypot(s[i] - s[i - 3], s[i + 1] - s[i - 2]);
      let run2 = 0;
      const t0 = clock, dur = (L * 0.8 + 46) / speed;
      const at = (u) => t0 + dur * (u - Math.sin(u * Math.PI * 2) * 0.07);
      for (let i = 3; i < s.length; i += 3) {
        const d = Math.hypot(s[i] - s[i - 3], s[i + 1] - s[i - 2]), a = at(run2 / L), b = at((run2 + d) / L);
        segs.push([s[i - 3] + pad, s[i - 2] + pad, s[i - 1], s[i] + pad, s[i + 1] + pad, s[i + 2], a, b]);
        if (i === 3) path.push(a, s[0] + pad, s[1] + pad, s[2]);
        path.push(b, s[i] + pad, s[i + 1] + pad, s[i + 2]);
        run2 += d;
      }
      clock = t0 + dur + lift;
    }
    const canEnd = clock - lift, total = canEnd * (drips.length ? 1.5 : 1.02);
    const near = (x, y) => {
      let b = 1e9, t = 0;
      for (const s of segs) for (const [X, Y, q] of [[s[0], s[1], s[6]], [s[3], s[4], s[7]]]) {
        const d = (X - x) ** 2 + (Y - y) ** 2;
        if (d < b) {
          b = d;
          t = q;
        }
      }
      return t;
    };
    const flicks = [];
    for (const s of o.f) for (let i = 3; i < s.length; i += 3) {
      const t = near(s[0] + pad, s[1] + pad);
      flicks.push([s[i - 3] + pad, s[i - 2] + pad, s[i - 1], s[i] + pad, s[i + 1] + pad, s[i + 2], t, t + 8]);
    }
    const lay = (s, soft2, hard = 1) => {
      const [x0, y0, r0, x1, y1, r1, t0, t1] = s, m = Math.max(r0, r1, 5) * 1.3 + 3 + soft2 * 0.6, dx = x1 - x0, dy = y1 - y0, q = dx * dx + dy * dy || 1;
      const X0 = Math.max(0, Math.floor(Math.min(x0, x1) - m)), X1 = Math.min(w - 1, Math.ceil(Math.max(x0, x1) + m)), Y0 = Math.max(0, Math.floor(Math.min(y0, y1) - m)), Y1 = Math.min(h - 1, Math.ceil(Math.max(y0, y1) + m));
      for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
        const u = Math.min(1, Math.max(0, ((x - x0) * dx + (y - y0) * dy) / q)), r = Math.max(4.5, r0 + (r1 - r0) * u), d = Math.hypot(x - x0 - dx * u, y - y0 - dy * u);
        const a = Math.min(1, Math.max(0, (r + soft2 * 0.55 - d) / soft2)) * hard;
        if (a <= 0) continue;
        const i = y * w + x, t = t0 + (t1 - t0) * u;
        if (soft2) {
          const k = a * a * (3 - 2 * a) * 0.86;
          if (R() < k / (A2[i] + k)) T[i] = t + (R() - 0.5) * 40;
          A2[i] += (1 - A2[i]) * k;
        } else if (a > A2[i] + 0.04) {
          if (A2[i] < 0.5 || t < T[i]) T[i] = t;
          A2[i] = a;
        }
      }
    };
    for (const s of segs) lay(s, soft || 4 + s[2] * 0.16);
    for (const s of flicks) lay(s, 4 + s[2] * 0.16);
    for (const s of segs) {
      const [x0, y0, r0, x1, y1, r1, t0, t1] = s, len = Math.hypot(x1 - x0, y1 - y0), k = Math.max(1, Math.round(len / 14));
      for (let j = 0; j < k; j++) {
        const u = (j + 0.5) / k, x = (x0 + (x1 - x0) * u) / 4, y = (y0 + (y1 - y0) * u) / 4, r = (Math.max(7, r0 + (r1 - r0) * u) * 1.05 + 13) / 4, t = t0 + (t1 - t0) * u, m = r * 2.6;
        for (let Y = Math.max(0, Math.floor(y - m)); Y <= Math.min(gh - 1, y + m); Y++) for (let X = Math.max(0, Math.floor(x - m)); X <= Math.min(gw - 1, x + m); X++) {
          const e = Math.exp(-((X - x) ** 2 + (Y - y) ** 2) / (r * r)) * 0.34, i = Y * gw + X;
          G[i] += e;
          if (e > GM[i]) {
            GM[i] = e;
            GT[i] = t;
          }
        }
      }
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (A2[i] > 0.97) continue;
      const fx = x / 4, fy = y / 4, X = Math.min(gw - 2, fx | 0), Y = Math.min(gh - 2, fy | 0), a = fx - X, b = fy - Y, g = Y * gw + X;
      const f = (G[g] * (1 - a) + G[g + 1] * a) * (1 - b) + (G[g + gw] * (1 - a) + G[g + gw + 1] * a) * b;
      if (f < 0.02) continue;
      const v = Math.min(0.8, 1 - Math.exp(-f * 0.62 * fog)), z = R();
      let c = z < v * 0.62 ? 0.5 + R() * 0.45 : 0;
      c = Math.max(c, v * 0.2);
      if (c > A2[i]) {
        const was = A2[i];
        A2[i] = was + (1 - was) * c;
        if (T[i] > 8 || was < 0.4) T[i] = GT[g] + (R() - 0.35) * 130;
      }
    }
    const dot = (x, y, r, t, al = 1) => {
      for (let Y = Math.max(0, Math.floor(y - r - 1)); Y <= Math.min(h - 1, y + r + 1); Y++) for (let X = Math.max(0, Math.floor(x - r - 1)); X <= Math.min(w - 1, x + r + 1); X++) {
        const a = Math.min(1, Math.max(0, r + 0.5 - Math.hypot(X - x, Y - y))) * al, i = Y * w + X;
        if (a > A2[i]) {
          if (A2[i] < 0.5) T[i] = t;
          A2[i] = a;
        }
      }
    };
    for (const s of segs) if (R() < 0.5 * spit) {
      const c = 1 + (R() * 3 | 0);
      for (let j = 0; j < c; j++) {
        const an = R() * 6.283, d = s[2] * (1.15 + Math.pow(R(), 2.2) * 3.2) + 8;
        dot(s[0] + Math.cos(an) * d, s[1] + Math.sin(an) * d, 0.7 + Math.pow(R(), 5) * 3.6, s[6] + 4, 0.9);
      }
    }
    for (const [dx, dy, len, dw] of drips) {
      const x = dx + pad, y = dy + pad, t0 = near(x, y) + 120, t1 = Math.min(total * 0.99, t0 + len * 9 + 300);
      let wob = 0;
      const N = Math.ceil(len / 1.5);
      for (let j = 0; j <= N; j++) {
        const u = j / N;
        wob += (R() - 0.5) * 0.25;
        const e = 1 - Math.pow(1 - u, 0.55);
        dot(x + wob, y + len * u, dw * (1 - 0.35 * u) + (u > 0.93 ? dw * 0.55 * Math.sin((u - 0.93) / 0.07 * 1.9) : 0), t0 + (t1 - t0) * e, 1);
      }
    }
    const px = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) {
      const t = A2[i] > 0 ? Math.min(65535, Math.max(1, Math.round(T[i] / total * 65535))) : 65535;
      px[i * 4] = t >> 8;
      px[i * 4 + 1] = t & 255;
      px[i * 4 + 2] = Math.round(Math.min(1, A2[i]) * 255);
      px[i * 4 + 3] = 255;
    }
    const P = new Float32Array(path);
    for (let i = 0; i < P.length; i += 4) P[i] /= total;
    return { w, h, pad, px, path: P, end: canEnd / total };
  }
  var VS2 = `attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}`;
  var FS2 = `precision highp float;varying vec2 v;uniform sampler2D F,M;uniform float t,mode,seed;uniform vec2 sz;uniform vec4 can;uniform vec4 mr;uniform vec3 ink;
float n(vec2 q){q=fract(q*vec2(.1031,.1030));q+=dot(q,q.yx+33.33);return fract((q.x+q.y)*q.x*7.31);}
void main(){vec4 f=texture2D(F,v);float T=(f.r*65280.+f.g*255.)/65535.;float dt=t-T;
float on=smoothstep(0.,.006,dt)*.62+smoothstep(0.,.03,dt)*.38;float a=f.b*on;
vec2 px=v*sz;float d=length(px-can.xy)/(can.z*2.+16.);float mist=exp(-d*d*1.6)*can.w;float g=n(floor(px)+seed);a=max(a,step(g,mist*.34-.004)*.6+mist*.1);
if(mode>.5){vec2 m=(v-mr.xy)/mr.zw;float k=(m.x<0.||m.y<0.||m.x>1.||m.y>1.)?0.:texture2D(M,m).a;a=mode<1.5?k*max(on,0.)*step(.01,f.b):a*(1.-k);}
gl_FragColor=vec4(ink*a,a);}`;
  function createPaint(c, f, o = {}) {
    c.width = f.w;
    c.height = f.h;
    const gl = c.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false });
    if (!gl || gl.getParameter(gl.MAX_TEXTURE_SIZE) < Math.max(f.w, f.h)) return null;
    const sh = (k, s) => {
      const x = gl.createShader(k);
      gl.shaderSource(x, s);
      gl.compileShader(x);
      return x;
    };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS2));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS2));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const l = gl.getAttribLocation(pr, "p");
    gl.enableVertexAttribArray(l);
    gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    const tex = (u, near) => {
      gl.activeTexture(gl.TEXTURE0 + u);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, near ? gl.NEAREST : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, near ? gl.NEAREST : gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    };
    const U = (n) => gl.getUniformLocation(pr, n);
    tex(0, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, f.w, f.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, f.px);
    tex(1, false);
    if (o.mask) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, o.mask);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    gl.uniform1i(U("F"), 0);
    gl.uniform1i(U("M"), 1);
    gl.uniform1f(U("mode"), o.mode ?? 0);
    gl.uniform2f(U("sz"), f.w, f.h);
    gl.uniform4f(U("mr"), ...o.rect ?? [0, 0, 1, 1]);
    gl.uniform3f(U("ink"), ...o.ink ?? [0.031, 0.031, 0.031]);
    const ut = U("t"), uc = U("can"), us = U("seed");
    gl.viewport(0, 0, f.w, f.h);
    let last = -1, dead = false;
    const P = f.path;
    return {
      set(t) {
        if (dead || t === last) return;
        let x = 0, y = 0, r = 10, on = 0;
        if (t > 0 && t < f.end) {
          for (let i = 4; i < P.length; i += 4) if (P[i] >= t) {
            const a = i - 4, k = (t - P[a]) / (P[i] - P[a] || 1);
            if (k >= 0) {
              x = P[a + 1] + (P[i + 1] - P[a + 1]) * k;
              y = P[a + 2] + (P[i + 2] - P[a + 2]) * k;
              r = P[a + 3] + (P[i + 3] - P[a + 3]) * k;
              on = Math.hypot(P[i + 1] - P[a + 1], P[i + 2] - P[a + 2]) > 70 && P[i] - P[a] < 4e-3 ? 0 : 1;
            }
            break;
          }
        }
        last = t;
        gl.uniform1f(ut, t <= 0 ? -1 : t >= 1 ? 2 : t);
        gl.uniform4f(uc, x, y, r, on);
        gl.uniform1f(us, Math.floor(t * 900) % 97);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
      destroy() {
        dead = true;
        gl.getExtension("WEBGL_lose_context")?.loseContext();
      }
    };
  }
  var clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  var ramp = (v, a, b) => clamp((v - a) / (b - a));
  var ease = (t) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  var layer = (host, cls, w = 0, h = 0) => {
    const c = document.createElement("canvas");
    c.className = cls;
    if (w) {
      c.width = w;
      c.height = h;
    }
    host.append(c);
    return c;
  };
  function roller(c, seed, cover) {
    const { width: w, height: h } = c, x = c.getContext("2d"), src = document.createElement("canvas");
    src.width = w;
    src.height = h;
    const s = src.getContext("2d"), R = rand(seed), N = Math.round(w / 165), step = (w - 190) / (N - 1), band = 190, cut = 5, nap = [], ends = [];
    for (let i = 0; i < N; i++) {
      const top = 6 + R() * h * 0.085, bot = h - 6 - R() * h * 0.085, x0 = i * step, v = (R() - 0.5) * 3.4;
      ends.push([top, bot]);
      nap.push(Array.from({ length: band / cut }, () => R()));
      for (let j = 0; j < band; j += 2) {
        const e = Math.min(j, band - j) / 16, k = (R() - 0.5) * 5 + v;
        s.fillStyle = `rgba(${247 + k},${238 + k},${224 + k},${Math.min(1, 0.35 + e) * (cover - R() * 0.03)})`;
        const a = R() * 13, z = R() * 13;
        s.fillRect(x0 + j, top + a, 2.3, bot - top - a - z);
      }
    }
    let last = -1;
    return (p) => {
      if (p === last) return;
      last = p;
      x.clearRect(0, 0, w, h);
      if (p <= 0) return;
      if (p >= 1) {
        x.drawImage(src, 0, 0);
        return;
      }
      for (let i = 0; i < N; i++) {
        const k = ease(ramp(p, i / (N + 0.6), (i + 1.6) / (N + 0.6)));
        if (k <= 0) continue;
        const [top, bot] = ends[i], L = (bot - top + 40) * k, x0 = Math.round(i * step);
        nap[i].forEach((n, j) => {
          const l = Math.max(0, L - 34 * n * (1 - k) - 10 * Math.abs(j - 19) / 19);
          if (l < 1) return;
          const X = x0 + j * cut;
          i % 2 ? x.drawImage(src, X, bot - l, cut, l, X, bot - l, cut, l) : x.drawImage(src, X, top, cut, l, X, top, cut, l);
        });
      }
    };
  }
  function board(c, logo, m, rect) {
    const x = c.getContext("2d"), R = rand(5), w = c.width - m * 2, h = c.height - m * 2;
    x.translate(m, m);
    x.fillStyle = "#C9B48A";
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) {
      x.fillStyle = R() > 0.5 ? `rgba(255,240,205,${R() * 0.13})` : `rgba(90,66,28,${R() * 0.1})`;
      x.fillRect(R() * w, R() * h, 10 + R() * 70, 0.9);
    }
    x.strokeStyle = "rgba(88,64,26,.35)";
    x.lineWidth = 2;
    x.strokeRect(1, 1, w - 2, h - 2);
    x.globalCompositeOperation = "destination-out";
    x.drawImage(logo, rect[0] * w, rect[1] * h, rect[2] * w, rect[3] * h);
    x.globalCompositeOperation = "source-over";
    for (const [tx, a] of [[58, -0.09], [w - 58, 0.07]]) {
      x.save();
      x.translate(tx, 2);
      x.rotate(a);
      x.fillStyle = "rgba(236,224,196,.93)";
      x.fillRect(-72, -27, 144, 54);
      x.fillStyle = "rgba(120,96,52,.12)";
      for (let i = 0; i < 9; i++) x.fillRect(-72, -27 + i * 6 + R() * 2, 144, 1);
      x.restore();
    }
    x.setTransform(1, 0, 0, 1, 0, 0);
  }
  async function mountTag(section, host, logoSrc, onStep) {
    const wait = () => new Promise((r) => setTimeout(r, 30));
    const logo = new Image();
    if (/^https?:/.test(new URL(logoSrc, document.baseURI).href)) logo.crossOrigin = "anonymous";
    logo.src = logoSrc;
    await logo.decode();
    const c1 = layer(host, "tag-a"), p1 = createPaint(c1, buildField(strokes.ryt, { drips: [[153, 345, 150, 4.2], [565, 300, 100, 3.4], [884, 345, 158, 4.8], [1216, 330, 120, 3.8]] }));
    if (!p1) {
      c1.remove();
      return null;
    }
    let raf = 0, dead = false, auto = 0, t0 = 0, cur = 0, first = true, step = -1;
    const goal = () => {
      const b = section.getBoundingClientRect();
      return clamp(-b.top / Math.max(1, b.height - innerHeight));
    };
    let draw = (q) => p1.set(Math.max(auto, ramp(q, 0.01, 0.06)));
    const tick = (n) => {
      if (dead) return;
      t0 ||= n;
      auto = clamp((n - t0 - 250) / 6200);
      const g = goal();
      if (first) {
        cur = g;
        first = false;
      }
      cur += (g - cur) * 0.14;
      if (Math.abs(g - cur) < 4e-4) cur = g;
      draw(cur);
      const s = cur < 0.16 ? 0 : cur < 0.55 ? 1 : 2;
      if (s !== step) onStep(step = s);
      raf = cur === g && auto >= 1 ? 0 : requestAnimationFrame(tick);
    };
    const kick = () => {
      if (!raf && !dead) raf = requestAnimationFrame(tick);
    };
    kick();
    addEventListener("scroll", kick, { passive: true });
    addEventListener("resize", kick);
    await wait();
    const b1 = roller(layer(host, "tag-roll", 1500, 640), 21, 0.965);
    await wait();
    const p2 = createPaint(layer(host, "tag-b"), buildField(strokes.righteous, { pad: 110, fog: 0.8, lift: 45 }));
    await wait();
    const b2 = roller(layer(host, "tag-roll tag-roll-2", 1640, 560), 8, 0.992);
    const CW = 1600, CH = 660, rect = [0.07, (1 - 1376 * logo.naturalHeight / logo.naturalWidth / CH) / 2, 0.86, 1376 * logo.naturalHeight / logo.naturalWidth / CH], zig = [];
    for (let i = 0; i < 7; i++) {
      const y = 96 + i * 78, l = [150, y, 46], r = [CW - 150, y + 14, 46];
      zig.push(...i % 2 ? [...r, ...l] : [...l, ...r]);
    }
    await wait();
    const pass = buildField({ w: CW, h: CH, s: [zig], f: [] }, { pad: 0, fog: 1.5, spit: 0.8, seed: 3, soft: 92 });
    const p3 = createPaint(layer(host, "tag-c"), pass, { mode: 1, mask: logo, rect });
    const card = document.createElement("div");
    card.className = "tag-card";
    host.append(card);
    const M = 40, base = layer(card, "tag-board", CW + M * 2, CH + M * 2);
    board(base, logo, M, rect);
    const p4 = createPaint(layer(card, "tag-over"), pass, { mode: 2, mask: logo, rect, ink: [0.045, 0.042, 0.04] });
    const done = new Image();
    done.src = logoSrc;
    done.alt = "";
    done.className = "tag-logo";
    host.append(done);
    if (!p2 || !p3 || !p4 || dead) return null;
    draw = (q) => {
      p1.set(Math.max(auto, ramp(q, 0.01, 0.06)));
      b1(ramp(q, 0.07, 0.17));
      p2.set(ramp(q, 0.19, 0.42));
      b2(ramp(q, 0.49, 0.57));
      const on = ease(ramp(q, 0.57, 0.63)), sp = ramp(q, 0.645, 0.83), up = ramp(q, 0.86, 0.97), lift = up * up * (3 - 2 * up);
      p3.set(sp);
      p4.set(sp);
      const end = q >= 0.985;
      done.style.opacity = end ? "1" : "0";
      card.style.visibility = on <= 0 || lift >= 1 ? "hidden" : "visible";
      card.style.opacity = String(ramp(on, 0, 0.35));
      const peel = Math.sin(Math.min(1, lift * 1.6) * Math.PI / 2);
      card.style.transform = `translateY(${(1 - on) * -9 - Math.pow(lift, 2.2) * 165}%) rotate(${(1 - on) * -2.4 + lift * 1.6}deg) rotateX(${-peel * 30}deg) scale(${1 + (1 - on) * 0.07 + lift * 0.05})`;
      card.style.setProperty("--up", String((1 - on) * 1 + lift * 1.4));
    };
    kick();
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      removeEventListener("scroll", kick);
      removeEventListener("resize", kick);
      [p1, p2, p3, p4].forEach((p) => p.destroy());
      host.replaceChildren();
    };
  }

  // src/fx/quad.ts
  var still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  var clamp2 = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  var load2 = (src) => new Promise((ok, no) => {
    const i = new Image();
    if (/^https?:/.test(new URL(src, document.baseURI).href)) i.crossOrigin = "anonymous";
    i.decoding = "async";
    i.onload = () => ok(i);
    i.onerror = no;
    i.src = src;
  });
  function quad(c, fs, alpha = true) {
    const gl = c.getContext("webgl", { alpha, premultipliedAlpha: true, antialias: false });
    if (!gl) return null;
    const sh = (t, s) => {
      const x = gl.createShader(t);
      gl.shaderSource(x, s);
      gl.compileShader(x);
      if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(x));
      return x;
    };
    const p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, "attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}"));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, "precision highp float;varying vec2 v;" + fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const l = gl.getAttribLocation(p, "p");
    gl.enableVertexAttribArray(l);
    gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    const loc = {}, U = (n) => n in loc ? loc[n] : loc[n] = gl.getUniformLocation(p, n), units = {};
    let dead = false;
    return {
      gl,
      set(v) {
        for (const k in v) {
          const x = v[k], u = U(k);
          if (typeof x === "number") gl.uniform1f(u, x);
          else if (x.length === 2) gl.uniform2f(u, x[0], x[1]);
          else if (x.length === 3) gl.uniform3f(u, x[0], x[1], x[2]);
          else gl.uniform4f(u, x[0], x[1], x[2], x[3]);
        }
      },
      tex(n, s, near = false) {
        units[n] ??= [Object.keys(units).length, gl.createTexture()];
        const [i, t] = units[n];
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s);
        const f = near ? gl.NEAREST : gl.LINEAR;
        for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, f], [gl.TEXTURE_MAG_FILTER, f]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
        gl.uniform1i(U(n), i);
      },
      draw() {
        if (dead) return;
        gl.viewport(0, 0, c.width, c.height);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
      destroy() {
        dead = true;
        gl.getExtension("WEBGL_lose_context")?.loseContext();
      }
    };
  }
  function live(host, f) {
    let raf = 0, on = false, last = 0, dead = false;
    const tick = (n) => {
      const dt = last ? Math.min(50, n - last) : 16;
      last = n;
      raf = 0;
      if (f(n, dt) === false) {
        last = 0;
        return;
      }
      if (on && !dead) raf = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (on && !raf && !dead) raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([e]) => {
      on = e.isIntersecting;
      if (on) wake();
      else {
        cancelAnimationFrame(raf);
        raf = 0;
        last = 0;
      }
    }, { rootMargin: "10% 0px" });
    io.observe(host);
    const ro = new ResizeObserver(() => wake());
    ro.observe(host);
    addEventListener("scroll", wake, { passive: true });
    addEventListener("resize", wake);
    host.addEventListener("pointermove", wake, { passive: true });
    return { wake, stop() {
      dead = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      removeEventListener("scroll", wake);
      removeEventListener("resize", wake);
      host.removeEventListener("pointermove", wake);
    } };
  }
  var canvas = (host, cls, first = true) => {
    const c = document.createElement("canvas");
    c.className = cls;
    c.setAttribute("aria-hidden", "true");
    first ? host.prepend(c) : host.append(c);
    return c;
  };
  var fit = (c, max = 1.75) => {
    const d = Math.min(devicePixelRatio || 1, max), w = Math.round(c.clientWidth * d), h = Math.round(c.clientHeight * d);
    if (!w || !h || c.width === w && c.height === h) return false;
    c.width = w;
    c.height = h;
    return true;
  };

  // src/fx/said.ts
  function mountSaid(host, img) {
    if (still()) return () => {
    };
    const lines = [...host.querySelectorAll("[data-line]")];
    let dead = false, raf = 0;
    const open = [];
    host.classList.add("is-waiting");
    const show = () => host.classList.remove("is-waiting");
    const safe = setTimeout(show, 6e3);
    const play = (r, ms) => new Promise((ok) => {
      const t0 = performance.now();
      const f = (n) => {
        if (dead) return;
        const k = Math.min(1, Math.max(0, (n - t0) / ms));
        r.set(k);
        k < 1 ? raf = requestAnimationFrame(f) : ok();
      };
      raf = requestAnimationFrame(f);
    });
    const ready = Promise.all(lines.map(async (l) => {
      const kind = l.dataset.line, c = canvas(l, "said-ink", false), r = await createReveal(c, { kind, map: img(`said-${kind}-map.webp`) });
      if (!r) throw 0;
      if (dead) r.destroy();
      else open.push(r);
      r.set(0);
      return { l, c, r };
    }));
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      ready.then(async (all) => {
        clearTimeout(safe);
        for (const [i, x] of all.entries()) {
          await play(x.r, i ? 2600 : 2100);
          if (dead) return;
          x.l.classList.add("is-set");
          x.c.remove();
          x.r.destroy();
        }
        show();
      }).catch(() => {
        lines.forEach((l) => l.querySelector("canvas")?.remove());
        show();
      });
    }, { threshold: 0.55 });
    io.observe(host.querySelector("[data-lines]"));
    return () => {
      dead = true;
      clearTimeout(safe);
      cancelAnimationFrame(raf);
      io.disconnect();
      open.forEach((r) => r.destroy());
      lines.forEach((l) => l.querySelector("canvas")?.remove());
      show();
    };
  }

  // src/fx/sun.ts
  var FS3 = `uniform sampler2D W,M;uniform vec2 res,wr,sun;uniform float len,asp,t,px;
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
  function letters(el, box, x, d, stroke) {
    const st = getComputedStyle(el), f = parseFloat(st.fontSize);
    x.font = `${f * d}px ${st.fontFamily}`;
    x.textBaseline = "alphabetic";
    x.lineJoin = "round";
    x.lineWidth = f * d * stroke;
    const r = document.createRange(), m = x.measureText("x");
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const s = n.textContent;
      for (let i = 0; i < s.length; i++) {
        if (!s[i].trim()) continue;
        r.setStart(n, i);
        r.setEnd(n, i + 1);
        const b = r.getBoundingClientRect();
        const asc = m.fontBoundingBoxAscent ?? f * d * 0.9, desc = m.fontBoundingBoxDescent ?? f * d * 0.3;
        const X = (b.left - box.left) * d, Y = (b.top - box.top + b.height / 2) * d + (asc - desc) / 2;
        x.fillText(s[i], X, Y);
        if (stroke) x.strokeText(s[i], X, Y);
      }
    }
  }
  function mountSun(host, wall) {
    if (still()) return () => {
    };
    const c = canvas(host, "fx-fill"), q = quad(c, FS3);
    if (!q) {
      c.remove();
      return () => {
      };
    }
    const title = host.querySelector('[data-face="title"]'), sub = host.querySelector('[data-face="sub"]');
    const mask = document.createElement("canvas");
    let img = null, ready = false, dead = false, t0 = 0, mx = 0.5, my = 0.5, cx = 0.5, cy = 0.5, len = 0, asp = 1;
    const build = () => {
      const d = c.width / c.clientWidth, box = host.getBoundingClientRect();
      asp = c.width / c.height;
      mask.width = c.width;
      mask.height = c.height;
      const x = mask.getContext("2d");
      x.fillStyle = "#000";
      x.fillRect(0, 0, mask.width, mask.height);
      x.globalCompositeOperation = "lighter";
      const f = parseFloat(getComputedStyle(title).fontSize);
      x.fillStyle = x.strokeStyle = "#f00";
      letters(title, box, x, d, 0.014);
      if (sub) {
        x.fillStyle = x.strokeStyle = "#0f0";
        letters(sub, box, x, d, 0.012);
      }
      x.filter = `blur(${f * d * 0.035}px)`;
      x.fillStyle = x.strokeStyle = "#00f";
      letters(title, box, x, d, 0.014);
      x.filter = "none";
      q.tex("M", mask);
      len = f * 0.34 / host.clientHeight;
      const ia = img.naturalWidth / img.naturalHeight;
      q.set({ res: [c.width, c.height], wr: ia > asp ? [asp / ia, 1] : [1, ia / asp], asp, px: 1 / c.height * d });
    };
    const run2 = live(host, (n) => {
      if (!ready || dead) return false;
      if (fit(c)) build();
      t0 ||= n;
      const i = clamp2((n - t0) / 3400), e = 1 - Math.pow(1 - i, 3);
      const b = host.getBoundingClientRect(), s = clamp2(-b.top / b.height, -0.2, 1);
      cx += (mx - cx) * 0.05;
      cy += (my - cy) * 0.05;
      const az = 2.62 - e * 0.42 + (cx - 0.5) * -0.95 + s * -0.9, lift = 2.6 - e * 1.5 + (cy - 0.5) * -0.7 + s * 1.5;
      q.set({ sun: [Math.cos(az), -Math.abs(Math.sin(az))], len: len * Math.max(0.35, lift), t: -1.1 + e * 1.1 + (cx - 0.5) * 0.35 + s * 0.9 });
      q.draw();
      return i < 1 || Math.abs(mx - cx) + Math.abs(my - cy) > 2e-3;
    });
    const move = (e) => {
      const b = host.getBoundingClientRect();
      mx = (e.clientX - b.left) / b.width;
      my = (e.clientY - b.top) / b.height;
    };
    host.addEventListener("pointermove", move);
    Promise.all([load2(wall), document.fonts.load('40px "Manufacturing Consent"'), document.fonts.load('40px "MonteCarlo"')]).then(([i]) => {
      if (dead) return;
      img = i;
      q.tex("W", i);
      ready = true;
      fit(c);
      build();
      host.classList.add("is-sunlit");
      run2.wake();
    }).catch(() => off());
    const re = () => {
      if (ready) {
        c.width = 1;
        run2.wake();
      }
    };
    addEventListener("resize", re);
    const off = () => {
      if (dead) return;
      dead = true;
      run2.stop();
      q.destroy();
      c.remove();
      host.classList.remove("is-sunlit");
      host.removeEventListener("pointermove", move);
      removeEventListener("resize", re);
    };
    return off;
  }

  // src/fx/pour.ts
  var FS4 = `uniform sampler2D M,N;uniform float P,flo,tm;uniform vec2 part,L,ts;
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
  function mountPour(host, img) {
    if (still()) return () => {
    };
    const words = host.querySelector("[data-cast]");
    let qs = [], dead = false, P = 0, go = false, mx = 0.22, my = -0.1, lx = -0.3, ly = -0.1, wide = null, art = null;
    const build = () => {
      const w = innerWidth > 767;
      if (w === wide) return;
      wide = w;
      qs.forEach((x) => {
        x.q?.destroy();
        x.c.remove();
      });
      qs = (w ? [[0, 1]] : [[0.022, 0.4205], [0.4225, 0.984]]).map(([a, b], i, all) => {
        const c = canvas(words, "cast-gold", false), q = quad(c, FS4, true);
        const flo = i === all.length - 1 ? 0.6 : 0;
        if (q) {
          q.tex("M", art[0], true);
          q.tex("N", art[1]);
          q.set({ part: [a, b], flo, ts: [art[0].naturalWidth, art[0].naturalHeight] });
        }
        if (!w && !i) c.style.width = "80%";
        c.style.aspectRatio = String((b - a) * art[0].naturalWidth / (art[0].naturalHeight * (1 + flo)));
        return { c, q };
      });
      if (qs.some((x) => !x.q)) off();
    };
    const run2 = live(host, (n, dt) => {
      if (!art || dead) return false;
      const b = words.getBoundingClientRect();
      if (!go && b.top < innerHeight * 0.78) go = true;
      if (go && P < 1.6) P += dt / (P < 1 ? 3600 : 1500);
      const idle = P >= 1.6;
      const sx = clamp2((innerHeight - b.top) / (innerHeight + b.height));
      const tx = P < 1.1 ? P : mx, ty = my + (sx - 0.5) * -0.3;
      lx += (tx - lx) * 0.07;
      ly += (ty - ly) * 0.07;
      for (const { c, q } of qs) {
        fit(c, 2);
        q.gl.clearColor(0, 0, 0, 0);
        q.gl.clear(q.gl.COLOR_BUFFER_BIT);
        q.set({ P, L: [lx, ly], tm: n * 16e-4 });
        q.draw();
      }
      return !(idle && Math.abs(tx - lx) + Math.abs(ty - ly) < 2e-3);
    });
    const move = (e) => {
      const b = words.getBoundingClientRect();
      mx = (e.clientX - b.left) / b.width;
      my = (e.clientY - b.top) / b.width - 0.05;
    };
    host.addEventListener("pointermove", move);
    const re = () => {
      if (art) {
        build();
        run2.wake();
      }
    };
    addEventListener("resize", re);
    Promise.all([load2(img("pour-map.webp")), load2(img("pour-relief.webp"))]).then((a) => {
      if (dead) return;
      art = a;
      build();
      if (!dead) {
        host.classList.add("is-cast");
        run2.wake();
      }
    }).catch(() => off());
    const off = () => {
      if (dead) return;
      dead = true;
      run2.stop();
      qs.forEach((x) => {
        x.q?.destroy();
        x.c.remove();
      });
      host.classList.remove("is-cast");
      host.removeEventListener("pointermove", move);
      removeEventListener("resize", re);
    };
    return off;
  }

  // src/fx/leak.ts
  var FS5 = `uniform sampler2D W;uniform vec2 wr,ptr;uniform float t,asp,heat,flood;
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
  function mountLeak(host, wall) {
    const none = { touch() {
    }, flood() {
    }, off() {
    } };
    const c = canvas(host, "fx-fill"), q = quad(c, FS5);
    if (!q) {
      c.remove();
      return none;
    }
    const calm2 = still();
    let ready = false, dead = false, heat = 0, fl = 0, want = 0, t = 14, px = 0.3, py = 0.4, gx = 0.3, gy = 0.4, ia = 1;
    const run2 = live(host, (_, dt) => {
      if (!ready) return false;
      if (fit(c, 0.75)) {
        const a = c.width / c.height;
        q.set({ asp: a, wr: ia > a ? [a / ia, 1] : [1, ia / a] });
      }
      t += calm2 ? 0 : dt * 1e-3;
      heat *= Math.pow(0.9986, dt);
      fl += (want - fl) * 0.03;
      gx += (px - gx) * 0.04;
      gy += (py - gy) * 0.04;
      q.set({ t, heat, flood: fl, ptr: [gx, gy] });
      q.draw();
      return calm2 ? false : void 0;
    });
    const move = (e) => {
      const b = host.getBoundingClientRect();
      px = (e.clientX - b.left) / b.width;
      py = (e.clientY - b.top) / b.height;
    };
    host.addEventListener("pointermove", move);
    load2(wall).then((i) => {
      if (dead) return;
      ia = i.naturalWidth / i.naturalHeight;
      q.tex("W", i);
      ready = true;
      host.classList.add("is-leaking");
      run2.wake();
    }).catch(() => {
      c.remove();
    });
    return { touch() {
      heat = Math.min(1.5, heat + 0.5);
      run2.wake();
    }, flood(on) {
      want = on ? 1 : 0;
      run2.wake();
    }, off() {
      dead = true;
      run2.stop();
      q.destroy();
      c.remove();
      host.classList.remove("is-leaking");
      host.removeEventListener("pointermove", move);
    } };
  }
  function signWall(name, value) {
    const c = [...value].slice(0, 14), old = name.childElementCount;
    if (!c.length) {
      name.textContent = "";
      return;
    }
    name.replaceChildren(...c.map((ch, i) => {
      const s = document.createElement("span");
      s.className = i >= old ? "js-puff" : "";
      s.textContent = ch === " " ? " " : ch;
      return s;
    }));
    const wall = name.parentElement;
    name.style.fontSize = "160px";
    name.style.fontSize = `${Math.min(wall.clientHeight * 0.6, 160 * wall.clientWidth * 0.86 / Math.max(300, name.offsetWidth)).toFixed(0)}px`;
  }

  // src/fx/wear.ts
  function mountWear(host) {
    const figs = [...host.querySelectorAll("[data-fig]")], names = [...host.querySelectorAll("[data-name-to]")];
    let cur = -1, hold = false, z = 1;
    const calm2 = still();
    if (!calm2) host.classList.add("is-live");
    const show = (i) => {
      if (i === cur) return;
      cur = i;
      figs.forEach((f, k) => {
        if (k === i) {
          f.style.zIndex = String(++z);
          f.classList.remove("is-on");
          void f.offsetWidth;
          f.classList.add("is-on");
        }
      });
      names.forEach((n, k) => n.classList.toggle("is-on", k === i));
    };
    const scroll = () => {
      if (hold) return;
      const b = host.getBoundingClientRect();
      show(calm2 ? 0 : Math.min(figs.length - 1, Math.floor(clamp2(-b.top / Math.max(1, b.height - innerHeight)) * figs.length * 0.999)));
    };
    const on = names.map((n, i) => {
      const a = () => {
        hold = true;
        show(i);
      }, o = () => {
        hold = false;
      };
      n.addEventListener("pointerenter", a);
      n.addEventListener("focus", a);
      n.addEventListener("pointerleave", o);
      n.addEventListener("blur", o);
      return () => {
        n.removeEventListener("pointerenter", a);
        n.removeEventListener("focus", a);
        n.removeEventListener("pointerleave", o);
        n.removeEventListener("blur", o);
      };
    });
    scroll();
    addEventListener("scroll", scroll, { passive: true });
    return () => {
      removeEventListener("scroll", scroll);
      on.forEach((f) => f());
      host.classList.remove("is-live");
    };
  }
  function mountPics(root) {
    if (still()) return () => {
    };
    const p = [...root.querySelectorAll(".pic-img")];
    let raf = 0;
    const run2 = () => {
      raf = 0;
      for (const i of p) {
        const b = i.parentElement.getBoundingClientRect();
        if (b.bottom < -80 || b.top > innerHeight + 80) continue;
        const k = clamp2((innerHeight - b.top) / (innerHeight + b.height));
        i.style.transform = `scale(${(1.16 - 0.1 * k).toFixed(4)}) translateY(${((k - 0.5) * -3.4).toFixed(2)}%)`;
      }
    };
    const kick = () => {
      raf ||= requestAnimationFrame(run2);
    };
    run2();
    addEventListener("scroll", kick, { passive: true });
    addEventListener("resize", kick);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("scroll", kick);
      removeEventListener("resize", kick);
    };
  }

  // gridline-src/site.ts
  var A = (n) => window.RO_ASSETS?.[n] ?? `img/${n}`;
  var $ = (s, r = document) => r.querySelector(s);
  var $$ = (s, r = document) => [...r.querySelectorAll(s)];
  var still2 = calm();
  var clamp3 = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  var tween = (ms, delay, f, done) => {
    let t0 = 0;
    const e = (t) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    const step = (n) => {
      t0 ||= n + delay;
      const t = clamp3((n - t0) / ms);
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
    if (host && im && !still2) {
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
    if (o && !still2) {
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
    if (sec && im && !still2) {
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
            return clamp3((-b.top + innerHeight * 0.25) / ((b.height - innerHeight) * 0.9 + innerHeight * 0.25));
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
      if (on && !raf && !still2) raf = requestAnimationFrame(tick);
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
        if (still2) return;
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
          v = clamp3(v + d * 0.045, -26, 26);
          if (!raf) raf = requestAnimationFrame(tick);
        });
      });
    }
  }
  {
    const sec = $("[data-captions]"), host = $("[data-tag]");
    if (sec && host && !still2) {
      const cap = $(".shift-caption", sec), caps = sec.dataset.captions.split("|"), im = host.querySelector("img");
      im.style.opacity = "0";
      sec.classList.add("js-live");
      mountTag(sec, host, A("rightone-ink.webp"), (n) => {
        if (cap) cap.textContent = caps[n];
      }).then((off) => {
        if (off) im.remove();
        else {
          im.style.opacity = "";
          sec.classList.remove("js-live");
        }
      }).catch(() => {
        im.style.opacity = "";
        sec.classList.remove("js-live");
      });
    }
  }
  {
    const on = (a, f) => $$(`[data-${a}]`).forEach((h) => {
      try {
        f(h);
      } catch (e) {
        console.warn(a, e);
      }
    });
    on("said", (h) => mountSaid(h, A));
    on("sun", (h) => mountSun(h, A("plaster.webp")));
    on("pour", (h) => mountPour(h, A));
    on("wear", (h) => mountWear(h));
    mountPics(document);
    on("chain", (h) => {
      if (still2) return;
      const io = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        const s = document.createElement("script");
        s.src = "chain.js";
        s.onload = () => window.ROChain?.(h);
        document.head.append(s);
      }, { rootMargin: "150% 0px" });
      io.observe(h);
    });
  }
  var leak = null;
  {
    const h = $("[data-leak]");
    if (h) leak = mountLeak(h, A("plaster.webp"));
  }
  if (!still2) $$("[data-word]").forEach((h) => {
    const L = $$("path", h), k = [-0.9, 0.6, -0.4, 1, -0.7, 0.5, -1, 0.8, -0.3];
    L.forEach((s) => s.classList.add("js-letter"));
    onScroll(() => {
      const o = clamp3((h.getBoundingClientRect().top - innerHeight * 0.3) / (innerHeight * 0.6));
      L.forEach((s, i) => {
        const d = o * k[i % 9];
        s.style.transform = d ? `translateY(${d * 78}px) rotate(${d * 7}deg)` : "";
      });
    });
  });
  {
    const host = $("[data-print]"), im = host?.querySelector("img");
    if (host && im && !still2) {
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
        if (still2) {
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
          q = clamp3(n, 1, 9);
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
      first.addEventListener("input", () => {
        leak?.touch();
        signWall(name, first.value);
      });
      addEventListener("resize", () => signWall(name, first.value));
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
        if (f.dataset.form === "list") {
          name?.classList.add("is-gold");
          leak?.flood(true);
        }
      });
      done?.querySelector("[data-again]")?.addEventListener("click", () => {
        f.reset();
        f.hidden = false;
        done.hidden = true;
        name?.classList.remove("is-gold");
        leak?.flood(false);
        first?.dispatchEvent(new Event("input"));
      });
    });
  }
})();
