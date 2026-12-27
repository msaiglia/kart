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
window.GIOCHI = window.GIOCHI || {};
GIOCHI.moda = function(hub) {
  "use strict";
  const { $, tutti, online, now, send, buzz, clamp } = hub, COL = hub.COL10, D = MODA, { THREE, T, M } = D, fondi = (g) => D.fondiL(g, true), TAU = Math.PI * 2, rnd = Math.random, rn = (v) => (rnd() - 0.5) * 2 * v, pick = (a) => a[Math.floor(rnd() * a.length)], VESTE = 300, NC = 10, OSP = [["Linetta", "#ffb08a", 0.85, [2, 12, 0]], ["Gavino", "#9ad08a", 0.6, [9, 10, 15]], ["Bonaria", "#ffd88a", 0.75, [4, 5, 0]], ["Efisio", "#8ac8ff", 0.5, [6, 1, 14]], ["Speranza", "#ffa0c8", 0.9, [5, 2, 3]], ["Bachisio", "#c8b08a", 0.42, [7, 13, 11]], ["Maddalena", "#d0a0ff", 0.8, [12, 3, 4]], ["Antioco", "#a0e0d0", 0.65, [10, 9, 1]], ["Rosetta", "#ff9a9a", 0.55, [8, 11, 7]]];
  D.leggero();
  const R = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" }), S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 16 / 9, 0.1, 80);
  R.toneMapping = THREE.NeutralToneMapping;
  R.toneMappingExposure = 1.05;
  R.domElement.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%";
  $("scene").appendChild(R.domElement);
  S.background = new THREE.Color("#140c1e");
  S.fog = new THREE.Fog("#140c1e", 17, 34);
  const ui = document.createElement("div");
  ui.className = "moda";
  ui.innerHTML = '<style>@font-face{font-family:"Bodoni Moda";font-weight:700;font-style:italic;src:url(data:font/woff2;base64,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) format("woff2")}@font-face{font-family:Jost;font-weight:700;src:url(data:font/woff2;base64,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) format("woff2")}.moda{position:absolute;left:0;top:0;right:0;bottom:0;font-family:Jost,sans-serif;font-weight:700;color:#fff;font-size:1em;overflow:hidden}.moda .alto{position:absolute;left:0;right:0;top:0;height:6.4em;padding:1.3em 2.2em;background:linear-gradient(rgba(20,8,34,.82),rgba(20,8,34,0));display:flex;align-items:baseline}.moda .logo{font:italic 700 2.7em "Bodoni Moda",Georgia,serif;margin-right:.7em}.moda .tm{font-size:1.7em;flex:1}.moda .ora{font-size:3.6em;line-height:1;font-variant-numeric:tabular-nums}.moda .ora.fretta{color:#ffd23a}.moda .cen{position:absolute;left:0;right:0;text-align:center;top:7.5em;text-shadow:0 .1em .5em rgba(20,8,34,.75)}.moda .cen h2{font:italic 700 6.4em/1.05 "Bodoni Moda",Georgia,serif;margin:0}.moda .cen p{font-size:2em;margin:.3em 0 0}.moda .cen.tema{top:14em}.moda .cen.tema h2{font-size:9em}.moda .cen.lobby{top:auto;bottom:3.6em;left:47em;right:2.4em;text-align:right}.moda .cen.lobby h2{font-size:3.6em}.moda .cen.lobby p{font-size:1.55em}.moda .cen.veste{top:6em}.moda .cen.veste h2{font-size:5em}.moda .cen.veste p{font-size:1.7em}.moda .tar{position:absolute;right:3.2em;top:9.5em;width:23em;text-align:left;text-shadow:0 .1em .4em rgba(20,8,34,.8)}.moda .tar b{display:block;font:italic 700 5.4em/1 "Bodoni Moda",Georgia,serif}.moda .tar span{font-size:1.8em}.moda .tar i{display:block;font-style:normal;font-size:1.9em;margin-top:.8em;color:#ffe08a}.moda .gio{position:absolute;left:2.2em;bottom:4.4em;display:flex}.moda .gg{background:rgba(20,8,34,.78);border-left:.45em solid;padding:.6em 1.2em;margin-right:1em;min-width:13em}.moda .gn{font-size:1.7em}.moda .gd{font-size:1.25em;opacity:.85}.moda .bas{position:absolute;left:2.2em;right:2.2em;bottom:1.5em;font-size:1.35em;text-shadow:0 .1em .4em #140822}.moda .pan{position:absolute;right:2.6em;top:5.4em;width:32em}.moda .pt{font:italic 700 2.9em/1.1 "Bodoni Moda",Georgia,serif;margin-bottom:.15em}.moda .pr{display:flex;align-items:center;background:rgba(20,8,34,.74);border-left:.45em solid;padding:0 .9em;margin-bottom:.32em;height:3.05em}.moda .pr.vero{background:rgba(255,79,154,.92)}.moda .po{font-size:1.5em;width:1.9em}.moda .pn{font-size:1.65em;flex:1;white-space:nowrap}.moda .ps{font-size:1.05em;opacity:.9;margin-right:1em;white-space:nowrap}.moda .pp{font-size:2em;width:2.1em;text-align:right;font-variant-numeric:tabular-nums}.moda .gio.tanti{flex-wrap:wrap;max-width:62em}.moda .gio.tanti .gg{min-width:0;width:10.6em;padding:.25em .7em;margin:.4em .5em 0 0}.moda .gio.tanti .gn{font-size:1.25em}.moda .gio.tanti .gd{font-size:.95em}.moda .gio.lato.tanti{flex-direction:row;width:23em;max-width:23em}.moda .gio.lato{left:auto;right:3.2em;flex-direction:column}.moda .gio.lato .gg{margin:.6em 0 0;width:15em}.moda .gio.lato.tanti .gg{width:10.6em;margin:.4em .5em 0 0}.moda .gio.lato.tanti{right:1.6em}.moda .cen.lobby~.gio.tanti{max-width:35em}</style><div class="alto"><b class="logo">Passerella</b><span class="tm"></span><span class="ora"></span></div><div class="cen"><h2></h2><p></p></div><div class="tar"><b></b><span></span><i></i></div><div class="gio"></div><div class="pan"></div><div class="bas"></div>';
  $("scene").appendChild(ui);
  const q = (s) => ui.querySelector(s), U = { tm: q(".tm"), ora: q(".ora"), cen: q(".cen"), h: q(".cen h2"), p: q(".cen p"), tar: q(".tar"), tn: q(".tar b"), tt: q(".tar span"), ts: q(".tar i"), gio: q(".gio"), pan: q(".pan"), bas: q(".bas") }, txt = (e, t) => {
    if (e.textContent !== t) e.textContent = t;
  }, vis = (e, on) => {
    const v = on ? "" : "none";
    if (e.style.display !== v) e.style.display = v;
  }, el = (p, c, t) => {
    const e = document.createElement("div");
    e.className = c;
    if (t !== void 0) e.textContent = t;
    p.appendChild(e);
    return e;
  };
  const sala = new THREE.Group();
  {
    const g = sala, Bx = (x, y, z) => new THREE.BoxGeometry(x, y, z);
    M(g, Bx(40, 0.1, 40), "#1c1228", 0, -0.62, -2);
    M(g, Bx(3.5, 0.55, 15), T("#efe6f2", "lucido"), 0, -0.275, 0);
    M(g, Bx(9.5, 0.55, 3.6), T("#efe6f2", "lucido"), 0, -0.275, -7.2);
    for (const s of [-1, 1]) {
      M(g, Bx(0.07, 0.07, 12.8), T("#ffd9f0", "luce"), s * 1.78, -0.04, 1.05);
      M(g, Bx(0.8, 7.4, 0.8), "#2a1a3c", s * 5.6, 3.1, -8.4);
      M(g, Bx(0.09, 7, 0.09), T("#ff8ad0", "luce"), s * 5.16, 3.2, -7.98);
    }
    M(g, Bx(3.5, 0.07, 0.07), T("#ffd9f0", "luce"), 0, -0.04, 7.5);
    M(g, Bx(13, 0.7, 0.9), "#2a1a3c", 0, 6.9, -8.4);
    for (const z of [-3, 3.2]) {
      M(g, Bx(12, 0.14, 0.14), T("#5a5068", "oro"), 0, 6.6, z);
      for (let i = 0; i < 6; i++) {
        const f = M(g, new THREE.CylinderGeometry(0.16, 0.24, 0.42, 12), "#2a2436", -4.5 + i * 1.8, 6.3, z);
        f.rotation.x = 0.4;
        M(g, new THREE.CylinderGeometry(0.2, 0.2, 0.03, 12), T("#fff4d8", "luce"), -4.5 + i * 1.8, 6.09, z + 0.09).rotation.x = 0.4;
      }
    }
    fondi(g, false);
    g.children.forEach((e) => {
      e.renderOrder = -1;
    });
    S.add(g);
  }
  const gente = new THREE.Group(), GEN = [];
  {
    const pl = ["#4a3a6a", "#6a3a5a", "#3a4a72", "#7a4a4a", "#3a5a5a", "#5a4a7a"];
    for (let b = 0; b < 4; b++) {
      const g = new THREE.Group();
      for (const s of [-1, 1]) for (let r = 0; r < 3; r++) for (let i = b + r % 2 * 2; i < 11; i += 4) {
        const x = s * (2.95 + r * 1.05), z = -4.6 + i * 1.12 + rn(0.12), y = r * 0.36 - 0.3, c = pick(pl), pe = pick(D.PELLE.slice(0, 5)), ch = pick(D.CHIOME.slice(0, 7));
        const p = new THREE.Object3D();
        p.geo = new THREE.CapsuleGeometry(0.27, 0.62, 2, 7);
        p.m = T(c);
        p.position.set(x, y + 0.45, z);
        g.add(p);
        const h = new THREE.Object3D();
        h.geo = new THREE.SphereGeometry(0.2, 8, 5);
        h.m = T(pe);
        h.position.set(x, y + 1.22, z);
        g.add(h);
        const k = new THREE.Object3D();
        k.geo = new THREE.SphereGeometry(0.225, 8, 4, 0, TAU, 0, 1.75);
        k.m = T(ch);
        k.position.set(x + s * 0.035, y + 1.26, z);
        g.add(k);
        for (const w of [-1, 1]) {
          const o = new THREE.Object3D();
          o.geo = new THREE.SphereGeometry(0.075, 5, 3);
          o.m = T(pe);
          o.position.set(x - s * 0.3, y + 0.72, z + w * 0.08);
          g.add(o);
        }
      }
      fondi(g, false);
      g.children.forEach((e) => {
        e.renderOrder = -2;
      });
      gente.add(g);
      GEN.push(g);
    }
    S.add(gente);
  }
  const FARI = [];
  {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 128;
    const x = c.getContext("2d"), g = x.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, "rgba(255,255,255,.75)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g;
    x.beginPath();
    x.moveTo(28, 0);
    x.lineTo(36, 0);
    x.lineTo(62, 128);
    x.lineTo(2, 128);
    x.fill();
    const t = new THREE.CanvasTexture(c);
    ["#ff7ac8", "#7ad0ff", "#ffd27a", "#b08aff"].forEach((k, i) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 7.4).translate(0, -3.7, 0), new THREE.MeshBasicMaterial({ map: t, color: k, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, side: 2, fog: false }));
      m.position.set(-4.6 + i * 3.07, 6.5, -4.6);
      S.add(m);
      FARI.push(m);
    });
  }
  const LAMPI = [];
  {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "#fff");
    g.addColorStop(0.25, "rgba(255,255,255,.8)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c);
    for (let i = 0; i < 7; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      s.v = 0;
      S.add(s);
      LAMPI.push(s);
    }
  }
  const OM = [];
  {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 4, 32, 32, 32);
    g.addColorStop(0, "rgba(40,12,60,.62)");
    g.addColorStop(0.55, "rgba(40,12,60,.3)");
    g.addColorStop(1, "rgba(40,12,60,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.5, 1.15).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }), 10);
    m.frustumCulled = false;
    m.renderOrder = 1;
    S.add(m);
    OM.m = m;
    OM.o = new THREE.Object3D();
  }
  const CO = [];
  {
    const g = new THREE.PlaneGeometry(0.13, 0.2), m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ side: 2 }), 150), o = new THREE.Object3D();
    m.frustumCulled = false;
    m.visible = false;
    for (let i = 0; i < 150; i++) {
      CO.push([rn(5), rnd() * 8, rn(3) - 1, rnd() * 6, 0.7 + rnd()]);
      m.setColorAt(i, new THREE.Color(pick(["#ff5fa2", "#ffc62b", "#4ab8e8", "#8a4ae0", "#ffffff"])));
    }
    S.add(m);
    CO.m = m;
    CO.o = o;
  }
  const fc = document.createElement("canvas");
  fc.width = 1280;
  fc.height = 800;
  const ft = new THREE.CanvasTexture(fc);
  ft.colorSpace = THREE.SRGBColorSpace;
  const fondo = new THREE.Mesh(new THREE.PlaneGeometry(10.6, 6.62), new THREE.MeshBasicMaterial({ map: ft, fog: false }));
  fondo.position.set(0, 3.28, -8.75);
  S.add(fondo);
  function dipingi(s) {
    const x = fc.getContext("2d"), W2 = 1280, H = 800, cielo = (...c) => {
      const g = x.createLinearGradient(0, 0, 0, H);
      c.forEach((k, i) => g.addColorStop(i / (c.length - 1), k));
      x.fillStyle = g;
      x.fillRect(0, 0, W2, H);
    }, cer = (a, b, r2, c) => {
      x.fillStyle = c;
      x.beginPath();
      x.arc(a, b, r2, 0, TAU);
      x.fill();
    }, pol = (c, ...p) => {
      x.fillStyle = c;
      x.beginPath();
      for (let i = 0; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]);
      x.fill();
    }, ret = (c, a, b, w, h) => {
      x.fillStyle = c;
      x.fillRect(a, b, w, h);
    }, onde = (c, y, a, l) => {
      x.fillStyle = c;
      x.beginPath();
      x.moveTo(0, H);
      for (let i = 0; i <= W2; i += 10) x.lineTo(i, y + Math.sin(i / l) * a + Math.sin(i / l * 2.3 + 1) * a * 0.4);
      x.lineTo(W2, H);
      x.fill();
    };
    let sd = 9;
    const r = () => {
      sd = sd * 16807 % 2147483647;
      return sd / 2147483647;
    };
    x.globalAlpha = 1;
    const stelle = (n) => {
      for (let i = 0; i < n; i++) cer(r() * W2, r() * H * 0.62, 0.8 + r() * 2.2, "rgba(255,255,255," + (0.4 + r() * 0.6) + ")");
    }, riflessi = (y, c) => {
      for (let i = 0; i < 90; i++) {
        const v = y + Math.pow(r(), 1.6) * (H - y);
        ret(c, r() * W2, v, 20 + r() * 90 * (v - y) / (H - y) + 12, 2 + 3 * (v - y) / (H - y));
      }
    };
    if (s === "anni80") {
      cielo("#1a0a3e", "#6a1a7a", "#ff4a8a", "#ffb04a");
      const g = x.createLinearGradient(0, 180, 0, 520);
      g.addColorStop(0, "#fff07a");
      g.addColorStop(1, "#ff4a9a");
      cer(640, 370, 200, g);
      for (let i = 0; i < 8; i++) ret("#c02a7e", 420, 370 + i * 24, 440, 4 + i * 1.6);
      ret("#14082e", 0, 520, W2, 280);
      x.strokeStyle = "#ff5fd0";
      x.lineWidth = 3;
      for (let i = -14; i <= 14; i++) {
        x.beginPath();
        x.moveTo(640 + i * 48, 520);
        x.lineTo(640 + i * 240, 800);
        x.stroke();
      }
      for (let i = 0; i < 9; i++) {
        const y = 520 + Math.pow(i / 9, 1.8) * 280;
        x.beginPath();
        x.moveTo(0, y);
        x.lineTo(W2, y);
        x.stroke();
      }
    }
    if (s === "balai") {
      cielo("#0a1236", "#1c2a66", "#4a4a92");
      stelle(130);
      cer(930, 190, 74, "#fff6da");
      for (let i = 1; i < 6; i++) cer(930, 190, 74 + i * 22, "rgba(255,246,218,.05)");
      ret("#16245a", 0, 510, W2, 290);
      for (let i = 0; i < 40; i++) ret("rgba(255,246,218," + (0.5 - i * 0.01) + ")", 930 - 20 - r() * 60 - i * 1.4, 514 + i * 7, 50 + r() * 70 + i * 2, 3);
      riflessi(520, "rgba(150,170,240,.25)");
      pol("#241c40", 0, 800, 0, 470, 150, 440, 320, 455, 440, 520, 520, 600, 420, 700, 380, 800);
      ret("#efe4d0", 150, 340, 130, 110);
      pol("#c8785a", 138, 344, 215, 288, 292, 344);
      pol("#efe4d0", 196, 296, 196, 250, 236, 250, 236, 296);
      cer(216, 272, 10, "#3a2c50");
      ret("#5a3a4a", 200, 396, 32, 54);
    }
    if (s === "porto") {
      cielo("#5ab4e8", "#bfe6f6", "#ffe8c0");
      for (let i = 0; i < 6; i++) {
        const a = r() * W2, b = 80 + r() * 140;
        for (let k = 0; k < 5; k++) cer(a + k * 34, b + k % 2 * 10, 30, "rgba(255,255,255,.7)");
      }
      ret("#2a7ab0", 0, 520, W2, 280);
      riflessi(526, "rgba(255,255,255,.35)");
      for (const a of [130, 1010]) {
        ret("#e8662a", a, 200, 22, 330);
        ret("#e8662a", a + 90, 260, 18, 270);
        pol("#e8662a", a - 110, 236, a + 240, 210, a + 240, 226, a - 110, 256);
        ret("#8a3a1a", a - 60, 250, 3, 130);
      }
      pol("#f4f6fa", 380, 430, 940, 430, 890, 560, 420, 560);
      pol("#1b3a6a", 396, 500, 922, 500, 890, 560, 420, 560);
      ret("#ffffff", 450, 350, 400, 84);
      ret("#ffffff", 520, 296, 250, 60);
      ret("#e3342f", 610, 230, 60, 70);
      ret("#1b2350", 610, 230, 60, 16);
      for (let i = 0; i < 12; i++) ret("#4a90c0", 470 + i * 31, 376, 17, 20);
      for (let i = 0; i < 24; i++) pol(["#e3342f", "#ffc62b", "#ffffff", "#2457b8"][i % 4], i * 54, 40 + Math.sin(i * 0.5) * 16, i * 54 + 40, 40 + Math.sin(i * 0.5) * 16, i * 54 + 20, 84 + Math.sin(i * 0.5) * 16);
    }
    if (s === "nuraghe") {
      cielo("#ff9a5a", "#ffd08a", "#fff0c8");
      cer(300, 330, 80, "#fff4d0");
      onde("#b8945a", 470, 40, 190);
      onde("#8a9a4a", 540, 34, 150);
      for (let y = 0; y < 11; y++) {
        const w = 330 - y * 15;
        for (let i = 0; i < 9; i++) {
          x.fillStyle = ["#8a7a68", "#7a6c5c", "#9a8a76", "#6e6152"][(i * 3 + y * 5) % 4];
          x.fillRect(900 - w / 2 + i * w / 9 + y % 2 * 6, 580 - y * 30, w / 9 - 3, 27);
        }
      }
      pol("#2a2028", 872, 610, 872, 545, 900, 510, 928, 545, 928, 610);
      onde("#6a8a3a", 610, 18, 120);
      for (let i = 0; i < 26; i++) {
        const a = i * 50, b = 60 + Math.sin(i / 25 * Math.PI * 3) * 26 + 30;
        pol(["#e3342f", "#ffffff", "#1c1c22", "#ffc62b"][i % 4], a, b, a + 38, b, a + 19, b + 46);
      }
      for (let i = 0; i < 60; i++) cer(r() * W2, 640 + r() * 150, 6 + r() * 6, ["#e3342f", "#ffc62b", "#ffffff", "#c05ad0"][i % 4]);
    }
    if (s === "palestra") {
      cielo("#2a2f3a", "#3a414f");
      for (let i = 0; i < 9; i++) for (let j = 0; j < 20; j++) ret((i + j) % 3 ? "#343b48" : "#3c4452", j * 70 - i % 2 * 35, i * 62, 66, 58);
      ret("#1c1f28", 0, 560, W2, 240);
      ret("#e3342f", 0, 545, W2, 15);
      for (const a of [150, 520, 890]) {
        ret("#8a92a2", a, 210, 14, 350);
        ret("#8a92a2", a + 230, 210, 14, 350);
        ret("#c8ced8", a - 60, 300, 360, 9);
        for (const b of [a - 44, a - 22, a + 262, a + 284]) {
          x.fillStyle = ["#e3342f", "#ffc62b", "#2457b8", "#3fae5a"][b * 7 % 4];
          x.fillRect(b, 236, 16, 138);
        }
      }
      for (let i = 0; i < 8; i++) {
        cer(110 + i * 150, 660, 42, ["#ff7a2a", "#4ab8e8", "#ffc62b", "#8a4ae0"][i % 4]);
        cer(98 + i * 150, 646, 12, "rgba(255,255,255,.4)");
      }
    }
    if (s === "spazio") {
      cielo("#050818", "#141a4a", "#3a1a5a");
      stelle(260);
      cer(960, 230, 130, "#e88a4a");
      for (let i = 0; i < 6; i++) {
        x.save();
        x.beginPath();
        x.arc(960, 230, 130, 0, TAU);
        x.clip();
        ret("rgba(255,220,160," + (0.1 + i % 2 * 0.16) + ")", 820, 110 + i * 42, 280, 22);
        x.restore();
      }
      x.strokeStyle = "#ffe0a8";
      x.lineWidth = 14;
      x.beginPath();
      x.ellipse(960, 230, 220, 46, -0.25, 0, TAU);
      x.stroke();
      cer(250, 170, 56, "#7ad0e8");
      onde("#6a6a8a", 610, 16, 110);
      for (let i = 0; i < 12; i++) {
        x.fillStyle = "#55557a";
        x.beginPath();
        x.ellipse(r() * W2, 670 + r() * 110, 30 + r() * 50, 10 + r() * 12, 0, 0, TAU);
        x.fill();
      }
      pol("#e8ecf4", 380, 600, 380, 400, 420, 310, 460, 400, 460, 600);
      pol("#e3342f", 340, 620, 380, 520, 380, 600);
      pol("#e3342f", 500, 620, 460, 520, 460, 600);
      cer(420, 430, 22, "#4ab8e8");
    }
    if (s === "fiaba") {
      cielo("#7ab8f4", "#d8c0f8", "#ffd8ec");
      for (let i = 0; i < 7; i++) {
        x.strokeStyle = ["#ff6a6a", "#ffa84a", "#ffe86a", "#7ad87a", "#6ab8f4", "#7a7af0", "#c07af0"][i];
        x.globalAlpha = 0.55;
        x.lineWidth = 16;
        x.beginPath();
        x.arc(640, 700, 560 - i * 16, Math.PI, 0);
        x.stroke();
      }
      x.globalAlpha = 1;
      onde("#9ad07a", 570, 30, 170);
      const tor = (a, w, h, c) => {
        ret("#f6ecf8", a, 580 - h, w, h);
        pol(c, a - 14, 580 - h, a + w / 2, 580 - h - w * 1.35, a + w + 14, 580 - h);
        ret("#7a5aa8", a + w / 2 - 8, 600 - h, 16, 30);
      };
      tor(500, 280, 150, "#f6ecf8");
      tor(470, 70, 260, "#8a4ae0");
      tor(740, 70, 260, "#8a4ae0");
      tor(590, 100, 340, "#ff5fa2");
      pol("#7a4a3a", 612, 580, 612, 510, 640, 480, 668, 510, 668, 580);
      onde("#6ab85a", 620, 16, 110);
      for (let i = 0; i < 70; i++) cer(r() * W2, 640 + r() * 150, 5 + r() * 7, ["#ff5fa2", "#ffffff", "#ffc62b", "#8a4ae0"][i % 4]);
    }
    if (s === "neve") {
      cielo("#5a9ae0", "#c8e4fa", "#ffffff");
      for (const [a, h, w] of [[180, 330, 330], [600, 420, 420], [1040, 360, 370]]) {
        pol("#6a7a9a", a - w, 620, a, 620 - h, a + w, 620);
        pol("#ffffff", a - w * 0.36, 620 - h * 0.64, a, 620 - h, a + w * 0.36, 620 - h * 0.64, a + w * 0.18, 620 - h * 0.56, a + w * 0.05, 620 - h * 0.66, a - w * 0.12, 620 - h * 0.54);
      }
      onde("#f4faff", 580, 22, 170);
      for (let i = 0; i < 13; i++) {
        const a = i * 104 + r() * 40, b = 640 + r() * 60;
        ret("#6a4a3a", a - 6, b, 12, 26);
        for (let k = 0; k < 3; k++) {
          pol("#2a6a5a", a - 48 + k * 12, b - k * 34, a, b - 62 - k * 34, a + 48 - k * 12, b - k * 34);
          pol("#ffffff", a - 16, b - 40 - k * 34, a, b - 62 - k * 34, a + 16, b - 40 - k * 34);
        }
      }
      for (let i = 0; i < 160; i++) cer(r() * W2, r() * H, 2 + r() * 3.5, "rgba(255,255,255,.9)");
    }
    if (s === "mare") {
      cielo("#3aa8e8", "#a8e4f4", "#e8faf4");
      cer(1030, 140, 72, "#fff0a0");
      ret("#1a9ac0", 0, 400, W2, 200);
      riflessi(406, "rgba(255,255,255,.4)");
      ret("rgba(120,240,230,.5)", 0, 510, W2, 80);
      onde("#ffffff", 572, 7, 70);
      onde("#f4dca4", 586, 8, 70);
      for (const [a, c] of [[230, "#e3342f"], [900, "#2457b8"]]) {
        ret("#ffffff", a - 4, 420, 8, 260);
        for (let i = 0; i < 6; i++) {
          x.fillStyle = i % 2 ? "#ffffff" : c;
          x.beginPath();
          x.moveTo(a, 340);
          x.arc(a, 440, 130, Math.PI + i * Math.PI / 6, Math.PI + (i + 1) * Math.PI / 6);
          x.fill();
        }
      }
      pol("#ffffff", 560, 390, 560, 270, 640, 390);
      pol("#ff7a2a", 550, 390, 550, 300, 500, 390);
      pol("#6a4a3a", 490, 396, 660, 396, 630, 420, 520, 420);
    }
    if (s === "gala") {
      cielo("#5a0f22", "#8a1a34");
      for (let i = 0; i < 32; i++) {
        const g = x.createLinearGradient(i * 40, 0, i * 40 + 40, 0);
        g.addColorStop(0, "#5a0a1e");
        g.addColorStop(0.5, "#c02a48");
        g.addColorStop(1, "#5a0a1e");
        x.fillStyle = g;
        x.fillRect(i * 40, 0, 41, H);
      }
      for (let i = 0; i < 9; i++) {
        x.fillStyle = "#7a1228";
        x.beginPath();
        x.ellipse(i * 160, 0, 92, 130, 0, 0, Math.PI);
        x.fill();
        x.strokeStyle = "#e8c04a";
        x.lineWidth = 8;
        x.beginPath();
        x.ellipse(i * 160, 0, 92, 130, 0, 0, Math.PI);
        x.stroke();
      }
      ret("#e8c04a", 638, 0, 4, 190);
      for (let k = 0; k < 3; k++) {
        x.strokeStyle = "#e8c04a";
        x.lineWidth = 7;
        x.beginPath();
        x.ellipse(640, 190 + k * 46, 200 - k * 52, 34 - k * 6, 0, 0, TAU);
        x.stroke();
        for (let i = 0; i < 12 - k * 3; i++) {
          const a = i / (12 - k * 3) * TAU, u = 640 + Math.cos(a) * (200 - k * 52), v = 190 + k * 46 + Math.sin(a) * (34 - k * 6);
          cer(u, v - 16, 24, "rgba(255,230,150,.2)");
          cer(u, v - 14, 8, "#fff4c8");
        }
      }
    }
    if (s === "logo") {
      cielo("#2a1248", "#7a2a7a", "#ff7ab0");
      for (let i = 0; i < 70; i++) cer(r() * W2, r() * H, 3 + r() * 26, "rgba(255,255,255," + (0.03 + r() * 0.09) + ")");
      x.fillStyle = "#ffffff";
      x.textAlign = "center";
      x.font = 'italic 700 190px "Bodoni Moda",Georgia,serif';
      x.fillText("Passerella", 640, 330);
    }
    ft.needsUpdate = true;
    D.LUCE.tag.value.set({ anni80: "#ff5fd0", balai: "#8aa8ff", spazio: "#8a8aff", neve: "#bfe0ff", mare: "#8af0ff", gala: "#ffc07a" }[s] || "#ff9ac8");
  }
  let state = "lobby", fase = "lobby", cat = "donna", tf = 0, tt = 0, giro = 0, tm = null, C = [], turno = 0, lista = [], attesi = [], tHud = 0, tSt = 0, pub = 0, posa = 0, tPosa = 0, vuoto = 0, ultimo = 0, W = 0, scala = 1, ordine = [];
  const tema = () => tm || D.TEMI[0], attesa = () => ({ tot: 0, l: null, ok: false, voti: {}, bello: "" }), mo = (k) => k.mo || (k.mo = attesa()), vivi = () => tutti().filter(online), nome = (c) => c.k ? c.k.name : c.cpu[0], colore = (c) => c.k ? COL[c.k.slot] : c.cpu[1], WW = () => D.CAT.find((c) => c[0] === cat);
  const togli = () => {
    lista.forEach((z) => D.butta(z.r));
    lista = [];
  }, metti = (r, x, z, ry) => {
    r.position.set(x, 0, z);
    r.rotation.y = ry || 0;
    S.add(r);
    const o = { r, x, z, ry: ry || 0, p: 0, cam: false };
    lista.push(o);
    return o;
  }, passo = (r) => {
    const A = r.userData, g = D.CORPI[cat].gamba;
    return 2 * g * Math.sin((A.sir ? 9 : A.str || A.lunga > 0.7 ? 15 : 25) * Math.PI / 180) * 5.6 / Math.PI;
  };
  const NERO = new THREE.MeshBasicMaterial({ color: "#2a1440" }), ombra = (r, on) => r.traverse((e) => {
    if (e.isMesh) {
      if (on) {
        e.mm = e.mm || e.material;
        e.material = NERO;
      } else if (e.mm) e.material = e.mm;
    }
  });
  function vetrina() {
    togli();
    D.CAT.forEach((c, i) => {
      const l = { donna: { ca: ["onde", "#4a2a1c"], pe: 1, oc: 2, la: 1, om: 1, ab: ["lungo", "#8a4ae0", 0], sc: ["tacchi", "#ffc62b", 0], ex: [["collana", "#4ab8e8", 0]] }, uomo: { ca: ["riga", "#1f1614"], pe: 3, oc: 0, so: ["camicia", "#ffffff", 0], st: ["classici", "#1b2350", 0], gi: ["blazer", "#1b2350", 0], sc: ["mocassini", "#8a5a3a", 0], ex: [["papillon", "#e3342f", 0]] }, bimba: { ca: ["coda", "#d8a04a"], pe: 1, oc: 1, ab: ["prendisole", "#ffc62b", 3], sc: ["sneaker", "#ff5fa2", 0], ex: [] }, bimbo: { ca: ["spettinati", "#4a2a1c"], pe: 2, oc: 0, so: ["marinara", "#e3342f", 0], st: ["bermuda", "#2457b8", 0], sc: ["sneaker", "#ffc62b", 0], ex: [["berretto", "#e3342f", 0]] } }[c[0]];
      const o = metti(D.veste(D.pulisci(l, c[0]), c[0], { det: 0.45 }), -2.55 + i * 1.7, -5.6, 0);
      o.cat = c[0];
    });
  }
  function vai(f) {
    fase = f;
    tf = 0;
    attesi = [];
    AUD.setBrano(f === "tema" || f === "veste" ? "modaguarda" : "modasfila");
    vis(U.pan, false);
    vis(U.tar, false);
    vis(U.cen, false);
    tSt = 0;
    tHud = 0;
    CO.m.visible = false;
  }
  function lobby() {
    state = "lobby";
    vai("lobby");
    dipingi("logo");
    vetrina();
    AUD.setMode("lobby");
    AUD.setFast(false);
  }
  function inizia() {
    const v = vivi();
    if (!v.length) return;
    state = "play";
    giro++;
    const u = tm;
    tm = pick(D.TEMI.filter((t) => t !== u));
    tutti().forEach((k) => {
      if (k) k.mo = attesa();
    });
    hub.fr.reset();
    nuovoTema();
  }
  function nuovoTema() {
    tutti().forEach((k) => {
      if (k) {
        mo(k).ok = false;
        k.mo.l = null;
      }
    });
    vai("tema");
    dipingi(tema().s);
    togli();
    AUD.setMode("count");
    AUD.play("bell");
    vivi().forEach((k) => buzz(k, 90));
  }
  function vestizione() {
    vai("veste");
    AUD.setMode("lobby");
    togli();
    for (let i = 0; i < 5; i++) {
      const o = metti(D.veste(D.stilista(cat, tema(), 0), cat, { det: 0.32 }), -3 + i * 1.5, -5.4 - i % 2 * 0.7, 0);
      ombra(o.r, true);
      o.p = i * 2 % 6;
    }
  }
  function sipario() {
    C = [];
    tutti().forEach((k) => {
      if (k && (online(k) || mo(k).l)) C.push({ k, l: mo(k).l || D.pulisci(null, cat) });
    });
    OSP.slice().sort(() => rnd() - 0.5).slice(0, NC - C.length).forEach((o) => C.push({ cpu: o, l: D.stilista(cat, tema(), o[2]) }));
    C.forEach((c) => {
      c.g = D.giuria(c.l, tema());
      c.v = {};
      c.b = [];
      c.sala = clamp(Math.round(c.g.tot / 10 + rn(0.8)), 1, 5);
    });
    C.sort(() => rnd() - 0.5);
    turno = 0;
    entra();
  }
  const muovi = (o, i) => {
    o.mos = [i, 0];
  };
  function entra() {
    vai("sfila");
    AUD.setMode("race");
    togli();
    const c = C[turno], r = D.veste(c.l, cat, { det: 0.55 });
    c.o3 = metti(r, 0, -7.4, 0);
    c.o3.cam = true;
    c.o3.f = 0;
    c.o3.ck = 0;
    c.o3.rit = clamp(10.7 / (c.k ? 4.4 : 3.2) / passo(r), 1, 2.1);
    posa = 0;
    txt(U.tn, nome(c));
    txt(U.tt, (c.k ? "sfila adesso" : "concorrente virtuale") + " · " + (turno + 1) + " di " + C.length);
    U.tn.style.color = colore(c);
    vis(U.tar, true);
    if (c.k) buzz(c.k, 120);
  }
  function schiera(L) {
    attesi = L.slice();
  }
  function finale() {
    vai("finale");
    togli();
    AUD.setMode("race");
    AUD.play("power");
    const n = C.length;
    schiera(C.map((c, i) => {
      const d = i % 2, q2 = Math.floor(i / 2) - (Math.ceil((n - d) / 2) - 1) / 2;
      return { c, x: q2 * 1.62 + (d ? 0.4 : -0.4), z: d ? -7.1 : -5.9, sx: d };
    }));
    vivi().forEach((k) => buzz(k, 150));
  }
  function podio() {
    state = "over";
    vai("podio");
    dipingi("gala");
    togli();
    C.forEach((c) => {
      const v = Object.keys(c.v).map((k) => c.v[k]).concat(c.sala);
      c.media = v.reduce((a, b) => a + b, 0) / v.length;
      c.pub = Math.round(c.media * 10);
      c.tot = c.pub + c.g.tot;
    });
    C.sort((a, b) => b.tot - a.tot || b.g.tot - a.g.tot);
    hub.award(C.filter((c) => c.k).map((c) => c.k));
    const n = Math.min(3, C.length);
    [1, 0, 2].filter((i) => i < n).forEach((i, j) => {
      const o = metti(D.veste(C[i].l, cat, { det: 0.55 }), (j - (n - 1) / 2) * 1.8, -3.9 + (i ? 0 : 1), 0);
      o.c = C[i];
      o.p = [3, 2, 1][i];
    });
    tavola();
    CO.m.visible = true;
    AUD.setMode("lobby");
    AUD.play("win");
    vivi().forEach((k) => buzz(k, 200));
  }
  function tavola() {
    U.pan.textContent = "";
    el(U.pan, "pt", "Classifica");
    C.forEach((c, i) => {
      const r = el(U.pan, "pr" + (c.k ? " vero" : ""));
      r.style.borderColor = colore(c);
      el(r, "po", i + 1 + "°");
      el(r, "pn", nome(c));
      el(r, "ps", "giuria " + c.g.tot + " · pubblico " + c.media.toFixed(1).replace(".", ","));
      el(r, "pp", String(c.tot));
    });
    vis(U.pan, true);
  }
  const lampo = () => {
    const s = LAMPI.find((s2) => s2.v <= 0);
    if (s) {
      s.v = 1;
      const a = pick([-1, 1]);
      s.position.set(a * (2.7 + rnd() * 2), 0.6 + rnd() * 1.4, rn(4) + 2);
      s.scale.setScalar(0.8 + rnd() * 1.2);
    }
  };
  function passoGioco(dt) {
    tf += dt;
    tt += dt;
    const n = vivi().length;
    if (state === "play") {
      vuoto = n ? 0 : vuoto + dt;
      if (vuoto > 40) {
        vuoto = 0;
        lobby();
        return;
      }
    }
    if (fase === "tema" && tf > 4.2) vestizione();
    else if (fase === "veste") {
      const v = vivi();
      if (tf > VESTE || v.length && tf > 3 && v.every((k2) => mo(k2).ok)) {
        if (!lista.fine) {
          lista.fine = tf;
        }
        if (tf - lista.fine > 1.2) sipario();
      } else lista.fine = 0;
      const sec = Math.ceil(VESTE - tf);
      if (sec !== ultimo) {
        ultimo = sec;
        if (sec <= 5 && sec > 0) AUD.play("beep");
        if (sec === 30 || sec === 60) v.forEach((k2) => buzz(k2, 150));
      }
    } else if (fase === "sfila") {
      const c = C[turno], o = c.o3, v = passo(o.r) * o.rit, tieni = c.k ? 10 : 3.6;
      o.ck += dt * (o.cam ? o.rit : 1);
      if (o.f === 0) {
        o.cam = true;
        o.r.position.z += v * dt;
        if (o.r.position.z >= 3.3) {
          o.f = 1;
          o.t = 0;
          posa = 0;
          o.p = 1;
          AUD.play("power");
        }
      } else if (o.f === 1) {
        o.cam = false;
        o.t += dt;
        if (!c.libera && o.t > 0.5 + posa * 2.1 && !o.mos && o.t < tieni - 1.4) {
          muovi(o, c.cpu ? c.cpu[3][posa % 3] : Math.floor(rnd() * D.MOSSE.length));
          posa++;
          o.p = pick([1, 2, 4, 5]);
          lampo();
        }
        if (o.t > tieni && (!o.mos || o.t > tieni + 1.5)) {
          o.f = 2;
          o.t = 0;
        }
      } else {
        o.t += dt;
        const a = Math.min(1, o.t / 0.6);
        o.r.rotation.y = Math.PI * a * a * (3 - 2 * a);
        o.cam = o.t > 0.3;
        if (a === 1) o.r.position.z -= v * dt;
        const fatti = vivi().every((k2) => k2 === c.k || c.v[k2.slot]);
        if (o.t > (fatti ? 1.2 : c.k ? 6 : 3.2)) {
          turno++;
          if (turno < C.length) entra();
          else finale();
          return;
        }
      }
      if (rnd() < dt * (o.f === 1 ? 7 : 2.5)) lampo();
      pub = o.f === 1 ? 0.8 : 0.4;
    } else if (fase === "finale") {
      if (attesi.length) {
        const q2 = attesi.shift(), o = metti(D.veste(q2.c.l, cat, { det: 0.24 }), q2.x, q2.z, 0);
        o.c = q2.c;
        o.p = pick([0, 1, 2, 4]);
        o.alt = 1 + rnd() * 3;
      }
      lista.forEach((o) => {
        if (o.c && !o.mos && (o.c.cpu || !o.c.gia) && (o.alt -= dt) < 0) {
          muovi(o, o.c.cpu ? pick(o.c.cpu[3]) : Math.floor(rnd() * D.MOSSE.length));
          o.alt = 2 + rnd() * 3;
        }
      });
      if (rnd() < dt * 7) lampo();
      pub = 0.8;
      if (tf > 16) {
        podio();
        return;
      }
    }
    pub *= Math.exp(-dt * 0.6);
    if (fase === "podio") {
      if (rnd() < dt * 4) lampo();
      lista.forEach((o) => {
        o.alt = (o.alt || 2 + rnd() * 3) - dt;
        if (o.alt < 0 && !o.mos) {
          muovi(o, pick([0, 1, 2, 5, 10, 11, 13]));
          o.alt = 3 + rnd() * 4;
        }
      });
    }
    lista.forEach((o) => {
      if (o.mos && (o.mos[1] += dt) >= D.MOSSE[o.mos[0]][1]) o.mos = null;
    });
    lista.forEach((o, i) => {
      if (fase === "lobby") {
        o.r.rotation.y = o.cat === cat ? Math.sin(tt * 1.1) * 0.5 : 0;
        o.p = o.cat === cat ? 1 : 0;
      }
      if (fase === "veste") {
        o.r.rotation.y = Math.sin(tt * 0.5 + i * 2) * 0.9;
        if (Math.floor(tt / 5 + i / 3) % 6 !== o.z6) {
          o.z6 = Math.floor(tt / 5 + i / 3) % 6;
          o.p = (o.z6 + i) % 6;
        }
      }
      D.posa(o.r, o.p, o.ck !== void 0 ? o.ck : tt + i * 0.7, dt, o.cam, o.mos);
    });
    const pa = AUD.brano && fase === "sfila" ? 1 : 0.4;
    GEN.forEach((g2, i) => {
      g2.position.y = Math.abs(Math.sin(tt * 6.5 + i * 1.3)) * 0.06 * pa;
    });
    FARI.forEach((f, i) => {
      f.rotation.z = Math.sin(tt * 0.7 + i * 1.7) * 0.42;
      f.material.opacity = 0.16 + Math.sin(tt * 1.6 + i) * 0.05;
    });
    LAMPI.forEach((s) => {
      s.v = Math.max(0, s.v - dt * 5);
      s.material.opacity = s.v;
      s.visible = s.v > 0;
    });
    if (CO.m.visible) {
      CO.forEach((c, i) => {
        c[1] -= dt * c[4];
        if (c[1] < 0) c[1] = 8;
        CO.o.position.set(c[0] + Math.sin(tt + c[3]) * 0.3, c[1], c[2]);
        CO.o.rotation.set(tt * 2 + c[3], tt * 1.4 + c[3], 0);
        CO.o.updateMatrix();
        CO.m.setMatrixAt(i, CO.o.matrix);
      });
      CO.m.instanceMatrix.needsUpdate = true;
    }
    OM.m.count = Math.min(10, lista.length);
    lista.forEach((o, i) => {
      if (i > 9) return;
      const A = o.r.userData, h2 = Math.max(0, A.t.position.y - A.ga);
      OM.o.position.set(o.r.position.x + 0.12, 0.012, o.r.position.z - 0.1);
      OM.o.scale.setScalar((cat === "donna" || cat === "uomo" ? 1 : 0.72) * (1 - Math.min(0.5, h2 * 0.6)));
      OM.o.updateMatrix();
      OM.m.setMatrixAt(i, OM.o.matrix);
    });
    OM.m.instanceMatrix.needsUpdate = true;
    const ad = cat === "donna" || cat === "uomo", h = ad ? 1.85 : 1.3;
    let p, g, fv = 30;
    if (fase === "sfila") {
      const o = C[turno].o3, z = o.r.position.z;
      if (o.f === 0) {
        p = [1.5 - tf * 0.18, h + 0.35, Math.max(3.6, z + 8.9)];
        g = [0.25, h + 0.1, z];
      } else if (o.f === 1) {
        const a = Math.sin(o.t * 0.42) * 0.55;
        p = [Math.sin(a) * 8.9, h + 0.45, z + Math.cos(a) * 8.9];
        g = [0.6, h + (ad ? 0.22 : 0.14), z];
      } else {
        p = [-1.4, h + 0.7, 11.4];
        g = [0.3, h, z * 0.6];
      }
      if (!ad) fv = 24;
    } else if (fase === "lobby") {
      p = [Math.sin(tt * 0.2) * 0.5, 2.2, 5.6];
      g = [0, 1.62, -6];
    } else if (fase === "finale") {
      p = [Math.sin(tt * 0.35) * 1.6, h + 0.7, 5.2];
      g = [0, h - 0.35, -6.4];
      fv = ad ? 34 : 32;
    } else if (fase === "podio") {
      p = [-1.6 + Math.sin(tt * 0.3) * 0.25, h + 0.5, 5.6];
      g = [1.75, h - 0.05, -3.6];
      fv = ad ? 34 : 27;
    } else {
      p = [Math.sin(tt * 0.18) * 1.1, 2.5, 6.6];
      g = [0, 2.35, -6];
    }
    const k = regia.n ? 1 - Math.exp(-dt * 2.6) : 1;
    regia.n = 1;
    const taglio = regia.f !== fase || regia.t !== turno;
    regia.f = fase;
    regia.t = turno;
    const kk = taglio ? 1 : k;
    regia.p.lerp(regia.v.set(p[0], p[1], p[2]), kk);
    regia.g.lerp(regia.v.set(g[0], g[1], g[2]), kk);
    cam.position.copy(regia.p);
    cam.lookAt(regia.g);
    if (Math.abs(cam.fov - fv) > 0.01) {
      cam.fov += (fv - cam.fov) * kk;
      cam.updateProjectionMatrix();
    }
  }
  const regia = { p: new THREE.Vector3(), g: new THREE.Vector3(), v: new THREE.Vector3(), n: 0 };
  function scritte() {
    const t = tema(), pl = tutti().filter(Boolean);
    txt(U.tm, fase === "lobby" ? "" : (fase === "finale" ? "Gran finale · " : "") + WW()[1] + " · " + t.nome);
    const s = Math.max(0, Math.ceil(VESTE - tf));
    vis(U.ora, fase === "veste");
    if (fase === "veste") {
      txt(U.ora, Math.floor(s / 60) + ":" + ("0" + s % 60).slice(-2));
      U.ora.className = "ora" + (s <= 30 ? " fretta" : "");
    }
    vis(U.cen, fase === "tema" || fase === "veste" || fase === "lobby");
    U.cen.className = "cen " + fase;
    if (fase === "lobby") {
      txt(U.h, "Sfilano: " + WW()[1]);
      txt(U.p, "Sfilano in dieci: " + Math.max(0, NC - pl.filter(online).length) + " concorrenti virtuali. Premete Via!");
    } else {
      txt(U.h, t.nome);
      txt(U.p, t.idea);
    }
    const tanti = pl.length > 3;
    vis(U.gio, fase === "veste" || fase === "lobby" || fase === "sfila");
    U.gio.className = "gio" + (fase === "sfila" ? " lato" : "") + (tanti ? " tanti" : "");
    const c = C[turno], gs = JSON.stringify(pl.map((k) => [k.slot, k.name, online(k), fase, fase === "veste" ? mo(k).ok : fase === "sfila" && c ? c.k === k ? 2 : !!c.v[k.slot] : 0]));
    if (gs !== U.gs) {
      U.gs = gs;
      U.gio.textContent = "";
      pl.forEach((k) => {
        const e = el(U.gio, "gg");
        e.style.borderColor = COL[k.slot];
        el(e, "gn", k.name);
        el(e, "gd", !online(k) ? "scollegato" : fase === "veste" ? mo(k).ok ? "Pronto!" : "sceglie i vestiti…" : fase === "sfila" && c ? c.k === k ? "in passerella" : c.v[k.slot] ? "ha votato" : "sta votando…" : "c’è");
      });
    }
    if (fase === "sfila" && c) txt(U.ts, c.b.length ? c.b[c.b.length - 1] : "");
    txt(U.bas, fase === "veste" ? "Vestite il modello sul telefono: qui non si vede niente fino alla sfilata" : fase === "sfila" ? "Date le stelle dal telefono" : fase === "finale" ? "Tutti sul palco: fate le vostre mosse dal telefono" : fase === "podio" ? "Via! per una nuova sfida" : "");
    hub.diag = fase === "podio" && !tanti ? (k) => k.rs && k.rs.length ? Math.round(k.rs.reduce((a, b) => a + b, 0) / k.rs.length) + " ms" : "–" : null;
  }
  const stato = (k) => {
    const c = C[turno], m = { f: fase, c: cat, g: giro, t: D.TEMI.indexOf(tema()), s: Math.max(0, Math.round(VESTE - tf)), ok: !!mo(k).ok };
    if (fase === "sfila" && c) {
      m.n = nome(c);
      m.io = c.k === k;
      m.v = c.v[k.slot] || 0;
      m.p = turno;
      m.b = c.bb && c.bb[k.slot];
    }
    if (fase === "finale") m.io = C.some((z) => z.k === k);
    if (fase === "podio") {
      const i = C.findIndex((z) => z.k === k);
      m.tot = C.length;
      if (i >= 0) {
        m.r = i + 1;
        m.q = C[i].tot;
        m.pu = C[i].pub;
        m.gi = C[i].g.tot;
        m.gs = C[i].g.st;
      }
    }
    return { t: "st", g: "moda", s: state, i: fase === "lobby" ? "Categoria: " + WW()[1] : "", mus: AUD.style, pts: k.pts, m };
  };
  const spedisci = () => {
    tSt = tt + 0.5;
    vivi().forEach((k) => send(k, stato(k)));
  };
  const BELLO = ["Che colori!", "Che scarpe!", "Che idea!", "Che stile!"];
  const G = {
    frame(t, ms) {
      const dt = Math.min(0.1, ms / 1e3);
      passoGioco(dt);
      if (tt > tHud || tHud > tt + 1) {
        tHud = tt + 0.2;
        scritte();
      }
      if (tt > tSt || tSt > tt + 1) spedisci();
      AUD.update([], pub);
      R.render(S, cam);
    },
    start() {
      if (state === "lobby") inizia();
      else if (state === "over") {
        if (tf > 2) lobby();
      } else if (fase === "finale" && tf > 5) podio();
    },
    act(k, a, d) {
      const m = mo(k);
      if (a === "apri") {
        send(k, { t: "moda", l: m.l, c: cat });
        send(k, stato(k));
        return;
      }
      if (a === "cat" && state === "lobby") {
        const c = D.CAT.find((c2) => c2[0] === d.v);
        if (c && c[0] !== cat) {
          cat = c[0];
          tutti().forEach((z) => {
            if (z) mo(z).l = null;
          });
          AUD.play("coin");
          tHud = 0;
          spedisci();
        }
      } else if (a === "look" && (fase === "veste" || fase === "tema") && d.c === cat && d.g === giro) m.l = D.pulisci(d.l, cat);
      else if (a === "ok" && fase === "veste") {
        m.ok = !!d.v;
        if (m.ok) AUD.play("coin");
        tHud = 0;
        spedisci();
      } else if ((a === "posa" || a === "mossa") && (fase === "finale" || fase === "sfila")) {
        const o = fase === "finale" ? lista.find((o2) => o2.c && o2.c.k === k) : C[turno] && C[turno].k === k && C[turno].o3.f < 2 ? C[turno].o3 : null, p = d.v | 0;
        if (!o || p < 0) return;
        if (o.c) o.c.gia = true;
        else C[turno].libera = true;
        if (a === "mossa" && p < D.MOSSE.length) {
          if (o.mos && o.mos[1] < 0.35) return;
          muovi(o, p);
          lampo();
          AUD.play([1, 11].indexOf(p) >= 0 ? "jump" : "shot");
        } else if (a === "posa" && p < D.POSE.length) {
          o.mos = null;
          o.p = p;
          lampo();
          AUD.play("shot");
        }
      } else if (fase === "sfila" && C[turno]) {
        const c = C[turno];
        if (a === "voto" && c.k !== k && (d.p | 0) === turno) {
          c.v[k.slot] = clamp(d.v | 0, 1, 5);
          tHud = 0;
          spedisci();
        } else if (a === "bello" && c.k !== k && (d.p | 0) === turno) {
          const b = BELLO[d.v | 0];
          c.bb = c.bb || {};
          if (b && !c.bb[k.slot]) {
            c.bb[k.slot] = 1;
            c.b.push(k.name + ": " + b);
            AUD.play("lap");
            tHud = 0;
            spedisci();
          }
        }
      }
    },
    size(w) {
      W = w;
      const rw = Math.round(clamp(w, 640, 1280) * scala);
      R.setSize(rw, Math.round(rw * 9 / 16), false);
    },
    quality(v) {
      scala = [1, 0.85, 0.7][v];
      FARI.forEach((f, i) => {
        f.visible = v < 2 && (v < 1 || i % 2 === 0);
      });
      GEN.forEach((g, i) => {
        g.visible = v < 2 || i % 2 === 0;
      });
      if (W) G.size(W);
    },
    join(k) {
      k.mo = attesa();
    },
    enter() {
      ui.style.display = "block";
      R.domElement.style.display = "block";
      regia.n = 0;
      lobby();
      tutti().forEach((k) => {
        if (k) k.mo = attesa();
      });
      if (document.fonts && document.fonts.load) document.fonts.load('italic 700 40px "Bodoni Moda"').then(() => {
        if (fase === "lobby") dipingi("logo");
      }).catch(() => {
      });
      G.quality(hub.quality || 0);
    },
    leave() {
      togli();
      ui.style.display = "none";
      R.domElement.style.display = "none";
      state = "lobby";
      fase = "lobby";
    },
    destroy() {
      togli();
      ui.remove();
      R.domElement.remove();
      S.traverse((e) => {
        if (e.geometry) e.geometry.dispose();
      });
      R.dispose();
      try {
        R.forceContextLoss();
      } catch (e) {
      }
    },
    get idle() {
      return state !== "play";
    },
    get state() {
      return state;
    },
    dbg: { S, R, fondo, sala, gente, ui, get cam() {
      return cam;
    }, step: passoGioco, D, vai: (n) => {
      tf = n;
    }, get info() {
      return { fase, cat, giro, turno, tf, C: C.map((c) => [nome(c), c.tot, c.v, c.g.tot]), calls: R.info.render.calls, tri: R.info.render.triangles, geo: R.info.memory.geometries, tex: R.info.memory.textures };
    }, get C() {
      return C;
    }, tema(id) {
      tm = D.TEMI.find((t) => t.id === id);
      dipingi(tm.s);
    }, podio, get lista() {
      return lista;
    }, disegna() {
      scritte();
      R.render(S, cam);
    } }
  };
  return G;
};
