(function(){
const { THREE, RoomEnvironment, mergeGeometries } = G3;
const { T, N, L, dirAt, COL } = ART;
const HF = 50, RN = 20, CS = 1.08;
const PADS = [[108, -20], [232, 18], [345, -18]];
let s0 = 5;
const rnd = () => {
  s0 = s0 * 16807 % 2147483647;
  return s0 / 2147483647;
};
const distT = (x, y) => {
  let m = 1e9;
  for (const p of T) m = Math.min(m, Math.hypot(p[0] - x, p[1] - y));
  return m;
};
const lam = (c) => new THREE.MeshLambertMaterial({ color: c });
const phy = (color, roughness, metalness, o) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness, metalness: metalness || 0 }, o || {}));
const add = (p, g, m, x, y, z) => {
  const e = new THREE.Mesh(g, m);
  e.position.set(x || 0, y || 0, z || 0);
  e.castShadow = e.receiveShadow = true;
  p.add(e);
  return e;
};
const FC = ["#ff3f86", "#ffffff", "#ffd21a", "#ff7a1a", "#a94dff"];
function bake(group) {
  group.updateMatrixWorld(true);
  const by = /* @__PURE__ */ new Map(), inv = group.matrixWorld.clone().invert();
  group.traverse((e) => {
    if (!e.isMesh) return;
    const g = e.geometry.index ? e.geometry.toNonIndexed() : e.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal") g.deleteAttribute(k);
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, e.matrixWorld));
    if (!by.has(e.material)) by.set(e.material, []);
    by.get(e.material).push(g);
  });
  const out = new THREE.Group();
  by.forEach((l, m) => {
    const e = new THREE.Mesh(mergeGeometries(l), m);
    e.castShadow = e.receiveShadow = true;
    out.add(e);
  });
  return out;
}
function ground() {
  const X0 = -500, Y0 = -400, TW = 2280, TH = 1500, q = 1.7, cv = document.createElement("canvas");
  cv.width = TW * q;
  cv.height = TH * q;
  const c = cv.getContext("2d");
  c.scale(q, q);
  c.translate(-X0, -Y0);
  c.fillStyle = "#4fb526";
  c.fillRect(X0, Y0, TW, TH);
  c.fillStyle = "#62c833";
  for (let i = 0; i < 30; i += 2) c.fillRect(X0 + i * 76, Y0, 76, TH);
  for (let i = 0; i < 18e3; i++) {
    c.fillStyle = rnd() < 0.5 ? "rgba(20,90,10,.22)" : "rgba(210,255,120,.22)";
    c.fillRect(X0 + rnd() * TW, Y0 + rnd() * TH, 1.3, 3);
  }
  const ln = (w, col, d) => {
    c.beginPath();
    T.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]));
    c.closePath();
    c.lineJoin = "round";
    c.lineWidth = w;
    c.strokeStyle = col;
    c.setLineDash(d || []);
    c.stroke();
  };
  const n = Math.round(L / 40);
  ln(2 * (HF + RN), "#86d648");
  ln(2 * HF + 14, "#fff");
  ln(2 * HF + 14, "#e8261c", [L / n / 2, L / n / 2]);
  ln(2 * HF, "#fff");
  ln(2 * HF - 5, "#3d4048");
  ln(60, "rgba(12,12,18,.13)");
  ln(34, "rgba(12,12,18,.15)");
  ln(2.5, "rgba(255,255,255,.35)", [18, 22]);
  c.setLineDash([]);
  for (let i = 0; i < 12e3; i++) {
    const p = T[Math.floor(rnd() * N)], r = (rnd() * 2 - 1) * (HF - 5), a = rnd() * 7;
    c.fillStyle = rnd() < 0.5 ? "rgba(255,255,255,.08)" : "rgba(0,0,0,.16)";
    c.fillRect(p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r, 1.5, 1.5);
  }
  const at = (i, f) => {
    c.save();
    c.translate(T[i][0], T[i][1]);
    c.rotate(dirAt(i));
    f();
    c.restore();
  };
  at(0, () => {
    for (let r = 0; r < 3; r++) for (let k = 0; k < 14; k++) {
      c.fillStyle = (r + k) % 2 ? "#fff" : "#111";
      c.fillRect(r * 7 - 10, -49 + k * 7, 7, 7);
    }
  });
  for (let s = 0; s < 3; s++) {
    const o = (s % 2 ? 1 : -1) * 22;
    at(N - 9 - s * 7, () => {
      c.strokeStyle = "#fff";
      c.lineWidth = 2.4;
      c.beginPath();
      c.moveTo(20, o - 19);
      c.lineTo(34, o - 19);
      c.lineTo(34, o + 19);
      c.lineTo(20, o + 19);
      c.stroke();
    });
  }
  for (const p of PADS) at(p[0], () => {
    c.fillStyle = "rgba(0,60,80,.55)";
    c.beginPath();
    c.rect(-32, p[1] - 22, 66, 44);
    c.fill();
  });
  const tx = new THREE.CanvasTexture(cv);
  tx.colorSpace = THREE.SRGBColorSpace;
  tx.anisotropy = 8;
  const e = new THREE.Mesh(new THREE.PlaneGeometry(TW, TH), new THREE.MeshLambertMaterial({ map: tx }));
  e.rotation.x = -Math.PI / 2;
  e.position.set(X0 + TW / 2, 0, Y0 + TH / 2);
  e.receiveShadow = true;
  return e;
}
function barriers() {
  const lists = [[], []], d = new THREE.Object3D();
  for (const s of [-1, 1]) for (let i = 0; i < N; i++) {
    const f = (j) => {
      j = (j + N) % N;
      const a = dirAt(j);
      return [T[j][0] - Math.sin(a) * s * (HF + RN), T[j][1] + Math.cos(a) * s * (HF + RN)];
    }, A = f(i), B = f(i + 1);
    if (distT(A[0], A[1]) < HF + RN - 2 || distT(B[0], B[1]) < HF + RN - 2) continue;
    d.position.set((A[0] + B[0]) / 2, 4.5, (A[1] + B[1]) / 2);
    d.rotation.y = -Math.atan2(B[1] - A[1], B[0] - A[0]);
    d.scale.set(Math.hypot(B[0] - A[0], B[1] - A[1]) + 0.8, 9, 3.6);
    d.updateMatrix();
    lists[Math.floor(i / 4) % 2].push(d.matrix.clone());
  }
  return lists;
}
const inst = (geo, mat, list) => {
  const e = new THREE.InstancedMesh(geo, mat, list.length);
  list.forEach((m, i) => e.setMatrixAt(i, m));
  e.castShadow = e.receiveShadow = true;
  e.frustumCulled = false;
  return e;
};
const DEC = [[275, 530, 62], [1005, 530, 62], [600, 330, 95]];
function treeList() {
  const tr = [];
  for (let t = 0; t < 9e3 && tr.length < 125; t++) {
    const x = -420 + rnd() * 2120, z = -330 + rnd() * 1240, r = 12 + rnd() * 13;
    if (distT(x, z) < HF + RN + r * 1.2 || z > 560 && x > -60 && x < 1340 && r > 15 || DEC.some((d) => Math.hypot(d[0] - x, d[1] - z) < d[2] + r) || tr.some((k) => Math.hypot(k[0] - x, k[1] - z) < (k[2] + r) * 1.05) || x > 930 && x < 1330 && z > -90 && z < 215 || x > 410 && x < 870 && z < -30 && z > -190 || z > 690 && x > 430 && x < 850) continue;
    tr.push([x, z, r, Math.floor(rnd() * 4)]);
  }
  return tr;
}
const BL = [[0, 1.75, 0, 0.95], [-0.5, 1.4, 0.25, 0.68], [0.52, 1.45, 0.2, 0.66], [0.05, 1.35, -0.5, 0.66], [0, 2.35, 0, 0.62]];
const mat4 = (x, y, z, sx, sy, sz) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(sx, sy, sz));
const blobs = (l) => {
  const o = [];
  l.forEach((t) => BL.forEach((b) => o.push(mat4(t[0] + b[0] * t[2], b[1] * t[2], t[1] + b[2] * t[2], b[3] * t[2], b[3] * t[2], b[3] * t[2]))));
  return o;
};
function gantry() {
  const g = new THREE.Group(), w = lam("#ffffff"), k = lam("#15171c"), p = lam("#20242c");
  for (const s of [-1, 1]) add(g, new THREE.BoxGeometry(9, 50, 9), p, 0, 25, s * 74);
  for (let i = 0; i < 14; i++) for (let j = 0; j < 2; j++) add(g, new THREE.BoxGeometry(10, 12, 11.2), (i + j) % 2 ? w : k, j * 10 - 5, 54, i * 11.2 - 73);
  const b = bake(g);
  b.position.set(640, 0, 556);
  return b;
}
function buildCar(slot) {
  const g = new THREE.Group(), P = new THREE.MeshPhysicalMaterial({ color: COL[slot][0], roughness: 0.24, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.08 }), K = phy("#1a1b1f", 0.55, 0.2), W = phy("#ffffff", 0.3), X = phy("#cfd5dd", 0.25, 0.9), V = phy("#123a7a", 0.05, 0.5);
  const sh = new THREE.Shape();
  sh.moveTo(30, -2.4);
  sh.quadraticCurveTo(33, 0, 30, 2.4);
  sh.lineTo(12, 4.6);
  sh.quadraticCurveTo(7, 10, 0, 10.4);
  sh.lineTo(-13, 9);
  sh.quadraticCurveTo(-20, 6, -26, 3.6);
  sh.lineTo(-26, -3.6);
  sh.quadraticCurveTo(-20, -6, -13, -9);
  sh.lineTo(0, -10.4);
  sh.quadraticCurveTo(7, -10, 12, -4.6);
  sh.closePath();
  add(g, new THREE.ExtrudeGeometry(sh, { depth: 4, bevelEnabled: true, bevelSize: 1.3, bevelThickness: 1.6, bevelSegments: 3, curveSegments: 8 }), P, 0, 8.2, 0).rotation.x = Math.PI / 2;
  add(g, new THREE.CapsuleGeometry(3.1, 17, 5, 12), P, -13, 11.5, 0).rotation.z = Math.PI / 2 - 0.1;
  add(g, new THREE.SphereGeometry(6, 16, 10), K, 2, 8.6, 0).scale.set(1.35, 0.45, 0.85);
  add(g, new THREE.SphereGeometry(4.6, 20, 14), W, -1, 13, 0);
  add(g, new THREE.SphereGeometry(4.75, 16, 8, Math.PI - 0.9, 1.8, 1.1, 0.65), V, -1, 13, 0);
  add(g, new THREE.BoxGeometry(20, 0.5, 3), W, 20, 10, 0);
  for (const s of [-1, 1]) {
    add(g, new THREE.CylinderGeometry(6.6, 6.6, 8.4, 20), K, -18, 6.6, s * 13.4).rotation.x = Math.PI / 2;
    add(g, new THREE.CylinderGeometry(3.6, 3.6, 8.8, 14), X, -18, 6.6, s * 13.4).rotation.x = Math.PI / 2;
    add(g, new THREE.BoxGeometry(8, 8, 1), W, -28, 15, s * 14);
  }
  add(g, new THREE.BoxGeometry(6, 1.4, 31), P, 28, 3.4, 0);
  add(g, new THREE.BoxGeometry(7, 1.6, 28), P, -28, 18.5, 0);
  add(g, new THREE.BoxGeometry(2, 10, 2), K, -27, 12.5, 0);
  const fw = new THREE.Group();
  add(fw, new THREE.CylinderGeometry(5.4, 5.4, 6.4, 20), K).rotation.x = Math.PI / 2;
  add(fw, new THREE.CylinderGeometry(3, 3, 6.8, 14), X).rotation.x = Math.PI / 2;
  const body = bake(g), F = bake(fw), root = new THREE.Group(), lean = new THREE.Group();
  root.add(lean);
  lean.add(body);
  root.front = [];
  for (const s of [-1, 1]) {
    const f = F.clone();
    f.position.set(17, 5.4, s * 13);
    root.add(f);
    root.front.push(f);
  }
  root.lean = lean;
  root.scale.setScalar(CS);
  return root;
}
function shadowTex() {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 80;
  const g = c.getContext("2d");
  g.fillStyle = "rgba(0,10,20,.09)";
  for (let i = 0; i < 9; i++) {
    const o = i * 1.6;
    g.fillRect(14 + o, 22 + o, 92 - 2 * o, 36 - 2 * o);
    g.fillRect(18 + o, 12 + o, 28 - o, 56 - 2 * o);
    g.fillRect(82 + o, 14 + o, 24 - o, 52 - 2 * o);
  }
  return new THREE.CanvasTexture(c);
}
class Parts {
  constructor(n, scene) {
    this.n = n;
    this.i = 0;
    this.max = n;
    this.p = new Float32Array(n * 3);
    this.c = new Float32Array(n * 4);
    this.s = new Float32Array(n * 2);
    this.d = [];
    for (let i = 0; i < n; i++) this.d.push({ t: 1, l: 1 });
    const g = this.g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(this.p, 3));
    g.setAttribute("col", new THREE.BufferAttribute(this.c, 4));
    g.setAttribute("sz", new THREE.BufferAttribute(this.s, 2));
    this.m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      premultipliedAlpha: true,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { k: { value: 1 } },
      vertexShader: "attribute vec4 col;attribute vec2 sz;varying vec4 v;varying float q;uniform float k;void main(){v=col;q=sz.y;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=sz.x*k/-m.z;}",
      fragmentShader: "varying vec4 v;varying float q;void main(){vec2 p=gl_PointCoord*2.-1.;float a=v.a;if(q<1.5){a*=smoothstep(1.,.15,length(p));}else if(abs(p.x)+abs(p.y)*.55>.95)discard;gl_FragColor=vec4(v.rgb*a,q<.5?a:q<1.5?a*.25:a);}"
    });
    const o = new THREE.Points(g, this.m);
    o.frustumCulled = false;
    o.renderOrder = 5;
    scene.add(o);
  }
  // tipo: 0 fumo, 1 luce, 2 quadratino
  add(x, y, z, vx, vy, vz, life, size, grow, kind, r, g, b, a, grav) {
    const i = this.i = (this.i + 1) % this.max;
    this.d[i] = { x, y, z, vx, vy, vz, t: 0, l: life, size, grow, kind, r, g, b, a, grav: grav || 0 };
  }
  step(dt) {
    for (let i = 0; i < this.n; i++) {
      const d = this.d[i];
      if (d.t >= d.l) {
        if (this.s[i * 2]) this.s[i * 2] = 0;
        continue;
      }
      d.t += dt;
      d.vy -= d.grav * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.z += d.vz * dt;
      if (d.y < 0.5) {
        d.y = 0.5;
        d.vx *= 0.8;
        d.vz *= 0.8;
      }
      const f = Math.max(0, 1 - d.t / d.l), j = i * 3, k = i * 4;
      this.p[j] = d.x;
      this.p[j + 1] = d.y;
      this.p[j + 2] = d.z;
      this.c[k] = d.r;
      this.c[k + 1] = d.g;
      this.c[k + 2] = d.b;
      this.c[k + 3] = d.a * (d.kind === 2 ? Math.min(1, f * 4) : f);
      this.s[i * 2] = d.t >= d.l ? 0 : d.size + d.grow * d.t;
      this.s[i * 2 + 1] = d.kind;
    }
    for (const a of ["position", "col", "sz"]) this.g.attributes[a].needsUpdate = true;
  }
  clear() {
    this.d.forEach((d) => {
      d.t = d.l;
    });
  }
}
const SC = { HF, RN, PADS, ok: false };
SC.init = function(cv, bgc) {
  const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: "high-performance" });
  R.toneMapping = THREE.NeutralToneMapping;
  R.toneMappingExposure = 0.8;
  R.setSize(1920, 1080, false);
  const env = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), 0.04).texture;
  const cam = new THREE.PerspectiveCamera(27.4, 16 / 9, 100, 4e3);
  cam.position.set(640, 1290, 1240);
  cam.lookAt(640, 0, 349);
  cam.updateMatrixWorld();
  const lights = (s) => {
    s.add(new THREE.HemisphereLight("#dff1ff", "#5aa030", 1.25));
    const d = new THREE.DirectionalLight("#fff0cf", 3.1);
    d.position.set(150, 900, -250);
    d.target.position.set(640, 0, 360);
    s.add(d, d.target);
    return d;
  };
  const S = new THREE.Scene(), sun = lights(S);
  S.background = new THREE.Color("#55b82b");
  S.environment = env;
  S.environmentIntensity = 0.42;
  const sm = Math.min(4096, R.capabilities.maxTextureSize);
  R.shadowMap.enabled = true;
  R.shadowMap.type = THREE.PCFSoftShadowMap;
  sun.castShadow = true;
  sun.shadow.mapSize.set(sm, sm);
  Object.assign(sun.shadow.camera, { left: -950, right: 950, top: 800, bottom: -800, near: 10, far: 2500 });
  sun.shadow.bias = -6e-4;
  sun.shadow.normalBias = 0.6;
  S.add(ground());
  const bl = barriers(), box = new THREE.BoxGeometry(1, 1, 1);
  S.add(inst(box, lam("#ffffff"), bl[0]), inst(box, lam("#e8261c"), bl[1]));
  S.add(gantry());
  const trees = treeList(), ico = new THREE.IcosahedronGeometry(1, 2);
  ["#2f9e2a", "#3fb53a", "#1f8a4c", "#8cc227"].forEach((c, k) => {
    const l = trees.filter((t) => t[3] === k);
    if (l.length) S.add(inst(ico, lam(c), blobs(l)));
  });
  S.add(inst(new THREE.CylinderGeometry(0.14, 0.2, 1.1, 8), lam("#7a4a22"), trees.map((t) => mat4(t[0], t[2] * 0.5, t[1], t[2], t[2], t[2]))));
  const fl = FC.map(() => []);
  for (let g = 0; g < 160; g++) {
    const x = -300 + rnd() * 1900, z = -200 + rnd() * 1050;
    for (let k = 0; k < 7; k++) {
      const X = x + (rnd() - 0.5) * 34, Z = z + (rnd() - 0.5) * 28;
      if (distT(X, Z) > HF + RN + 6) fl[g % 5].push(mat4(X, 2.6, Z, 2.7, 1.7, 2.7));
    }
  }
  fl.forEach((l, i) => l.length && S.add(inst(new THREE.SphereGeometry(1, 8, 6), lam(FC[i]), l)));
  for (const d of DEC.slice(0, 2)) {
    const g = new THREE.Group(), al = phy("#dfe4ea", 0.3, 0.7), rd = phy("#e8261c", 0.3), ye = lam("#ffd21a"), tr = lam("#17181b");
    g.position.set(d[0], 15, d[1]);
    g.rotation.x = Math.PI / 2;
    add(g, new THREE.TorusGeometry(37, 14, 20, 48), tr);
    add(g, new THREE.TorusGeometry(37, 1.6, 8, 48), ye, 0, 0, -13.6);
    add(g, new THREE.CylinderGeometry(25, 25, 16, 40), phy("#30343c", 0.5, 0.4)).rotation.x = Math.PI / 2;
    for (let k = 0; k < 5; k++) add(g, new THREE.BoxGeometry(7, 24, 7), al, Math.cos(k * 1.257) * 12, Math.sin(k * 1.257) * 12, -8).rotation.z = k * 1.257 - Math.PI / 2;
    add(g, new THREE.CylinderGeometry(5, 5, 12, 20), rd, 0, 0, -10).rotation.x = Math.PI / 2;
    S.add(g);
  }
  {
    const g = new THREE.Group(), red = new THREE.MeshPhysicalMaterial({ color: "#e3150f", roughness: 0.2, clearcoat: 1 });
    g.position.set(605, 44, 335);
    g.rotation.y = -1;
    add(g, new THREE.SphereGeometry(56, 48, 32), red).scale.set(1.12, 1, 1);
    add(g, new THREE.SphereGeometry(57, 40, 20, Math.PI - 1.12, 2.24, 0.8, 0.84), phy("#ffffff", 0.35)).scale.set(1.12, 1, 1.005);
    add(g, new THREE.SphereGeometry(58, 40, 20, Math.PI - 1, 2, 0.88, 0.68), phy("#0d2f66", 0.08, 0.6)).scale.set(1.12, 1, 1.01);
    S.add(g);
  }
  const seats = [];
  {
    const g = new THREE.Group(), m = lam("#c3ccd8");
    for (let r = 0; r < 6; r++) {
      add(g, new THREE.BoxGeometry(400, 8 + r * 9, 15), m, 0, (8 + r * 9) / 2, -r * 15);
      for (let k = 0; k < 46; k++) if (rnd() < 0.85) seats.push([640 - 194 + k * 8.5, 14 + r * 9, -72 - r * 15, Math.floor(rnd() * 5), rnd() * 6.28]);
    }
    const b = bake(g);
    b.position.set(640, 0, -72);
    S.add(b);
  }
  R.render(S, cam);
  bgc.width = 1920;
  bgc.height = 1080;
  bgc.getContext("2d").drawImage(cv, 0, 0);
  S.traverse((e) => {
    if (e.geometry) e.geometry.dispose();
    if (e.material) {
      if (e.material.map) {
        const im = e.material.map.image;
        e.material.map.dispose();
        im.width = im.height = 1;
      }
      e.material.dispose();
    }
  });
  if (sun.shadow.map) sun.shadow.map.dispose();
  R.shadowMap.enabled = false;
  R.setClearColor(0, 0);
  const D = new THREE.Scene();
  lights(D);
  D.environment = env;
  D.environmentIntensity = 0.42;
  const hid = new THREE.MeshBasicMaterial({ colorWrite: false }), occ = (e) => {
    e.renderOrder = -5;
    D.add(e);
  };
  occ(inst(box, hid, bl[0]));
  occ(inst(box, hid, bl[1]));
  const near = trees.filter((t) => distT(t[0], t[1]) < 175);
  if (near.length) occ(inst(new THREE.IcosahedronGeometry(0.97, 1), hid, blobs(near)));
  const gh = gantry();
  gh.traverse((e) => {
    if (e.isMesh) {
      e.material = hid;
      e.renderOrder = -5;
    }
  });
  D.add(gh);
  const lamps = [];
  for (let k = -2; k < 3; k++) {
    const e = add(D, new THREE.SphereGeometry(5.5, 14, 10), new THREE.MeshBasicMaterial({ color: "#331010", toneMapped: false }), 640 - 11, 57, 556 + k * 18);
    lamps.push(e);
  }
  const chev = new THREE.Shape();
  chev.moveTo(0, -17);
  chev.lineTo(9, -17);
  chev.lineTo(20, 0);
  chev.lineTo(9, 17);
  chev.lineTo(0, 17);
  chev.lineTo(11, 0);
  chev.closePath();
  const cg = new THREE.ShapeGeometry(chev);
  cg.rotateX(Math.PI / 2);
  const chs = [];
  PADS.forEach((p) => {
    const g = new THREE.Group(), a = dirAt(p[0]);
    g.position.set(T[p[0]][0] - Math.sin(a) * p[1], 0.8, T[p[0]][1] + Math.cos(a) * p[1]);
    g.rotation.y = -a;
    for (let k = 0; k < 4; k++) {
      const e = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ color: "#19e6ff", transparent: true, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
      e.position.x = k * 13 - 30;
      e.k = k;
      g.add(e);
      chs.push(e);
    }
    D.add(g);
  });
  const bm = [], hm = [];
  seats.forEach((s) => {
    bm.push(mat4(s[0], s[1], s[2], 1, 1, 1));
    hm.push(mat4(s[0], s[1] + 6, s[2], 1, 1, 1));
  });
  const cb = inst(new THREE.CylinderGeometry(2.6, 2.8, 9, 7), lam("#ffffff"), bm), ch = inst(new THREE.IcosahedronGeometry(2.4, 1), lam("#f0c096"), hm), tc = new THREE.Color();
  seats.forEach((s, i) => cb.setColorAt(i, tc.set(FC[s[3]])));
  D.add(cb, ch);
  const MK = 260, mp = new Float32Array(MK * 12), mg = new THREE.BufferGeometry(), mi = [];
  for (let i = 0; i < MK; i++) {
    const o = i * 4;
    mi.push(o, o + 1, o + 2, o + 2, o + 1, o + 3);
  }
  mg.setAttribute("position", new THREE.BufferAttribute(mp, 3));
  mg.setIndex(mi);
  let mk = 0;
  const mm = new THREE.Mesh(mg, new THREE.MeshBasicMaterial({ color: "#08080c", transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false }));
  mm.frustumCulled = false;
  mm.renderOrder = 1;
  D.add(mm);
  SC.mark = (x1, z1, x2, z2) => {
    const dx = x2 - x1, dz = z2 - z1, l = Math.hypot(dx, dz) || 1, nx = -dz / l * 2.4, nz = dx / l * 2.4, o = mk * 12;
    mp.set([x1 + nx, 0.5, z1 + nz, x1 - nx, 0.5, z1 - nz, x2 + nx, 0.5, z2 + nz, x2 - nx, 0.5, z2 - nz], o);
    mk = (mk + 1) % MK;
    mg.attributes.position.needsUpdate = true;
  };
  const st = shadowTex(), cars = [0, 1, 2].map((i) => {
    const c = buildCar(i);
    c.visible = false;
    D.add(c);
    const s = new THREE.Mesh(new THREE.PlaneGeometry(94, 58), new THREE.MeshBasicMaterial({ map: st, transparent: true, depthWrite: false }));
    s.geometry.rotateX(-Math.PI / 2);
    s.renderOrder = 2;
    s.visible = false;
    D.add(s);
    c.sh = s;
    return c;
  });
  const ps = SC.parts = new Parts(320, D);
  const O = new THREE.Scene();
  O.environment = env;
  O.environmentIntensity = 0.6;
  O.add(new THREE.HemisphereLight("#ffffff", "#4060a0", 1.3));
  const ol = new THREE.DirectionalLight("#fff0cf", 3);
  ol.position.set(-80, 200, 160);
  O.add(ol);
  const ocam = new THREE.PerspectiveCamera(30, 16 / 9, 10, 2e3), POS = [[0, 62], [-92, 42], [92, 28]];
  ocam.position.set(0, 175, 470);
  ocam.lookAt(0, 62, 0);
  ocam.updateMatrixWorld();
  POS.forEach((p, i) => {
    const g = new THREE.CylinderGeometry(42, 42, p[1], 48);
    add(O, g, phy(["#ffc21a", "#cfd6df", "#d08a4a"][i], 0.3, 0.55), p[0], p[1] / 2, 0);
    add(O, new THREE.CylinderGeometry(43.5, 43.5, 4, 48), phy("#ffffff", 0.4), p[0], p[1] - 1, 0);
  });
  const pc = [0, 1, 2].map((i) => {
    const c = buildCar(i);
    c.scale.setScalar(1.12);
    c.visible = false;
    O.add(c);
    return c;
  }), cf = new Parts(260, O);
  let W0 = 0, scale = 1;
  const v = new THREE.Vector3();
  let crowdT = 0, crowdOn = true;
  SC.size = (w) => {
    W0 = w;
    const rw = Math.round(Math.min(1920, Math.max(640, w)) * scale);
    R.setSize(rw, Math.round(rw * 9 / 16), false);
    ps.m.uniforms.k.value = cv.height / 2 / Math.tan(cam.fov * Math.PI / 360);
    cf.m.uniforms.k.value = cv.height / 2 / Math.tan(ocam.fov * Math.PI / 360);
  };
  SC.quality = (q) => {
    scale = [1, 0.75, 0.55][q];
    crowdOn = q < 1;
    ps.max = [320, 160, 80][q];
    SC.size(W0);
  };
  SC.clear = () => {
    mp.fill(0);
    mg.attributes.position.needsUpdate = true;
    ps.clear();
    cf.clear();
  };
  SC.project = (x, y, z) => {
    v.set(x, y, z).project(cam);
    return [(v.x + 1) * 50, (1 - v.y) * 50];
  };
  SC.podiumPos = (i) => {
    v.set(POS[i][0], POS[i][1] + 40, 0).project(ocam);
    return [(v.x + 1) * 50, (1 - v.y) * 50];
  };
  const q4 = new THREE.Matrix4();
  SC.render = (cs, o) => {
    if (o.podium) {
      pc.forEach((c) => {
        c.visible = false;
      });
      o.podium.forEach((s, i) => {
        const c = pc[s];
        c.visible = true;
        c.position.set(POS[i][0], POS[i][1], 0);
        c.rotation.y = o.t * 0.7 + i;
      });
      for (let i = 0; i < 2; i++) {
        const c = tc.set(["#ff3f86", "#ffd21a", "#22a7ff", "#7dff6a", "#ffffff"][Math.floor(Math.random() * 5)]);
        cf.add(Math.random() * 420 - 210, 230, Math.random() * 120 - 60, Math.random() * 40 - 20, -20, 0, 4.5, 6, 0, 2, c.r, c.g, c.b, 1, 14);
      }
      cf.step(o.dt);
      R.render(O, ocam);
      return;
    }
    cars.forEach((c, i) => {
      const k = cs[i];
      c.visible = c.sh.visible = !!k;
      if (!k) return;
      c.position.set(k.x, 0, k.y);
      c.rotation.y = -k.a - k.st * 0.1 * Math.min(1, k.v / 150);
      c.front.forEach((f) => {
        f.rotation.y = -k.st * 0.45;
      });
      c.lean.rotation.x = -k.st * 0.09 * Math.min(1, k.v / 150);
      c.lean.rotation.z = k.boost > 0 ? 0.05 : 0;
      c.lean.position.y = k.off ? Math.abs(Math.sin(o.t * 40)) * 1.2 : 0;
      c.sh.position.set(k.x + 5, 0.6, k.y + 5);
      c.sh.rotation.y = -k.a;
    });
    chs.forEach((e) => {
      e.material.opacity = 0.35 + 0.65 * Math.max(0, Math.sin(o.t * 9 - e.k * 1.1));
    });
    lamps.forEach((e, i) => {
      e.material.color.set(o.lamps === "go" ? "#1dff5c" : i < o.lamps ? "#ff2418" : "#331010");
    });
    if (crowdOn && o.t - crowdT > 0.033) {
      crowdT = o.t;
      seats.forEach((s, i) => {
        const y = Math.max(0, Math.sin(o.t * 7 + s[4])) * 4 * o.excite;
        q4.makeTranslation(s[0], s[1] + y, s[2]);
        cb.setMatrixAt(i, q4);
        q4.makeTranslation(s[0], s[1] + 6 + y, s[2]);
        ch.setMatrixAt(i, q4);
      });
      cb.instanceMatrix.needsUpdate = ch.instanceMatrix.needsUpdate = true;
    }
    ps.step(o.dt);
    R.render(D, cam);
  };
  SC.destroy = () => {
    [D, O].forEach((s) => s.traverse((e) => {
      if (e.geometry) e.geometry.dispose();
      if (e.material) e.material.dispose();
    }));
    R.dispose();
    R.forceContextLoss();
    SC.ok = false;
  };
  SC.ok = true;
};
window.SC = SC;
})();
(function() {
  "use strict";
  window.GIOCHI = window.GIOCHI || {};
  GIOCHI.corsa = function(hub) {
    const { $, show, set, clamp, now, online, send, buzz, fmt, fr } = hub, cars = hub.players;
    const { N, T, dirAt } = ART, LAPS = 3, HALF = SC.HF, RUN = SC.RN, COL = hub.COL;
    const LEV = { facile: [212, 0.6, 0.5], normale: [225, 0.35, 0.5], esperto: [240, 0, 0] }, VBR = 90, VOFF = 130;
    const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
    const mkc = (id) => {
      const c = document.createElement("canvas");
      c.id = id;
      $("scene").appendChild(c);
      return c;
    };
    const bgc = mkc("bg"), dim = document.createElement("div");
    dim.id = "dim";
    dim.className = "hide";
    $("scene").appendChild(dim);
    const cv = mkc("cv");
    SC.init(cv, bgc);
    SC.size(hub.px());
    SC.quality(hub.quality);
    let state = "lobby", tState = 0, raceT = 0, excite = 0, beeps = 0;
    function grid(k) {
      const i = N - 9 - k.slot * 7, a = dirAt(i), o = (k.slot % 2 ? 1 : -1) * 22;
      k.x = T[i][0] - Math.sin(a) * o;
      k.y = T[i][1] + Math.cos(a) * o;
      Object.assign(k, { a, v: 0, idx: i, prog: i - N, st: 0, best: 0, lapT: 0, maxLap: 0, fin: 0, rs: [], hit: 0, boost: 0, slip: 0, lat: o, dist: 22, off: false, skid: false, mk: null, wall: 0 });
    }
    function step(dt) {
      if (state === "count") {
        const e = now() - tState, b = Math.floor(e / 1e3);
        if (b >= beeps && b < 3) {
          beeps = b + 1;
          AUD.play("beep");
        }
        if (e > 3e3) {
          state = "race";
          raceT = 0;
          tState = now();
          AUD.play("go");
          AUD.setMode("race");
          excite = 1;
        }
        return;
      }
      if (state === "race") raceT += dt;
      excite = Math.max(cars.some((k) => k && k.y < 170 && k.v > 120) ? 0.35 : 0.08, excite - dt * 0.35);
      for (const k of cars) {
        if (!k) continue;
        k.live = !!online(k) && now() - k.seen < 700;
        const drive = k.live && !k.fin && state !== "end", lv = LEV[k.lv] || LEV.normale;
        let u = k.live ? k.in : 0;
        const d0 = dirAt(k.idx);
        k.lat = (k.x - T[k.idx][0]) * -Math.sin(d0) + (k.y - T[k.idx][1]) * Math.cos(d0);
        if (lv[1]) {
          const j = (k.idx + 9) % N, aj = dirAt(j), lt = clamp(k.lat + u * 22, -HALF + 18, HALF - 18);
          const e = wrapA(Math.atan2(T[j][1] + Math.cos(aj) * lt - k.y, T[j][0] - Math.sin(aj) * lt - k.x) - k.a);
          u = u * (1 - lv[1]) + clamp(e * 2.6, -1, 1) * lv[1];
        }
        k.st += clamp(u - k.st, -9 * dt, 9 * dt);
        k.off = k.dist > HALF - 3;
        k.boost = Math.max(0, k.boost - dt);
        k.slip = 0;
        for (const o of cars) if (o && o !== k && drive && k.v > 110) {
          const dx = o.x - k.x, dy = o.y - k.y, d = Math.hypot(dx, dy);
          if (d > 45 && d < 165 && Math.abs(wrapA(Math.atan2(dy, dx) - k.a)) < 0.3 && Math.abs(wrapA(o.a - k.a)) < 0.6) k.slip = 1;
        }
        let max = lv[0] * (k.boost > 0 ? 1.32 : k.slip ? 1.1 : 1);
        if (lv[2]) max *= 1 - lv[2] * clamp((Math.abs(wrapA(dirAt((k.idx + 16) % N) - k.a)) - 0.35) / 0.9, 0, 1);
        if (k.br) max = Math.min(max, VBR);
        if (k.off) max = Math.min(max, k.boost > 0 ? 170 : VOFF);
        if (!drive) max = 0;
        k.v += clamp(max - k.v, -(k.br || k.off || !drive ? 420 : 300) * dt, (k.boost > 0 ? 480 : 190) * dt);
        k.a += k.st * (k.br ? 3.5 : 2.75) * Math.min(1, k.v / 90) * dt;
        k.x += Math.cos(k.a) * k.v * dt;
        k.y += Math.sin(k.a) * k.v * dt;
        k.skid = !k.off && (k.br && k.v > 100 || Math.abs(k.st) > 0.75 && k.v > 135);
        if (drive && !k.boost) {
          for (const p of SC.PADS) if (Math.abs(k.idx - p[0]) <= 3 && Math.abs(k.lat - p[1]) < 25) {
            k.boost = 1.1;
            AUD.play("turbo");
            buzz(k, 120);
            break;
          }
        }
      }
      for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) {
        const a = cars[i], b = cars[j];
        if (!a || !b) continue;
        let best = 99, nx = 0, ny = 0;
        for (const p of [-16, 16]) for (const q of [-16, 16]) {
          const dx = b.x + Math.cos(b.a) * q - a.x - Math.cos(a.a) * p, dy = b.y + Math.sin(b.a) * q - a.y - Math.sin(a.a) * p, d = Math.hypot(dx, dy) || 1;
          if (d < best) {
            best = d;
            nx = dx / d;
            ny = dy / d;
          }
        }
        if (best < 34) {
          const q = (34 - best) / 2;
          a.x -= nx * q;
          a.y -= ny * q;
          b.x += nx * q;
          b.y += ny * q;
          if (now() - Math.max(a.hit, b.hit) > 450) {
            a.hit = b.hit = now();
            a.v *= 0.93;
            b.v *= 0.93;
            buzz(a, 50);
            buzz(b, 50);
            AUD.play("bump", 0.7);
            sparks((a.x + b.x) / 2, (a.y + b.y) / 2);
          }
        }
      }
      for (const k of cars) {
        if (!k) continue;
        let bi = k.idx, bd = 1e9;
        for (let o = -14; o <= 14; o++) {
          const i = (k.idx + o + N) % N, d = (T[i][0] - k.x) * (T[i][0] - k.x) + (T[i][1] - k.y) * (T[i][1] - k.y);
          if (d < bd) {
            bd = d;
            bi = i;
          }
        }
        let di = bi - k.idx;
        if (di > N / 2) di -= N;
        if (di < -N / 2) di += N;
        k.idx = bi;
        k.prog += di;
        k.dist = Math.sqrt(bd);
        const lim = HALF + RUN - 17;
        if (k.dist > lim) {
          k.x = T[bi][0] + (k.x - T[bi][0]) * lim / k.dist;
          k.y = T[bi][1] + (k.y - T[bi][1]) * lim / k.dist;
          k.dist = lim;
          const e = wrapA(dirAt(bi) - k.a), sn = Math.abs(Math.sin(e));
          k.a += clamp(e, -3.2 * dt, 3.2 * dt);
          if (now() - k.wall > 600 && sn > 0.25 && k.v > 80) {
            k.wall = now();
            k.v *= 1 - 0.45 * sn;
            buzz(k, 70);
            AUD.play("bump", 0.4 + sn * 0.6);
            sparks(k.x + (k.x - T[bi][0]) * 0.3, k.y + (k.y - T[bi][1]) * 0.3);
          }
        }
        if (state === "race" && !k.fin) {
          const lap = Math.floor(k.prog / N);
          if (lap > k.maxLap) {
            const t = raceT - k.lapT;
            k.best = k.best ? Math.min(k.best, t) : t;
            k.lapT = raceT;
            k.maxLap = lap;
            if (lap >= LAPS) {
              k.fin = raceT;
              excite = 1;
              buzz(k, 300);
              AUD.play(cars.filter((c) => c && c.fin).length === 1 ? "win" : "lap");
            } else {
              AUD.play("lap");
              if (lap === LAPS - 1) AUD.setFast(true);
            }
          }
        }
      }
      if (state === "race") {
        const act = cars.filter(online), first = Math.min.apply(null, cars.map((k) => k && k.fin ? k.fin : 1e9));
        const done = !act.length || act.every((k) => k.fin) || raceT - first > 25;
        if (!done) tState = now();
        else if (now() - tState > 1500) {
          state = "end";
          tState = now();
          excite = 1;
          AUD.setMode("end");
          AUD.setFast(false);
          SC.clear();
          hub.award(order().filter((k) => k.fin));
        }
      }
      if (state === "end" && now() - tState > 3e4) {
        state = "lobby";
        AUD.setMode("lobby");
        cars.forEach((k) => k && grid(k));
      }
    }
    function start() {
      if (state === "count" || state === "race" || !cars.some(online)) return;
      cars.forEach((k) => k && grid(k));
      SC.clear();
      state = "count";
      beeps = 0;
      tState = now();
      fr.reset();
      AUD.setMode("count");
      AUD.setFast(false);
    }
    const rn = (v) => (Math.random() - 0.5) * 2 * v;
    function sparks(x, y) {
      if (SC.ok) for (let i = 0; i < 12; i++) SC.parts.add(x, 8, y, rn(90), 40 + Math.random() * 60, rn(90), 0.45, 7, 0, 1, 1, 0.75, 0.25, 1, 220);
    }
    function effects(dt) {
      if (!SC.ok) return;
      for (const k of cars) {
        if (!k) continue;
        const ca = Math.cos(k.a), sa = Math.sin(k.a), P = SC.parts;
        k.pf = (k.pf || 0) - dt;
        const w = [-1, 1].map((s) => [k.x - ca * 17 - sa * 13 * s, k.y - sa * 17 + ca * 13 * s]);
        if (k.skid) {
          if (k.mk && Math.hypot(k.mk[0][0] - w[0][0], k.mk[0][1] - w[0][1]) > 6) {
            for (const i of [0, 1]) SC.mark(k.mk[i][0], k.mk[i][1], w[i][0], w[i][1]);
            k.mk = w;
          } else if (!k.mk) k.mk = w;
        } else k.mk = null;
        if (k.pf > 0) continue;
        k.pf = 0.033;
        if (k.boost > 0) for (let i = 0; i < 2; i++) P.add(k.x - ca * 32, 9, k.y - sa * 32, -ca * 60 + rn(12), rn(8), -sa * 60 + rn(12), 0.32, 26, -40, 1, 1, 0.55 + Math.random() * 0.3, 0.12, 1);
        const q = w[Math.random() < 0.5 ? 0 : 1];
        if (k.off && k.v > 45) P.add(q[0], 3, q[1], -ca * 40 + rn(30), 45 + Math.random() * 35, -sa * 40 + rn(30), 0.5, 6, 0, 2, Math.random() < 0.5 ? 0.12 : 0.3, 0.42, 0.06, 1, 210);
        else if (k.skid) P.add(q[0], 4, q[1], -ca * 20 + rn(10), 14, -sa * 20 + rn(10), 0.7, 16, 42, 0, 0.93, 0.94, 0.96, 0.5);
        if (k.slip) P.add(k.x + ca * 34 + rn(14), 14, k.y + sa * 34 + rn(14), -ca * 170, 0, -sa * 170, 0.28, 8, 0, 1, 0.6, 0.9, 1, 0.9);
      }
    }
    const order = () => cars.filter(Boolean).sort((a, b) => a.fin && b.fin ? a.fin - b.fin : a.fin ? -1 : b.fin ? 1 : b.prog - a.prog);
    const avgR = (k) => k.rs.length ? Math.round(k.rs.reduce((a, b) => a + b, 0) / k.rs.length) : 0;
    const tags = COL.map((c) => {
      const e = document.createElement("div");
      e.className = "tag";
      e.style.borderColor = c;
      $("tags").appendChild(e);
      return e;
    });
    let sig = "";
    function hud() {
      const c = state === "count" ? String(3 - Math.floor(clamp((now() - tState) / 1e3, 0, 2.99))) : state === "race" && raceT < 0.9 ? "VIA!" : "";
      const racing = state === "race" || state === "end", pl = cars.filter(Boolean);
      show("panel", state === "lobby");
      show("board", racing);
      show("dim", state === "end");
      if ($("big").textContent !== c) {
        $("big").textContent = c;
        $("big").className = "";
        void $("big").offsetWidth;
        $("big").className = c ? "pop" : "";
      }
      if (racing) {
        const o = order(), lead = o[0];
        set("rtitle", state === "end" ? "Classifica" : "Giro " + clamp(Math.floor((lead ? lead.prog : 0) / N) + 1, 1, LAPS) + " di " + LAPS);
        set("rtime", state === "end" ? "" : fmt(raceT));
        const gap = (k) => fmt(Math.max(0, (lead.prog - k.prog) * 6.84 / 200)).replace(/^/, "+");
        const list = o.map((k, i) => [i + 1, k.slot, k.name, k.fin ? fmt(k.fin) + (state === "end" && k.won ? "  +" + k.won : "") : !online(k) ? "scollegato" : state === "end" ? "non arrivato" : k.boost > 0 ? "TURBO" : k.slip ? "scia" : i ? gap(k) : o.length > 1 ? "in testa" : k.best ? "record " + fmt(k.best) : ""]);
        const s = JSON.stringify(list);
        if (s !== sig) {
          sig = s;
          const rows = $("rows");
          rows.textContent = "";
          list.forEach((r) => {
            const e = document.createElement("div");
            e.className = "row";
            e.style.borderColor = COL[r[1]];
            [["p", r[0]], ["n", r[2]], ["t", r[3]]].forEach((q) => {
              const d = document.createElement("span");
              d.className = q[0];
              d.textContent = q[1];
              e.appendChild(d);
            });
            rows.appendChild(e);
          });
        }
      } else if (state === "lobby") {
        const n = pl.filter(online).length;
        set("msg", n ? n + (n === 1 ? " pilota" : " piloti") + " su 3. Premi «Via!»" : "Aspetto i piloti");
      }
      hub.diag = state === "end" ? (k) => avgR(k) + " ms, giro migliore " + (k.best ? fmt(k.best) : "–") : null;
    }
    function place() {
      const o = state === "end" ? order() : null;
      tags.forEach((e, i) => {
        const k = cars[i];
        if (!k || !SC.ok) {
          e.style.display = "none";
          return;
        }
        const p = o ? SC.podiumPos(o.indexOf(k)) : SC.project(k.x, 34, k.y);
        if (e.textContent !== k.name) e.textContent = k.name;
        e.style.display = "block";
        e.style.opacity = online(k) ? 1 : 0.5;
        e.style.transform = "translate(" + (p[0] / 100 * hub.W0()).toFixed(1) + "px," + (p[1] / 100 * hub.W0() * 9 / 16).toFixed(1) + "px) translate(-50%,-100%)";
      });
    }
    let acc = 0, lastHud = 0, lastSt = 0;
    function frame(t, ms) {
      acc += Math.min(ms, 100) / 1e3;
      while (acc >= 1 / 60) {
        step(1 / 60);
        if (state !== "end") effects(1 / 60);
        acc -= 1 / 60;
      }
      const lampN = state === "count" ? 2 + Math.floor((t - tState) / 1e3) + (t - tState > 1900 ? 1 : 0) : 0;
      SC.render(cars, { t: t / 1e3, dt: Math.min(ms, 60) / 1e3, lamps: state === "race" && raceT < 2.5 ? "go" : lampN, excite, podium: state === "end" ? order().map((k) => k.slot) : null });
      place();
      AUD.update(state === "end" ? [] : cars, excite);
      if (t - lastHud > 120) {
        lastHud = t;
        hud();
      }
      if (t - lastSt > 400) {
        lastSt = t;
        const o = order();
        o.forEach((k, i) => send(k, { t: "st", g: "corsa", s: state, pos: i + 1, of: o.length, lap: clamp(Math.floor(k.prog / N) + 1, 1, LAPS), fin: !!k.fin, mus: AUD.style, pts: k.pts }));
      }
    }
    cars.forEach((k) => k && grid(k));
    return {
      frame,
      start,
      join: grid,
      get idle() {
        return state === "lobby";
      },
      get state() {
        return state;
      },
      size: (px) => SC.size(px),
      quality: (q) => SC.quality(q),
      enter() {
        state = "lobby";
        AUD.setMode("lobby");
        AUD.setFast(false);
        cars.forEach((k) => k && grid(k));
        SC.clear();
        sig = "";
      },
      leave() {
        tags.forEach((e) => {
          e.style.display = "none";
        });
        show("board", false);
        show("panel", false);
        show("dim", false);
        $("big").textContent = "";
      },
      destroy() {
        tags.forEach((e) => e.remove());
        SC.destroy();
        $("scene").textContent = "";
      }
    };
  };
})();
