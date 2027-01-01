import { WebGLRenderer, Scene, PerspectiveCamera, OrthographicCamera, ShaderMaterial, InstancedBufferGeometry, InstancedBufferAttribute, PlaneGeometry, Mesh, Vector2, Vector3, Vector4, Quaternion, DoubleSide,
  CatmullRomCurve3, TubeGeometry, MeshStandardMaterial, DirectionalLight, HemisphereLight, InstancedMesh, SphereGeometry, CapsuleGeometry, Matrix4, Color, SRGBColorSpace, Group } from 'three';
import { petalVert, petalFrag, skyFrag, fallVert, fallFrag } from './shaders.js';

const P = window.PESAN, $ = s => document.querySelector(s), body = document.body;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const q = new URLSearchParams(location.search), test = q.has('t');           // ?t=0..1 freezes a moment, for pictures only
const LINES = P.baris.slice(0, 8).map(b => typeof b === 'string' ? { teks: b } : b), N = LINES.length, EXTRA = 6, F = N + EXTRA;
const hold = l => l.foto ? 15000 : Math.max(5500, 4000 + l.teks.length * 75);   // time to read, and longer where there is a photo

/* ---------- words ---------- */
$('#sapaan').textContent = P.sapaan; $('#ajakan').textContent = P.ajakan; $('#buka').setAttribute('aria-label', P.ajakan);
$('#penutup').textContent = P.penutup; document.title = P.judul;
$('#surat').innerHTML = ''; for (const l of LINES) { const p = document.createElement('p'); p.textContent = l.teks; $('#surat').append(p); if (l.foto) { const g = new Image(l.foto[1], l.foto[2]); g.src = l.foto[0]; g.alt = l.ket; $('#surat').append(g); } }
const slot = $('#kalimat');
function say(text) {                                                         // the old line leaves upwards, the new one comes from below
  const old = slot.querySelector('.kini'); if (old) { old.classList.remove('kini'); old.classList.add('pergi'); setTimeout(() => old.remove(), 900); }
  if (!text) return;
  const p = document.createElement('p'); p.className = text.length > 48 ? 'kini panjang' : 'kini';
  text.split(' ').forEach((w, i) => { const o = document.createElement('span'), n = document.createElement('span'); o.className = 'k'; n.textContent = w; n.style.animationDelay = `${(old ? 380 : 760) + i * 55}ms`; o.append(n); p.append(o, ' '); });
  slot.append(p);
}

/* ---------- photos: each one comes down like a petal, the wind takes it, and at the end all of them come back ---------- */
const PH = LINES.flatMap((l, i) => l.foto ? [{ i, ar: 1.055 * l.foto[1] / (l.foto[2] + .055 * l.foto[1]), ket: l.ket, src: l.foto[0], mode: 'luar' }] : []);
let big = null;
PH.forEach((f, j) => {
  const el = f.el = document.createElement('button'), a = document.createElement('span'), g = new Image(); el.type = 'button'; el.className = 'foto'; el.setAttribute('aria-label', `Perbesar foto: ${f.ket}`); a.className = 'ayun'; a.style.animationDelay = `${-j * 2.3}s`; g.alt = ''; g.src = f.src; g.draggable = false; a.append(g); el.append(a); $('#foto').append(el);
  el.addEventListener('click', () => { if (big === f) return shut(); big = f; clearTimeout(timer); arrange(); });
});
function shut() { const story = !done; big = null; if (story) next(); else arrange(); }                  // in the story a second touch goes on; at the end it puts the photo back
const textTop = () => { const p = slot.querySelector('.kini'), r = slot.getBoundingClientRect(); return p ? r.bottom - p.offsetHeight : r.top; };
const beside = () => innerWidth >= 1000 || (innerHeight <= 520 && innerWidth > innerHeight);              // the song sits at the right instead of under the words
const has = i => PH.some(f => f.i === i);
function row() {                                                                                          // the closing row, right above the last words
  const r = $('#akhir').getBoundingClientRect(), W = innerWidth, H = innerHeight, gap = Math.min(20, W * .03), room = Math.min(beside() ? r.width : W - 36, 640), h = Math.min(H * (beside() ? .27 : .235), r.top * .46, (room - gap * (PH.length - 1)) / PH.reduce((s, f) => s + f.ar, 0));
  return { h, gap, cx: r.left + r.width / 2, top: r.top - h * 1.06 - Math.max(20, H * .026) };
}
function arrange(still) {
  if (!PH.length) return; const W = innerWidth, H = innerHeight, side = beside(), song = side ? H : $('#lagu').offsetTop, right = side ? W - 404 : W, R = row(); let x = R.cx - (PH.reduce((s, f) => s + f.ar * R.h, 0) + R.gap * (PH.length - 1)) / 2;
  PH.forEach((f, j) => {
    const h = f.h = Math.min(song - 36, H - 48, ((side ? right : W) - 36) / f.ar), w = h * f.ar, was = f.mode; f.mode = big === f ? 'besar' : done ? 'deret' : step === f.i ? 'dekat' : 'luar';
    let t; const mid = j - (PH.length - 1) / 2;
    if (f.mode === 'besar') t = [Math.min(W / 2, right - w / 2 - 8), song / 2, 0, 1];
    else if (f.mode === 'deret') { const rw = f.ar * R.h; t = [x + rw / 2, R.top + R.h / 2 + Math.abs(mid) * R.h * .05, mid * 4, R.h / h]; }
    else if (f.mode === 'dekat') { const top = textTop(), hh = Math.min(top - 34, h, (side ? W * .36 : W - 44) / f.ar), ww = hh * f.ar; t = [side ? Math.min(W * .63, right - ww / 2 - 12) : ww > W * .74 ? W / 2 : 20 + ww / 2, 18 + hh / 2 + (top - 34 - hh) / 2, j % 2 ? 1.6 : -1.8, hh / h]; }
    else t = [-w, H * .3, -26, .6];
    x += f.ar * R.h + R.gap;
    const T = (a, b, rx, ry, rz, s) => `perspective(1200px) translate3d(${a.toFixed(1)}px,${b.toFixed(1)}px,0) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg) scale(${s.toFixed(4)})`, e = f.el, sit = T(t[0], t[1], 0, f.mode === 'luar' ? 50 : 0, t[2], t[3]);
    e.style.width = `${w}px`; e.style.height = `${h}px`; e.style.margin = `${-h / 2}px 0 0 ${-w / 2}px`;
    if (f.fly && (was !== f.mode || still)) { if (!still) { f.fly.commitStyles(); e.getBoundingClientRect(); } f.fly.cancel(); f.fly = null; }
    e.classList.toggle('ada', f.mode !== 'luar'); e.classList.toggle('besar', f.mode === 'besar'); e.classList.toggle('diam', !!still || calm || (was === 'luar' && f.mode !== 'luar')); e.style.transform = sit;
    if (was === 'luar' && f.mode !== 'luar' && !still && !calm) { const s = t[3], d = Math.min(W * .16, 150), up = -h * s * .75, go = t[1] - up;
      f.fly = e.animate([{ transform: T(t[0] + d * 1.1, up, 48, -34, t[2] + 20, s), easing: 'cubic-bezier(.45,0,.55,1)' }, { offset: .34, transform: T(t[0] - d * .75, up + go * .42, -22, 26, t[2] - 13, s), easing: 'cubic-bezier(.45,0,.55,1)' }, { offset: .68, transform: T(t[0] + d * .28, up + go * .84, 14, -12, t[2] + 6, s), easing: 'cubic-bezier(.4,0,.3,1)' }, { transform: sit }], { duration: 3000, delay: done ? 500 + j * 320 : 350, fill: 'backwards' }); f.fly.onfinish = () => { f.fly = null; }; }
  });
  body.classList.toggle('lihatfoto', !!big);
}

/* ---------- song: Laufey's own upload, in YouTube's own player ---------- */
let player, ready = false, want = false, watch;
window.onYouTubeIframeAPIReady = () => {
  player = new YT.Player('yt', { host: 'https://www.youtube-nocookie.com', videoId: P.lagu.id, width: '356', height: '200',
    playerVars: { playsinline: 1, rel: 0, loop: 1, playlist: P.lagu.id, color: 'white', iv_load_policy: 3, cc_load_policy: 0, origin: location.origin },
    events: { onReady: () => { ready = true; if (want) play(); }, onStateChange: e => { if (e.data === 1) { clearTimeout(watch); body.classList.remove('bantu'); } }, onError: e => { window.__yt = e.data; body.classList.add('gagal'); } } });
};
if (!test && !q.has('diam')) { const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => body.classList.add('gagal'); document.head.append(s); }
function play() { want = true; if (!ready) return; player.setVolume(85); player.playVideo(); clearTimeout(watch); watch = setTimeout(() => { if (player.getPlayerState() !== 1) body.classList.add('bantu'); }, 3500); }  // some phones only start sound by a touch on the player itself

/* ---------- picture ---------- */
let gl; try { gl = new WebGLRenderer({ canvas: $('#gambar'), antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: test }); } catch { body.classList.add('polos'); }
let step = -1, dawn = 0, dawnT = 0, fall = 0, fallT = 0, timer, done = false;

function open(i) {
  step = i; big = null; clearTimeout(timer); say(LINES[i].teks); arrange(); bloomT[i] = 1; dawnT = .55 * i / N; fallT = .10 + .25 * i / N; aim(i);
  timer = setTimeout(next, hold(LINES[i]));
}
function next() { if (done) return; if (step + 1 < N) open(step + 1); else finish(); }
function finish() { done = true; big = null; clearTimeout(timer); say(''); for (let i = 0; i < F; i++) bloomT[i] = 1; dawnT = 1; fallT = 1; body.classList.add('selesai'); arrange(); aim(-1); }
function start() { if (step >= 0) return; body.classList.add('mulai'); play(); $('#buka').blur(); open(0); }
function again() { clearTimeout(timer); clearTimeout(watch); want = false; if (ready) { player.pauseVideo(); player.seekTo(0, true); } done = false; step = -1; body.classList.remove('selesai', 'mulai', 'bantu'); $('#akhir').classList.remove('lihat'); bloomT.fill(0); dawnT = fallT = 0; big = null; say(''); arrange(); aim(0); }

const bloom = new Float32Array(16), bloomT = new Float32Array(16);
let aim = () => {}, pick = () => {}, nodes = [];
if (gl) picture();
$('#buka').addEventListener('click', start); $('#ulang').addEventListener('click', e => { e.stopPropagation(); again(); });
let last = 0;
addEventListener('click', e => { if (step < 0 || e.target.closest('button,a,#lagu')) return; const t = performance.now(); if (t - last < 900) return; last = t; if (big) shut(); else if (!done) next(); else pick(e.clientX, e.clientY); });
addEventListener('keydown', e => { if (e.key === 'Escape' && big) { shut(); return; } if (e.target.closest?.('button,a')) return; if (step >= 0 && !done && (e.key === ' ' || e.key === 'ArrowRight' || e.key === 'Enter')) { e.preventDefault(); next(); } });
if (!gl) $('#buka').addEventListener('click', () => { clearTimeout(timer); say(''); finish(); });

function picture() {
  gl.setClearColor(0x0a1430); gl.outputColorSpace = SRGBColorSpace; gl.autoClear = false;
  const scene = new Scene(), cam = new PerspectiveCamera(30, 1, .1, 240), T = { value: 0 }, DW = { value: 0 };
  const L = { uKey: { value: new Vector3(-.55, .62, .62).normalize() }, uRim: { value: new Vector3(.75, -.05, -.55).normalize() }, uKeyC: { value: new Vector3() }, uRimC: { value: new Vector3() }, uAmb: { value: new Vector3() } };
  const rnd = (s => () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x6D2B79F5 | 0, ((s ^ s >>> 13) >>> 0) / 4294967296))(20261229);

  // sky
  const sky = new Scene(), flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1), S = { uDawn: DW, uTime: T, uAspect: { value: 1 }, uPx: { value: .001 }, uPan: { value: new Vector2() }, uMoon: { value: new Vector2(.3, .3) }, uMist: { value: new Vector2(.2, .34) }, uMistOn: { value: 0 } };
  sky.add(new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ uniforms: S, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: skyFrag })));
  const fog = new Scene(); fog.add(new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ uniforms: { ...S, uMistOn: { value: 1 } }, depthTest: false, depthWrite: false, transparent: true, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: skyFrag })));

  // tepals: one draw call for every flower
  const U = { uOpen: { value: bloom }, uRot: { value: [] }, uPos: { value: [] }, uTime: T, uDawn: DW, ...L };
  for (let i = 0; i < 16; i++) { U.uRot.value.push(new Vector4(0, 0, 0, 1)); U.uPos.value.push(new Vector4(0, -99, 0, 1)); }
  const grid = new PlaneGeometry(1, 1, 18, 30), pg = new InstancedBufferGeometry(); pg.index = grid.index; pg.attributes.position = grid.attributes.position; pg.attributes.uv = grid.attributes.uv; pg.instanceCount = F * 9;
  const aF = [], aL = [], aA = [], aR = [];
  for (let f = 0; f < F; f++) for (let k = 0; k < 9; k++) { const l = k / 3 | 0; aF.push(f); aL.push(l); aA.push(k % 3 * 2.0944 + [0, 1.05, .42][l] + f * 1.7 + (rnd() - .5) * .22); aR.push(rnd(), rnd(), rnd()); }
  pg.setAttribute('aFlower', new InstancedBufferAttribute(new Float32Array(aF), 1)); pg.setAttribute('aLayer', new InstancedBufferAttribute(new Float32Array(aL), 1)); pg.setAttribute('aAngle', new InstancedBufferAttribute(new Float32Array(aA), 1)); pg.setAttribute('aRnd', new InstancedBufferAttribute(new Float32Array(aR), 3));
  const petals = new Mesh(pg, new ShaderMaterial({ uniforms: U, vertexShader: petalVert, fragmentShader: petalFrag, side: DoubleSide })); petals.frustumCulled = false; scene.add(petals);

  // petals in the air
  const fg = new InstancedBufferGeometry(), g2 = new PlaneGeometry(1, 1, 6, 8); fg.index = g2.index; fg.attributes.position = g2.attributes.position; fg.attributes.uv = g2.attributes.uv; const FN = calm ? 0 : 46; fg.instanceCount = FN;
  fg.setAttribute('aSeed', new InstancedBufferAttribute(new Float32Array(Array.from({ length: 46 * 4 }, rnd)), 4));
  const FU = { uTime: T, uFall: { value: 0 }, uBox: { value: new Vector3(14, 11, 5) }, uMid: { value: new Vector3() }, ...L };
  const air = new Mesh(fg, new ShaderMaterial({ uniforms: FU, vertexShader: fallVert, fragmentShader: fallFrag, side: DoubleSide })); air.frustumCulled = false; scene.add(air);

  // wood, bud scales, heart of the flower
  const hemi = new HemisphereLight(0x8fa3da, 0x4a2c3c, 1), key = new DirectionalLight(0xffffff, 2), rim = new DirectionalLight(0xffa58f, 1); key.position.copy(L.uKey.value); rim.position.copy(L.uRim.value); scene.add(hemi, key, rim);
  const bark = new MeshStandardMaterial({ color: 0x6a5148, roughness: .95 });
  bark.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vB;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vB=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vB; float hb(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);} float nb(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hb(i),hb(i+vec3(1,0,0)),f.x),mix(hb(i+vec3(0,1,0)),hb(i+vec3(1,1,0)),f.x),f.y),mix(mix(hb(i+vec3(0,0,1)),hb(i+vec3(1,0,1)),f.x),mix(hb(i+vec3(0,1,1)),hb(i+vec3(1,1,1)),f.x),f.y),f.z);}').replace('#include <color_fragment>', '#include <color_fragment>\n float b=nb(vB*9.)*.5+nb(vB*31.)*.3+nb(vB*83.)*.2; diffuseColor.rgb*=.45+1.05*b; float li=smoothstep(.56,.74,nb(vB*5.3+4.)*.6+nb(vB*21.)*.4); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.37,.35)*(.7+.6*nb(vB*47.)),li*.55); float le=smoothstep(.80,.86,nb(vB*34.+9.)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.36,.32),le*.35);').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { vec3 e=vec3(.012,0.,0.); float a=nb(vB*26.)+.5*nb(vB*70.); vec3 gr=vec3(nb((vB+e.xyy)*26.)+.5*nb((vB+e.xyy)*70.)-a,nb((vB+e.yxy)*26.)+.5*nb((vB+e.yxy)*70.)-a,nb((vB+e.yyx)*26.)+.5*nb((vB+e.yyx)*70.)-a); normal=normalize(normal-mat3(viewMatrix)*gr*.75); }'); };
  const scaleMat = new MeshStandardMaterial({ color: 0x6f6a4c, roughness: 1 }), heartMat = new MeshStandardMaterial({ color: 0xb9c07a, roughness: .7 }), stamMat = new MeshStandardMaterial({ color: 0xc9577c, roughness: .6 });
  const sg = new SphereGeometry(1, 14, 10, 0, Math.PI * 2, 0, Math.PI * .52), scales = new InstancedMesh(sg, scaleMat, F * 2), hearts = new InstancedMesh(new CapsuleGeometry(.075, .26, 5, 12), heartMat, F), stam = new InstancedMesh(new CapsuleGeometry(.013, .13, 2, 6), stamMat, F * 26);
  scales.material.side = DoubleSide; for (const m of [scales, hearts, stam]) { m.frustumCulled = false; scene.add(m); }
  let wood = new Group(); scene.add(wood);

  const up = new Vector3(0, 1, 0), M = new Matrix4(), Q = new Quaternion(), A = new Vector3(), B = new Vector3();
  let box = {}, tall = null;
  const lump = x => .5 * Math.sin(x * 1.7 + 1) + .3 * Math.sin(x * 4.3 + 2.2) + .2 * Math.sin(x * 9.1 + .4);
  const tube = (pts, r0, r1, seg) => { const c = new CatmullRomCurve3(pts), g = new TubeGeometry(c, seg, 1, 12, false), p = g.attributes.position, m = new Vector3(), v = new Vector3(), len = c.getLength(), sd = pts[0].x * 3.1 + pts[0].y; for (let i = 0; i <= seg; i++) { c.getPointAt(i / seg, m); const t = i / seg, ring = Math.pow(.5 + .5 * Math.sin(t * len * 5.2 + sd + Math.sin(t * len * 1.3)), 14) * .07, r = (r0 + (r1 - r0) * Math.pow(t, .85)) * (1 + .07 * lump(t * len + sd) + ring); for (let j = 0; j <= 12; j++) { const k = i * 13 + j; v.fromBufferAttribute(p, k).sub(m).multiplyScalar(r * (1 + .05 * Math.sin(j * 1.571 + t * len * 1.1 + sd))).add(m); p.setXYZ(k, v.x, v.y, v.z); } } wood.add(new Mesh(g, bark)); return c; };

  function grow(portrait) {
    for (const m of wood.children) m.geometry.dispose(); wood.clear(); nodes = [];
    const V3 = (x, y, z) => new Vector3(x, y, z);
    const main = portrait ? [V3(-3.2, -7.6, -1.2), V3(-1.35, -4.9, -.4), V3(.25, -3.1, .1), V3(.55, -1.1, -.1), V3(-.35, .9, -.2), V3(-.15, 2.7, -.3), V3(.95, 4.5, -.7)]
      : [V3(-11.2, -3.2, -1.3), V3(-7.2, -1.75, -.4), V3(-3.9, -1.35, .15), V3(-.7, -.50, 0), V3(2.6, -.20, -.2), V3(5.7, .75, -.3), V3(8.8, 1.40, -.9)];
    const c = tube(main, portrait ? .25 : .28, .055, 150);
    const put = (t, off, dir, s) => { const a = c.getPointAt(t), e = a.clone().add(off), d = dir.normalize(), w = a.clone().lerp(e, .55).add(V3(off.x * .18, -.12, .05)); tube([a, w, e.clone().addScaledVector(d, -.18 * s), e.clone().addScaledVector(d, .05)], .085 * (1.15 - t * .5) * (s < .9 ? .8 : 1), .05 * s, 26); nodes.push({ p: e, d, s }); };
    for (let i = 0; i < N; i++) { const t = .20 + .72 * i / Math.max(1, N - 1), k = i % 2 ? 1 : -1;
      if (portrait) put(t, V3(k * (1.30 + .16 * (i % 3)), .66, .42 - .14 * (i % 3)), V3(k * .46, 1, .30), 1); else put(t, V3(-.10 + .14 * (i % 3), k > 0 ? .84 : .50, k > 0 ? -.35 : .62), V3(.12 * k + .05, 1, k > 0 ? .16 : .40), 1); }
    const ex = portrait ? [[.13, -1.0, .5, .1], [.31, -1.5, .75, -1.1], [.47, 1.55, .6, -1.15], [.62, -1.5, .8, -1.1], [.78, 1.5, .8, -1.0], [.985, .1, .5, 0]] : [[.12, -.35, .62, .1], [.275, .3, 1.45, -.95], [.43, -.2, 1.55, -1.1], [.62, .3, 1.5, -1.0], [.80, -.1, 1.45, -1.1], [.985, .45, .42, 0]];
    for (const [t, x, y, z] of ex) put(t, V3(x, y, z), V3(x * .4, y < 0 ? .55 : 1, .3), .66);
    let i = 0, n = 0; for (const o of nodes) {
      Q.setFromUnitVectors(up, o.d); o.q = Q.clone(); U.uRot.value[i].set(Q.x, Q.y, Q.z, Q.w); U.uPos.value[i].set(o.p.x, o.p.y, o.p.z, o.s);
      for (let k = 0; k < 2; k++) { const w = new Quaternion().setFromAxisAngle(up, k * Math.PI + i).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 2.62)); M.compose(A.set(0, .13, 0).applyQuaternion(Q).multiplyScalar(o.s).add(o.p), Q.clone().multiply(w), B.set(.135, .24, .075).multiplyScalar(o.s)); scales.setMatrixAt(i * 2 + k, M); }
      M.compose(A.set(0, .26, 0).applyQuaternion(Q).multiplyScalar(o.s).add(o.p), Q, B.setScalar(o.s)); hearts.setMatrixAt(i, M);
      for (let k = 0; k < 26; k++, n++) { const a = k * 2.399, tl = .75 + .25 * ((k * 7) % 5) / 5, w = new Quaternion().setFromAxisAngle(up, a).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), tl)); M.compose(A.set(Math.sin(a) * .105, .15 + .05 * (k % 3), Math.cos(a) * .105).applyQuaternion(Q).multiplyScalar(o.s).add(o.p), Q.clone().multiply(w), B.setScalar(o.s)); stam.setMatrixAt(n, M); }
      i++; }
    for (const m of [scales, hearts, stam]) m.instanceMatrix.needsUpdate = true;
    const xs = nodes.map(o => o.p.x), ys = nodes.map(o => o.p.y); box = { x0: Math.min(...xs) - 1.25, x1: Math.max(...xs) + 1.25, y0: Math.min(...ys) - .5, y1: Math.max(...ys) + 1.8 };
  }

  const mist = new Vector2(.2, .34), at = new Vector3(0, 0, 0), pos = new Vector3(0, 0, 9), atT = new Vector3(), posT = new Vector3(); let aimed = 0, asp = 1, first = true;
  aim = i => { aimed = i;
    const portrait = tall, tan = Math.tan(cam.fov * Math.PI / 360), H = innerHeight, r = (i < 0 ? $('#akhir') : step < 0 ? $('#depan') : slot).getBoundingClientRect(), pic = i >= 0 && step >= 0 && has(i), top = Math.min(.80, Math.max(.30, (step < 0 && i >= 0 ? H - (parseFloat(getComputedStyle($('#depan')).bottom) + $('#depan').offsetHeight) : i < 0 ? r.top : textTop()) / H)); mist.set(1 - top - .005, 1 - top + (portrait ? .13 : .15));
    if (i < 0) { // the whole branch, above the closing words
      const free = PH.length ? Math.max(portrait ? .37 : .2, row().top / H + (portrait ? .07 : .03)) : top + .01, w = box.x1 - box.x0, h = box.y1 - box.y0, d = Math.max(w / (2 * tan * asp) / .95, h / (2 * tan) / (free * .93)), vis = 2 * tan * d;
      atT.set((box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2 - vis * (.5 - free / 2 - .015), 0); posT.set(atT.x, atT.y + .3, d);
    } else { const o = nodes[i], c = A.copy(o.p).addScaledVector(o.d, .95), d = portrait ? Math.max(3.3 / (2 * tan * asp), 2.9 / (2 * tan * top)) : 2.95 / (2 * tan * top), vis = 2 * tan * d, cy = top * (pic ? (portrait ? .34 : .46) : .44), sx = pic ? vis * asp * (portrait ? .27 : -.20) : 0;
      atT.set(c.x - sx, c.y - vis * (.5 - cy), c.z); posT.set(c.x - sx + o.d.x * 1.1 + (i % 2 ? .5 : -.5), atT.y + .75, c.z + d); }
    if (first || calm || test) { S.uMist.value.copy(mist); at.copy(atT); pos.copy(posT); first = false; } };

  function size() { const w = innerWidth, h = innerHeight; asp = w / h; gl.setPixelRatio(Math.min(devicePixelRatio || 1, w * h > 1.6e6 ? 1.5 : 2)); gl.setSize(w, h, false); cam.aspect = asp; cam.updateProjectionMatrix(); S.uAspect.value = asp; S.uPx.value = 1 / h; const port = asp < .95; S.uMoon.value.set(port ? -asp * .32 : -asp * .37, port ? .42 : .35);
    if (port !== tall) { tall = port; grow(port); first = true; } arrange(true); aim(done ? -1 : Math.max(0, step)); }
  addEventListener('resize', size); size(); document.fonts?.ready.then(() => { arrange(true); aim(done ? -1 : Math.max(0, step)); });

  pick = (x, y) => { let best = -1, bd = 90; for (let i = 0; i < N; i++) { A.copy(nodes[i].p).addScaledVector(nodes[i].d, .9).project(cam); const d = Math.hypot((A.x + 1) / 2 * innerWidth - x, (1 - A.y) / 2 * innerHeight - y); if (d < bd) { bd = d; best = i; } } $('#akhir').classList.toggle('lihat', best >= 0); say(best >= 0 ? LINES[best].teks : ''); };
  let hover = 0; $('#buka').addEventListener('pointerenter', () => hover = 1); $('#buka').addEventListener('pointerleave', () => hover = 0);

  if (test) { const f = +q.get('t'); body.classList.add('mulai'); if (f >= 1) { step = N - 1; bloomT.fill(1); bloom.fill(1); done = true; dawn = dawnT = 1; fall = fallT = 1; body.classList.add('selesai'); arrange(true); aim(-1); } else if (f <= 0) { body.classList.remove('mulai'); aim(0); } else { const i = Math.min(N - 1, Math.floor(f * N)); step = i; for (let k = 0; k <= i; k++) bloom[k] = bloomT[k] = 1; if (q.has('o')) bloom[i] = bloomT[i] = +q.get('o'); dawn = dawnT = .55 * i / N; fall = fallT = .2; say(LINES[i].teks); arrange(true); aim(i); } }
  let prev = performance.now(), run = 0; const night = { k: [.98, 1.02, 1.16], r: [.52, .34, .52], a: [.200, .225, .345] }, morn = { k: [1.18, 1.03, 1.0], r: [1.05, .52, .40], a: [.330, .300, .385] }, mix = (v, a, b, t) => v.set(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);
  const c1 = new Color();
  function frame(now) {
    const dt = Math.min(.05, (now - prev) / 1000); prev = now; run += dt; T.value = test ? 6 : run; const e = r => 1 - Math.exp(-dt * r);
    for (let i = 0; i < F; i++) { let g = bloomT[i]; if (i === 0 && step < 0) g = .035 + .045 * hover + .018 * Math.sin(run * 1.5); const d = g - bloom[i]; bloom[i] += test ? 0 : Math.sign(d) * Math.min(Math.abs(d), dt * (d < 0 ? .7 : done && i >= N ? .22 + .02 * i : .30) * (.35 + Math.min(1, Math.abs(d) * 1.6))); }
    dawn += (dawnT - dawn) * e(.5); fall += (fallT - fall) * e(.5); DW.value = dawn; FU.uFall.value = fall;
    mix(L.uKeyC.value, night.k, morn.k, dawn); mix(L.uRimC.value, night.r, morn.r, dawn); mix(L.uAmb.value, night.a, morn.a, dawn); hemi.intensity = 1.0 + dawn * .9; key.color.copy(c1.setRGB(...night.k)).lerp(new Color(...morn.k), dawn); key.intensity = 1.9; rim.intensity = .8 + dawn;
    S.uMist.value.lerp(mist, e(2)); at.lerp(atT, e(1.15)); pos.lerp(posT, e(1.0)); cam.position.copy(pos); if (!calm && !test) { cam.position.x += Math.sin(run * .23) * .22; cam.position.y += Math.sin(run * .31) * .12; } cam.lookAt(at);
    S.uPan.value.set(at.x, at.y); FU.uMid.value.set(at.x, at.y, at.z - 2.6); const v = 2 * Math.tan(cam.fov * Math.PI / 360) * cam.position.distanceTo(at); FU.uBox.value.set(v * asp * 1.6, v * 1.7, 2.6);
    gl.clear(); gl.render(sky, flat); gl.clearDepth(); gl.render(scene, cam); gl.render(fog, flat);
    if (!document.hidden) requestAnimationFrame(frame);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { prev = performance.now(); requestAnimationFrame(frame); } });
  requestAnimationFrame(frame); if (q.has('ukur')) window.__magnolia = { gl, get step() { return step; }, get done() { return done; }, get bloom() { return [...bloom].slice(0, F).map(x => +x.toFixed(2)); } };
}
