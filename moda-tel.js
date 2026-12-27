/* caratteri: Bodoni Moda e Jost (SIL OFL 1.1) */
window.MODA = window.MODA || (function() {
  "use strict";
  const { THREE, mergeGeometries } = G3, TAU = Math.PI * 2, G = Math.PI / 180, V = (x, y, z) => new THREE.Vector3(x, y, z), lerp = (a, b, t) => a + (b - a) * t;
  const FIN = { opaco: { roughness: 0.78 }, pelle: { roughness: 0.56 }, seta: { roughness: 0.34, metalness: 0.06 }, lucido: { roughness: 0.16 }, oro: { roughness: 0.24, metalness: 0.85 }, luce: null }, MAT = {}, TEX = [];
  const FANT = ["Tinta unita", "Righe", "Pois", "Fiori", "Quadri", "Stelle"];
  function chiaro(c) {
    const n = parseInt(c.slice(1), 16);
    return (n >> 16) * 0.3 + (n >> 8 & 255) * 0.59 + (n & 255) * 0.11 > 165;
  }
  function trama(c, f) {
    const k = document.createElement("canvas");
    k.width = k.height = 128;
    const q = k.getContext("2d"), b = chiaro(c) ? "#3a3f6a" : "#ffffff";
    let s = 5;
    const r = () => {
      s = s * 16807 % 2147483647;
      return s / 2147483647;
    };
    q.fillStyle = c;
    q.fillRect(0, 0, 128, 128);
    q.fillStyle = b;
    if (f === 1) for (let i = 0; i < 4; i++) q.fillRect(0, i * 32, 128, 13);
    if (f === 2) for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      q.beginPath();
      q.arc(i * 32 + j % 2 * 16 + 8, j * 32 + 16, 6.5, 0, TAU);
      q.fill();
    }
    if (f === 3) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      const x = i * 42.6 + j % 2 * 21 + 11, y = j * 42.6 + 21;
      q.fillStyle = b;
      for (let p = 0; p < 5; p++) {
        q.beginPath();
        q.arc(x + Math.cos(p * 1.257) * 6.5, y + Math.sin(p * 1.257) * 6.5, 5, 0, TAU);
        q.fill();
      }
      q.fillStyle = "#ffc62b";
      q.beginPath();
      q.arc(x, y, 4, 0, TAU);
      q.fill();
    }
    if (f === 4) {
      q.globalAlpha = 0.45;
      for (let i = 0; i < 3; i++) {
        q.fillRect(i * 42.6, 0, 20, 128);
        q.fillRect(0, i * 42.6, 128, 20);
      }
    }
    if (f === 5) for (let i = 0; i < 34; i++) {
      q.globalAlpha = 0.5 + r() * 0.5;
      q.beginPath();
      q.arc(r() * 128, r() * 128, 0.9 + r() * 2, 0, TAU);
      q.fill();
    }
    const t = new THREE.CanvasTexture(k);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }
  let LEG = false, DET = 1;
  const sg = (n, m) => Math.max(m, Math.round(n * DET));
  const GRU = { opaco: "m", pelle: "m", luce: "m", seta: "s", lucido: "s", oro: "s" }, ML = {};
  const LUCE = { tag: { value: new THREE.Color("#ff9ac8") } };
  function luceV(p, sp) {
    p.onBeforeCompile = (s) => {
      s.uniforms.uTag = LUCE.tag;
      s.vertexShader = s.vertexShader.replace("#include <skinbase_vertex>", "#ifdef USE_SKINNING\nmat4 boneMatX = getBoneMatrix( skinIndex.x );\n#endif").replace("#include <skinnormal_vertex>", "").replace("#include <skinning_vertex>", "#ifdef USE_SKINNING\ntransformed = ( bindMatrixInverse * ( boneMatX * vec4( transformed, 1.0 ) ) ).xyz;\n#endif").replace("#include <common>", "#include <common>\nvarying vec3 vLu; varying float vSp; uniform vec3 uTag;").replace("#include <fog_vertex>", "#include <fog_vertex>\n      #ifdef USE_SKINNING\n        vec3 nn = normalize( mat3( boneMatX ) * normal + 1e-6 ); vec3 pw = ( boneMatX * vec4( position, 1.0 ) ).xyz;\n      #else\n        vec3 nn = normalize( mat3( modelMatrix ) * normal ); vec3 pw = ( modelMatrix * vec4( position, 1.0 ) ).xyz;\n      #endif\n      vec3 so = vec3( -0.326, 0.634, 0.7 ); vLu = mix( vec3( 0.27, 0.19, 0.21 ), vec3( 0.56, 0.54, 0.53 ), nn.y * 0.5 + 0.5 ) + vec3( 0.72, 0.62, 0.52 ) * max( dot( nn, so ), 0.0 ) + uTag * 0.34 * max( dot( nn, vec3( 0.54, 0.54, -0.647 ) ), 0.0 );\n      vSp = ".concat(sp ? "0.17 * pow( max( dot( nn, normalize( so + normalize( cameraPosition - pw ) ) ), 0.0 ), 18.0 )" : "0.0", ";"));
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vLu; varying float vSp;").replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb = ( diffuseColor.rgb * vLu + vSp ) * ( gl_FrontFacing ? 1.0 : 0.62 );");
    };
    p.customProgramCacheKey = () => "lv" + (sp ? 1 : 0);
    return p;
  }
  function materiaL(g, m) {
    if (m && m.f) {
      const k = "T" + m.c + m.f;
      if (MAT[k]) return MAT[k];
      const p = luceV(new THREE.MeshBasicMaterial({ map: trama(m.c, m.f), side: 2 }));
      TEX.push(k);
      if (TEX.length > 40) {
        const v = TEX.shift();
        if (v !== k && MAT[v]) {
          MAT[v].map.dispose();
          MAT[v].dispose();
          delete MAT[v];
        }
      }
      return MAT[k] = p;
    }
    return ML[g] || (ML[g] = luceV(new THREE.MeshBasicMaterial({ vertexColors: true, side: 2 }), g === "s"));
  }
  function fondiL(r, unico) {
    const ossa = [], b = {}, mm = new THREE.Matrix4(), col = new THREE.Color(), via = [];
    r.traverse((e) => {
      if (!e.geo) ossa.push(e);
    });
    r.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(r.matrixWorld).invert();
    ossa.forEach((o, io) => {
      (function cerca(q) {
        q.children.forEach((e) => {
          if (!e.geo) return;
          const g = e.geo.index ? e.geo : e.geo, viso2 = r.userData.VI && o.parent === r.userData.H, k = e.m.f ? "T" + e.m.c + e.m.f : viso2 || unico ? "m" : GRU[e.m.k], n = g.attributes.position.count;
          if (!g.index) {
            const ix = [];
            for (let i = 0; i < n; i++) ix.push(i);
            g.setIndex(ix);
          }
          g.applyMatrix4(mm.multiplyMatrices(inv, e.matrixWorld));
          const tieni = e.m.f ? ["position", "normal", "uv"] : ["position", "normal", "color"];
          for (const a in g.attributes) if (tieni.indexOf(a) < 0) g.deleteAttribute(a);
          if (!e.m.f && !g.attributes.color) {
            const c = new Float32Array(n * 3);
            col.set(e.m.c);
            for (let i = 0; i < n; i++) {
              c[i * 3] = col.r;
              c[i * 3 + 1] = col.g;
              c[i * 3 + 2] = col.b;
            }
            g.setAttribute("color", new THREE.BufferAttribute(c, 3));
          }
          if (!unico) {
            const s = new Uint8Array(n * 4), w = new Uint8Array(n * 4);
            for (let i = 0; i < n; i++) {
              s[i * 4] = io;
              w[i * 4] = 255;
            }
            g.setAttribute("skinIndex", new THREE.BufferAttribute(s, 4));
            g.setAttribute("skinWeight", new THREE.BufferAttribute(w, 4, true));
          }
          (b[k] = b[k] || { m: e.m, g: [] }).g.push(g);
          via.push(e);
          cerca(e);
        });
      })(o);
    });
    via.forEach((e) => {
      if (e.parent) e.parent.remove(e);
    });
    const sk = unico ? null : new THREE.Skeleton(ossa.map((o) => o), ossa.map((o) => new THREE.Matrix4().copy(o.matrixWorld).invert().multiply(r.matrixWorld)));
    r.userData.sk = sk;
    for (const k in b) {
      const G2 = mergeGeometries(b[k].g), m = materiaL(k, b[k].m);
      b[k].g.forEach((q) => q.dispose());
      if (unico) r.add(new THREE.Mesh(G2, m));
      else {
        const z = new THREE.SkinnedMesh(G2, m);
        z.frustumCulled = false;
        z.renderOrder = -3;
        r.add(z);
        z.bind(sk, new THREE.Matrix4());
      }
    }
    return r;
  }
  function materia(m) {
    const k = m.f ? m.c + m.f + m.k : m.k;
    if (MAT[k]) return MAT[k];
    const p = m.k === "luce" ? new THREE.MeshBasicMaterial({ vertexColors: true }) : new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, side: 2 }, FIN[m.k]));
    if (m.f) {
      p.map = trama(m.c, m.f);
      TEX.push(k);
      if (TEX.length > 40) {
        const v = TEX.shift();
        if (v !== k && MAT[v]) {
          MAT[v].map.dispose();
          MAT[v].dispose();
          delete MAT[v];
        }
      }
    }
    return MAT[k] = p;
  }
  const T = (c, k, f) => ({ c, k: k || "opaco", f: f || 0 });
  const M = (g, geo, m, x, y, z) => {
    const e = new THREE.Object3D();
    e.geo = geo;
    e.m = typeof m === "string" ? T(m) : m;
    e.position.set(x || 0, y || 0, z || 0);
    g.add(e);
    return e;
  };
  function fondi(r, ombre) {
    const ossa = [];
    r.traverse((e) => {
      if (!e.geo) ossa.push(e);
    });
    r.updateMatrixWorld(true);
    const inv = new THREE.Matrix4(), mm = new THREE.Matrix4(), col = new THREE.Color();
    ossa.forEach((o) => {
      const b = {}, via = [];
      inv.copy(o.matrixWorld).invert();
      (function cerca(q) {
        q.children.forEach((e) => {
          if (!e.geo) return;
          const k = e.m.f ? e.m.c + e.m.f + e.m.k : e.m.k, g = e.geo.index ? e.geo.clone() : e.geo.clone();
          if (!g.index) {
            const n = g.attributes.position.count, ix = [];
            for (let i = 0; i < n; i++) ix.push(i);
            g.setIndex(ix);
          }
          g.applyMatrix4(mm.multiplyMatrices(inv, e.matrixWorld));
          for (const a in g.attributes) if (["position", "normal", "uv", "color"].indexOf(a) < 0) g.deleteAttribute(a);
          if (!g.attributes.color) {
            const n = g.attributes.position.count, c = new Float32Array(n * 3);
            col.set(e.m.f ? "#ffffff" : e.m.c);
            for (let i = 0; i < n; i++) {
              c[i * 3] = col.r;
              c[i * 3 + 1] = col.g;
              c[i * 3 + 2] = col.b;
            }
            g.setAttribute("color", new THREE.BufferAttribute(c, 3));
          }
          (b[k] = b[k] || { m: e.m, g: [] }).g.push(g);
          via.push(e);
          cerca(e);
        });
      })(o);
      via.forEach((e) => {
        e.geo.dispose();
        if (e.parent) e.parent.remove(e);
      });
      for (const k in b) {
        const z = new THREE.Mesh(mergeGeometries(b[k].g), materia(b[k].m));
        b[k].g.forEach((q) => q.dispose());
        z.castShadow = z.receiveShadow = !!ombre;
        o.add(z);
      }
    });
    return r;
  }
  const butta = (r) => {
    if (r.userData.sk) r.userData.sk.dispose();
    r.traverse((e) => {
      if (e.isMesh) e.geometry.dispose();
    });
    if (r.parent) r.parent.remove(r);
  };
  const Sp = (r, a, b) => new THREE.SphereGeometry(r, sg(a || 24, 6), sg(b || 18, 4)), Cap = (r, l, a, b) => new THREE.CapsuleGeometry(r, l, sg(a || 5, 2), sg(b || 14, 6)), To = (r, t, a, b, c) => new THREE.TorusGeometry(r, t, sg(a || 8, 4), sg(b || 28, 9), c || TAU), tubo = (p, r, n) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((q) => V(q[0], q[1], q[2]))), sg(n || 14, Math.min(n || 14, 4)), r, sg(8, 4));
  const CORPI = {
    donna: { gamba: 1.68, testa: 0.228, an: [[-0.12, 0.2, 0.07, 0.12], [0, 0.306, 0.13, 0.2], [0.13, 0.328, 0.164, 0.226], [0.31, 0.288, 0.16, 0.19], [0.5, 0.2, 0.13, 0.134], [0.66, 0.218, 0.148, 0.142], [0.85, 0.258, 0.214, 0.158], [1, 0.262, 0.178, 0.16], [1.11, 0.256, 0.124, 0.146], [1.19, 0.172, 0.096, 0.12], [1.26, 0.082, 0.075, 0.087], [1.47, 0.068, 0.07, 0.076]], sp: [0.258, 1.1], vita: 0.5, br: [0.055, 0.045, 0.6, 0.03, 0.53], ga: [0.15, 0.086, 0.84, 0.042, 0.82], anca: 0.158 },
    uomo: { gamba: 1.71, testa: 0.242, an: [[-0.07, 0.07, 0.07, 0.1], [0, 0.25, 0.13, 0.165], [0.13, 0.315, 0.182, 0.208], [0.33, 0.296, 0.188, 0.188], [0.53, 0.286, 0.184, 0.174], [0.72, 0.328, 0.202, 0.19], [0.94, 0.383, 0.226, 0.206], [1.08, 0.398, 0.206, 0.212], [1.2, 0.385, 0.16, 0.19], [1.29, 0.265, 0.128, 0.16], [1.36, 0.132, 0.11, 0.126], [1.54, 0.106, 0.1, 0.11]], sp: [0.405, 1.17], vita: 0.52, br: [0.1, 0.078, 0.64, 0.053, 0.56], ga: [0.165, 0.112, 0.86, 0.064, 0.83], anca: 0.165 },
    bimba: { gamba: 1.12, testa: 0.225, an: [[-0.05, 0.05, 0.05, 0.07], [0, 0.18, 0.095, 0.12], [0.09, 0.226, 0.14, 0.152], [0.24, 0.222, 0.15, 0.145], [0.38, 0.208, 0.148, 0.135], [0.54, 0.218, 0.146, 0.14], [0.69, 0.232, 0.142, 0.145], [0.79, 0.235, 0.118, 0.135], [0.86, 0.17, 0.095, 0.115], [0.92, 0.09, 0.078, 0.09], [1.04, 0.073, 0.073, 0.077]], sp: [0.226, 0.785], vita: 0.38, br: [0.052, 0.044, 0.44, 0.034, 0.38], ga: [0.108, 0.076, 0.56, 0.046, 0.54], anca: 0.112 }
  };
  CORPI.bimbo = Object.assign({}, CORPI.bimba, { an: CORPI.bimba.an.map((a) => [a[0], a[1] * 1.04, a[2], a[3]]), sp: [0.236, 0.785] });
  function guscio(an, d, y0, y1, o) {
    o = o || {};
    const n = DET === 1 ? o.n || 40 : Math.max(18, sg(o.n || 40, 18), (o.pieghe || 0) * 3), R = DET === 1 ? o.righe || 22 : Math.min(o.righe || 22, sg(o.righe || 22, 6)), f0 = o.apri || 0, pos = [], uv = [], ix = [], es = 0.94, alt = (y, k) => {
      if (y <= an[0][0]) return an[0][k];
      for (let i = 1; i < an.length; i++) if (y <= an[i][0]) {
        const p0 = an[Math.max(0, i - 2)][k], p1 = an[i - 1][k], p2 = an[i][k], p3 = an[Math.min(an.length - 1, i + 1)][k], t = (y - an[i - 1][0]) / (an[i][0] - an[i - 1][0]);
        return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t);
      }
      return an[an.length - 1][k];
    };
    for (let r = 0; r <= R; r++) {
      const y = lerp(y0, y1, r / R), e = typeof d === "function" ? d((y - y0) / (y1 - y0 || 1)) : d, w = alt(y, 1) + e, zf = alt(y, 2) + e, zb = alt(y, 3) + e;
      for (let i = 0; i <= n; i++) {
        const a = o.arco ? lerp(-o.arco, o.arco, i / n) : f0 + (TAU - 2 * f0) * i / n, s = Math.sin(a), c = Math.cos(a), k = o.pieghe ? 1 + Math.cos(a * o.pieghe) * o.amp * (1 - (y - y0) / (y1 - y0)) : 1, sc = o.scollo && c > 0 ? -o.scollo * Math.pow(c, 3) * Math.pow(r / R, 6) : 0;
        pos.push(Math.sign(s) * Math.pow(Math.abs(s), es) * w * k, y + sc, Math.sign(c) * Math.pow(Math.abs(c), es) * (c > 0 ? zf : zb) * k);
        uv.push(i / n * (o.uu || 4), y * (o.vv || 1.7));
      }
    }
    for (let r = 0; r < R; r++) for (let i = 0; i < n; i++) {
      const a = r * (n + 1) + i, b = a + n + 1;
      ix.push(a, a + 1, b, b, a + 1, b + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(ix);
    g.computeVertexNormals();
    if (!f0 && !o.arco) {
      const N = g.attributes.normal;
      for (let r = 0; r <= R; r++) {
        const a = r * (n + 1), b = a + n;
        for (const k of ["X", "Y", "Z"]) {
          const m = (N["get" + k](a) + N["get" + k](b)) / 2;
          N["set" + k](a, m);
          N["set" + k](b, m);
        }
      }
    }
    return g;
  }
  const arto = (r1, r2, l, mu, d, k, sv, su) => {
    k = k === void 0 ? 1 : k;
    d = d || 0;
    const p = [], N = sg(14, 5);
    if (!d) p.push([1e-3, r1 * 0.78], [r1 * 0.7, r1 * 0.52]);
    else if (su) p.push([(r1 + d) * 0.62, su * 1.25], [(r1 + d) * 0.86, su * 0.85], [(r1 + d) * 0.97, su * 0.4]);
    else p.push([(r1 + d) * 0.4, (r1 + d) * 0.66], [(r1 + d) * 0.8, (r1 + d) * 0.4]);
    for (let i = 0; i <= N; i++) {
      const t = i / N * k;
      p.push([lerp(r1, r2, t) + Math.sin(Math.pow(t, 0.75) * Math.PI) * r1 * (mu || 0) + d + (sv || 0) * Math.pow(t / k, 2.4), -t * l]);
    }
    if (!d) p.push([r2 * 0.75, -l - r2 * 0.6], [1e-3, -l - r2 * 0.9]);
    const g = new THREE.LatheGeometry(p.reverse().map((q) => new THREE.Vector2(Math.max(1e-3, q[0]), q[1])), sg(20, 8));
    const u = g.attributes.uv, ps = g.attributes.position;
    for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 1.6, ps.getY(i) * 1.7);
    return g;
  };
  const artoDa = (r1, r2, l, mu, d, k0) => {
    const p = [], N = sg(14, 4);
    for (let i = 0; i <= N; i++) {
      const t = k0 + (1 - k0) * i / N;
      p.push([lerp(r1, r2, t) + Math.sin(Math.pow(t, 0.75) * Math.PI) * r1 * (mu || 0) + (d || 0), -t * l]);
    }
    if (!d) p.push([r2 * 0.75, -l - r2 * 0.6], [1e-3, -l - r2 * 0.9]);
    return new THREE.LatheGeometry(p.reverse().map((q) => new THREE.Vector2(Math.max(1e-3, q[0]), q[1])), sg(20, 8));
  };
  const SO = [
    ["tshirt", "T-shirt", "dufm", "sport casual mare", { ma: 0.42 }],
    ["canotta", "Canotta", "dufm", "sport mare", { ma: 0, sc: 0.1, a: 1.08 }],
    ["camicia", "Camicia", "dufm", "elegante anni80", { ma: 1, col: 1, bot: 1 }],
    ["polo", "Polo", "dufm", "casual mare", { ma: 0.42, col: 1 }],
    ["maglione", "Maglione", "dufm", "inverno casual", { ma: 1, d: 0.045, gr: 1 }],
    ["dolcevita", "Dolcevita", "dufm", "inverno elegante spazio", { ma: 1, dv: 1 }],
    ["felpa", "Felpa", "dufm", "sport casual anni80", { ma: 1, d: 0.05, cap: 1, gr: 1 }],
    ["seta", "Top di seta", "d", "elegante sera", { ma: 0, sc: 0.12, a: 0.9, k: "seta" }],
    ["sbuffo", "Maniche a sbuffo", "dfum", "fiaba sardegna", { ma: 0.5, sb: 0.075, k: "seta" }],
    ["fascia", "Maglia corta sportiva", "d", "sport", { ma: 0.3, da: 0.12 }],
    ["marinara", "Marinara", "dufm", "porto mare", { ma: 1, mar: 1 }],
    ["spaziale", "Maglia spaziale", "dufm", "spazio", { ma: 1, k: "lucido", dv: 1, ane: 1 }]
  ], AB = [
    ["corto", "Abito corto", "d", "sera anni80", { l: 0.42, o: 0.42, a: 0.92, k: "seta", n: 9 }],
    ["lungo", "Abito lungo", "d", "sera elegante fiaba", { l: 0.96, o: 0.62, a: 0.88, k: "seta", n: 12 }],
    ["sirena", "Abito a sirena", "d", "sera elegante mare", { l: 0.95, o: 0.5, a: 0.9, k: "seta", n: 10, sir: 1 }],
    ["prendisole", "Prendisole", "df", "mare sardegna", { l: 0.52, o: 0.44, a: 0.95, n: 9 }],
    ["principessa", "Abito da principessa", "df", "fiaba sera", { l: 0.93, o: 0.78, a: 0.95, k: "seta", n: 14, sb: 0.07 }],
    ["festa", "Vestitino da festa", "f", "sera anni80 fiaba", { l: 0.5, o: 0.46, a: 0.97, n: 10, sb: 0.05 }],
    ["costume", "Costume sardo", "df", "sardegna", { l: 0.94, o: 0.6, a: 0.97, n: 26, sardo: 1, sb: 0.07 }],
    ["saio", "Costume sardo", "um", "sardegna", { sardoU: 1 }],
    ["tuta", "Tuta da astronauta", "dufm", "spazio", { tuta: 1 }],
    ["mago", "Veste da mago", "um", "fiaba", { l: 0.95, o: 0.5, a: 0.99, n: 8, k: "seta", ml: 1 }]
  ], ST = [
    ["jeans", "Jeans", "dufm", "casual anni80 porto", { l: 1, d: 0.014 }],
    ["classici", "Pantaloni eleganti", "dufm", "elegante sera", { l: 1, d: 0.026, k: "seta", pi: 1 }],
    ["palazzo", "Pantaloni palazzo", "d", "sera mare elegante", { l: 1, d: 0.03, sv: 0.1, k: "seta" }],
    ["zampa", "A zampa", "dufm", "anni80 casual", { l: 1, d: 0.012, sv: 0.075 }],
    ["leggings", "Leggings", "df", "sport anni80 spazio", { l: 1, d: 7e-3, k: "seta" }],
    ["ginnici", "Pantaloni da tuta", "dufm", "sport casual", { l: 1, d: 0.036, ba: 1 }],
    ["bermuda", "Bermuda", "dufm", "mare casual porto", { l: 0.47, d: 0.03 }],
    ["sportivi", "Pantaloncini sportivi", "dufm", "sport mare", { l: 0.3, d: 0.03 }],
    ["gonna", "Gonna al ginocchio", "df", "casual elegante mare", { g: 0.5, o: 0.42, n: 8 }],
    ["pieghe", "Gonna a pieghe", "df", "anni80 casual", { g: 0.42, o: 0.42, n: 24 }],
    ["gonnalunga", "Gonna lunga", "df", "sardegna fiaba", { g: 0.93, o: 0.56, n: 12 }],
    ["mini", "Minigonna", "d", "anni80 casual rock", { g: 0.3, o: 0.36, n: 0 }],
    ["tubino", "Gonna a tubino", "d", "elegante sera", { g: 0.52, o: 0.27, n: 0, tp: "tubo", k: "seta" }],
    ["ruota", "Gonna a ruota", "df", "anni80 mare elegante", { g: 0.5, o: 0.7, n: 13 }],
    ["balze", "Gonna a balze", "df", "mare sera sardegna", { g: 0.62, o: 0.44, n: 16, tp: "balze" }],
    ["palloncino", "Gonna a palloncino", "df", "sera anni80 fiaba", { g: 0.42, o: 0.5, n: 12, tp: "palla", k: "seta" }],
    ["tutu", "Tutù", "df", "fiaba", { g: 0.24, o: 0.66, n: 26, tp: "tutu" }],
    ["portafoglio", "Gonna a portafoglio", "d", "mare casual elegante", { g: 0.62, o: 0.42, n: 7, tp: "asim" }],
    ["denimg", "Gonna di jeans", "df", "casual anni80", { g: 0.38, o: 0.35, n: 0, bot: 1 }],
    ["coda", "Gonna con lo strascico", "d", "sera fiaba elegante", { g: 0.6, o: 0.56, n: 14, tp: "strascico", k: "seta" }],
    ["sirenag", "Gonna a sirena", "d", "sera mare elegante", { g: 0.94, o: 0.5, n: 10, sir: 1, k: "seta" }],
    ["neve", "Pantaloni da neve", "dufm", "inverno", { l: 1, d: 0.055, k: "lucido" }]
  ], GI = [
    ["blazer", "Blazer", "dufm", "elegante anni80 sera", { bv: 1, k: "seta", da: 0.02 }],
    ["denim", "Giubbino di jeans", "dufm", "casual anni80", { bv: 1, da: 0.36 }],
    ["chiodo", "Giacca di pelle", "dufm", "anni80 rock", { bv: 1, k: "lucido", da: 0.36 }],
    ["bomber", "Bomber", "dufm", "sport casual", { d: 0.055, da: 0.36, ba: 1, k: "seta" }],
    ["piumino", "Piumino", "dufm", "inverno", { d: 0.085, da: 0.1, pium: 1, k: "lucido" }],
    ["cappotto", "Cappotto lungo", "dufm", "inverno elegante", { bv: 1, lu: 0.62 }],
    ["gilet", "Gilet", "dufm", "elegante sardegna", { sm: 1, da: 0.3, k: "seta" }],
    ["impermeabile", "Cerata gialla", "dufm", "porto", { d: 0.05, da: -0.02, k: "lucido", lu: 0.18, cap: 1 }],
    ["mantello", "Mantello", "dufm", "fiaba sera", { man: 1, k: "seta" }]
  ], SC = [
    ["sneaker", "Sneaker", "dufm", "sport casual anni80", { su: "#ffffff" }],
    ["corsa", "Scarpe da corsa", "dufm", "sport spazio", { su: "#4ad0a0", al: 1 }],
    ["mocassini", "Mocassini", "dufm", "elegante sera", { k: "lucido", su: "#2a1a14" }],
    ["ballerine", "Ballerine", "df", "elegante fiaba casual", { ba: 1, k: "seta" }],
    ["tacchi", "Scarpe col tacco", "d", "sera elegante anni80", { ta: 1, k: "lucido" }],
    ["stivali", "Stivali alti", "dufm", "inverno porto sardegna fiaba", { gm: 0.8, k: "lucido", su: "#2a1a14" }],
    ["anfibi", "Anfibi", "dufm", "rock inverno", { gm: 0.34, su: "#1a1a1e", al: 1 }],
    ["sandali", "Sandali", "dufm", "mare", { sa: 1, su: "#b07a4a" }],
    ["lunari", "Stivali lunari", "dufm", "spazio inverno", { gm: 0.45, k: "lucido", su: "#ffffff", al: 1, gr: 1 }]
  ], CA = [
    ["lunghi", "Lunghi lisci", "df", "sera casual"],
    ["onde", "Lunghi mossi", "df", "sera fiaba mare"],
    ["caschetto", "Caschetto", "df", "elegante spazio"],
    ["coda", "Coda alta", "df", "sport anni80"],
    ["chignon", "Chignon", "df", "sera elegante sardegna"],
    ["treccia", "Treccia", "df", "sardegna fiaba"],
    ["codini", "Codini", "f", "sport fiaba"],
    ["ricci", "Ricci voluminosi", "dufm", "anni80 mare"],
    ["corti", "Corti", "dufm", "sport casual elegante"],
    ["ciuffo", "Ciuffo", "um", "anni80 sera rock"],
    ["riga", "Con la riga", "um", "elegante sera"],
    ["cresta", "Cresta", "dum", "rock spazio"],
    ["spettinati", "Spettinati", "um", "casual mare"]
  ], EX = [
    ["occhiali", "Occhiali da sole", "dufm", "mare anni80", "viso"],
    ["tondi", "Occhiali tondi", "dufm", "elegante fiaba", "viso"],
    ["paglia", "Cappello di paglia", "dufm", "mare sardegna", "capo"],
    ["berretto", "Berretto con visiera", "dufm", "sport casual", "capo"],
    ["marinaio", "Berretto da marinaio", "dufm", "porto", "capo"],
    ["lana", "Cuffia di lana", "dufm", "inverno", "capo"],
    ["fiori", "Corona di fiori", "df", "fiaba sardegna mare", "capo"],
    ["tiara", "Corona", "dufm", "fiaba", "capo"],
    ["fascia", "Fascia sportiva", "dufm", "sport anni80", "capo"],
    ["casco", "Casco spaziale", "dufm", "spazio", "capo"],
    ["punta", "Cappello da mago", "dufm", "fiaba", "capo"],
    ["collana", "Collana", "df", "sera elegante sardegna", "collo"],
    ["sciarpa", "Sciarpa", "dufm", "inverno", "collo"],
    ["cravatta", "Cravatta", "dufm", "elegante sera", "collo"],
    ["papillon", "Papillon", "dufm", "sera elegante", "collo"],
    ["orecchini", "Orecchini", "df", "sera anni80 sardegna", "orecchie"],
    ["cuffie", "Cuffie", "dufm", "anni80 spazio", "orecchie"],
    ["borsa", "Borsetta", "df", "sera elegante casual", "mano"],
    ["zaino", "Zaino", "dufm", "casual sport", "schiena"],
    ["ali", "Ali di fata", "dfum", "fiaba", "schiena"],
    ["jet", "Razzi sulla schiena", "dufm", "spazio", "schiena"],
    ["manubrio", "Manubrio", "dufm", "sport", "mano"],
    ["bacchetta", "Bacchetta magica", "dfum", "fiaba", "mano"],
    ["guanti", "Guanti", "dufm", "inverno sera spazio", "guanti"]
  ];
  const CAT = [["donna", "Donne", "d"], ["uomo", "Uomini", "u"], ["bimba", "Bambine", "f"], ["bimbo", "Bambini", "m"]], TAB = { ca: CA, so: SO, ab: AB, st: ST, gi: GI, sc: SC, ex: EX }, IDX = {};
  for (const t in TAB) {
    IDX[t] = {};
    TAB[t].forEach((v) => {
      IDX[t][v[0]] = v;
    });
  }
  const PELLE = ["#fbe0cc", "#f3c8a4", "#e0a878", "#c28654", "#935c38", "#5f3a26"], OCCHI = ["#5a3a22", "#3f6fa8", "#4a8a5a", "#7a6a4a", "#5a5f6a"], CHIOME = ["#1f1614", "#4a2a1c", "#8a4f2a", "#d8a04a", "#f0dca0", "#b8402a", "#9a9aa4", "#e85aa8", "#3f8fe0"], COLORI = ["#ffffff", "#1c1c22", "#8a8f9a", "#e3342f", "#ff7a2a", "#ffc62b", "#3fae5a", "#1f7a6a", "#4ab8e8", "#2457b8", "#1b2350", "#8a4ae0", "#ff5fa2", "#ffc2d8", "#8a5a3a", "#e8d6b4"], LABBRA = ["", "#d8495a", "#b01f3a", "#e87a6a", "#8a2a5a"], OMBRA = ["", "#8a6ad8", "#3fa8c8", "#e0a03a", "#5a4a4a"];
  const VISI = ["Nessuno", "Stelline", "Farfalla", "Baffi da gatto"];
  function base(cat, seme) {
    const d = cat === "donna", u = cat === "uomo", f = cat === "bimba";
    return { ca: [d ? "onde" : f ? "coda" : u ? "riga" : "spettinati", CHIOME[1]], pe: 1 + (seme || 0) % 3, oc: 0, la: 0, om: 0, vi: 0, so: ["tshirt", "#ffffff", 0], ab: null, st: [f ? "leggings" : "jeans", "#2457b8", 0], gi: null, sc: ["sneaker", "#8a8f9a", 0], ex: [] };
  }
  function pulisci(l, cat) {
    const w = (CAT.find((c) => c[0] === cat) || CAT[0])[2], b = base(cat), col = (c) => /^#[0-9a-f]{6}$/i.test(c) ? c : "#ffffff", ok = (t, v, no) => {
      if (!Array.isArray(v) || !IDX[t][v[0]] || IDX[t][v[0]][2].indexOf(w) < 0) return no;
      return [v[0], col(v[1]), Math.max(0, Math.min(5, v[2] | 0))];
    }, n = (v, m) => Math.max(0, Math.min(m, v | 0));
    if (!l || typeof l !== "object") return b;
    const r = { ca: ok("ca", l.ca, b.ca), pe: n(l.pe, 5), oc: n(l.oc, 4), la: w === "d" ? n(l.la, 4) : 0, om: w === "d" ? n(l.om, 4) : 0, vi: w === "f" || w === "m" ? n(l.vi, 3) : 0, so: ok("so", l.so, null), ab: ok("ab", l.ab, null), st: ok("st", l.st, null), gi: ok("gi", l.gi, null), sc: ok("sc", l.sc, b.sc), ex: [] };
    (Array.isArray(l.ex) ? l.ex : []).slice(0, 6).forEach((e) => {
      const q = ok("ex", e, null);
      if (q && !r.ex.some((z) => IDX.ex[z[0]][4] === IDX.ex[q[0]][4])) r.ex.push(q);
    });
    if (!r.ab) {
      r.so = r.so || b.so;
      r.st = r.st || b.st;
    }
    return r;
  }
  function veste(l, cat, opz) {
    opz = opz || {};
    DET = opz.det || 1;
    const c = CORPI[cat], an = c.an, adulto = cat === "donna" || cat === "uomo", fem = cat === "donna" || cat === "bimba", r = new THREE.Group(), t = new THREE.Group(), pe = T(PELLE[l.pe], "pelle"), top = an[an.length - 1][0], collo = an[an.length - 2][0], S = c.br, Q = c.ga, k1 = c.sp[1] / 1.1, dd = adulto ? 1 : 0.8;
    const ga = c.gamba;
    t.position.y = ga;
    r.add(t);
    const ex = {};
    l.ex.forEach((e) => {
      ex[e[0]] = e;
    });
    const I = (tp, v) => v ? IDX[tp][v[0]][4] : null, ab = I("ab", l.ab), so = ab ? null : I("so", l.so), st = ab ? null : I("st", l.st), gi = I("gi", l.gi), sc = I("sc", l.sc), cs = (v, k) => T(v[1], k || "opaco", v[2]);
    const sotto = T(adulto ? "#ece7e2" : "#f4f2ee"), corta = so && so.da !== void 0, ys = c.sp[1] * (ab ? ab.a || 1.05 : so.a || 1.05) * 0.93;
    M(t, guscio(an, (u) => {
      const y = lerp(an[0][0], top, u);
      return y > ys || corta && y > c.vita - 0.1 && y < c.vita + so.da + 0.05 ? 0 : -0.022;
    }, an[0][0], top, { righe: 40 }), pe);
    const sotG = gi && !gi.man, manG = sotG && !gi.sm;
    const B = {}, man = l.ab ? ab.sb || ab.ml || ab.sardo ? { ma: ab.sardo || ab.ml ? 1 : 0.4, sb: manG ? 0 : ab.sb || 0, m: ab.sardo ? T("#ffffff") : cs(l.ab, ab.k) } : ab.tuta ? { ma: 1, d: 0.05, m: cs(l.ab, "lucido") } : ab.sardoU ? { ma: 1, sb: manG ? 0 : 0.05, m: T("#ffffff") } : null : so.ma ? { ma: so.ma, sb: manG ? 0 : so.sb || 0, d: sotG ? 0.016 : so.d, m: so.mar ? T(l.so[1], "opaco", 1) : cs(l.so, so.k) } : null, gma = gi && !gi.sm && !gi.man ? { d: (gi.d || 0.034) + 0.016, m: cs(l.gi, gi.k), pium: gi.pium, ba: gi.ba } : null;
    for (const s of [-1, 1]) {
      const a = new THREE.Group(), b = new THREE.Group(), h = new THREE.Group();
      a.position.set(s * c.sp[0], c.sp[1] - 0.042 * dd, 0);
      b.position.y = -S[2];
      const cop = gi && !gi.sm && !gi.man || man && man.ma > 0.5, cop1 = cop ? 0.84 : 1;
      h.position.y = -S[4];
      a.add(b);
      b.add(h);
      t.add(a);
      M(a, arto(S[0], S[1], S[2], 0.1), pe).scale.set(cop1, 1, cop1);
      M(b, arto(S[1] * 1.02, S[3], S[4], 0.12), pe).scale.set(cop1, 1, cop1);
      const gu = ex.guanti ? T(ex.guanti[1], "seta") : ab && ab.tuta ? T("#e8eaf0", "lucido") : pe, hr = S[3] * 1.06;
      const pal = M(h, Cap(hr * 0.78, hr * 1.15), gu, 0, -hr * 1.45, 0);
      pal.scale.set(0.62, 1, 1.12);
      for (let i = 0; i < 4; i++) {
        const f = M(h, Cap(hr * 0.23, hr * 1.35, 4, 8), gu, -s * hr * 0.05, -hr * (3.05 - Math.abs(i - 1.3) * 0.12), (i - 1.5) * hr * 0.44);
        f.rotation.z = -s * 0.14;
      }
      const po = M(h, Cap(hr * 0.26, hr * 0.95, 4, 8), gu, -s * hr * 0.25, -hr * 1.75, hr * 0.92);
      po.rotation.set(-0.5, 0, -s * 0.2);
      if (ex.guanti) M(b, arto(S[1], S[3], S[4], 0.1, 0.013, 1), gu).scale.y = 1;
      const manica = (m, d, gr) => {
        const lu = Math.min(1, m.ma * 2), l2 = m.ma > 0.5 ? (m.ma - 0.5) * 2 : 0;
        if (m.sb) {
          const q = M(a, Sp(S[0] * 1.35 + m.sb, 22, 16), m.m, 0, -S[2] * 0.2, 0);
          q.scale.set(1, 1.15, 1.05);
        }
        M(a, arto(S[0], S[1], S[2], 0.1, d + (m.sb ? 0.01 : 0), lu), m.m);
        if (l2) {
          M(b, arto(S[1] * 1.02, S[3], S[4], 0.1, d, l2 * 0.97, m.sb ? 0.025 : 0), m.m);
          M(b, Sp(S[1] * 1.03 + d, 20, 16), m.m);
        }
        if (gr && l2) M(b, new THREE.CylinderGeometry(S[3] + d + 8e-3, S[3] + d + 4e-3, 0.07, 18), m.m, 0, -S[4] * 0.95, 0);
      };
      if (man) manica(man, man.d || 0.016, so && !manG && (so.gr || so.col));
      if (gma) {
        manica({ ma: 1, m: gma.m }, gma.d + (man && man.d ? man.d * 0.6 : 0), gma.ba);
        if (gma.pium) for (let i = 0; i < 4; i++) {
          M(a, To(S[0] + 0.085, 0.032, 8, 20), gma.m, 0, -S[2] * (0.16 + i * 0.24), 0).rotation.x = Math.PI / 2;
          M(b, To(S[1] + 0.082, 0.03, 8, 20), gma.m, 0, -S[4] * (0.06 + i * 0.24), 0).rotation.x = Math.PI / 2;
        }
      }
      if (so && so.ane) for (let i = 0; i < 2; i++) M(b, To(S[1] + 0.012, 0.014, 6, 20), T("#4ae0ff", "luce"), 0, -S[4] * (0.25 + i * 0.4), 0).rotation.x = Math.PI / 2;
      B[s] = { a, b, h, hr };
    }
    const P = {}, pan = ab ? ab.tuta ? { l: 1, d: 0.055, m: cs(l.ab, "lucido") } : ab.sardoU ? { l: 0.62, d: 0.075, m: T("#ffffff") } : null : st.l ? { l: st.l, d: st.d, sv: st.sv, m: cs(l.st, st.k), ba: st.ba, pi: st.pi } : null, tac = sc.ta ? 0.17 : 0.03, ls = Q[2], le = Q[4];
    t.position.y += tac * 0.75 + 0.045;
    for (const s of [-1, 1]) {
      const a = new THREE.Group(), b = new THREE.Group(), f = new THREE.Group();
      a.position.set(s * c.anca, -0, 0);
      b.position.y = -ls;
      f.position.y = -le;
      a.add(b);
      b.add(f);
      t.add(a);
      const cg = pan && pan.l === 1 ? 0.86 : 1;
      const go = ab ? ab.l || 0 : st.g || 0, orlo = go * ga * (st && /asim|strascico/.test(st.tp || "") ? 0.5 : 1) - 0.025, kA = go ? orlo / ls : 0, kB = go ? Math.max(0, (orlo - ls) / le) : 0;
      if (kA < 1) M(a, kA > 0 ? artoDa(Q[0], Q[1], ls, 0.05, 0, kA) : arto(Q[0], Q[1], ls, 0.05), pe).scale.set(cg, 1, cg);
      if (kB < 0.97) M(b, kB > 0 ? artoDa(Q[1], Q[3], le, 0.16, 0, kB) : arto(Q[1] * 1, Q[3], le, 0.16), pe).scale.set(cg, 1, cg);
      if (!pan && !go) M(a, arto(Q[0], Q[1], ls, 0.05, 6e-3, adulto ? 0.24 : 0.42), sotto);
      if (pan) {
        M(a, arto(Q[0], Q[1], ls, 0.05, pan.d + 4e-3, Math.min(1, pan.l * 2), 0, 0.2 * dd), pan.m);
        if (pan.l > 0.5) M(b, Sp(Q[1] * 1.03 + pan.d + 4e-3, 20, 16), pan.m);
        if (pan.l > 0.5) M(b, arto(Q[1], lerp(Q[3], Q[1], pan.d > 0.02 ? 0.35 : 0.1), le, 0.05, pan.d + 4e-3, (pan.l - 0.5) * 2 * 0.98, pan.sv), pan.m);
        if (pan.ba) M(b, new THREE.CylinderGeometry(Q[3] + 0.05, Q[3] + 0.035, 0.08, 18), pan.m, 0, -le * 0.96, 0);
        if (pan.pi) {
          const q = M(a, new THREE.BoxGeometry(8e-3, ls * 0.86, 0.012), pan.m, 0, -ls * 0.52, Q[0] * 0.86 + pan.d);
          q.rotation.x = 0.055;
        }
      }
      if (ab && ab.sardoU) M(b, arto(Q[1], Q[3], le, 0.16, 0.014), T("#1c1c22"));
      if (ab && (ab.sardo || ab.sb) && !adulto && !sc.gm && kB < 0.97) M(b, artoDa(Q[1], Q[3], le, 0.16, 8e-3, kB), T("#ffffff"));
      const m = cs(l.sc, sc.k), zl = Q[3] * 3.1, w = Q[3] * 1;
      const cal = M(f, Sp(w, 20, 14), sc.sa ? pe : m, 0, -0.01, -5e-3);
      cal.scale.set(0.95, 0.95, 1.05);
      const pu = M(f, Sp(w, 22, 16), sc.sa ? pe : m, 0, -0.045, zl * 0.42);
      pu.scale.set(1.02, 0.6, 1.85);
      if (sc.ta) {
        pu.rotation.x = 0.42;
        pu.position.y -= 0.075;
        M(f, new THREE.CylinderGeometry(0.022, 0.012, 0.18, 10), m, 0, -0.12, -0.03);
      }
      const su = M(f, Cap(w * 0.98, zl * 0.78, 5, 16), T(sc.su || l.sc[1], "opaco"), 0, sc.ta ? -0.135 : -0.088 - (sc.al ? 0.012 : 0), zl * 0.36);
      su.rotation.x = Math.PI / 2 + (sc.ta ? 0.42 : 0);
      su.scale.set(1.04, 1, sc.al ? 0.36 : 0.22);
      if (sc.sa) for (const z of [0.25, 0.62]) {
        const q = M(f, To(w * 1, 0.017, 6, 18, Math.PI), m, 0, -0.05, zl * z);
        q.scale.set(1.04, 0.72, 1);
      }
      if (sc.gm) {
        const gl = le * sc.gm, q = M(b, new THREE.CylinderGeometry(lerp(Q[3], Q[1] * 1.12, sc.gm) + 0.024, Q[3] + 0.024, gl, 22), m, 0, -le + gl / 2 - 0.02, 0);
        q;
        if (sc.gr) for (let i = 0; i < 3; i++) M(b, To(Q[3] + 0.045, 0.026, 8, 20), m, 0, -le + 0.05 + i * gl * 0.36, 0).rotation.x = Math.PI / 2;
      }
      if (!sc.sa && !sc.ta && !sc.ba && !sc.gm) for (let i = 0; i < 3; i++) M(f, Cap(8e-3, w * 0.8, 3, 6), T("#f4f4f4"), 0, 5e-3 - i * 0.012, zl * (0.24 + i * 0.12)).rotation.z = Math.PI / 2;
      P[s] = { a, b, f };
    }
    const gonna = (l0, o, n, m, sir2, tp) => {
      const h = l0 * ga, y1 = c.vita, a2 = [[-h, o, o * 0.82, o * 0.86], [-h * 0.6, sir2 ? 0.315 : lerp(an[2][1] + 0.03, o, 0.62), sir2 ? 0.215 : lerp(an[2][2] + 0.03, o * 0.82, 0.62), sir2 ? 0.225 : lerp(an[2][3] + 0.03, o * 0.86, 0.62)], [-h * 0.25, lerp(an[2][1] + 0.028, sir2 ? an[2][1] : o, sir2 ? 0.2 : 0.27), lerp(an[2][2] + 0.03, sir2 ? an[2][2] : o * 0.82, 0.27), lerp(an[2][3] + 0.03, sir2 ? an[2][3] : o * 0.86, 0.27)], [an[2][0], an[2][1] + 0.02, an[2][2] + 0.024, an[2][3] + 0.024], [an[3][0], an[3][1] + 0.03, an[3][2] + 0.03, an[3][3] + 0.03], [y1, an[4][1] + 0.03, an[4][2] + 0.03, an[4][3] + 0.03]];
      const bz = { righe: 30, n: Math.max(48, n * 5), pieghe: n, amp: n > 18 ? 0.035 : 0.07, uu: 6 };
      if (tp === "tubo") {
        a2[0] = [-h, an[2][1] * 0.93, an[2][2] * 1.12, an[2][3] * 0.98];
        a2[1] = [-h * 0.6, an[2][1] * 0.98, an[2][2] * 1.08, an[2][3] * 1];
        a2[2] = [-h * 0.25, an[2][1] + 0.016, an[2][2] + 0.024, an[2][3] + 0.02];
      }
      if (tp === "palla") {
        a2[0] = [-h, o * 0.62, o * 0.54, o * 0.58];
        a2[1] = [-h * 0.62, o * 1.02, o * 0.86, o * 0.9];
        a2[2] = [-h * 0.12, o * 0.92, o * 0.76, o * 0.8];
      }
      if (tp === "balze") {
        M(gn, guscio(a2, 0, -h * 0.9, y1, { righe: 20, n: 48 }), m);
        for (let i = 0; i < 4; i++) {
          const yb = lerp(an[2][0] * 0.2, -h, (i + 1) / 4), yt = yb + h * 0.34;
          M(gn, guscio(a2, (u) => 0.012 + Math.pow(1 - u, 1.4) * 0.075, yb, yt, { righe: 9, n: 100, pieghe: 15 + i * 2, amp: 0.075, uu: 6 }), m);
        }
        return;
      }
      if (tp === "tutu") {
        for (let i = 0; i < 5; i++) {
          const g0 = h * (0.12 + i * 0.2), a3 = [[-g0, o - i * 0.035, (o - i * 0.035) * 0.92, (o - i * 0.035) * 0.95], [an[2][0] * 0.55 - i * 0.02, an[2][1] + 0.14, an[2][2] + 0.16, an[2][3] + 0.16], [an[2][0] + 0.05, an[2][1] + 0.024, an[2][2] + 0.03, an[2][3] + 0.03], a2[4], a2[5]];
          M(gn, guscio(a3, i * -4e-3, -g0, i ? an[2][0] : y1, { righe: 16, n: 130, pieghe: 24 + i * 2, amp: 0.05, uu: 6 }), i % 2 ? T(mescola(m.c, "#ffffff", 0.45), "seta") : m);
        }
        return;
      }
      const gg = guscio(a2, 0, -h, y1, bz);
      if (tp === "asim" || tp === "strascico") {
        const q = gg.attributes.position;
        for (let i = 0; i < q.count; i++) {
          const y = q.getY(i), k = (y1 - y) / (y1 + h), a = Math.atan2(q.getX(i), q.getZ(i));
          if (tp === "asim") {
            const v = Math.pow(0.5 + 0.5 * Math.cos(a - 0.75), 3);
            q.setY(i, y + v * k * k * h * 0.5);
          } else {
            const v = Math.pow(0.5 - 0.5 * Math.cos(a), 1.6);
            q.setY(i, y - v * k * k * (ga * 0.93 - h));
            q.setZ(i, q.getZ(i) - v * Math.pow(k, 3) * 0.34 * dd);
          }
        }
        gg.computeVertexNormals();
      }
      return M(gn, gg, m);
    }, gn = new THREE.Group();
    t.add(gn);
    {
      const go = ab ? ab.l || 0 : st.g || 0;
      if (go) {
        const f = M(gn, new THREE.CircleGeometry(1, 28), T(mescola((ab ? l.ab : l.st)[1], "#1a1020", 0.35)), 0, -go * ga * 0.3, 0);
        f.rotation.x = Math.PI / 2;
        f.scale.set(an[2][1] * 0.97, an[2][2] * 1, 1);
      }
    }
    let lunga = 0, sir = 0;
    const cinta = (m, d) => M(t, guscio(an, d || 0.03, c.vita - 0.03, c.vita + 0.03, { righe: 3 }), m), ysp = c.sp[1];
    if (ab) {
      const m = cs(l.ab, ab.k);
      if (ab.tuta) {
        M(t, guscio(an, 0.055, an[0][0], ysp * 1.12), m);
        cinta(T("#8a8f9a", "lucido"), 0.075);
        M(t, new THREE.BoxGeometry(0.2 * dd, 0.14 * dd, 0.05), T("#e8eaf0", "lucido"), 0, ysp * 0.78, an[6][2] + 0.07);
        ["#e3342f", "#ffc62b", "#4ae0ff"].forEach((q, i) => M(t, Sp(0.016, 8, 6), T(q, "luce"), (i - 1) * 0.05 * dd, ysp * 0.79, an[6][2] + 0.1));
        M(t, To(an[an.length - 2][1] + 0.05, 0.03), T("#8a8f9a", "oro"), 0, collo + 0.03, 0).rotation.x = Math.PI / 2;
      } else if (ab.sardoU) {
        M(t, guscio(an, 0.03, 0, ysp * 1.13), T("#ffffff"));
        M(t, guscio(an, 0.05, c.vita * 0.8, ysp * 1.1, { apri: 0.5 }), m);
        M(t, guscio([[-0.24 * dd, an[2][1] + 0.17 * dd, an[2][2] + 0.17 * dd, an[2][3] + 0.17 * dd], [an[2][0], an[2][1] + 0.09, an[2][2] + 0.09, an[2][3] + 0.09], [an[3][0], an[3][1] + 0.07, an[3][2] + 0.07, an[3][3] + 0.07], [c.vita, an[4][1] + 0.055, an[4][2] + 0.055, an[4][3] + 0.055]], 0, -0.24 * dd, c.vita, { pieghe: 22, amp: 0.06, n: 132 }), T("#1c1c22"));
        cinta(T("#e3342f", "seta"), 0.075);
        M(t, Sp(0.022), T("#e8c04a", "oro"), 0, ysp * 1.04, an[8] ? an[8][2] + 0.03 : 0.15);
      } else {
        const y1 = ab.a * ysp * 1.04;
        M(t, guscio(an, 0.018, c.vita - 0.05, y1, { scollo: ab.a < 0.95 ? 0.05 : 0 }), ab.sardo ? T("#ffffff") : m);
        gonna(ab.l, ab.o * dd, ab.n, m, ab.sir);
        lunga = ab.l;
        sir = ab.sir;
        if (ab.a < 0.96) for (const s of [-1, 1]) M(t, tubo([[s * an[6][1] * 0.52, y1 - 0.03, an[7][2] + 0.01], [s * an[8 > an.length - 1 ? 7 : 8][1] * 0.62, ysp * 1.055, 0.03], [s * an[6][1] * 0.5, y1 - 0.02, -an[7][3] - 0.01]], 0.014), m);
        if (ab.sardo) {
          M(t, guscio(an, 0.036, c.vita * 0.9, ysp * 0.86, { apri: 0.36 }), T("#7a1424", "seta"));
          M(gn, guscio([[-ga * ab.l, ab.o * dd, ab.o * dd * 0.82, 0.1], [-ga * ab.l * 0.6, lerp(an[2][1] + 0.03, ab.o * dd, 0.62), lerp(an[2][2] + 0.03, ab.o * dd * 0.82, 0.62), 0.1], [-ga * ab.l * 0.25, lerp(an[2][1] + 0.028, ab.o * dd, 0.27), lerp(an[2][2] + 0.03, ab.o * dd * 0.82, 0.27), 0.1], [an[2][0], an[2][1] + 0.02, an[2][2] + 0.024, 0.1], [an[3][0], an[3][1] + 0.018, an[3][2] + 0.02, 0.1], [c.vita, an[4][1] + 0.016, an[4][2] + 0.016, 0.1]], 0.03, -ga * ab.l * 0.8, c.vita, { arco: 0.62, n: 30 }), T("#1c1c22", "seta"));
          M(t, To(0.13 * dd, 0.012), T("#e8c04a", "oro"), 0, collo - 0.03, 0.03).rotation.x = 1.15;
        }
        if (ab.sardo || ab.ml) cinta(T("#e8c04a", "oro"), 0.044);
      }
    } else {
      const yv = an[3][0] + 0.13 * dd, den = so.bot || so.k === "seta" || so.dv || st.g, m = so.mar ? T(l.so[1], "opaco", 1) : cs(l.so, so.k), d0 = sotG ? den ? 0.02 : 0.037 : so.d || 0.02, y0 = so.da !== void 0 ? c.vita + so.da : st.g ? c.vita - 0.06 : den ? yv - 0.02 : an[2][0] + 0.03, d = den || sotG || so.da !== void 0 ? d0 : (u) => d0 + 8e-3 + Math.pow(1 - u, 3) * 0.024, y1 = so.a ? so.a * ysp * 1.06 : ysp * 1.145;
      M(t, guscio(an, d, y0, y1, { scollo: so.sc || (so.dv ? 0 : 0.035) }), m);
      if (so.a < 1) for (const s of [-1, 1]) M(t, tubo([[s * an[6][1] * 0.55, y1 - 0.04, an[7][2] + 6e-3], [s * an[7][1] * 0.6, ysp * 1.06, 0.03], [s * an[6][1] * 0.52, y1 - 0.02, -an[7][3] - 0.012]], cat === "uomo" ? 0.03 : 0.02), m);
      if (so.dv) M(t, guscio(an, 0.018, ysp * 1.08, collo + 0.1 * dd, { righe: 8 }), m);
      if (so.gr && !sotG) M(t, guscio(an, d0 + 0.036, y0 - 0.01, y0 + 0.07, { righe: 3 }), m);
      if (so.cap && !manG) {
        const q = M(t, To(0.13 * dd + 0.02, 0.055 * dd), m, 0, collo - 0, -0.06);
        q.rotation.x = 1.25;
      }
      if (so.col || so.mar) for (const s of [-1, 1]) {
        const q = M(t, Cap(0.036 * dd, 0.1 * dd), so.mar ? T("#1b2350") : T(l.so[1]), s * 0.07 * dd, collo - 0.045 * dd, an[an.length - 2][2] + 0.035 * dd);
        q.rotation.set(-0.5, 0, s * 0.75);
        q.scale.z = 0.35;
      }
      if (so.bot) for (let i = 0; i < 5; i++) {
        const y = lerp(c.vita, ysp * 0.96, i / 4);
        M(t, Sp(0.011, 8, 6), T(chiaro(l.so[1]) ? "#5a5f6a" : "#ffffff"), 0, y, zAt(an, y, 2) + d0 + 4e-3);
      }
      if (st.g) {
        gonna(st.g, st.tp === "tubo" || !st.n ? st.o * (adulto ? 1 : 0.76) : st.o * dd, st.n, cs(l.st, st.k), st.sir, st.tp);
        lunga = st.g;
        sir = st.sir || (st.tp === "tubo" ? 1 : 0);
        if (st.bot) for (let i = 0; i < 5; i++) M(gn, Sp(0.014, 8, 6), T("#e8c04a", "oro"), 0, lerp(c.vita - 0.06, -ga * st.g * 0.82, i / 4), 0.032 + (i < 1 ? an[4][2] : i < 2 ? an[3][2] : lerp(an[2][2], st.o * 0.82 * (adulto ? 1 : 0.76), (i - 1) / 3)));
      } else {
        M(t, guscio(an, Math.min(0.026, st.d) + 4e-3, an[0][0], yv, { righe: 16 }), pan.m);
        if (den || so.da !== void 0) M(t, guscio(an, Math.min(0.026, st.d) + 0.011, yv - 0.05 * dd, yv, { righe: 2 }), st.ba || st.k === "seta" && l.sc[0] !== "mocassini" ? pan.m : T("#5a3420", "lucido"));
      }
    }
    if (gi) {
      const m = cs(l.gi, gi.k), sp2 = (gi.d || 0.038) + (ab && ab.sardo ? 0.03 : ab && ab.tuta ? 0.05 : 0.022);
      if (gi.man) {
        M(t, guscio([[-ga * 0.82, an[2][1] + 0.3 * dd, 0.02, an[2][3] + 0.42 * dd], [c.vita, an[4][1] + 0.16 * dd, 0.02, an[4][3] + 0.16 * dd], [ysp * 0.95, an[7][1] + 0.1 * dd, 0.02, an[7][3] + 0.07], [ysp * 1.12, an[an.length - 3][1] + 0.03, 0.06, an[an.length - 3][3] + 0.03]], 0, -ga * 0.82, ysp * 1.12, { apri: 1.55, pieghe: 14, amp: 0.05, n: 64, righe: 26 }), m);
        for (const s of [-1, 1]) M(t, Sp(0.03), T("#e8c04a", "oro"), s * 0.1 * dd, ysp * 1.06, an[7][2] - 0.01);
      } else {
        const lu = gi.lu ? -ga * gi.lu : gi.da * k1, a3 = gi.lu ? [[-ga * gi.lu, an[2][1] + (0.06 + gi.lu * 0.2) * dd, an[2][2] + (0.06 + gi.lu * 0.22) * dd, an[2][3] + (0.06 + gi.lu * 0.26) * dd], [-0.32 * dd, an[2][1] + 0.15 * dd, an[2][2] + 0.18 * dd, an[2][3] + 0.17 * dd]].slice(0, gi.lu > 0.4 ? 2 : 1).concat(an.slice(2)) : an;
        M(t, guscio(a3, sp2, gi.lu ? lu : Math.max(an[0][0] + 0.02, lu), ysp * (gi.sm ? 1.06 : 1.115), { apri: gi.d ? 0.16 : 0.3, righe: 28 }), m);
        if (gi.pium) for (let i = 0; i < 6; i++) {
          const y = lerp(0.12 * k1, ysp * 0.98, i / 5);
          M(t, guscio(an, (u) => sp2 + Math.sin(u * Math.PI) * 0.045, y - 0.075 * k1, y + 0.075 * k1, { apri: 0.16, righe: 6 }), m);
        }
        if (gi.ba) M(t, guscio(an, sp2 + 4e-3, gi.da * k1 - 0.02, gi.da * k1 + 0.06, { apri: 0.14, righe: 3 }), T("#2a2f3a"));
        if (gi.bv) for (const s of [-1, 1]) {
          const q = M(t, Cap(0.05 * dd, 0.3 * k1), m, s * 0.115 * dd, ysp * 0.9, an[7][2] + sp2 - 0.01);
          q.rotation.set(-0.12, s * 0.3, s * -0.32);
          q.scale.z = 0.24;
        }
        if (gi.cap) {
          const q = M(t, To(0.14 * dd + 0.02, 0.06 * dd), m, 0, collo, -0.07);
          q.rotation.x = 1.25;
        }
        for (let i = 0; i < 3; i++) if (!gi.pium) {
          const y = lerp(c.vita * 0.75, ysp * 0.68, i / 2);
          M(t, Sp(0.015, 8, 6), T(chiaro(l.gi[1]) ? "#5a4a3a" : "#e8d6b4", "lucido"), 0.105 * dd, y, zAt(an, y, 2) + sp2 + 0);
        }
      }
    }
    const H = new THREE.Group(), R = c.testa;
    H.position.set(0, top + R * 0.6, 0.02);
    t.add(H);
    const VI = viso(H, R, l, cat, pe, fem, adulto);
    capelli(H, R, l, ex, fem, adulto);
    extra(l, ex, { H, R, t, B, c, an, dd, ysp, collo, adulto, gi: gi ? (gi.d || 0.034) + 0.02 : so && so.d ? so.d : 0.02 });
    if (gi && gi.lu > 0.4) lunga = Math.max(lunga, 0.71);
    const A = { t, H, B, P, gn, VI, R, str: !!(st && st.g && !st.n), lunga, sir, ga: t.position.y, cat, alt: t.position.y + H.position.y + R * 1.05 };
    r.userData = A;
    DET = 1;
    if (LEG) {
      fondiL(r);
      A.svelto = true;
    } else fondi(r, opz.ombre);
    return r;
  }
  function zAt(an, y, k) {
    for (let i = 1; i < an.length; i++) if (y <= an[i][0]) return lerp(an[i - 1][k], an[i][k], (y - an[i - 1][0]) / (an[i][0] - an[i - 1][0]));
    return an[an.length - 1][k];
  }
  const LX = 0.79, LZ = 0.9;
  function sup(x, y) {
    return Math.sqrt(Math.max(0.02, 1 - x / LX * (x / LX) - y * y)) * LZ;
  }
  function viso(H, R, l, cat, pe, fem, adulto) {
    const VI = { ap: {}, ch: {}, so: {}, bo: [] }, gr = () => {
      const g2 = new THREE.Group();
      H.add(g2);
      return g2;
    };
    const g = Sp(R, 56, 42), q = g.attributes.position;
    for (let i = 0; i < q.count; i++) {
      let x = q.getX(i) / R, y = q.getY(i) / R, z = q.getZ(i) / R;
      const d = Math.max(0, -y - 0.08), k = cat === "uomo" ? 0.3 : adulto ? 0.54 : 0.26;
      x *= LX * (1 - d * d * k);
      z *= z > 0 ? LZ * (1 - d * d * 0.1) : LZ * (1.04 - d * 0.42);
      if (y < 0) y *= 1 + d * 0.09;
      q.setXYZ(i, x * R, y * R, z * R);
    }
    g.computeVertexNormals();
    {
      const n = q.count, cc = new Float32Array(n * 3), a = new THREE.Color(PELLE[l.pe]), b = new THREE.Color("#e0525c"), z = new THREE.Color(), fo = cat === "uomo" ? 0.07 : adulto ? 0.26 : 0.32;
      for (let i = 0; i < n; i++) {
        const X = Math.abs(q.getX(i)) / R, Y = q.getY(i) / R, Z = q.getZ(i), d = Math.hypot((X - 0.45) / 0.24, (Y + 0.3) / 0.19);
        z.copy(a);
        if (Z > 0 && d < 1) z.lerp(b, fo * (1 - d * d));
        cc[i * 3] = z.r;
        cc[i * 3 + 1] = z.g;
        cc[i * 3 + 2] = z.b;
      }
      g.setAttribute("color", new THREE.BufferAttribute(cc, 3));
    }
    M(H, g, pe);
    const oc = cat === "donna" ? 0.162 : adulto ? 0.145 : 0.17, ey = adulto ? -0.02 : -0.07, ex = 0.315, cg = T(l.ca[1]), sc = T("#241614");
    for (const s of [-1, 1]) {
      const e = new THREE.Group();
      H.add(e);
      e.position.set(s * ex * R, ey * R, (sup(ex, ey) - 0.035) * R);
      e.rotation.y = s * 0.3;
      const b = M(e, Sp(R * oc, 20, 14), T("#ffffff", "lucido"));
      b.scale.set(1, fem ? 0.78 : 0.68, 0.42);
      const zi = R * oc * 0.4;
      const ir = M(e, new THREE.CylinderGeometry(R * oc * 0.55, R * oc * 0.55, 4e-3, 22), T(OCCHI[l.oc], "lucido"), -s * R * 0.012, 0, zi);
      ir.rotation.x = Math.PI / 2;
      ir.scale.z = 0.98;
      const pp = M(e, new THREE.CylinderGeometry(R * oc * 0.29, R * oc * 0.29, 4e-3, 16), T("#120c0e", "lucido"), -s * R * 0.012, 0, zi + 3e-3);
      pp.rotation.x = Math.PI / 2;
      M(e, Sp(R * oc * 0.12, 8, 6), T("#ffffff", "luce"), R * oc * 0.16, R * oc * 0.22, zi + 5e-3);
      const h = oc * (fem ? 0.78 : 0.68);
      {
        const w = M(e, new THREE.SphereGeometry(R * oc * 1.06, 20, 8, 0, TAU, 0, 1.12), l.om && adulto ? T(OMBRA[l.om], "seta") : pe);
        w.scale.set(1.04, h / oc * 1.06, 0.5);
        w.rotation.x = 0.1;
      }
      M(e, tubo([[-R * oc * 1, R * h * 0.08, R * oc * 0.12], [-R * oc * 0.5, R * h * 0.86, R * oc * 0.36], [R * oc * 0.3, R * h * 0.94, R * oc * 0.38], [R * oc * 1.02, R * h * 0.16, R * oc * 0.12]], R * (fem ? 0.022 : 0.015)), sc);
      if (cat === "donna") for (let i = 0; i < 3; i++) {
        const a = 0.55 + i * 0.2, x = s * Math.cos(a) * oc * 1, y = Math.sin(a) * h * 0.95;
        M(e, tubo([[x * R, y * R, R * oc * 0.22], [x * R * 1.28, y * R * 1.32, R * oc * 0.24]], R * 95e-4, 3), sc);
      }
      VI.ap[s] = e;
      {
        const c = gr();
        c.position.copy(e.position);
        c.rotation.copy(e.rotation);
        const w = M(c, Sp(R * oc * 1.03, 20, 14), l.om && adulto ? T(OMBRA[l.om], "seta") : pe);
        w.scale.set(1.03, h / oc * 0.98, 0.5);
        M(c, tubo([[-R * oc * 1, -R * h * 0.1, R * oc * 0.16], [0, -R * h * 0.42, R * oc * 0.5], [R * oc * 1, -R * h * 0.1, R * oc * 0.16]], R * (fem ? 0.024 : 0.018)), sc);
        c.visible = false;
        VI.ch[s] = c;
      }
      const so = VI.so[s] = gr(), by = ey + (adulto ? 0.225 : 0.245);
      M(so, tubo([[s * R * 0.15, R * (by + 5e-3), R * (sup(0.14, by) + 0.01)], [s * R * 0.32, R * (by + 0.045), R * (sup(0.32, by) + 0.012)], [s * R * 0.5, R * (by - 0.03), R * (sup(0.5, by) + 8e-3)]], R * (cat === "uomo" ? 0.034 : fem ? 0.019 : 0.024)), cg);
      const o = M(H, Sp(R * 0.16, 16, 12), pe, s * R * LX * 0.985, -R * 0.08, -R * 0.03);
      o.scale.set(0.38, 1.12, 0.68);
    }
    const nl = adulto ? 1 : 0.72;
    const po = M(H, Cap(R * (cat === "donna" ? 0.044 : 0.055), R * 0.24 * nl), pe, 0, -R * 0.14, R * (LZ - 0.025));
    po.rotation.x = -0.22;
    M(H, Sp(R * 0.09 * (cat === "uomo" ? 1.12 : adulto ? 0.84 : 1), 14, 10), pe, 0, -R * (adulto ? 0.29 : 0.26), R * (LZ + 0.03));
    for (const s of [-1, 1]) M(H, Sp(R * 0.058, 10, 8), pe, s * R * 0.075, -R * (adulto ? 0.305 : 0.275), R * (LZ - 0.015));
    const lc = l.la && adulto ? LABBRA[l.la] : mescola(PELLE[l.pe], "#b8404a", 0.42), ly = adulto ? -0.535 : -0.51, lz = sup(0, ly) + 0.012, lw = cat === "uomo" ? 0.2 : adulto ? 0.185 : 0.16, lt = fem && adulto ? 0.042 : 0.026, lm = T(lc, l.la ? "seta" : "pelle");
    const b0 = gr();
    VI.bo.push(b0);
    M(b0, tubo([[-R * lw, R * (ly + 0.052), R * (lz - 0.055)], [-R * lw * 0.45, R * (ly + 0.034), R * (lz - 5e-3)], [0, R * (ly + 0.022), R * (lz + 4e-3)], [R * lw * 0.45, R * (ly + 0.034), R * (lz - 5e-3)], [R * lw, R * (ly + 0.052), R * (lz - 0.055)]], R * lt), lm);
    M(b0, tubo([[-R * lw * 0.88, R * (ly + 0.034), R * (lz - 0.05)], [0, R * (ly - 0.04), R * (lz + 0)], [R * lw * 0.88, R * (ly + 0.034), R * (lz - 0.05)]], R * lt * 1.12), lm);
    {
      const scu = T("#5a1420"), bi = T("#ffffff", "lucido"), li = T("#f0708a", "seta"), b1 = gr(), b2 = gr(), b3 = gr();
      VI.bo.push(b1, b2, b3);
      for (const b of [b1, b3]) {
        const o = M(b, Sp(R * lw, 22, 14), scu, 0, R * (ly - 0.015), R * (lz - 0.05));
        o.scale.set(1.12, 0.62, 0.34);
        const a = M(b, To(R * lw, R * lt * 0.95, 8, 30), lm, 0, R * (ly - 0.015), R * (lz - 0.03));
        a.scale.set(1.12, 0.62, 1);
        const d = M(b, Sp(R * lw * 0.9, 18, 10), bi, 0, R * (ly + 0.045), R * (lz - 0.035));
        d.scale.set(1, 0.24, 0.32);
      }
      const q2 = M(b3, Sp(R * lw * 0.55, 16, 12), li, 0, R * (ly - 0.13), R * (lz + 0.015));
      q2.scale.set(1, 1.35, 0.34);
      const k = M(b2, To(R * 0.058, R * 0.04, 10, 22), lm, 0, R * ly, R * (lz + 0.03));
      k.scale.set(1.05, 0.95, 1.2);
      VI.bo.slice(1).forEach((b) => {
        b.visible = false;
      });
    }
    if (l.vi) {
      const P2 = (x, y, r, c) => M(H, Sp(R * r, 10, 8), T(c), s0 * R * x, R * y, R * (sup(x, y) - 0.012)).scale.set(1, 1, 0.4);
      let s0 = 1;
      for (s0 of [-1, 1]) {
        if (l.vi === 1) [[0.46, -0.24, 0.04, "#ffc62b"], [0.54, -0.12, 0.028, "#ff5fa2"], [0.4, -0.36, 0.028, "#4ab8e8"]].forEach((v) => P2(...v));
        if (l.vi === 2) {
          P2(0.42, -0.2, 0.09, "#8a4ae0");
          P2(0.36, -0.36, 0.065, "#ff5fa2");
          P2(0.5, -0.33, 0.05, "#4ab8e8");
        }
        if (l.vi === 3) for (let i = 0; i < 3; i++) M(H, tubo([[s0 * R * 0.27, -R * (0.36 + i * 0.05), R * sup(0.27, -0.38)], [s0 * R * 0.6, -R * (0.27 + i * 0.12), R * (sup(0.6, -0.34) + 0.01)]], R * 0.011, 4), T("#2a1a1a"));
      }
      if (l.vi === 3) M(H, Sp(R * 0.062, 10, 8), T("#ff7a9a"), 0, -R * 0.26, R * (LZ + 0.075));
    }
    return VI;
  }
  function mescola(a, b, t) {
    const x = new THREE.Color(a).lerp(new THREE.Color(b), t);
    return "#" + x.getHexString();
  }
  function capelli(H, R, l, ex, fem, adulto) {
    const k = l.ca[0], m = T(l.ca[1], "pelle"), co = ex.lana || ex.casco || ex.punta || ex.berretto || ex.marinaio || ex.paglia, F = 0.86, cio = (p, r, n) => M(H, tubo(p.map((q) => [q[0] * F * R, q[1] * R, q[2] * 0.97 * R]), r * R, n || 12), m), pal = (x, y, z, r, a, b, c) => M(H, Sp(R * r, 16, 12), m, x * F * R, y * R, z * R).scale.set(a || 1, b || 1, c || 1);
    const cappa = (vol, fr, te, la, nu, pr) => {
      const n = sg(72, 30), q = sg(26, 9), pos = [], ix = [], cc = [], ch = new THREE.Color(l.ca[1]), sc = ch.clone().multiplyScalar(0.72), z = new THREE.Color(), P = [[0, fr], [0.5, fr - 0.03], [0.95, te], [1.28, la], [1.62, la - 0.02], [2, nu * 0.75], [Math.PI, nu]], lim = (a) => {
        a = Math.abs(a);
        for (let i = 1; i < P.length; i++) if (a <= P[i][0]) {
          let t = (a - P[i - 1][0]) / (P[i][0] - P[i - 1][0]);
          t = t * t * (3 - 2 * t);
          return lerp(P[i - 1][1], P[i][1], t);
        }
        return nu;
      };
      for (let r0 = 0; r0 <= q; r0++) for (let i = 0; i <= n; i++) {
        const a = i / n * TAU - Math.PI, u = r0 / q, th = lerp(0, Math.acos(Math.max(-0.95, lim(a))), u), y = Math.cos(th), s = Math.sin(th), sp = 1.012 + vol * Math.pow(Math.sin(Math.min(1, (1 - u) * 1.7 + 0.12) * Math.PI / 2), 0.8), gr = Math.sin(a * 23 + Math.sin(th * 5) * 0.8) * 7e-3 * Math.min(1, u * 3), so = pr !== void 0 ? -0.035 * Math.exp(-Math.pow((Math.sin(a) * s - pr) / 0.045, 2)) * (Math.cos(a) * s > -0.25 ? 1 : 0) : 0, k2 = sp + gr + so;
        pos.push(Math.sin(a) * s * LX * k2 * R * 1.02, y * k2 * R, Math.cos(a) * s * LZ * (Math.cos(a) < 0 ? 1.04 : 1) * k2 * R);
        z.copy(ch).lerp(sc, Math.min(1, 0.5 - gr * 60 + (so < -0.01 ? 0.6 : 0)));
        cc.push(z.r, z.g, z.b);
      }
      for (let r0 = 0; r0 < q; r0++) for (let i = 0; i < n; i++) {
        const a = r0 * (n + 1) + i, b = a + n + 1;
        ix.push(a, b, a + 1, b, b + 1, a + 1);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("color", new THREE.Float32BufferAttribute(cc, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
      g.setIndex(ix);
      g.computeVertexNormals();
      return M(H, g, m);
    };
    {
      const F0 = adulto ? 0.6 : 0.56;
      if (co) cappa(0.03, F0, 0.3, -0.15, -0.62);
      else if (k === "corti") cappa(0.07, F0, 0.34, -0.12, -0.5);
      else if (k === "cresta") cappa(0.02, F0, 0.36, -0.05, -0.45);
      else if (k === "ciuffo") cappa(0.06, F0, 0.36, -0.2, -0.52);
      else if (k === "riga") cappa(0.1, F0 - 0.02, 0.32, -0.14, -0.52, -0.36);
      else if (k === "spettinati") cappa(0.09, F0 - 0.04, 0.3, -0.12, -0.5);
      else if (k === "ricci") cappa(0.08, F0, 0.3, -0.1, -0.6);
      else if (k === "coda" || k === "chignon") cappa(0.085, F0, 0.32, -0.04, -0.55);
      else if (k === "codini" || k === "treccia") cappa(0.06, F0, 0.34, 0, -0.58, 0);
      else cappa(0.1, F0, 0.34, -0.3, -0.7, k === "caschetto" ? void 0 : 0.12);
    }
    const riga = (w, l0) => {
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) cio([[s * 0.72 + 0.1 * (i === 0 ? 1 : 0) * (s < 0 ? 1 : 0), 0.72 - i * 0.02, 0.5 - i * 0.2], [s * 0.98, 0.42, 0.42 - i * 0.18], [s * 1.1, 0, 0.3 - i * 0.16], [s * 1.08, l0, 0.22 - i * 0.14]], w);
    }, lunghi = (len, on, n) => {
      for (let i = 0; i < n; i++) {
        const a = (i / (n - 1) - 0.5) * 3.9, x = Math.sin(a) * 1, z = -Math.cos(a) * 0.9 - 0.02, f = Math.sin(i * 2.1);
        cio([[x * 0.7, 0.66, z * 0.75], [x * 1.05, 0.12, z], [x * 1.12 + on * f, -len * 0.35, z * 1.05 - on * 0.6], [x * 1.12 - on * f, -len * 0.7, z * 1.05 + on * 0.5], [x * 1 + on * f * 0.6, -len, z * 0.98]], 0.165, 16);
      }
    };
    if (k === "lunghi" || k === "onde") {
      lunghi(k === "onde" ? 2.15 : 2.35, k === "onde" ? 0.13 : 0.02, 17);
      if (!co) riga(0.12, -0.35);
    }
    if (k === "caschetto") {
      lunghi(0.78, 0, 17);
      if (!co) {
        riga(0.12, -0.55);
        for (let i = 0; i < 7; i++) cio([[(i - 3) * 0.12, 1, 0.36], [(i - 3) * 0.2, 0.82, 0.78], [(i - 3) * 0.21, 0.42, 0.92 - Math.abs(i - 3) * 0.05]], 0.105);
      }
    }
    if (k === "coda" || k === "codini" || k === "chignon" || k === "treccia") {
      if (k === "coda") {
        pal(0, 1.02, -0.5, 0.2);
        M(H, To(R * 0.16, R * 0.055), T("#ff5fa2"), 0, R * 1.1, -R * 0.56).rotation.x = 1.1;
        for (let i = 0; i < 7; i++) {
          const a = i / 7 * TAU;
          cio([[0, 1.1, -0.56], [Math.cos(a) * 0.22, 1.42, -0.86 + Math.sin(a) * 0.1], [Math.cos(a) * 0.32, 0.7, -1.36 + Math.sin(a) * 0.16], [Math.cos(a) * 0.28 + 0.1, -0.35, -1.26 + Math.sin(a) * 0.12], [Math.cos(a) * 0.1 + 0.16, -1, -1.05]], 0.14, 16);
        }
      }
      if (k === "chignon") {
        pal(0, 0.95, -0.55, 0.38, 1, 0.9, 1);
        M(H, To(R * 0.27, R * 0.045), m, 0, R * 0.85, -R * 0.5).rotation.x = 1;
      }
      if (k === "treccia") for (let i = 0; i < 9; i++) pal(0.72 - i * 0.012, -0.42 - i * 0.24, 0.12 + i * 0.035 + i % 2 * 0.06, 0.19 - i * 9e-3, 1, 0.85, 1);
      if (k === "codini") for (const s of [-1, 1]) {
        pal(s * 1.02, 0.42, -0.3, 0.17);
        for (let i = 0; i < 4; i++) cio([[s * 1.02, 0.42, -0.3], [s * 1.38, 0.24 + i * 0.03, -0.3 + (i - 1.5) * 0.1], [s * 1.42, -0.3, -0.22 + (i - 1.5) * 0.08], [s * 1.28, -0.75, -0.15]], 0.105);
      }
    }
    if (k === "ricci") for (let i = 0; i < 96; i++) {
      const a = i * 2.4, y = 1 - i / 96 * (fem ? 1.6 : 1.15), q = Math.sqrt(Math.max(0, 1 - y * y)), z = Math.cos(a) * q, x = Math.sin(a) * q;
      if (z > 0.34 && y < 0.6 || co && y > 0.35) continue;
      const s = fem ? 1.2 : 1.08;
      pal(x * s * 1.05, y * s + 0.02, z * s * 0.98 - 0.05, 0.19);
    }
    if (k === "corti" && !co) for (let i = 0; i < 9; i++) cio([[(i - 4) * 0.13, 1.04, -0.05], [(i - 4) * 0.17, 0.96, 0.45], [(i - 4) * 0.17 + 0.05, 0.68, 0.74]], 0.1);
    if (k === "ciuffo" && !co) for (let i = 0; i < 9; i++) cio([[(i - 4) * 0.13, 0.76, 0.64], [(i - 4) * 0.13, 1.08, 0.72], [(i - 4) * 0.13 + 0.06, 1.24 - Math.abs(i - 4) * 0.02, 0.34], [(i - 4) * 0.12, 1.06, -0.25]], 0.115);
    if (k === "riga" && !co) for (let i = 0; i < 5; i++) cio([[-0.38, 0.93 - i * 0.02, 0.5 - i * 0.16], [0.02, 1.13, 0.52 - i * 0.17], [0.5, 1, 0.5 - i * 0.16], [0.86, 0.66, 0.34 - i * 0.14]], 0.115);
    if (k === "cresta" && !co) for (let i = 0; i < 9; i++) {
      const a = -0.55 + i * 0.3;
      const e = M(H, new THREE.ConeGeometry(R * 0.13, R * 0.55, 10), m, 0, Math.cos(a) * R * 1.16, Math.sin(-a) * R * -0 + -Math.sin(a) * R * 1 + R * 0.12);
      e.rotation.x = -a;
    }
    if (k === "spettinati" && !co) for (let i = 0; i < 26; i++) {
      const a = i * 2.4, q = Math.sqrt(i / 26) * 0.92, x = Math.sin(a) * q, z = Math.cos(a) * q * 0.92 - 0.08, y = Math.sqrt(Math.max(0, 1 - q * q));
      cio([[x * 0.86, y * 1.02, z], [x * 1.08 + 0.08, y * 1.12 + 0.05, z * 1.1 + 0.08], [x * 1.22 + 0.16, y * 1.08 - 0.05, z * 1.2 + 0.14]], 0.085, 6);
    }
  }
  function extra(l, ex, o) {
    const { H, R, t, B, an, dd, ysp, collo, c } = o, oro = T("#e8c04a", "oro"), C = (n, k) => T(ex[n][1], k, ex[n][2]), zc = zAt(an, ysp * 0.95, 2) + o.gi;
    if (ex.occhiali || ex.tondi) {
      const n = ex.occhiali ? "occhiali" : "tondi", y = o.adulto ? -0.02 : -0.07;
      for (const s of [-1, 1]) {
        const q = M(H, To(R * 0.2, R * 0.024, 8, 26), C(n, "lucido"), s * R * 0.32, R * y, R * (sup(0.32, y) + 0.1));
        q.rotation.y = s * 0.2;
        q.scale.set(1.08, ex.occhiali ? 0.82 : 1, 1);
        if (ex.occhiali) {
          const z = M(H, new THREE.CylinderGeometry(R * 0.2, R * 0.2, 6e-3, 24), T("#1a2030", "lucido"), s * R * 0.32, R * y, R * (sup(0.32, y) + 0.1));
          z.rotation.set(Math.PI / 2, 0, -s * 0.2, "YXZ");
          z.rotation.set(Math.PI / 2, 0, 0);
          z.scale.set(1.08, 1, 0.82);
        }
        M(H, tubo([[s * R * 0.52, R * y, R * 0.76], [s * R * 0.76, R * (y + 0.02), R * 0.4], [s * R * 0.8, R * y, 0]], R * 0.018), C(n, "lucido"));
      }
      M(H, tubo([[-R * 0.12, R * y, R * 0.98], [0, R * (y + 0.04), R * 1], [R * 0.12, R * y, R * 0.98]], R * 0.02), C(n, "lucido"));
    }
    const cupola = (m, s, g, y) => {
      const e = M(H, new THREE.SphereGeometry(R * s, 34, 18, 0, TAU, 0, g), m, 0, R * (y || 0.04), -R * 0.03);
      e.scale.set(0.87, 1, 0.98);
      e.rotation.x = -0.14;
      return e;
    };
    if (ex.paglia) {
      cupola(C("paglia"), 1.2, 1.15, 0.1);
      const e = M(H, new THREE.CylinderGeometry(R * 1.95, R * 2.02, 0.018, 40), C("paglia"), 0, R * 0.58, -R * 0.05);
      e.rotation.x = -0.14;
      const q = M(H, To(R * 1.07, R * 0.06), T("#7a1424"), 0, R * 0.64, -R * 0.05);
      q.rotation.x = Math.PI / 2 - 0.14;
      q.scale.set(0.89, 1, 1);
    }
    if (ex.berretto) {
      cupola(C("berretto"), 1.16, 1.4, 0.06);
      const e = M(H, Sp(R * 0.66, 24, 12), C("berretto"), 0, R * 0.33, R * 0.98);
      e.scale.set(0.98, 0.09, 0.92);
      e.rotation.x = 0.16;
    }
    if (ex.marinaio) {
      const e = M(H, new THREE.CylinderGeometry(R * 1.12, R * 0.93, R * 0.3, 34), T("#ffffff"), 0, R * 0.82, -R * 0.05);
      e.rotation.x = -0.16;
      const f = M(H, new THREE.CylinderGeometry(R * 0.94, R * 0.92, R * 0.2, 34), C("marinaio"), 0, R * 0.62, -R * 0.03);
      f.rotation.x = -0.16;
      const v = M(H, Sp(R * 0.5, 20, 10), T("#1c1c22", "lucido"), 0, R * 0.5, R * 0.84);
      v.scale.set(1.1, 0.1, 0.8);
      v.rotation.x = 0.35;
      M(H, Sp(R * 0.08), oro, 0, R * 0.68, R * 0.88);
    }
    if (ex.lana) {
      cupola(C("lana"), 1.18, 1.45, 0.05);
      const q = M(H, To(R * 1.1, R * 0.12), C("lana"), 0, R * 0.24, -R * 0.02);
      q.rotation.x = Math.PI / 2 - 0.14;
      q.scale.set(0.85, 0.96, 1);
      M(H, Sp(R * 0.24, 14, 10), T("#ffffff"), 0, R * 1.32, -R * 0.2);
    }
    if (ex.fiori) for (let i = 0; i < 13; i++) {
      const a = i / 13 * TAU, g = new THREE.Group();
      g.position.set(Math.sin(a) * R * 0.93, R * (0.52 - Math.cos(a) * 0.06), Math.cos(a) * R * 1 - R * 0.03);
      H.add(g);
      const k = [ex.fiori[1], "#ffffff", "#ffc2d8"][i % 3];
      for (let z = 0; z < 5; z++) M(g, Sp(R * 0.068, 8, 6), T(k), Math.cos(z * 1.257) * R * 0.08, Math.sin(z * 1.257) * R * 0.08, 0);
      M(g, Sp(R * 0.055, 8, 6), T("#ffc62b"), 0, 0, R * 0.03);
    }
    if (ex.tiara) {
      const q = M(H, new THREE.CylinderGeometry(R * 0.8, R * 0.76, R * 0.16, 34, 1, true), oro, 0, R * 0.82, -R * 0.02);
      q.scale.set(0.92, 1, 1);
      for (let i = 0; i < 9; i++) {
        const a = i / 9 * TAU;
        M(H, new THREE.ConeGeometry(R * 0.09, R * 0.3, 8), oro, Math.sin(a) * R * 0.74, R * 1.02, Math.cos(a) * R * 0.8 - R * 0.02);
        M(H, Sp(R * 0.05, 8, 6), T(ex.tiara[1], "lucido"), Math.sin(a) * R * 0.75, R * 0.83, Math.cos(a) * R * 0.82 - R * 0.02);
      }
    }
    if (ex.fascia) {
      const q = M(H, new THREE.CylinderGeometry(R * 1.05, R * 1.08, R * 0.2, 36, 1, true), C("fascia"), 0, R * 0.44, -R * 0.02);
      q.scale.set(0.84, 1, 0.95);
      q.rotation.x = -0.12;
    }
    if (ex.punta) {
      const q = M(H, new THREE.ConeGeometry(R * 0.92, R * 2.3, 28), C("punta", "seta"), 0, R * 1.62, -R * 0.24);
      q.rotation.x = -0.16;
      const e = M(H, new THREE.CylinderGeometry(R * 1.55, R * 1.62, 0.018, 34), C("punta", "seta"), 0, R * 0.58, -R * 0.05);
      e.rotation.x = -0.14;
    }
    if (ex.casco) {
      const q = M(H, To(R * 1.18, R * 0.12), C("casco", "lucido"), 0, R * 0.02, R * 0.34);
      q.scale.set(0.92, 1.05, 1);
      const s = M(H, new THREE.SphereGeometry(R * 1.38, 34, 26, Math.PI * 0.98, Math.PI * 1.04), C("casco", "lucido"));
      s;
      M(H, new THREE.SphereGeometry(R * 1.38, 30, 10, 0, TAU, 0, 0.75), C("casco", "lucido"));
      const a = M(H, new THREE.CylinderGeometry(8e-3, 8e-3, R * 0.6, 6), T("#8a8f9a", "oro"), R * 0.8, R * 1.35, 0);
      a;
      M(H, Sp(R * 0.08), T("#ff4a5a", "luce"), R * 0.8, R * 1.68, 0);
    }
    if (ex.collana) {
      const q = M(t, To(an[an.length - 2][1] + 0.045 * dd, 0.011), oro, 0, collo - 0.045 * dd, 0.022);
      q.rotation.x = 1.18;
      M(t, Sp(0.028 * dd), T(ex.collana[1], "lucido"), 0, collo - 0.115 * dd, zAt(an, collo - 0.11 * dd, 2) + 0.02);
    }
    if (ex.sciarpa) {
      const q = M(t, To(an[an.length - 2][1] + 0.05 * dd, 0.06 * dd, 10, 26), C("sciarpa"), 0, collo + 0.02, 0);
      q.rotation.x = Math.PI / 2 - 0.15;
      const e = M(t, Cap(0.065 * dd, 0.55 * dd), C("sciarpa"), 0.09 * dd, ysp * 0.8, zc + 0.03);
      e.scale.z = 0.35;
      e.rotation.set(-0.12, 0, 0.06);
    }
    if (ex.cravatta) {
      const pz = [];
      for (let i = 0; i < 6; i++) {
        const y = lerp(collo - 0.06 * dd, ysp * 0.62, i / 5);
        pz.push([0, y, zAt(an, y, 2) + (l.gi ? 0.03 : Math.max(0.03, o.gi + 0.014))]);
      }
      const e = M(t, tubo(pz, 0.036 * dd, 20), C("cravatta", "seta"));
      e.scale.x = 1.25;
      M(t, Sp(0.034 * dd), C("cravatta", "seta"), 0, collo - 0.055 * dd, zAt(an, collo - 0.05, 2) + 0.03);
    }
    if (ex.papillon) {
      for (const s of [-1, 1]) {
        const e = M(t, new THREE.ConeGeometry(0.05 * dd, 0.1 * dd, 12), C("papillon", "seta"), s * 0.046 * dd, collo - 0.04 * dd, zAt(an, collo - 0.04, 2) + (l.gi ? 0.035 : Math.max(0.035, o.gi + 0.02)));
        e.rotation.z = s * Math.PI / 2;
        e.scale.z = 0.5;
      }
      M(t, Sp(0.02 * dd), C("papillon", "seta"), 0, collo - 0.04 * dd, zAt(an, collo - 0.04, 2) + (l.gi ? 0.045 : Math.max(0.045, o.gi + 0.03)));
    }
    if (ex.orecchini) for (const s of [-1, 1]) {
      M(H, To(R * 0.1, R * 0.02, 6, 20), oro, s * R * 0.83, -R * 0.36, -R * 0.02).rotation.y = 0.5;
      M(H, Sp(R * 0.045), T(ex.orecchini[1], "lucido"), s * R * 0.83, -R * 0.48, 0);
    }
    if (ex.cuffie) {
      const q = M(H, To(R * 1.12, R * 0.05, 8, 30, Math.PI), C("cuffie", "lucido"), 0, R * 0.05, -R * 0.03);
      q.scale.x = 0.86;
      for (const s of [-1, 1]) {
        const e = M(H, new THREE.CylinderGeometry(R * 0.24, R * 0.24, R * 0.18, 20), C("cuffie", "lucido"), s * R * 0.94, -R * 0.03, -R * 0.03);
        e.rotation.z = Math.PI / 2;
      }
    }
    const h = B[1].h, hr = B[1].hr;
    if (ex.borsa) {
      M(h, tubo([[0, -hr * 2.6, -0.1 * dd], [0, -hr * 2.2, 0], [0, -hr * 2.6, 0.1 * dd]], 0.012), oro);
      const q = M(h, new THREE.BoxGeometry(0.1 * dd, 0.2 * dd, 0.28 * dd, 2, 2, 2), C("borsa", "lucido"), 0, -hr * 2.6 - 0.1 * dd, 0);
      q;
      M(h, Sp(0.022), oro, 0.055 * dd, -hr * 2.6 - 0.04, 0);
    }
    if (ex.manubrio) {
      const g = new THREE.Group();
      g.position.y = -hr * 2.2;
      h.add(g);
      M(g, new THREE.CylinderGeometry(0.02, 0.02, 0.34 * dd, 12), T("#8a8f9a", "oro")).rotation.x = Math.PI / 2;
      for (const s of [-1, 1]) {
        M(g, new THREE.CylinderGeometry(0.085 * dd, 0.085 * dd, 0.07 * dd, 22), C("manubrio", "lucido"), 0, 0, s * 0.15 * dd).rotation.x = Math.PI / 2;
        M(g, new THREE.CylinderGeometry(0.06 * dd, 0.06 * dd, 0.05 * dd, 22), C("manubrio", "lucido"), 0, 0, s * 0.21 * dd).rotation.x = Math.PI / 2;
      }
    }
    if (ex.bacchetta) {
      M(h, new THREE.CylinderGeometry(0.01, 0.014, 0.5 * dd, 8), oro, 0, -hr * 2.2, 0.2 * dd).rotation.x = Math.PI / 2;
      const s = M(h, new THREE.OctahedronGeometry(0.06 * dd), T(ex.bacchetta[1], "luce"), 0, -hr * 2.2, 0.48 * dd);
      s;
    }
    const zs = -zAt(an, ysp * 0.7, 3) - o.gi;
    if (ex.zaino) {
      const q = M(t, Cap(0.17 * dd, 0.26 * dd, 6, 18), C("zaino"), 0, ysp * 0.68, zs - 0.09 * dd);
      q.scale.z = 0.62;
      M(t, Cap(0.1 * dd, 0.12 * dd), C("zaino"), 0, ysp * 0.56, zs - 0.2 * dd).scale.set(1.2, 0.8, 0.5);
      for (const s of [-1, 1]) M(t, tubo([[s * 0.17 * dd, ysp * 0.95, zs], [s * 0.18 * dd, ysp * 1.09, 0], [s * 0.18 * dd, ysp * 0.88, zc + 0.015], [s * 0.21 * dd, ysp * 0.6, zc * 0.55]], 0.024), C("zaino"));
    }
    if (ex.ali) for (const s of [-1, 1]) for (const [a, y, w] of [[0.5, 0.92, 1], [-0.45, 0.7, 0.7]]) {
      const q = M(t, Sp(0.36 * dd * w, 22, 14), T(ex.ali[1], "lucido"), s * 0.36 * dd * w, ysp * y + a * 0.28 * dd, zs - 0.05);
      q.scale.set(1.1, 0.62, 0.03);
      q.rotation.set(0, s * 0.35, s * a);
    }
    if (ex.jet) for (const s of [-1, 1]) {
      M(t, Cap(0.075 * dd, 0.36 * dd), C("jet", "lucido"), s * 0.095 * dd, ysp * 0.68, zs - 0.08 * dd);
      M(t, new THREE.ConeGeometry(0.055 * dd, 0.18 * dd, 14), T("#ffb03a", "luce"), s * 0.095 * dd, ysp * 0.4, zs - 0.08 * dd).rotation.x = Math.PI;
    }
  }
  const POSE = [
    ["Classica", { bz: 0, sx: [7, 2, 10], dx: [7, 2, 10], gs: [2, 0, 0], gd: [4, 8, 6], te: [0, 0, 0] }],
    ["Mano sul fianco", { bz: 4, sx: [40, -14, 82, 1], dx: [6, 4, 12], gs: [3, 0, 0], gd: [4, 14, 10], te: [0, -14, 3] }],
    ["Saluto", { bz: -2, sx: [8, 4, 14], dx: [142, 4, 32], gs: [3, 0, 0], gd: [4, 6, 4], te: [0, 8, -4] }],
    ["Vittoria", { bz: 0, sx: [138, 6, 24], dx: [138, 6, 24], gs: [7, 0, 0], gd: [7, 0, 0], te: [-8, 0, 0] }],
    ["Sicurezza", { bz: -3, sx: [40, -14, 82, 1], dx: [40, -14, 82, 1], gs: [6, 0, 0], gd: [8, 6, 4], te: [-3, 10, 0] }],
    ["Danza", { bz: 5, sx: [96, 10, 20], dx: [58, 24, 40], gs: [3, 0, 0], gd: [16, 20, 34], te: [0, -16, 7] }]
  ];
  const onda = (u, a, b) => u <= a || u >= b ? 0 : Math.sin((u - a) / (b - a) * Math.PI), sale = (u, a, b) => {
    u = Math.max(0, Math.min(1, (u - a) / (b - a)));
    return u * u * (3 - 2 * u);
  };
  const giu = [8, 2, 12], fianco = [40, -14, 82, 1], MOSSE = [
    ["Giravolta", 1.7, (u) => ({ ry: sale(u, 0.1, 1.45) * TAU, sx: [62, 8, 26], dx: [62, 8, 26], gs: [2, 0, 0], gd: [3, 14, 34 * onda(u, 0.1, 1.45)], f: { b: 1 } })],
    ["Salto a stella", 2.2, (u) => {
      const k = Math.max(onda(u, 0.25, 0.95), onda(u, 1.15, 1.85));
      return { y: k * 0.62 - 0.1 * (onda(u, 0, 0.3) + onda(u, 0.9, 1.2)), sx: [20 + 125 * k, 0, 14], dx: [20 + 125 * k, 0, 14], gs: [3 + 24 * k, 0, 22 * onda(u, 0, 0.3)], gd: [3 + 24 * k, 0, 22 * onda(u, 0, 0.3)], f: { b: 1, s: 1 } };
    }],
    ["Bacio al pubblico", 2.4, (u) => {
      const v = sale(u, 0.95, 1.4);
      return { sx: fianco, dx: u < 0.95 ? [4, 58, 138] : [26 + 12 * v, 62 + 14 * v, 138 - 112 * v], gs: [3, 0, 0], gd: [4, 12, 10], bz: 3, te: [-4, -6, 5], f: { b: u < 1.45 ? 2 : 0, o: u > 1.45 && u < 2 ? [1, 0] : u < 0.95 && u > 0.4 ? [1, 1] : 0 } };
    }],
    ["Occhiolino", 1.8, (u) => ({ sx: fianco, dx: [24, 46, 118], gs: [3, 0, 0], gd: [4, 12, 10], bz: 5, te: [0, 12, 10], f: { o: u > 0.5 && u < 1.15 ? [0, 1] : 0, b: u > 0.4 ? 1 : 0, s: 1 } })],
    ["Riverenza", 2.2, (u) => {
      const k = onda(u, 0.1, 2.1);
      return { y: -0.11 * k, sx: [34 + 10 * k, 4, 22], dx: [34 + 10 * k, 4, 22], gs: [3, 24 * k, 40 * k], gd: [-2, -16 * k, 40 * k], te: [24 * k, 0, 6 * k], f: { o: k > 0.6 ? [1, 1] : 0 } };
    }],
    ["Cuore", 2.4, (u) => ({ y: Math.abs(Math.sin(u * 5)) * 0.03, sx: [146, 8, 0, 0, 93], dx: [146, 8, 0, 0, 93], gs: [3, 0, 0], gd: [3, 0, 0], bz: Math.sin(u * 5) * 3, te: [0, 0, Math.sin(u * 5) * 6], f: { b: 1 } })],
    ["Robot", 2.8, (u) => {
      const n = Math.floor(u / 0.35), q = [[[88, 0, 0, 0, 90], [88, 0, 90, 1]], [[88, 0, 90, 1], [88, 0, 0, 0, 90]], [[10, 80, 0], [10, 0, 90]], [[10, 0, 90], [10, 80, 0]]][n % 4];
      return { sx: q[0], dx: q[1], gs: [4, 0, 0], gd: [4, 0, 0], ry: [0, 0.5, 0, -0.5][n % 4], te: [0, [0, -25, 0, 25][(n + 1) % 4], 0], rapido: 1, f: { s: n % 2, b: 0 } };
    }],
    ["Linguaccia", 1.8, (u) => ({ y: Math.abs(Math.sin(u * 9)) * 0.05, sx: [66, 18, 0, 0, 104 + 12 * Math.sin(u * 14)], dx: [66, 18, 0, 0, 104 - 12 * Math.sin(u * 14)], gs: [5, 0, 0], gd: [5, 0, 0], te: [5, 0, Math.sin(u * 7) * 10], f: { b: 3, o: u > 0.7 && u < 1.2 ? [1, 0] : 0, s: 1 } })],
    ["Che sorpresa!", 1.8, (u) => ({ y: onda(u, 0.1, 0.45) * 0.12, sx: [16, 52, 134], dx: [16, 52, 134], gs: [3, 0, 0], gd: [3, 0, 0], te: [-6, 0, 0], f: { b: 1, s: 1.6 } })],
    ["Muscoli", 2, (u) => {
      const k = Math.sin(u * 8) * 8;
      return { sx: [88, 0, 0, 0, 104 + k], dx: [88, 0, 0, 0, 104 + k], gs: [9, 0, 0], gd: [9, 0, 0], te: [0, u < 1 ? -28 : 28, 0], f: { b: u > 1 ? 1 : 0, s: 0.6 } };
    }],
    ["Febbre del sabato", 2.8, (u) => {
      const k = Math.sin(u * 6.5) > 0;
      return { sx: fianco, dx: k ? [138, 14, 6] : [-14, 26, 8], gs: [7, 0, 0], gd: [9, 8, k ? 4 : 22], bz: k ? -6 : 6, te: [k ? -8 : 6, k ? 18 : -14, 0], rapido: 1, f: { b: 1 } };
    }],
    ["Saltelli", 2.4, (u) => {
      const s = Math.sin(u * 8), a = Math.max(0, s), b = Math.max(0, -s);
      return { y: Math.abs(s) * 0.13, sx: [46, 20 * s, 40], dx: [46, -20 * s, 40], gs: [3, 58 * a, 82 * a], gd: [3, 58 * b, 82 * b], te: [0, 0, s * 7], rapido: 1, f: { b: 1 } };
    }],
    ["Colpo di chioma", 1.8, (u) => ({ sx: fianco, dx: [52, 24, 0, 0, 112 * sale(u, 0, 0.5) - 60 * sale(u, 0.8, 1.2)], gs: [3, 0, 0], gd: [4, 12, 10], bz: 4, te: [18 * onda(u, 0.1, 0.8) - 14 * sale(u, 0.7, 1.1), -34 * onda(u, 0, 0.9) + 26 * sale(u, 0.7, 1.1), 0], f: { o: u < 0.9 ? [1, 1] : 0, b: u > 0.9 ? 1 : 0 } })],
    ["Applausi", 2, (u) => {
      const k = Math.abs(Math.sin(u * 11));
      return { sx: [4 + 14 * k, 50, 66], dx: [4 + 14 * k, 50, 66], gs: [3, 0, 0], gd: [3, 0, 0], y: k * 0.02, rapido: 1, f: { b: 1, s: 0.5 } };
    }],
    ["Selfie", 2, (u) => ({ sx: [30, 2, 0, 0, 0], dx: [30, 100, 12], gs: [3, 0, 0], gd: [4, 14, 12], bz: 5, te: [-8, 16, -9], f: { b: u > 0.9 ? 2 : 1, o: u > 1.2 && u < 1.6 ? [1, 0] : 0 } })],
    ["Colpo finale", 1.8, (u) => {
      const k = sale(u, 0.05, 0.35);
      return { sx: [118 * k, 6, 6], dx: [72 * k, 58 * k, 104 * k], gs: [8, 0, 0], gd: [10, 14, 22], bz: -7 * k, te: [30 * k, 32 * k, -12 * k], rapido: 1, f: { o: k > 0.8 ? [1, 1] : 0 } };
    }]
  ];
  function faccia(r, f) {
    const V2 = r.userData.VI;
    if (!V2) return;
    f = f || {};
    const o = f.o || [0, 0];
    if (r.userData.svelto) {
      const z = (g, v) => g.scale.setScalar(v ? 1 : 1e-4);
      [-1, 1].forEach((s, i) => {
        z(V2.ap[s], !o[i]);
        z(V2.ch[s], o[i]);
        V2.so[s].position.y = (f.s || 0) * r.userData.R * 0.07;
      });
      V2.bo.forEach((b, i) => z(b, i === (f.b || 0)));
      return;
    }
    [-1, 1].forEach((s, i) => {
      V2.ap[s].visible = !o[i];
      V2.ch[s].visible = !!o[i];
      V2.so[s].position.y = (f.s || 0) * r.userData.R * 0.07;
    });
    V2.bo.forEach((b, i) => {
      b.visible = i === (f.b || 0);
    });
  }
  function posa(r, p, t, dt, cam, mos) {
    const A = r.userData, mv = mos && MOSSE[mos[0]] && mos[1] < MOSSE[mos[0]][1] ? MOSSE[mos[0]][2](mos[1], A) : null, q = mv ? Object.assign({ bz: 0, sx: giu, dx: giu, gs: [2, 0, 0], gd: [3, 0, 0], te: [0, 0, 0] }, mv) : POSE[p][1], s = A.s || (A.s = { bz: 0, w: 0, v: [] }), f = dt ? 1 - Math.exp(-dt * (mv ? mv.rapido ? 22 : 13 : 7)) : 1, w = s.w += ((cam ? 1 : 0) - s.w) * f, L = (k, v) => {
      s[k] = s[k] === void 0 ? v : s[k] + (v - s[k]) * f;
      return s[k];
    }, F = t * 5.6, fem = A.cat === "donna" || A.cat === "bimba", am = A.sir ? 9 : A.str ? 15 : A.lunga > 0.7 ? 15 : 25, mx = A.sir ? 0.25 : A.lunga ? 0.6 : 1, sw = Math.sin(F), br = Math.sin(t * 1.9);
    A.t.rotation.set(0, sw * 0.07 * w, (L("bz", q.bz) * (1 - w) + Math.cos(F) * (A.cat === "donna" ? 3.2 : 1.6) * w) * G);
    A.t.position.y = A.ga - Math.abs(Math.cos(F)) * 0.022 * w - (1 - w) * 4e-3 + (mv && mv.y ? mv.y * (A.cat === "donna" || A.cat === "uomo" ? 1 : 0.75) : 0);
    A.t.rotation.y += mv && mv.ry ? mv.ry : 0;
    const bl = (t * 0.27 + A.ga * 7 % 1) % 1 > 0.965;
    faccia(r, mv && mv.f ? mv.f : bl ? { o: [1, 1] } : null);
    for (const [z, k, o] of [[-1, "sx", 1], [1, "dx", -1]]) {
      const a = q[k], b = A.B[z], ab = L(k + 0, a[0]) * (1 - w) + 6 * w, av = L(k + 1, a[1]) * (1 - w) + o * sw * 24 * w, go = L(k + 2, a[2]) * (1 - w) + (16 + Math.max(0, o * sw) * 14) * w, gi = L(k + 3, a[3] || 0), ez = L(k + 4, a[4] || 0);
      b.a.rotation.set(-av * G, 0, z * (ab + br * 0.6) * G);
      b.b.rotation.set(-go * G * (1 - gi), 0, -z * go * G * gi);
      b.b.rotation.x -= gi * 0.35 * (1 - w);
      b.b.rotation.z += z * ez * G * (1 - w);
    }
    for (const [z, k, o] of [[-1, "gs", -1], [1, "gd", 1]]) {
      const a = q[k], g = A.P[z], ap = L(k + 0, a[0] * mx) * (1 - w) + (fem ? -1 : 1.5) * w - (A.sir ? 3 : 0), av = L(k + 1, a[1] * mx) * (1 - w) + o * sw * am * w, gn = L(k + 2, a[2] * mx) * (1 - w) + Math.max(0, Math.cos(F) * o) * am * 1.7 * w;
      g.a.rotation.set(-av * G, 0, z * ap * G - A.t.rotation.z);
      g.b.rotation.x = gn * G;
      g.f.rotation.x = (av - gn) * G * 0.8;
    }
    A.gn.rotation.set(Math.sin(F * 2) * 0.012 * w, 0, -A.t.rotation.z * 0.6 + sw * 0.03 * w);
    {
      const v = CORPI[A.cat].vita, z = A.gn.rotation.z;
      A.gn.position.set(v * Math.sin(z), v * (1 - Math.cos(z)), -v * Math.sin(A.gn.rotation.x));
    }
    A.H.rotation.set((L("t0", q.te[0]) * (1 - w) + 1) * G, L("t1", q.te[1]) * (1 - w) * G - sw * 0.05 * w, (L("t2", q.te[2]) * (1 - w) - br * 0.5) * G - A.t.rotation.z * 0.6);
  }
  const TEMI = [
    { id: "anni80", nome: "Anni 80", idea: "Spalle grandi, colori accesi, ciuffi e fasce", t: ["anni80", "rock"], c: ["#ff5fa2", "#4ab8e8", "#ffc62b", "#8a4ae0"], s: "anni80" },
    { id: "balai", nome: "Notte a Balai", idea: "Eleganza sotto la luna, vicino al mare", t: ["sera", "elegante"], c: ["#1b2350", "#4ab8e8", "#ffffff", "#ffc62b", "#8a4ae0"], s: "balai" },
    { id: "porto", nome: "Festa al porto", idea: "Righe, cerate e berretti da marinaio", t: ["porto", "mare"], c: ["#ffffff", "#1b2350", "#2457b8", "#e3342f", "#ffc62b"], s: "porto" },
    { id: "sardegna", nome: "Sardegna in festa", idea: "Costumi, oro, ricami e fiori", t: ["sardegna"], c: ["#e3342f", "#ffffff", "#1c1c22", "#ffc62b"], s: "nuraghe" },
    { id: "palestra", nome: "In palestra", idea: "Comodi, pratici e pieni di energia", t: ["sport"], c: ["#e3342f", "#1c1c22", "#ffffff", "#ffc62b", "#3fae5a"], s: "palestra" },
    { id: "spazio", nome: "Fantascienza", idea: "Tute lucide, caschi e razzi", t: ["spazio"], c: ["#ffffff", "#8a8f9a", "#4ab8e8", "#8a4ae0"], s: "spazio" },
    { id: "fiaba", nome: "Fiabe e magie", idea: "Re, fate, maghi e mantelli", t: ["fiaba"], c: ["#ffc2d8", "#8a4ae0", "#ffc62b", "#3fae5a", "#ffffff"], s: "fiaba" },
    { id: "neve", nome: "Inverno in montagna", idea: "Caldi, morbidi e colorati", t: ["inverno"], c: ["#ffffff", "#e3342f", "#2457b8", "#4ab8e8", "#8a5a3a"], s: "neve" },
    { id: "mare", nome: "Giornata al mare", idea: "Freschi e leggeri, con il cappello giusto", t: ["mare"], c: ["#4ab8e8", "#ffffff", "#ffc62b", "#ff7a2a", "#ffc2d8"], s: "mare" },
    { id: "gala", nome: "Gran galà", idea: "Il vestito più elegante della serata", t: ["elegante", "sera"], c: ["#1c1c22", "#ffffff", "#e3342f", "#ffc62b", "#1b2350"], s: "gala" }
  ];
  const pezzi = (l) => [["ca", l.ca]].concat(l.ab ? [["ab", l.ab]] : [["so", l.so], ["st", l.st]], l.gi ? [["gi", l.gi]] : [], [["sc", l.sc]], l.ex.map((e) => ["ex", e]));
  function hsl(c) {
    const h = {};
    new THREE.Color(c).getHSL(h);
    return h;
  }
  function giuria(l, te) {
    let s = 0, n = 0;
    pezzi(l).forEach(([t, v]) => {
      const pw = { ab: 2.4, so: 1.2, st: 1.2, gi: 1.1, sc: 0.9, ca: 0.6, ex: 0.9 }[t], g = IDX[t][v[0]][3].split(" "), k = te.t.indexOf(g.find((x) => te.t.indexOf(x) >= 0));
      n += pw;
      if (k >= 0) s += pw * (k ? 0.85 : 1);
    });
    const tema = Math.min(1, s / n * 1.18);
    const cs = pezzi(l).filter((p) => p[0] !== "ca").map((p) => p[1][1]), pal = cs.filter((c) => te.c.indexOf(c.toLowerCase()) >= 0).length / cs.length, H = cs.map(hsl).filter((h) => h.s > 0.2 && h.l > 0.12 && h.l < 0.92).map((h) => Math.round(h.h * 12) % 12), div = H.filter((h, i) => H.indexOf(h) === i).length, col = Math.min(1, pal * 0.62 + (div <= 1 ? 0.3 : div <= 3 ? 0.42 : div === 4 ? 0.22 : 0.05));
    const cura = Math.min(1, Math.min(3, l.ex.length) * 0.22 + (l.gi ? 0.14 : 0) + (pezzi(l).some((p) => p[1][2]) ? 0.12 : 0) + (l.la || l.om || l.vi ? 0.1 : 0) + 0.1);
    return { tema, col, cura, st: [tema, col, cura].map((v) => Math.max(1, Math.round(v * 5))), tot: Math.round(tema * 25 + col * 15 + cura * 10) };
  }
  function stilista(cat, te, bravura) {
    const w = CAT.find((c) => c[0] === cat)[2], rnd = Math.random, sc = (a) => a[Math.floor(rnd() * a.length)], di = (t) => {
      const a = TAB[t].filter((v) => v[2].indexOf(w) >= 0), g = a.filter((v) => v[3].split(" ").some((x) => te.t.indexOf(x) >= 0));
      return g.length && rnd() < bravura ? sc(g) : sc(a);
    }, co = () => rnd() < bravura ? sc(te.c) : sc(COLORI), fa = () => rnd() < 0.25 ? 1 + Math.floor(rnd() * 5) : 0, l = { ca: [di("ca")[0], sc(CHIOME.slice(0, 7))], pe: Math.floor(rnd() * 6), oc: Math.floor(rnd() * 5), la: Math.floor(rnd() * 5), om: Math.floor(rnd() * 5), vi: rnd() < 0.3 ? 1 + Math.floor(rnd() * 3) : 0, so: [di("so")[0], co(), fa()], st: [di("st")[0], co(), 0], ab: null, gi: rnd() < 0.55 ? [di("gi")[0], co(), 0] : null, sc: [di("sc")[0], co(), 0], ex: [] };
    if (rnd() < 0.5) {
      const a = AB.filter((v) => v[2].indexOf(w) >= 0 && v[3].split(" ").some((x) => te.t.indexOf(x) >= 0));
      if (a.length) {
        l.ab = [sc(a)[0], co(), fa()];
        l.gi = null;
      }
    }
    for (let i = 0; i < 4; i++) {
      const e = di("ex");
      if (rnd() < 0.7) l.ex.push([e[0], co(), 0]);
    }
    return pulisci(l, cat);
  }
  return { THREE, CORPI, CAT, TAB, IDX, PELLE, OCCHI, CHIOME, COLORI, LABBRA, OMBRA, VISI, FANT, TEMI, POSE, MOSSE, faccia, leggero() {
    LEG = true;
  }, LUCE, fondiL, base, pulisci, veste, butta, posa, giuria, stilista, T, M, fondi };
})();
window.MODATEL = window.MODATEL || (function() {
  "use strict";
  const D = MODA, { THREE } = D, el = (p, c, t, tag) => {
    const e = document.createElement(tag || "div");
    if (c) e.className = c;
    if (t !== void 0) e.textContent = t;
    if (p) p.appendChild(e);
    return e;
  }, bt = (p, c, t, f) => {
    const e = el(p, c, t, "button");
    e.onclick = f;
    return e;
  };
  let tell = () => {
  }, box = null, A = {}, m = null, l = null, cat = "", giro = -1, tab = "so", aperto = false, vista = "", sec = 0, tSec = 0, tMand = 0, daMand = false, daFare = 0, ry = 0.35, tira = null, R = null, S, cam, mod = null, posa = 0, tick = 0, lente = 0, lenti = 0, coda = [], R2 = null, cam2, mini = {}, esci = 0, votoL = 0, votoP = -1, tutto = {};
  const SCH = [["ca", "Capelli"], ["viso", "Viso"], ["so", "Sopra"], ["st", "Pantaloni"], ["gonne", "Gonne"], ["ab", "Abiti"], ["gi", "Giacche"], ["sc", "Scarpe"], ["ex", "Extra"]], W = () => D.CAT.find((c) => c[0] === cat)[2], K = (t) => t === "gonne" ? "st" : t, voci = (t) => D.TAB[K(t)].filter((v) => v[2].indexOf(W()) >= 0 && (K(t) !== "st" || !!v[4].g === (t === "gonne")));
  function crea() {
    box = el(null, "mt");
    box.innerHTML = '<style>@font-face{font-family:"Bodoni Moda";font-weight:700;font-style:italic;src:url(data:font/woff2;base64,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) format("woff2")}@font-face{font-family:Jost;font-weight:700;src:url(data:font/woff2;base64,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) format("woff2")}.mt{position:fixed;left:0;top:0;right:0;bottom:0;z-index:50;background:#f3e9f4;color:#2a1440;font-family:Jost,sans-serif;font-weight:700;display:flex;flex-direction:column;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}.mt button{font-family:inherit;font-weight:700;color:inherit;border:0;background:#fff;border-radius:10px;padding:0;touch-action:manipulation}.mtop{display:flex;align-items:center;flex:none;height:46px;padding:0 10px;background:#2a1440;color:#fff}.mtit{flex:1;font:italic 700 21px "Bodoni Moda",Georgia,serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mora{font-size:22px;margin:0 12px;font-variant-numeric:tabular-nums}.mora.fretta{color:#ffd23a}.mtop button{height:34px;padding:0 14px;font-size:15px;margin-left:8px}.mt .mok{background:#ff4f9a;color:#fff}.mt .mok.fatto{background:#fff;color:#2a1440}.mt .mesci{background:#4a2f66;color:#fff}.mcam{flex:1;display:flex;min-height:0}.mvis{width:34%;position:relative;touch-action:none;background:linear-gradient(#fbf5fc,#dcc8e2)}.mvis canvas{position:absolute;left:0;top:0;width:100%;height:100%}.mno{padding:16px;font-size:14px}.mdes{flex:1;min-width:0;display:flex;flex-direction:column}.mdes.fermo{opacity:.35;pointer-events:none}.mtab{display:flex;flex:none;overflow-x:auto;padding:6px 6px 0;touch-action:pan-x}.mtab button{flex:none;padding:0 12px;height:34px;font-size:15px;background:none;color:#6a4f82}.mtab button.on{background:#2a1440;color:#fff}.mgri{flex:1;min-height:0;overflow-y:auto;touch-action:pan-y;display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));grid-auto-rows:max-content;gap:7px;padding:8px;-webkit-overflow-scrolling:touch}.mgri.viso{display:block}.mt .mv{display:block;padding:2px 2px 5px;border:3px solid #fff;overflow:hidden}.mt .mv.on{border-color:#ff4f9a;background:#ffe6f1}.mv canvas{display:block;width:100%;height:auto;max-height:92px;object-fit:contain}.mn{font-size:12.5px;line-height:1.15;min-height:2.3em;display:flex;align-items:center;justify-content:center;text-align:center}.mcol{display:flex;flex:none;overflow-x:auto;padding:5px 8px;touch-action:pan-x;align-items:center;min-height:0}.mt .pal{flex:none;width:36px;height:36px;border-radius:50%;margin-right:7px;border:3px solid #fff}.mt .pal.on{border-color:#ff4f9a;box-shadow:0 0 0 2px #ff4f9a}.mt .pal.vuoto{background:linear-gradient(45deg,#fff 46%,#c03a5a 47%,#c03a5a 53%,#fff 54%)}.mt .chip{flex:none;height:32px;padding:0 13px;margin-right:7px;font-size:14px}.mt .chip.on{background:#ff4f9a;color:#fff}.mfan{padding-top:0;padding-bottom:8px}.mfan:empty{display:none}.nomini .mv canvas{display:none}.nomini .mn{min-height:44px;font-size:14px}.mriga{margin-bottom:6px}.mrn{font-size:14px;padding:2px 8px;color:#6a4f82}.mpag{flex:1;min-height:0;overflow-y:auto;display:flex;flex-direction:column;align-items:center;justify-content:safe center;text-align:center;padding:12px 18px}.mh{font:italic 700 32px/1.1 "Bodoni Moda",Georgia,serif}.mp{font-size:16px;line-height:1.3;margin-top:6px;max-width:34em}.mt .mvia{background:#ff4f9a;color:#fff;font-size:22px;padding:13px 46px;margin-top:14px}.mcat{display:flex;flex-wrap:wrap;justify-content:center;margin-top:10px}.mt .mcat button{padding:13px 22px;font-size:18px;margin:5px}.mt .mcat button.on{background:#2a1440;color:#fff}.mpose{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:8px;margin-top:8px;width:100%;flex:none}.mt .mpose button{height:52px;font-size:15px;line-height:1.1;padding:0 6px;background:#ff4f9a;color:#fff}.mt .mpose button.ferma{background:#fff;color:#2a1440}.mt .mpose button:active{background:#2a1440;color:#fff}.mpag .mpic{font-size:23px}.mst{display:flex;margin:8px 0}.mt .mst button{background:none;font-size:62px;line-height:1;width:76px;height:76px;color:#cdb8d8}.mt .mst button.on{color:#ff9d1e}.mbel{display:flex;flex-wrap:wrap;justify-content:center}.mt .mbel button{height:44px;padding:0 16px;margin:4px;font-size:15px}.mt .mbel .spento{opacity:.45}@media (orientation:portrait){.mcam{flex-direction:column}.mvis{width:100%;height:42%;flex:none}.mt .mst button{width:62px;font-size:54px}}</style>';
    A.top = el(box, "mtop");
    A.tit = el(A.top, "mtit");
    A.ora = el(A.top, "mora");
    A.ok = bt(A.top, "mok", "Pronto!", () => {
      if (!m || m.f !== "veste") return;
      manda(true);
      m.ok = !m.ok;
      tell({ t: "act", a: "ok", v: m.ok });
      mostra();
    });
    A.esci = bt(A.top, "mesci", "Menu", () => {
      if (performance.now() - esci < 2500) {
        esci = 0;
        A.esci.textContent = "Menu";
        tell({ t: "menu" });
      } else {
        esci = performance.now();
        A.esci.textContent = "Esci?";
        setTimeout(() => {
          A.esci.textContent = "Menu";
        }, 2500);
      }
    });
    A.cam = el(box, "mcam");
    A.vis = el(A.cam, "mvis");
    A.des = el(A.cam, "mdes");
    A.tab = el(A.des, "mtab");
    A.gri = el(A.des, "mgri");
    A.col = el(A.des, "mcol");
    A.fan = el(A.des, "mcol mfan");
    A.pag = el(box, "mpag");
    A.vis.addEventListener("pointerdown", (e) => {
      tira = [e.clientX, ry];
      try {
        A.vis.setPointerCapture(e.pointerId);
      } catch (x) {
      }
    });
    A.vis.addEventListener("pointermove", (e) => {
      if (tira) ry = tira[1] + (e.clientX - tira[0]) * 0.012;
    });
    ["pointerup", "pointercancel"].forEach((n) => A.vis.addEventListener(n, () => {
      tira = null;
    }));
    document.body.appendChild(box);
    try {
      scena();
    } catch (e) {
      R = null;
      el(A.vis, "mno", "Anteprima 3D non disponibile su questo telefono: i vestiti si scelgono lo stesso.");
    }
  }
  const luci = (s) => {
    const k = new THREE.DirectionalLight("#fff3e2", 2.1);
    k.position.set(-3, 6, 6);
    s.add(k);
    const q = new THREE.HemisphereLight("#ffffff", "#c8a8d8", 0.9);
    s.add(q);
  };
  function scena() {
    R = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    R.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    R.toneMapping = THREE.NeutralToneMapping;
    A.vis.appendChild(R.domElement);
    S = new THREE.Scene();
    luci(S);
    const pm = new THREE.PMREMGenerator(R);
    S.environment = pm.fromScene(new G3.RoomEnvironment(), 0.04).texture;
    S.environmentIntensity = 0.45;
    pm.dispose();
    cam = new THREE.PerspectiveCamera(24, 1, 0.1, 40);
    const f = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.02, 0.12, 40), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.4 }));
    f.position.y = -0.07;
    S.add(f);
    R2 = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    R2.setSize(132, 132, false);
    R2.toneMapping = THREE.NeutralToneMapping;
    cam2 = new THREE.PerspectiveCamera(24, 1, 0.1, 40);
    R2.S = new THREE.Scene();
    luci(R2.S);
    R2.S.children[1].intensity = 2.4;
    [R, R2].forEach((r) => r.domElement.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      if (r === R) A.vis.classList.add("perso");
    }));
  }
  const alto = () => {
    const c = D.CORPI[cat];
    return c.gamba + c.an[c.an.length - 1][0] + c.testa * 1.9 + 0.1;
  };
  function miniatura() {
    const v = coda.shift();
    if (!v || !R2) return;
    if (!v[2].isConnected) return;
    const k = cat + v[0] + v[1];
    if (!mini[k]) {
      const b = D.base(cat), t = v[0], c = v[3], t0 = performance.now();
      if (t === "ca") b.ca = [v[1], l.ca[1]];
      else if (t === "ex") b.ex = [[v[1], c, 0]];
      else {
        b[t] = [v[1], c, 0];
        if (t === "ab") b.so = b.st = null;
        if (t === "so" || t === "gi" || t === "sc") b.st = [cat === "bimba" ? "leggings" : "classici", "#c8c0d0", 0];
        if (t === "gi") b.so = ["tshirt", "#ece6ee", 0];
        if (t === "st") b.so = ["tshirt", "#ece6ee", 0];
      }
      b.pe = l.pe;
      const r = D.veste(D.pulisci(b, cat), cat), H = alto(), dietro = t === "ex" && D.IDX.ex[v[1]][4] === "schiena", testa = t === "ca" || t === "ex" && /viso|capo|orecchie|collo/.test(D.IDX.ex[v[1]][4]), [y, d] = testa ? [H * 0.9, H * 0.72] : t === "sc" ? [H * 0.13, H * 0.75] : t === "st" ? [H * 0.32, H * 1.55] : t === "ab" ? [H * 0.5, H * 2.35] : t === "ex" ? [H * 0.52, H * 1.9] : [H * 0.62, H * 1.35];
      D.posa(r, 0, 0, 0);
      r.rotation.y = dietro ? 2.6 : 0.4;
      R2.S.add(r);
      cam2.position.set(0, y + 0.12, d);
      cam2.lookAt(0, y, 0);
      R2.render(R2.S, cam2);
      D.butta(r);
      const q2 = document.createElement("canvas");
      q2.width = q2.height = 132;
      q2.getContext("2d").drawImage(R2.domElement, 0, 0);
      mini[k] = q2;
      lente = performance.now() - t0;
      if (lente > 900 && ++lenti > 2) {
        coda = [];
        R2 = null;
        A.gri.classList.add("nomini");
      }
    }
    const q = v[2].querySelector("canvas");
    if (q) q.getContext("2d").drawImage(mini[k], 0, 0);
  }
  function rifai() {
    daFare = 0;
    if (!R || !l) return;
    try {
      const n = D.veste(D.pulisci(l, cat), cat);
      if (mod) {
        n.userData.s = mod.userData.s;
        D.butta(mod);
      }
      mod = n;
      S.add(mod);
    } catch (e) {
      if (window.console) console.error(e);
    }
  }
  const cambia = () => {
    daFare = performance.now() + 30;
    daMand = true;
  }, manda = (f) => {
    if (!l || !f && performance.now() - tMand < 450) return;
    tMand = performance.now();
    daMand = false;
    tell({ t: "act", a: "look", c: cat, g: giro, l }, 1);
  };
  function corrente() {
    const c = K(tab);
    if (c === "st") {
      const v = l.st;
      return v && !l.ab && !!D.IDX.st[v[0]][4].g === (tab === "gonne") ? v : null;
    }
    if (tab === "ca") return l.ca;
    if (tab === "ex") return l.ex[l.ex.length - 1] || null;
    return l[tab] || null;
  }
  function scegli(t, id) {
    const v = l[t], def = D.COLORI[3 + Math.floor(Math.random() * 9)];
    if (t === "ex") {
      const i = l.ex.findIndex((e) => e[0] === id);
      if (i >= 0) l.ex.splice(i, 1);
      else {
        l.ex = l.ex.filter((e) => D.IDX.ex[e[0]][4] !== D.IDX.ex[id][4]);
        if (l.ex.length > 5) l.ex.shift();
        l.ex.push([id, def, 0]);
      }
    } else if (t === "ca") l.ca = [id, l.ca[1]];
    else if ((t === "gi" || t === "ab") && v && v[0] === id) {
      l[t] = null;
    } else {
      l[t] = v ? [id, v[1], v[2]] : [id, def, 0];
      if (t === "so" || t === "st") l.ab = null;
    }
    cambia();
    griglia();
  }
  function schede() {
    A.tab.textContent = "";
    SCH.forEach(([k, n]) => {
      if (k !== "viso" && !voci(k).length) return;
      bt(A.tab, k === tab ? "on" : "", n, () => {
        tab = k;
        schede();
        lista();
        A.gri.scrollTop = 0;
      });
    });
  }
  const riga = (p, n, arr, cur, f) => {
    const r = el(p, "mriga");
    el(r, "mrn", n);
    const q = el(r, "mcol");
    arr.forEach((c, i) => {
      const b = bt(q, "pal" + (i === cur ? " on" : "") + (c ? "" : " vuoto"), "", () => f(i));
      b.setAttribute("aria-label", n + " " + (i + 1));
      if (c) b.style.background = c;
    });
  };
  function lista() {
    A.gri.textContent = "";
    coda = [];
    tutto = {};
    A.gri.className = "mgri" + (tab === "viso" ? " viso" : "") + (R2 ? "" : " nomini");
    if (tab === "viso") {
      const su = (k, v) => {
        l[k] = v;
        cambia();
        lista();
      };
      riga(A.gri, "Pelle", D.PELLE, l.pe, (i) => {
        mini = {};
        su("pe", i);
      });
      riga(A.gri, "Occhi", D.OCCHI, l.oc, (i) => su("oc", i));
      if (cat === "donna") {
        riga(A.gri, "Rossetto", D.LABBRA, l.la, (i) => su("la", i));
        riga(A.gri, "Ombretto", D.OMBRA, l.om, (i) => su("om", i));
      }
      if (cat === "bimba" || cat === "bimbo") {
        const r = el(A.gri, "mriga");
        el(r, "mrn", "Trucco da festa");
        const q = el(r, "mcol");
        D.VISI.forEach((n, i) => bt(q, "chip" + (i === l.vi ? " on" : ""), n, () => su("vi", i)));
      }
      griglia();
      return;
    }
    voci(tab).forEach((v, i) => {
      const b = bt(A.gri, "mv", void 0, () => scegli(K(tab), v[0])), q = el(b, "", void 0, "canvas");
      q.width = q.height = 132;
      el(b, "mn", v[1]);
      tutto[v[0]] = b;
      if (R2) coda.push([K(tab), v[0], b, D.COLORI[3 + i * 3 % 10]]);
    });
    griglia();
  }
  function griglia() {
    for (const k in tutto) tutto[k].classList.toggle("on", tab === "ex" ? l.ex.some((e) => e[0] === k) : /^(so|st|gonne)$/.test(tab) ? !l.ab && l[K(tab)] && l[K(tab)][0] === k : !!l[tab] && l[tab][0] === k);
    A.col.textContent = "";
    A.fan.textContent = "";
    const c = tab === "viso" ? null : corrente();
    if (!c) {
      if (tab !== "viso") el(A.col, "mrn", "Scegli un capo per colorarlo");
      return;
    }
    (tab === "ca" ? D.CHIOME : D.COLORI).forEach((k, i) => {
      const b = bt(A.col, "pal" + (c[1] === k ? " on" : ""), "", () => {
        c[1] = k;
        cambia();
        griglia();
      });
      b.style.background = k;
      b.setAttribute("aria-label", "Colore " + (i + 1));
    });
    if (/^(so|ab|st|gonne|gi)$/.test(tab)) D.FANT.forEach((n, i) => bt(A.fan, "chip" + (c[2] === i ? " on" : ""), n, () => {
      c[2] = i;
      cambia();
      griglia();
    }));
    const s = A.col.querySelector(".on");
    if (s && s.offsetLeft > A.col.clientWidth + A.col.scrollLeft - 40) A.col.scrollLeft = s.offsetLeft - 60;
  }
  const nuovo = (c, g, lo) => {
    if (cat !== c) mini = {};
    cat = c;
    giro = g;
    l = lo || D.base(c, Math.floor(Math.random() * 3));
    if (!l.so && !l.ab) l.so = D.base(c).so;
    if (!l.st && !l.ab) l.st = D.base(c).st;
    tab = "so";
    daMand = true;
    rifai();
  };
  function mostra() {
    if (!box || !m) return;
    const f = m.f, te = D.TEMI[m.t] || D.TEMI[0], camerino = f === "veste" && !m.ok, k = f + "|" + m.c + "|" + m.g + "|" + (f === "veste" ? m.ok : "") + (f === "sfila" || f === "finale" ? m.p + "|" + m.io + "|" + m.v + "|" + m.b : "") + (m.r || "") + (m.q || "");
    if (k === vista) return;
    vista = k;
    A.tit.textContent = f === "lobby" ? "Passerella" : f === "podio" ? "Classifica" : f === "finale" ? "Gran finale" : te.nome;
    A.cam.style.display = f === "veste" ? "" : "none";
    A.des.classList.toggle("fermo", !camerino);
    A.ok.style.display = f === "veste" ? "" : "none";
    A.ok.textContent = m.ok ? "Modifica" : "Pronto!";
    A.ok.classList.toggle("fatto", !!m.ok);
    A.ora.style.display = f === "veste" ? "" : "none";
    A.pag.style.display = f === "veste" ? "none" : "";
    A.pag.textContent = "";
    const P = A.pag, via = (t) => bt(P, "mvia", t, () => tell({ t: "start" }));
    if (f === "lobby") {
      el(P, "mh", "Chi sfila?");
      el(P, "mp", "Un tema a sorpresa e cinque minuti per vestirsi. Sfilano in dieci: ai posti liberi ci pensa il computer.");
      const g = el(P, "mcat");
      D.CAT.forEach((c) => bt(g, c[0] === m.c ? "on" : "", c[1], () => tell({ t: "act", a: "cat", v: c[0] })));
      via("Via!");
    }
    if (f === "tema") {
      el(P, "mh", te.nome);
      el(P, "mp", te.idea);
      el(P, "mp", "Preparati: il guardaroba si apre tra poco.");
    }
    if (f === "veste" && A.pr !== m.c + m.g) {
      A.pr = m.c + m.g;
      if (cat !== m.c || giro !== m.g || !l) nuovo(m.c, m.g);
      schede();
      lista();
      dim();
      setTimeout(dim, 200);
    }
    const mosse = () => {
      const g = el(P, "mpose");
      D.MOSSE.forEach((p, i) => bt(g, "", p[0], () => tell({ t: "act", a: "mossa", v: i })));
      D.POSE.forEach((p, i) => bt(g, "ferma", p[0], () => tell({ t: "act", a: "posa", v: i })));
    };
    if (f === "finale") {
      if (m.io) {
        el(P, "mh mpic", "Tutti sul palco: scatenati!");
        mosse();
      } else el(P, "mh", "Gran finale sulla TV");
    }
    if (f === "sfila") {
      if (m.io) {
        el(P, "mh mpic", "Tocca a te! Scegli mosse e pose");
        mosse();
      } else {
        el(P, "mh", "Vota " + m.n);
        if (votoP !== m.p) {
          votoP = m.p;
          votoL = 0;
        }
        const v = m.v || votoL, g = el(P, "mst");
        for (let i = 1; i <= 5; i++) {
          const b = bt(g, i <= v ? "on" : "", "★", () => {
            votoL = i;
            tell({ t: "act", a: "voto", v: i, p: m.p });
            [].forEach.call(g.children, (z, j) => z.classList.toggle("on", j < i));
          });
          b.setAttribute("aria-label", i + " stelle");
        }
        const h = el(P, "mbel");
        ["Che colori!", "Che scarpe!", "Che idea!", "Che stile!"].forEach((t, i) => {
          const b = bt(h, m.b ? "spento" : "", t, () => tell({ t: "act", a: "bello", v: i, p: m.p }));
          b.disabled = !!m.b;
        });
      }
    }
    if (f === "podio") {
      el(P, "mh", m.r ? m.r + "° posto su " + m.tot : "Classifica sulla TV");
      if (m.q !== void 0) {
        el(P, "mp", m.q + " punti: " + m.pu + " dal pubblico, " + m.gi + " dalla giuria");
        const s = (n) => "★★★★★".slice(0, n) + "☆☆☆☆☆".slice(0, 5 - n);
        el(P, "mp", "Tema " + s(m.gs[0]) + "  Colori " + s(m.gs[1]) + "  Cura " + s(m.gs[2]));
      }
      via("Nuova sfida");
    }
    coda = f === "veste" ? coda : [];
  }
  function dim() {
    if (!R || !box || !A.vis.clientWidth) return;
    const w = A.vis.clientWidth, h = A.vis.clientHeight;
    R.setSize(w, h, false);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
  }
  addEventListener("resize", () => setTimeout(dim, 120));
  let ult = 0;
  function giraTutto(t) {
    if (!aperto) return;
    requestAnimationFrame(giraTutto);
    if (t - ult < 30) return;
    const dt = Math.min(0.1, (t - ult) / 1e3);
    ult = t;
    tick++;
    if (!m) return;
    if (m.f === "veste") {
      const s = Math.max(0, Math.ceil(sec - (performance.now() - tSec) / 1e3)), x = Math.floor(s / 60) + ":" + ("0" + s % 60).slice(-2);
      if (A.ora.textContent !== x) {
        A.ora.textContent = x;
        A.ora.classList.toggle("fretta", s <= 30);
      }
      if (daFare && performance.now() > daFare) rifai();
      if (daMand) manda();
      if (coda.length && tick % 3 === 0 && !daFare) miniatura();
      if (R && mod) {
        const H = alto(), testa = tab === "ca" || tab === "viso", piedi = tab === "sc", as = cam.aspect, D0 = H / 2 / Math.tan(12 * Math.PI / 180) * 1.14 / Math.min(1, as * 1.9), d = testa ? D0 * 0.42 : piedi ? D0 * 0.5 : D0, y = testa ? H * 0.86 : piedi ? H * 0.17 : H * 0.5, k = 1 - Math.exp(-dt * 6);
        cam.d = cam.d === void 0 ? d : cam.d + (d - cam.d) * k;
        cam.y = cam.y === void 0 ? y : cam.y + (y - cam.y) * k;
        cam.position.set(0, cam.y + cam.d * 0.07, cam.d);
        cam.lookAt(0, cam.y, 0);
        mod.rotation.y = ry;
        D.posa(mod, m.ok ? 3 : 0, t / 1e3, dt);
        R.render(S, cam);
      }
    }
  }
  return {
    apri(f) {
      tell = f;
      if (!box) crea();
      box.style.display = "";
      vista = "";
      A.pr = "";
      if (!aperto) {
        aperto = true;
        requestAnimationFrame(giraTutto);
      }
      tell({ t: "act", a: "apri" }, 1);
    },
    chiudi() {
      aperto = false;
      if (box) box.style.display = "none";
      coda = [];
      m = null;
    },
    st(x) {
      if (!x) return;
      m = x;
      sec = x.s;
      tSec = performance.now();
      if (x.f === "sfila" && !x.io && votoP === x.p && votoL && !x.v) x.v = votoL;
      mostra();
    },
    /* dopo un ricollegamento la TV rimanda il vestito gia scelto */
    msg(x) {
      if (x.l && x.c && !l) {
        nuovo(x.c, m ? m.g : 0, x.l);
      }
    },
    get dbg() {
      return { l, cat, m, coda: coda.length, lente, calls: R && R.info.render.calls, scegli, setTab(t) {
        tab = t;
        schede();
        lista();
      }, geo: R && R.info.memory.geometries };
    }
  };
})();
