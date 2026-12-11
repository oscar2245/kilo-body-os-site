/* KILO — Body OS
   Static build of the Claude artifact page.
   - real .glb model (kilo-model.glb) loaded with three.js r160 + GLTFLoader
   - sliders deform the model (rig scale, shoulder bones, waist vertex displacement)
   - movement buttons drive the model procedurally, and will use real GLB
     animation clips instead if the loaded model carries any
*/
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const setPressed = (sel, el) => $$(sel).forEach(x => x.setAttribute('aria-pressed', String(x === el)));
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------------- copy (kept identical to the artifact) ---------------- */
const PRICE_EGP = 100;
const ITEMS = [
  ['مية الصبح', 'w'], ['فطار', 'f'], ['تمرين', 't'], ['مية بعد التمرين', 'w'], ['غدا', 'f'],
  ['مشي 10 دقايق', 't'], ['مية العصر', 'w'], ['عشا', 'f'], ['إطالة', 't'], ['تشيك إن الليل', 'c'],
];
const WEEK_MSG = [
  'القياس اتبعت. البطن بدأت تنزل، كمّل.',
  'كتافك اتفتحت. ده شغلك إنت مش شغل الكوينز.',
  'أسبوع ورا أسبوع، وجسمك بيسمع الكلام.',
  'الشكل اتحرك مع قياسك الحقيقي بس. كمّل كده.',
];
const BRANCH = [
  'تمارين مش مربوطة بفرع معين، وبتتعرض للكل.',
  'قوة وتضخيم.',
  'شد وتناسق ووضعية. مش تضخيم، ومش نسخة مخففة من الرجالي.',
];
const BRANCH_TAIL = ' الفرع بيتحدد من الجنس والهدف والإصابة، مش من الجنس لوحده.';

/* ---------------- state ---------------- */
const DEF = { ht: 175, sh: 48, w: 36, b: 93.5 };        // cm, the "shape it your way" defaults
const S = { ...DEF, lp: 'breathe', wk: 0, sk: '#D9A273', of: 'tee' };
const LIMITS = { ht: [160, 195], sh: [40, 56], w: [31, 45], b: [72, 108] };

/* ---------------- status panel (checklist, bars, coins) ---------------- */
$('#px').textContent = PRICE_EGP;

const inputs = $$('#ls input');
const bars = { t: $('#bt'), f: $('#bf'), w: $('#bw'), c: $('#bc') };
const claimBtn = $('#cl'), coinLine = $('#cn'), pctEl = $('#pc');
let coins = 0, claimed = false, progress = 0;

function paintStatus() {
  const n = inputs.filter(c => c.checked).length;
  progress = n * 10;
  $('#cr').style.transform = `translateY(${400 - 372 * progress / 100}px)`;
  $('#sil').classList.toggle('full', progress === 100);
  pctEl.textContent = progress + '%';
  for (const g of ['t', 'f', 'w', 'c']) {
    const group = ITEMS.map((x, i) => (x[1] === g ? i : -1)).filter(i => i >= 0);
    bars[g].style.width = (100 * group.filter(i => inputs[i].checked).length / group.length) + '%';
  }
  claimBtn.disabled = progress < 100 || claimed;
  claimBtn.textContent = claimed ? 'تم · Collected' : progress < 100 ? 'كمّل لحد 100%' : 'استلم كويناتك +35';
  coinLine.textContent = 'رصيدك: ' + coins + ' كوين';
  levelPaint(progress);
}
$('#ls').addEventListener('change', paintStatus);
claimBtn.addEventListener('click', () => {
  if (claimed) return;
  claimed = true; coins += 35; paintStatus();
});

/* ---------------- silhouette fallback (SVG, used if WebGL is unavailable) ---------------- */
function fig(p, fx) {
  const s = +p.sh, k = p.w / 100, ww = 24 * k + p.b * .6, hw = 25 * k;
  const lx = (d, y) => 100 + d * (hw * .55 + (hw * .05 + 4) * (y - 210) / 90);
  return {
    k, s, hw, ww, lx,
    T: `M${100 - s} 80L${100 + s} 80L${100 + s * .8} 125L${100 + ww} 168L${100 + hw} 215L${100 - hw} 215L${100 - ww} 168L${100 - s * .8} 125Z`,
    A: [-1, 1].map(d => fx
      ? `M${100 + d * s} 90L${100 + d * (s + 36)} 98L${100 + d * (s + 26)} 44`
      : `M${100 + d * s} 92L${100 + d * (s + 9)} 150L${100 + d * (s + 11)} 205`),
    G: [-1, 1].map(d => `M${lx(d, 210)} 210L${lx(d, 300)} 300L${100 + d * (hw * .6 + 2)} 380`),
  };
}
function silo(attrs) {
  const f = fig({ sh: 44, w: 112, b: 0 }, 1);
  return `<g ${attrs}><path d="${f.T}" stroke-width="8" stroke-linejoin="round"/>`
    + f.A.map(d => `<path class="l" d="${d}" stroke-width="21"/>`).join('')
    + f.G.map(d => `<path class="l" d="${d}" stroke-width="28"/>`).join('')
    + `<ellipse cx="100" cy="50" rx="17" ry="21"/><rect x="91" y="64" width="18" height="22"/></g>`;
}
$('#sil').innerHTML =
  `<defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="0" y1="395" x2="0" y2="28">`
  + `<stop offset="0" stop-color="#E61623"/><stop offset=".5" stop-color="#D9A441"/><stop offset="1" stop-color="#fff"/></linearGradient>`
  + `<clipPath id="c"><rect id="cr" width="200" height="440" style="transform:translateY(400px)"/></clipPath>`
  + `<filter id="o" x="-10%" y="-10%" width="120%" height="120%"><feMorphology in="SourceAlpha" operator="dilate" radius="1.6" result="d"/>`
  + `<feFlood flood-color="#E61623"/><feComposite in2="d" operator="in" result="r"/><feMerge><feMergeNode in="r"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`
  + silo('fill="#2A2D33" stroke="#2A2D33" filter="url(#o)"')
  + `<g clip-path="url(#c)">` + silo('class="e" fill="url(#g)" stroke="url(#g)"') + `</g>`;

/* ---------------- 2D avatar fallback ---------------- */
function draw2D() {
  const f = fig({ sh: S.sh / 1.2, w: S.w / .36, b: (S.b - 72) / 1.8 }, 1);
  const k = f.k, sk = S.sk, X = [-1, 1];
  const P = (d, c, w) => `<path class="l" d="${d}" stroke="${c}" stroke-width="${w}"/>`;
  const F = (d, c) => `<path d="${d}" fill="${c}" stroke="${c}" stroke-width="8" stroke-linejoin="round"/>`;
  let s = `<g transform="translate(0 395) scale(1 ${S.ht / 175}) translate(0 -395)">` + f.G.map(d => P(d, sk, 26 * k)).join('');
  s += X.map(d => `<ellipse cx="${100 + d * (f.hw * .6 + 2)}" cy="385" rx="15" ry="8" fill="#F4F4F4"/>`).join('') + F(f.T, sk);
  s += F(f.T, '#E61623');
  s += f.A.map(d => P(d, sk, 18 * k)).join('');
  s += X.map(d => `<circle cx="${100 + d * (f.s + 11)}" cy="206" r="${9 * k}" fill="${sk}"/>`).join('')
    + `<rect x="93" y="62" width="14" height="22" fill="${sk}"/><ellipse cx="100" cy="46" rx="16" ry="19" fill="${sk}"/>`
    + `<path d="M84 46Q82 24 100 26Q118 24 116 46Q108 36 100 36Q92 36 84 46Z" fill="#15161A"/></g>`;
  $('#ag').innerHTML = s;
  $('#lp').setAttribute('class', S.lp);
}

/* ---------------- three.js scenes ---------------- */
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const loader = new GLTFLoader();
let bufPromise = null;
const getBuf = () => (bufPromise || (bufPromise = fetch('kilo-model.glb').then(r => {
  if (!r.ok) throw new Error('model ' + r.status);
  return r.arrayBuffer();
})));
const parseGLB = buf => new Promise((res, rej) => loader.parse(buf.slice(0), '', res, rej));

const boneOf = (root, suffix) => {
  let hit = null;
  root.traverse(o => { if (o.isBone && o.name.endsWith(suffix)) hit = o; });
  return hit;
};
const worldPos = (root, suffix) => boneOf(root, suffix).getWorldPosition(new THREE.Vector3());

/* T-pose -> relaxed arms, and face the camera. Same pose fix the artifact used. */
function fitPose(root) {
  root.updateMatrixWorld(true);
  const lat = worldPos(root, 'LeftArm').sub(worldPos(root, 'RightArm')).setY(0).normalize();
  [['LeftArm', 'LeftForeArm', 1], ['RightArm', 'RightForeArm', -1]].forEach(([a, c, sign]) => {
    root.updateMatrixWorld(true);
    const bone = boneOf(root, a);
    if (!bone) return;
    const dir = worldPos(root, c).sub(worldPos(root, a)).normalize();
    const target = lat.clone().multiplyScalar(sign * 0.28).add(new THREE.Vector3(0, -1, 0)).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(dir, target);
    const bw = bone.getWorldQuaternion(new THREE.Quaternion());
    const pw = bone.parent.getWorldQuaternion(new THREE.Quaternion());
    bone.quaternion.copy(pw.invert().multiply(q.multiply(bw)));
    root.updateMatrixWorld(true);
  });
  const fwd = worldPos(root, 'LeftToeBase').sub(worldPos(root, 'LeftFoot')).setY(0);
  root.rotation.y = -Math.atan2(fwd.x, fwd.z);
  root.updateMatrixWorld(true);
}

/* scale the rig so it is `targetH` units tall with the feet on y = 0 */
function normalize(root, targetH) {
  const box = new THREE.Box3().setFromObject(root);
  const h = box.max.y - box.min.y || 1;
  const k = targetH / h;
  const c = box.getCenter(new THREE.Vector3());
  root.scale.multiplyScalar(k);
  root.position.set(-c.x * k, -box.min.y * k, -c.z * k);
  root.updateMatrixWorld(true);
  return { scale: k, height: h };
}

const AV = { ready: false, visible: true, spin: 0.5, drag: false, lastX: 0, spinHold: 0 };
let avatarGroup, morphGroup, armBones = [], belly = { value: 0 }, mixer = null, clips = [];

const canvas3d = $('#av3');
const renderer = new THREE.WebGLRenderer({ canvas: canvas3d, antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 60);
camera.position.set(0, 1.02, 5.2);
camera.lookAt(0, 0.95, 0);

scene.add(new THREE.HemisphereLight(0xffffff, 0x22242b, 1.4));
const key = new THREE.DirectionalLight(0xffffff, 3.2);
key.position.set(2.2, 4, 3.5);
key.castShadow = true;
key.shadow.mapSize.set(1024, 1024);
key.shadow.camera.near = 0.5; key.shadow.camera.far = 12;
key.shadow.camera.left = -2; key.shadow.camera.right = 2;
key.shadow.camera.top = 3; key.shadow.camera.bottom = -1;
scene.add(key);
const rimR = new THREE.PointLight(0xE61623, 12, 12); rimR.position.set(-2.6, 1.8, -2.2); scene.add(rimR);
const rimB = new THREE.PointLight(0xa8bbff, 5, 12); rimB.position.set(2.8, 2.2, -2.4); scene.add(rimB);

const floor = new THREE.Mesh(new THREE.CircleGeometry(1.6, 64), new THREE.MeshStandardMaterial({ color: 0x15161a, roughness: 0.35 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
const ring = new THREE.Mesh(new THREE.RingGeometry(1.16, 1.22, 64), new THREE.MeshBasicMaterial({ color: 0xE61623 }));
ring.rotation.x = -Math.PI / 2; ring.position.y = 0.004; scene.add(ring);

function sizeRenderer() {
  const w = canvas3d.clientWidth, h = canvas3d.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  fitStage();
}
/* keep the floor disc inside the frame on narrow screens */
function fitStage() {
  const d = camera.position.z;
  const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * d;
  const halfW = halfH * camera.aspect;
  const r = Math.min(1.6, halfW * 0.94);
  floor.scale.setScalar(r / 1.6);
  ring.scale.setScalar(r / 1.6);
}
new ResizeObserver(sizeRenderer).observe(canvas3d);
new IntersectionObserver(e => { AV.visible = e[0].isIntersecting; }).observe(canvas3d);

/* drag + keyboard rotation */
canvas3d.addEventListener('pointerdown', e => {
  AV.drag = true; AV.lastX = e.clientX; canvas3d.setPointerCapture(e.pointerId);
});
canvas3d.addEventListener('pointermove', e => {
  if (!AV.drag) return;
  AV.spin += (e.clientX - AV.lastX) * 0.012; AV.lastX = e.clientX;
});
const endDrag = () => { AV.drag = false; AV.spinHold = performance.now() + 2500; };
canvas3d.addEventListener('pointerup', endDrag);
canvas3d.addEventListener('pointercancel', endDrag);
canvas3d.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft') { AV.spin -= 0.25; e.preventDefault(); }
  if (e.key === 'ArrowRight') { AV.spin += 0.25; e.preventDefault(); }
});

function buildAvatar(gltf) {
  const root = gltf.scene;
  fitPose(root);
  const info = normalize(root, 1.75);

  const armBase = {};
  ['LeftArm', 'RightArm'].forEach(n => {
    const b = boneOf(root, n);
    if (!b) return;
    const pq = b.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
    armBase[n] = { bone: b, pos: b.position.clone(), dir: new THREE.Vector3(1, 0, 0).applyQuaternion(pq) };
  });
  armBones = Object.values(armBase);

  root.traverse(o => {
    if (!o.isMesh) return;
    o.frustumCulled = false;
    o.castShadow = true;
    o.receiveShadow = false;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    mats.forEach(mat => {
      mat.onBeforeCompile = shader => {
        shader.uniforms.uBelly = belly;
        shader.uniforms.uBellyY = { value: belly.y };
        shader.uniforms.uBellyW = { value: belly.w };
        shader.uniforms.uBellyR = { value: belly.r };
        shader.vertexShader = 'uniform float uBelly;\nuniform float uBellyY;\nuniform float uBellyW;\nuniform float uBellyR;\n' + shader.vertexShader
          .replace('#include <begin_vertex>', `#include <begin_vertex>
            float by = (position.y - uBellyY) / uBellyW;
            float band = exp(-by * by);
            transformed.xz *= (1.0 + uBelly * band);`);
      };
      mat.needsUpdate = true;
    });
    // waist band position from the geometry itself
    o.geometry.computeBoundingBox();
    const bb = o.geometry.boundingBox;
    const h = bb.max.y - bb.min.y;
    belly.y = bb.min.y + 0.52 * h;
    belly.w = 0.13 * h;
    belly.r = 0.12 * h;
    belly.size = h;
  });

  morphGroup = new THREE.Group();
  morphGroup.add(root);
  avatarGroup = new THREE.Group();
  avatarGroup.add(morphGroup);
  scene.add(avatarGroup);

  clips = gltf.animations || [];
  if (clips.length) {
    mixer = new THREE.AnimationMixer(root);
    playClip('breathe');
  }

  AV.ready = true;
  sizeRenderer();
  morph();
  $('#ldr').hidden = true;
  $('#av').style.display = 'none';
  $('#ht').hidden = false;
  startLoop();
}

/* real animation clips, when the model has them */
const CLIP_WORDS = {
  breathe: ['breath', 'idle', 'breathe'],
  train: ['train', 'squat', 'pushup', 'push_up', 'exercise', 'workout', 'plank'],
  walk: ['walk'],
};
function playClip(name) {
  if (!mixer || !clips.length) return false;
  const words = CLIP_WORDS[name] || [];
  const clip = clips.find(c => words.some(w => c.name.toLowerCase().includes(w)));
  if (!clip) return false;
  mixer.stopAllAction();
  mixer.clipAction(clip).reset().fadeIn(0.25).play();
  return true;
}

function morph() {
  if (!morphGroup) return;
  const k = S.w / DEF.w;
  const hk = S.ht / DEF.ht;
  morphGroup.scale.set(k, hk, k);
  const unit = (belly.size || 0.98);
  armBones.forEach(a => {
    a.bone.position.copy(a.pos).addScaledVector(a.dir, (S.sh - DEF.sh) * 0.003 * unit / 0.98);
  });
  belly.value = (S.b - DEF.b) * 0.0125 * unit / 0.98;
}

let lastT = 0;
function renderAvatar(now) {
  if (!AV.ready) return;
  const t = now / 1000;
  const dt = Math.min(0.05, lastT ? t - lastT : 0.016);
  lastT = t;
  if (mixer) mixer.update(dt);

  let sy = 1, py = 0, rz = 0;
  if (!mixer) {
    if (S.lp === 'breathe') sy = 1 + 0.006 * Math.sin(t * 1.8);
    else if (S.lp === 'train') sy = 1 - 0.07 * (1 + Math.sin(t * 5)) / 2;
    else if (S.lp === 'walk') { rz = 0.025 * Math.sin(t * 4); py = 0.02 * Math.abs(Math.sin(t * 4)); }
  }
  avatarGroup.scale.set(1 + (1 - sy) * 0.6, sy, 1 + (1 - sy) * 0.6);
  avatarGroup.position.y = py;
  avatarGroup.rotation.z = rz;

  if (!AV.drag && !REDUCED && now > AV.spinHold) AV.spin += 0.0022;
  avatarGroup.rotation.y = AV.spin;

  renderer.render(scene, camera);
}

/* ---------------- status silhouette in 3D ---------------- */
const st = { ready: false, visible: true, renderer: null, scene: null, camera: null, group: null, plane: null, mats: [], lvl: 0 };
function buildStatus(gltfDark, gltfFill) {
  const cv = $('#st3');
  st.renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  st.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  st.renderer.toneMapping = THREE.ACESFilmicToneMapping;
  st.renderer.localClippingEnabled = true;
  st.renderer.setSize(124, 226, false);

  st.plane = new THREE.Plane(new THREE.Vector3(0, -1, 0), -1);
  st.scene = new THREE.Scene();
  st.camera = new THREE.PerspectiveCamera(26, 124 / 226, 0.1, 50);
  st.camera.position.set(0, 1.02, 4.35);
  st.camera.lookAt(0, 0.95, 0);
  st.scene.add(new THREE.HemisphereLight(0xffffff, 0x22242b, 1.6));
  const dl = new THREE.DirectionalLight(0xffffff, 2.6); dl.position.set(2, 4, 4); st.scene.add(dl);
  const pl = new THREE.PointLight(0xE61623, 8, 12); pl.position.set(-2, 1.5, -2); st.scene.add(pl);

  const prep = (gltf, color, clip, scaleK) => {
    const root = gltf.scene;
    fitPose(root);
    normalize(root, 1.85 * scaleK);
    root.traverse(o => {
      if (!o.isMesh) return;
      o.frustumCulled = false;
      const mat = (o.material = o.material.clone());
      mat.map = null; mat.color.set(color); mat.roughness = 0.45; mat.metalness = 0.3;
      if (clip) { mat.clippingPlanes = [st.plane]; st.mats.push(mat); }
      mat.needsUpdate = true;
    });
    return root;
  };
  const dark = prep(gltfDark, 0x2A2D33, false, 1);
  const fill = prep(gltfFill, 0xE61623, true, 1.006);

  st.group = new THREE.Group();
  st.group.add(dark, fill);
  st.scene.add(st.group);
  st.ready = true;
  cv.hidden = false;
  $('#sil').style.display = 'none';
  new IntersectionObserver(e => { st.visible = e[0].isIntersecting; }).observe(cv);
  levelPaint(st.lvl);
  startLoop();
}

const C_RED = new THREE.Color(0xE61623), C_GOLD = new THREE.Color(0xD9A441), C_WHITE = new THREE.Color(0xffffff);
function levelPaint(p) {
  st.lvl = p;
  if (!st.ready) return;
  const c = p < 50 ? C_RED.clone().lerp(C_GOLD, p / 50) : C_GOLD.clone().lerp(C_WHITE, (p - 50) / 50);
  st.mats.forEach(m => {
    m.color.copy(c);
    m.emissive.copy(p >= 100 ? C_GOLD : c).multiplyScalar(p >= 100 ? 0.45 : 0.25);
  });
  st.plane.constant = p >= 100 ? 9 : p <= 0 ? -1 : 1.85 * p / 100;
  $('#st3').classList.toggle('full', p >= 100);
}
function renderStatus(now) {
  if (!st.ready) return;
  st.group.rotation.y = REDUCED ? 0 : Math.sin(now / 1400) * 0.45;
  st.renderer.render(st.scene, st.camera);
}

/* ---------------- one loop for both scenes ---------------- */
let looping = false;
function startLoop() {
  if (looping) return;
  looping = true;
  requestAnimationFrame(function frame(now) {
    if (AV.ready && AV.visible) renderAvatar(now);
    if (st.ready && st.visible) renderStatus(now);
    requestAnimationFrame(frame);
  });
}

/* ---------------- load ---------------- */
(async function init() {
  let buf;
  try { buf = await getBuf(); } catch (e) { console.warn('[kilo] model fetch failed', e); }
  if (buf) {
    try {
      // three separate parses: each scene instance is used once
      const [a, b, c] = await Promise.all([parseGLB(buf), parseGLB(buf), parseGLB(buf)]);
      buildAvatar(a);
      buildStatus(b, c);
      return;
    } catch (e) { console.warn('[kilo] model parse failed', e); }
  }
  // no WebGL / no model: fall back to the 2D avatar
  $('#ldr').hidden = true;
  $('#av3').hidden = true;
  $('#av').style.display = '';
  draw2D();
})();

/* ---------------- sliders ---------------- */
const sliderEls = {};
$$('[data-k]').forEach(el => {
  const key = el.dataset.k;
  sliderEls[key] = el;
  const out = el.previousElementSibling;
  const show = () => { out.textContent = Math.round(+el.value) + ' سم'; };
  el.min = LIMITS[key][0]; el.max = LIMITS[key][1];
  el.addEventListener('input', () => {
    S[key] = +el.value; show();
    if (AV.ready) morph(); else draw2D();
  });
  show();
});

$$('[data-lp]').forEach(el => {
  el.addEventListener('click', () => {
    S.lp = el.dataset.lp;
    setPressed('[data-lp]', el);
    if (!playClip(S.lp)) { if (mixer) mixer.stopAllAction(); }
  });
});

$('#wk').addEventListener('click', () => {
  if (S.wk >= 12) { $('#sy').textContent = 'ختمت 12 أسبوع. الأفاتار مش بيرجع لورا.'; return; }
  S.wk++;
  S.b = Math.max(LIMITS.b[0], S.b - 0.83);
  S.sh = Math.min(55.9, S.sh + 0.96);
  sliderEls.b.value = S.b; sliderEls.sh.value = S.sh;
  sliderEls.b.previousElementSibling.textContent = Math.round(S.b) + ' سم';
  sliderEls.sh.previousElementSibling.textContent = Math.round(S.sh) + ' سم';
  if (AV.ready) morph(); else draw2D();
  $('#sy').textContent = 'الأسبوع ' + S.wk + ': ' + WEEK_MSG[S.wk % 4];
});

/* ---------------- training block ---------------- */
$('#lv').innerHTML = Array.from({ length: 12 }, (_, i) => `<i class="${i < 2 ? 'on' : ''}" style="height:${28 + i * 7}px"></i>`).join('');
$$('[data-b]').forEach(el => el.addEventListener('click', () => {
  setPressed('[data-b]', el);
  $('#bp').textContent = BRANCH[el.dataset.b] + BRANCH_TAIL;
}));
$('#bp').textContent = BRANCH[0] + BRANCH_TAIL;

let holdT = 0, holdIv = 0;
const ringEl = $('#rf'), numEl = $('#rt'), holdBtn = $('#hb'), holdMsg = $('#hm');
const paintRing = () => {
  ringEl.style.strokeDashoffset = 339.3 * (1 - holdT / 20);
  numEl.textContent = Math.max(0, Math.ceil(20 - holdT));
};
$$('[data-h]').forEach(el => el.addEventListener('click', () => setPressed('[data-h]', el)));
holdBtn.addEventListener('click', () => {
  if (holdIv) { clearInterval(holdIv); holdIv = 0; holdT = 0; paintRing(); holdBtn.textContent = 'ابدأ الثبات'; return; }
  holdT = 0; holdBtn.textContent = 'وقّف';
  holdMsg.textContent = 'اثبت. نفس طبيعي، وجسمك مشدود.';
  holdIv = setInterval(() => {
    holdT += 0.1; paintRing();
    if (holdT >= 20) {
      clearInterval(holdIv); holdIv = 0; holdT = 0;
      holdBtn.textContent = 'ابدأ الثبات';
      holdMsg.textContent = 'خلصت 20 ثانية. بند التمرين اتعلّم في لوحة الحالة.';
      inputs[2].checked = true; paintStatus();
    }
  }, 100);
});

window.__kilo = { THREE, scene, camera, renderer, AV, st, get avatar(){return avatarGroup;}, get morph(){return morphGroup;} };

/* ---------------- boot ---------------- */
paintStatus();
paintRing();
