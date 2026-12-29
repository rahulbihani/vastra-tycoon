/* The 3D bazaar: street, stalls, people, weather, camera and walking. Drawn with three.js.
   Everything here is optional: if 3D cannot start, World.ok stays false and the menus still run the game. */
const World = (() => {
  const api = { ok: false, init, update() {}, select() {}, layout() {}, talk() {}, night() {}, setLook() {}, near: null };
  const STREET = [["inbox", "trends"], ["purchase", "logistics"], ["operations", "sales"], ["marketing", "hr"], ["cr", "accounts"], ["tax", "analytics"]];
  const KEEPER = { inbox: "kaka", tax: "meera", accounts: "iyer", operations: "salim" };
  const CLOTH = [0xc21f4e, 0x2d3a8c, 0xf0a51e, 0x1c8a72, 0xe0568f, 0x1b8fa3];
  function init(canvas, hooks) {
    if (typeof THREE === "undefined") return false;
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" }); } catch { return false; }
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(44, 1, 0.5, 260);
    scene.fog = new THREE.Fog(0xf3d9b8, 60, 170);

    // ── building blocks ──
    function tex(w, hh, draw, rep) {
      const cv = document.createElement("canvas"); cv.width = w; cv.height = hh; draw(cv.getContext("2d"), w, hh);
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
      if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
      return t;
    }
    const cache = {};
    const mat = (color, opt) => (opt ? new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true, ...opt }) : (cache[color] = cache[color] || new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true })));
    function mesh(geo, m, x = 0, y = 0, z = 0, parent = scene) {
      const o = new THREE.Mesh(geo, typeof m === "number" ? mat(m) : m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o;
    }
    const box = (w, hh, d, c, x, y, z, p) => mesh(new THREE.BoxGeometry(w, hh, d), c, x, y, z, p);
    const cyl = (rt, rb, hh, c, x, y, z, p, seg = 10) => mesh(new THREE.CylinderGeometry(rt, rb, hh, seg), c, x, y, z, p);
    const ball = (r, c, x, y, z, p) => mesh(new THREE.SphereGeometry(r, 12, 9), c, x, y, z, p);
    const rnd = (() => { let a = 7; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; })();
    const stripes = (a, b) => tex(256, 64, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(i * 32, 0, 32, 64); } });
    const hex = (n) => "#" + n.toString(16).padStart(6, "0");

    // ── light and ground ──
    const hemi = new THREE.HemisphereLight(0xfff2dd, 0x9a7a6a, 1.5); scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xffedcf, 2.5); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 90 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
    scene.add(sun, sun.target);
    const ground = mesh(new THREE.PlaneGeometry(420, 420), new THREE.MeshStandardMaterial({ color: 0xd9b48a, roughness: 1 }), 0, 0, 0); ground.rotation.x = -Math.PI / 2; ground.castShadow = false;
    const paving = mesh(new THREE.PlaneGeometry(26, 66), new THREE.MeshStandardMaterial({ roughness: 1, map: tex(256, 256, (g) => {
      g.fillStyle = "#c79f7a"; g.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 8; y++) for (let x = -1; x < 5; x++) { const v = Math.floor(rnd() * 26); g.fillStyle = `rgb(${206 + v},${170 + v},${134 + v})`; g.fillRect(x * 64 + (y % 2) * 32 + 2, y * 32 + 2, 60, 28); }
    }, [5, 13]) }), 0, 0.02, 50); paving.rotation.x = -Math.PI / 2; paving.castShadow = false;
    const road = mesh(new THREE.PlaneGeometry(260, 7), new THREE.MeshStandardMaterial({ roughness: 1, map: tex(256, 64, (g) => { g.fillStyle = "#5c5560"; g.fillRect(0, 0, 256, 64); g.fillStyle = "#f3e3bd"; g.fillRect(20, 30, 110, 4); g.fillRect(0, 2, 256, 2); g.fillRect(0, 60, 256, 2); }, [26, 1]) }), 0, 0.03, 13); road.rotation.x = -Math.PI / 2; road.castShadow = false;

    // ── shop houses on both sides ──
    const facade = (base, trim) => new THREE.MeshStandardMaterial({ roughness: 0.95, map: tex(256, 256, (g) => {
      g.fillStyle = base; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(90,50,30,${rnd() * 0.06})`; g.fillRect(rnd() * 256, rnd() * 256, 30 + rnd() * 60, 6 + rnd() * 40); }
      for (let f = 0; f < 2; f++) { g.fillStyle = trim; g.fillRect(0, 118 * f + 8, 256, 8);
        for (let k = 0; k < 3; k++) { const x = 28 + k * 76, y = 118 * f + 38; g.fillStyle = trim; g.beginPath(); g.arc(x + 24, y + 14, 28, Math.PI, 0); g.rect(x - 4, y + 14, 56, 58); g.fill(); g.fillStyle = rnd() > 0.6 ? "#ffe2a0" : "#4a3140"; g.beginPath(); g.arc(x + 24, y + 16, 20, Math.PI, 0); g.rect(x + 4, y + 16, 40, 48); g.fill(); g.fillStyle = trim; g.fillRect(x + 22, y + 2, 4, 62); g.fillRect(x - 8, y + 72, 64, 6); } }
    }) });
    const FAC = [facade("#efc887", "#a9583c"), facade("#8fc3bd", "#f7efdc"), facade("#e79a8c", "#fff1dc"), facade("#d8cdb8", "#2f6f73"), facade("#c7a3c4", "#fff1dc")];
    for (const sd of [-1, 1]) for (let k = 0; k < 7; k++) {
      const hh = 7 + rnd() * 5, z = 23.5 + k * 8.1, m = FAC[Math.floor(rnd() * 5)];
      box(7, hh, 7.8, m, sd * 16.6, hh / 2, z); box(7.6, 0.4, 8.1, 0xf2e2c6, sd * 16.6, hh + 0.1, z); box(2.2, 1.4, 2.2, 0x3c4a63, sd * 17.5, hh + 1, z + 1);
    }
    for (const x of [-30, -44, 30, 46]) for (let k = 0; k < 3; k++) box(9, 6 + rnd() * 7, 9, FAC[Math.floor(rnd() * 5)], x, 4, -6 - k * 11);
    const trees = (x, z) => { cyl(0.28, 0.42, 3, 0x7a5236, x, 1.5, z); ball(1.7, 0x4e8f4f, x, 3.9, z); ball(1.2, 0x62a35a, x + 1, 3.4, z + 0.4); ball(1.1, 0x3f7f47, x - 0.9, 3.5, z - 0.4); };
    [[-15, 7], [15, 7], [-22, 5], [22, 4], [-13, -10], [14, -11], [26, 18], [-26, 18]].forEach(([x, z]) => trees(x, z));

    // ── cloth: bunting across the street and dyed lengths drying overhead ──
    const cloths = [], flags = [];
    for (const z of [27, 43, 59]) {
      const pos = [], col = [], C = new THREE.Color();
      for (let i = 0; i < 22; i++) { const x = -11 + i, y = 7 - Math.cos((x / 11) * 1.5) * 1.3; C.setHex(CLOTH[i % 6]); pos.push(x, y, z, x + 0.8, y, z, x + 0.4, y - 0.85, z); for (let k = 0; k < 3; k++) col.push(C.r, C.g, C.b); }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
      const f = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); f.userData.z = z; scene.add(f); flags.push(f);
    }
    for (const [x, z, c] of [[-12.7, 28, 0], [12.7, 28, 1], [-12.7, 44, 2], [12.7, 44, 4], [-12.7, 60, 3], [12.7, 60, 5]]) {
      const m = mesh(new THREE.PlaneGeometry(4.4, 3.4, 8, 6), new THREE.MeshStandardMaterial({ color: CLOTH[c], side: THREE.DoubleSide, roughness: 0.8 }), x, 6.6, z); m.rotation.y = Math.PI / 2;
      m.userData.base = m.geometry.attributes.position.array.slice(); cloths.push(m); cyl(0.05, 0.05, 5.4, 0x6b4a33, x, 8.35, z).rotation.x = Math.PI / 2;
    }

    // ── people ──
    function person(o) {
      const g = new THREE.Group(), n = (v) => (typeof v === "string" ? parseInt(v.slice(1), 16) : v), cloth = n(o.cloth), skin = n(o.skin), hair = n(o.hair), acc = n(o.acc || o.cloth);
      const leg = (x) => { const p = new THREE.Group(); p.position.set(x, 0.62, 0); box(0.17, 0.62, 0.19, o.skirt ? cloth : 0xf1e9da, 0, -0.31, 0, p); box(0.18, 0.09, 0.3, 0x4a2f22, 0, -0.58, 0.06, p); g.add(p); return p; };
      const arm = (x) => { const p = new THREE.Group(); p.position.set(x, 1.32, 0); cyl(0.075, 0.09, 0.42, cloth, 0, -0.2, 0, p, 8); cyl(0.06, 0.06, 0.2, skin, 0, -0.48, 0, p, 8); g.add(p); return p; };
      const L = [leg(-0.13), leg(0.13)], A = [arm(-0.33), arm(0.33)];
      cyl(0.24, o.skirt ? 0.42 : 0.33, o.skirt ? 1.15 : 0.85, cloth, 0, o.skirt ? 0.87 : 1, 0, g, 12);
      box(0.1, 0.9, 0.02, acc, 0.12, 1.02, 0.29, g).rotation.x = -0.1;
      cyl(0.08, 0.09, 0.14, skin, 0, 1.48, 0, g, 8); ball(0.235, skin, 0, 1.72, 0, g).scale.set(0.95, 1.08, 0.95);
      if (o.turban) { ball(0.27, acc, 0, 1.84, -0.01, g).scale.set(1.05, 0.72, 1.05); } else if (o.cap) { cyl(0.21, 0.23, 0.14, acc, 0, 1.92, 0, g, 12); }
      else { ball(0.25, hair, 0, 1.79, -0.05, g).scale.set(1, 0.92, 0.96); if (o.long) box(0.3, 0.6, 0.12, hair, 0, 1.52, -0.18, g); if (o.bun) ball(0.12, hair, 0, 1.9, -0.24, g); }
      if (o.beard) ball(0.17, hair, 0, 1.61, 0.09, g).scale.set(1, 0.7, 0.8);
      ball(0.025, 0x1c1210, -0.08, 1.74, 0.215, g); ball(0.025, 0x1c1210, 0.08, 1.74, 0.215, g);
      g.scale.setScalar(1.18); g.userData = { L, A, ph: rnd() * 6 };
      g.traverse((m) => { if (m.isMesh) m.receiveShadow = false; });
      return g;
    }
    const stride = (g, t, on) => { const k = on ? Math.sin(t * 9 + g.userData.ph) * 0.65 : 0, { L, A } = g.userData; L[0].rotation.x = k; L[1].rotation.x = -k; A[0].rotation.x = -k * 0.8; A[1].rotation.x = k * 0.8; };
    const SK = ["#d6a27a", "#b9825a", "#99643f", "#7c4f32"], HR = ["#1c1512", "#2a2420", "#6b625c"];

    // ── stalls ──
    function label(d, on) {
      const cv = document.createElement("canvas"); cv.width = 512; cv.height = 128; const g = cv.getContext("2d");
      g.fillStyle = on ? "#b0193f" : "#fffdf8"; g.beginPath(); g.roundRect(6, 10, 500, 108, 26); g.fill(); g.lineWidth = 7; g.strokeStyle = on ? "#ffe3a3" : hex(d.color); g.stroke();
      g.fillStyle = on ? "#fff" : "#2b1a1c"; g.font = "700 60px 'Baloo 2', system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(d.name, 256, 68, 460);
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
    }
    const stalls = {}, picks = [];
    STREET.forEach((pair, r) => pair.forEach((id, k) => {
      const d = hooks.depts.find((x) => x.id === id), sd = k ? 1 : -1, g = new THREE.Group(), z = 24 + r * 8;
      g.position.set(sd * 10, 0, z); g.rotation.y = -sd * Math.PI / 2; scene.add(g);
      box(5, 0.16, 3.4, 0xb98d66, 0, 0.08, 0, g); box(4.6, 0.95, 0.7, 0x8a5a3a, 0, 0.6, 1.1, g); box(4.7, 0.1, 0.85, 0xf2dfc0, 0, 1.1, 1.1, g);
      for (const x of [-2.3, 2.3]) for (const zz of [-1.5, 1.5]) cyl(0.07, 0.07, 3.2, 0x6b4a33, x, 1.6, zz, g, 6);
      const top = mesh(new THREE.PlaneGeometry(5.3, 4), new THREE.MeshStandardMaterial({ map: stripes(hex(d.color), "#fff6e6"), side: THREE.DoubleSide, roughness: 0.9 }), 0, 3.25, 0.2, g); top.rotation.x = -1.32;
      for (let i = 0; i < 9; i++) { const c = cyl(0.29, 0.29, 0.02, i % 2 ? d.color : 0xfff6e6, -2.35 + i * 0.587, 2.76, 2.12, g, 10); c.rotation.x = Math.PI / 2; c.castShadow = false; }
      const pr = (x) => 1.15 + x;
      if (id === "inbox") { cyl(0.32, 0.26, 0.5, 0xc7ccd1, -1.2, pr(0.25), 1.1, g); for (let i = 0; i < 5; i++) cyl(0.09, 0.07, 0.18, 0xb5622c, -0.3 + i * 0.32, pr(0.09), 1.15, g); box(0.75, 0.1, 0.75, 0x7a4a2c, 3.3, 0.55, 1.9, g); box(0.75, 0.8, 0.1, 0x7a4a2c, 3.3, 0.95, 1.55, g); }
      else if (id === "logistics" || id === "operations") for (let i = 0; i < 4; i++) box(0.7, 0.5, 0.6, i % 2 ? 0xc79a62 : 0xb5854f, -1.6 + i * 0.95, pr(0.25), 1.1, g);
      else if (["accounts", "tax", "analytics", "hr"].includes(id)) for (let i = 0; i < 4; i++) for (let j = 0; j < 2 + (i % 2); j++) box(0.7, 0.12, 0.5, [0xb0193f, 0x0b6e69, 0xe2a32a][(i + j) % 3], -1.6 + i * 1.05, pr(0.06 + j * 0.13), 1.1, g);
      else for (let i = 0; i < 7; i++) { const c = cyl(0.17, 0.17, 0.75, CLOTH[(i + r) % 6], -1.9 + i * 0.62, pr(0.17), 1.1, g); c.rotation.x = Math.PI / 2; }
      for (let i = 0; i < 4; i++) box(1, 1 + (i % 3) * 0.35, 0.06, CLOTH[(i * 2 + r + k) % 6], -1.7 + i * 1.13, 2, -1.45, g);
      const who = KEEPER[id] ? hooks.cast[KEEPER[id]] : { skin: SK[(r + k) % 4], hair: HR[r % 3], cloth: hex(CLOTH[(r * 2 + k + 1) % 6]), acc: hex(CLOTH[(r + k + 3) % 6]), long: (r + k) % 2 };
      const kp = person(who); kp.position.set(0.4, 0.16, 0.2); g.add(kp);
      const sg = new THREE.Sprite(new THREE.SpriteMaterial({ map: label(d, false), fog: false })); sg.scale.set(4.2, 1.05, 1); sg.position.set(sd * 8.2, 4.5, z); scene.add(sg);
      const ring = mesh(new THREE.RingGeometry(1.5, 1.8, 32), new THREE.MeshBasicMaterial({ color: 0xb0193f, transparent: true, opacity: 0.8 }), sd * 6.4, 0.05, z); ring.rotation.x = -Math.PI / 2; ring.visible = false; ring.castShadow = false;
      const bead = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(64, 64, (c) => { c.fillStyle = "#fff"; c.beginPath(); c.arc(32, 32, 31, 0, 7); c.fill(); c.fillStyle = "#d9292f"; c.beginPath(); c.arc(32, 32, 26, 0, 7); c.fill(); c.fillStyle = "#fff"; c.font = "700 44px system-ui"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("!", 32, 35); }), fog: false })); bead.scale.set(0.95, 0.95, 1); bead.position.set(sd * 8.2, 5.6, z); bead.visible = false; scene.add(bead);
      const hit = mesh(new THREE.BoxGeometry(5.4, 5.4, 4.6), new THREE.MeshBasicMaterial({ visible: false }), 0, 2.7, 0.4, g); hit.castShadow = false; hit.userData.id = id; sg.userData.id = id; picks.push(hit, sg);
      stalls[id] = { x: sd * 6.4, z, sd, sg, on: label(d, true), off: sg.material.map, ring, bead, kp, d };
    }));

    // ── your business ──
    const biz = new THREE.Group(); scene.add(biz);
    const world = { mode: null, name: null, looms: [], rolls: [], smoke: [] };
    function prism(w, hgt, depth, color, x, y, z, parent, lean = 0.5) {
      const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(w, 0); sh.lineTo(w * lean, hgt); sh.closePath();
      return mesh(new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false }), color, x, y, z, parent);
    }
    function signBoard(name, x, y, z, w) {
      const m = mesh(new THREE.PlaneGeometry(w, w * 0.2), new THREE.MeshStandardMaterial({ roughness: 0.7, map: tex(1024, 205, (g, cw, ch) => {
        g.fillStyle = "#a3173a"; g.fillRect(0, 0, cw, ch); g.strokeStyle = "#ffe3a3"; g.lineWidth = 12; g.strokeRect(10, 10, cw - 20, ch - 20);
        g.fillStyle = "#fff5e1"; g.textAlign = "center"; g.textBaseline = "middle";
        let size = 110; do { g.font = "800 " + size + "px 'Baloo 2', system-ui, sans-serif"; size -= 6; } while (g.measureText(name).width > cw - 80 && size > 30);
        g.fillText(name, cw / 2, ch / 2 + 6);
      }) }), x, y, z, biz);
      m.castShadow = false; return m;
    }
    function buildBusiness(mode, name) {
      for (const o of [...biz.children]) { biz.remove(o); o.traverse((c) => c.geometry?.dispose()); }
      world.mode = mode; world.name = name; world.looms = []; world.rolls = []; world.smoke = [];
        if (mode === "retailer") {
        box(12, 5.2, 7, 0xf7e3c0, 0, 2.6, -2, biz); box(12.8, 0.5, 7.8, 0xc8553d, 0, 5.45, -2, biz);
        box(8.4, 3.1, 0.15, mat(0x27406b, { transparent: true, opacity: 0.55, roughness: 0.2 }), -1.3, 2, 1.55, biz);
        box(1.8, 3.4, 0.2, 0x6b3f2a, 4.6, 1.7, 1.56, biz);
        const aw = mesh(new THREE.PlaneGeometry(12.6, 2.6), new THREE.MeshStandardMaterial({ map: stripes("#d8432e", "#fff5e1"), side: THREE.DoubleSide, roughness: 0.9 }), 0, 4.1, 2.6, biz); aw.rotation.x = -1.05;
        for (let i = 0; i < 4; i++) { cyl(0.3, 0.62, 1.8, CLOTH[i], -4.2 + i * 1.9, 1.3, 0.9, biz); ball(0.27, 0xe8c9a8, -4.2 + i * 1.9, 2.42, 0.9, biz); }
        box(13, 0.3, 1.6, 0xd9c2a0, 0, 0.15, 2.3, biz);
        for (const x of [-6.6, 6.6]) { cyl(0.45, 0.35, 0.7, 0xb5533c, x, 0.35, 2.6, biz); ball(0.7, 0x4f9a5b, x, 1.2, 2.6, biz); }
        signBoard(name, 0, 6.5, 1.6, 9);
      } else if (mode === "wholesaler") {
        box(16, 5, 9, 0xb9c4d6, 0, 2.5, -3, biz);
        const roof = prism(9.8, 2, 16.6, 0x5f7a99, 0, 0, 0, biz); roof.rotation.y = Math.PI / 2; roof.position.set(-8.3, 5, 1.9);
        box(5.4, 3.8, 0.2, new THREE.MeshStandardMaterial({ map: stripes("#8892a6", "#a4adbf"), roughness: 0.6 }), -3.6, 1.9, 1.56, biz);
        box(3, 2.6, 0.15, 0x2a2233, 3.6, 1.6, 1.56, biz);
        box(17, 0.6, 3, 0x8d8fa3, 0, 0.3, 3, biz);
        for (let i = 0; i < 7; i++) box(1.3, 0.9, 1, CLOTH[i % 6], 2.2 + (i % 3) * 1.45, 1.05 + Math.floor(i / 3) * 0.92, 3.2, biz);
        signBoard(name, 0, 5.9, 1.62, 9);
      } else {
        box(17, 4.8, 9, 0xb5533c, 0, 2.4, -3.5, biz);
        for (let i = 0; i < 4; i++) prism(4.25, 2, 9, 0x7f8aa3, -8.5 + i * 4.25, 4.8, -8, biz, 0.02);
        cyl(0.6, 0.85, 10, 0x8a3c2c, 6.6, 5, -6.5, biz);
        for (let i = 0; i < 6; i++) { const s = ball(0.9, mat(0xffffff, { transparent: true, opacity: 0.7 }), 6.6, 10, -6.5, biz); s.castShadow = false; s.userData.u = i / 6; world.smoke.push(s); }
        box(5, 3.4, 0.2, 0x2a2233, -4.5, 1.7, 1.02, biz); box(3, 2.4, 0.15, 0x27406b, 4, 2.2, 1.02, biz);
        box(16, 0.25, 6, 0xc9b79a, 0, 0.13, 4.6, biz);
        for (let i = 0; i < 14; i++) {
          const g = new THREE.Group(); g.position.set(-6.6 + (i % 7) * 2.2, 0.25, 3.2 + Math.floor(i / 7) * 2.4);
          box(1.5, 0.9, 1.5, 0x4d6b8a, 0, 0.45, 0, g);
          const warp = box(1.3, 0.06, 1.3, CLOTH[i % 6], 0, 0.95, 0, g);
          const reed = box(1.5, 0.3, 0.14, 0xf6a821, 0, 1.15, 0, g);
          cyl(0.18, 0.18, 1.5, 0xfff0d6, 0, 0.55, 0.85, g).rotation.z = Math.PI / 2;
          g.userData = { reed, warp, on: false }; biz.add(g); world.looms.push(g);
        }
        signBoard(name, -1, 6.2, 1.06, 9);
      }
      // stock: a pyramid of fabric rolls beside the building
      const sx = mode === "manufacturer" ? 11.2 : 10.4;
      let n = 0;
      for (let rowN = 6, lvl = 0; rowN > 0; rowN--, lvl++) for (let k = 0; k < rowN; k++) {
        const r = cyl(0.42, 0.42, 2, CLOTH[n % 6], sx + (k - (rowN - 1) / 2) * 0.86, 0.42 + lvl * 0.74, mode === "manufacturer" ? 0.2 : 1, biz, 12);
        r.rotation.x = Math.PI / 2; r.visible = false; world.rolls.push(r); n++;
      }
    }
    const bizHit = mesh(new THREE.BoxGeometry(18, 7, 9), new THREE.MeshBasicMaterial({ visible: false }), 0, 3.5, -2); bizHit.castShadow = false; bizHit.userData.id = "operations"; picks.push(bizHit);

    // ── traffic, crowd, weather ──
    function vehicle(body, top, len, z, sp) {
      const g = new THREE.Group(); box(len * 0.68, 1.5, 1.7, body, -len * 0.14, 1.25, 0, g); box(len * 0.3, 1.2, 1.6, top, len * 0.35, 1.05, 0, g); box(0.05, 0.5, 1.3, 0x2c3a52, len * 0.505, 1.3, 0, g);
      for (const x of [-len * 0.32, len * 0.33]) for (const zz of [-0.8, 0.8]) { const w = cyl(0.36, 0.36, 0.22, 0x2a2228, x, 0.36, zz, g, 12); w.rotation.x = Math.PI / 2; }
      g.position.set(-60, 0, z); g.userData.v = sp; if (sp < 0) g.rotation.y = Math.PI; scene.add(g); return g;
    }
    const rick = vehicle(0xf2c12e, 0x2f7d4c, 2.6, 11.6, 6), fleet = CLOTH.map((c, i) => { const v = vehicle(c, 0xfff0d6, 4.4, i % 2 ? 11.6 : 14.6, i % 2 ? 7 : -7); v.position.x = -60 + i * 21; v.visible = false; return v; });
    const crowd = [];
    for (let i = 0; i < 16; i++) { const p = person({ skin: SK[i % 4], hair: HR[i % 3], cloth: hex([0xc21f4e, 0xf4ead6, 0x2d3a8c, 0xe5e0f2, 0x1c8a72, 0xf0a51e, 0xe0568f, 0x7a8ea8][i % 8]), acc: hex(CLOTH[(i + 2) % 6]), long: i % 2, skirt: i % 2 }); p.position.set((i % 2 ? 1 : -1) * (3 + rnd() * 1.6), 0, 20 + rnd() * 50); p.userData.v = (i % 2 ? 1 : -1) * (1.3 + rnd()); p.rotation.y = p.userData.v > 0 ? 0 : Math.PI; scene.add(p); crowd.push(p); }
    const cow = new THREE.Group(); box(1.7, 0.8, 0.75, 0xf3ebe0, 0, 1.05, 0, cow); box(0.55, 0.5, 0.45, 0xf3ebe0, 1.1, 1.4, 0, cow); box(0.2, 0.25, 0.3, 0xd9a79a, 1.42, 1.3, 0, cow); ball(0.3, 0xf3ebe0, 0.45, 1.5, 0, cow); for (const x of [-0.6, 0.6]) for (const z of [-0.25, 0.25]) box(0.16, 0.7, 0.16, 0xe4d8c8, x, 0.35, z, cow); for (const z of [-0.16, 0.16]) cyl(0.02, 0.05, 0.3, 0xc21f4e, 1.05, 1.78, z, cow, 6); cow.position.set(-5.4, 0, 19.4); cow.rotation.y = 0.5; scene.add(cow);
    const rainG = new THREE.BufferGeometry(), RN = 700, rp = new Float32Array(RN * 6); for (let i = 0; i < RN; i++) { const x = (rnd() - 0.5) * 50, y = rnd() * 24, z = (rnd() - 0.5) * 50; rp.set([x, y, z, x + 0.08, y - 0.7, z], i * 6); }
    rainG.setAttribute("position", new THREE.BufferAttribute(rp, 3)); const rain = new THREE.LineSegments(rainG, new THREE.LineBasicMaterial({ color: 0xc9d8ea, transparent: true, opacity: 0.8 })); rain.frustumCulled = false; rain.visible = false; scene.add(rain);
    const fest = new THREE.Group(); fest.visible = false; scene.add(fest); { const m = new THREE.MeshBasicMaterial({ color: 0xffc04d }), g = new THREE.SphereGeometry(0.1, 6, 5), im = new THREE.InstancedMesh(g, m, 240), M = new THREE.Matrix4(); let n = 0; for (const sd of [-1, 1]) for (let i = 0; i < 60; i++) { im.setMatrixAt(n++, M.makeTranslation(sd * 7.4, 0.12, 21 + i * 0.8)); im.setMatrixAt(n++, M.makeTranslation(sd * 12.4, 6.3 + Math.sin(i * 0.8) * 0.35, 21 + i * 0.9)); } fest.add(im); }
    const kites = [0, 2, 4, 3].map((c, i) => { const m = mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ color: CLOTH[c], side: THREE.DoubleSide }), -12 + i * 9, 17 + (i % 2) * 3, 4 + i * 6); m.rotation.z = Math.PI / 4; m.castShadow = false; m.visible = false; return m; });
    const SKY = { summer: [0xf7dfb8, 2.6, 1.5], rain: [0xa9b4ba, 0.9, 1.5], fest: [0x5b4377, 0.75, 1.05], winter: [0xe9ddd6, 2.1, 1.45] }, sky = new THREE.Color(SKY.summer[0]), skyTo = new THREE.Color(SKY.summer[0]); let lum = [2.6, 1.5], night = 0; scene.background = sky;

    // ── you ──
    let me = person({ skin: "#b9825a", hair: "#1c1512", cloth: "#0b6e69", acc: "#f0b429" }), guest = null, talk = null; me.position.set(0, 0, 29); me.rotation.y = Math.PI; scene.add(me);
    const mark = mesh(new THREE.RingGeometry(0.55, 0.68, 28), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 }), 0, 0.06, 0); mark.rotation.x = -Math.PI / 2; mark.castShadow = false;
    const dest = mesh(new THREE.RingGeometry(0.25, 0.4, 20), new THREE.MeshBasicMaterial({ color: 0xb0193f }), 0, 0.06, 0); dest.rotation.x = -Math.PI / 2; dest.visible = false; dest.castShadow = false;
    const keys = new Set(); let goal = null, onArrive = null, sel = null;
    const cam = { az: 0, pol: 1.24, zoom: 1, taz: 0, f: new THREE.Vector3(0, 2, 24), dist: 17, W: 1, H: 1, ox: 0, oy: 0, tox: 0, toy: 0, fw: 1, fh: 1 };
    const inBounds = (p) => { p.x = clamp(p.x, -6.6, 6.6); p.z = clamp(p.z, 8.5, 69); };
    function walkTo(x, z, then) { goal = { x, z }; inBounds(goal); onArrive = then || null; dest.position.set(goal.x, 0.06, goal.z); dest.visible = true; }

    api.setLook = (o) => { const p = me.position.clone(), r = me.rotation.y; scene.remove(me); me = person(o); me.position.copy(p); me.rotation.y = r; scene.add(me); };
    api.select = (id) => { if (sel && stalls[sel]) { stalls[sel].sg.material.map = stalls[sel].off; stalls[sel].ring.visible = false; } sel = id; const s = stalls[id]; if (s) { s.sg.material.map = s.on; s.ring.visible = true; if (Math.hypot(me.position.x - s.x, me.position.z - s.z) > 1.5) walkTo(s.x, s.z); } };
    api.talk = (who, o) => { if (guest && (!who || talk !== who)) { scene.remove(guest); guest = null; } if (who && !guest && o) { guest = person(o); guest.position.set(me.position.x + (me.position.x > 0 ? -2.1 : 2.1), 0, me.position.z); guest.lookAt(me.position.x, 0, me.position.z); me.lookAt(guest.position.x, 0, guest.position.z); scene.add(guest); } talk = who || null; if (who) { goal = null; dest.visible = false; } };
    api.night = () => { night = 0.001; };
    api.update = (v) => {
      const s = v && v.s, mo = s ? s.m % 12 : 0, k = s ? (mo === 3 || mo === 4 ? "rain" : mo === 6 || mo === 7 ? "fest" : mo >= 8 && mo <= 10 ? "winter" : "summer") : "summer";
      skyTo.setHex(SKY[k][0]); lum = SKY[k].slice(1); rain.visible = k === "rain"; fest.visible = k === "fest"; kites.forEach((x) => (x.visible = mo === 9));
      const mode = s ? s.mode : "retailer", name = s ? s.name : "Vastra Tycoon";
      if (world.mode !== mode || world.name !== name) buildBusiness(mode, name);
      if (s) { const fill = clamp(v.d.storeUsed / v.d.storeCap, 0, 1); world.rolls.forEach((r, i) => (r.visible = i < Math.ceil(fill * world.rolls.length))); world.looms.forEach((l, i) => { l.visible = i < s.looms; l.userData.on = i < s.staff.ops && s.capUsed > 0; }); fleet.forEach((f, i) => (f.visible = i < v.d.terrCount)); }
      crowd.forEach((p, i) => (p.visible = i < (s ? 5 + Math.round(s.brand / 9) : 12)));
      const need = new Set(s ? v.d.todo.map((t) => t.d) : []); for (const id in stalls) stalls[id].bead.visible = need.has(id);
    };
    api.layout = (r) => { // r = the part of the screen not covered by a panel
      cam.W = canvas.clientWidth || innerWidth; cam.H = canvas.clientHeight || innerHeight; cam.fw = r.w; cam.fh = r.h; cam.tox = cam.W / 2 - (r.x + r.w / 2); cam.toy = cam.H / 2 - (r.y + r.h / 2); renderer.setSize(cam.W, cam.H, false);
    };

    // ── touch, mouse, keys ──
    const ptr = new Map(), ray = new THREE.Raycaster(), nd = new THREE.Vector2(); let moved = 0, pinch = 0;
    canvas.addEventListener("pointerdown", (e) => { ptr.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = ptr.size > 1 ? 99 : 0; pinch = 0; try { canvas.setPointerCapture(e.pointerId); } catch {} });
    canvas.addEventListener("pointermove", (e) => {
      const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
      if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) cam.zoom = clamp(cam.zoom * (pinch / d), 0.55, 1.7); pinch = d; }
      else if (moved > 7) { cam.taz -= dx * 0.006; cam.pol = clamp(cam.pol - dy * 0.004, 0.55, 1.36); }
    });
    const up = (e, tap) => { const had = ptr.delete(e.pointerId); pinch = 0; if (!had || !tap || moved > 7 || talk) return;
      const b = canvas.getBoundingClientRect(); nd.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1); ray.setFromCamera(nd, camera);
      const hit = ray.intersectObjects(picks, false)[0], g = ray.intersectObject(ground, false)[0];
      if (hit) { const id = hit.object.userData.id; if (hit.object === bizHit) return hooks.open(id); const s = stalls[id]; if (Math.hypot(me.position.x - s.x, me.position.z - s.z) < 2) hooks.open(id); else walkTo(s.x, s.z, () => hooks.open(id)); }
      else if (g) { hooks.ground(); walkTo(g.point.x, g.point.z); } };
    canvas.addEventListener("pointerup", (e) => up(e, true)); canvas.addEventListener("pointercancel", (e) => up(e, false));
    canvas.addEventListener("wheel", (e) => { e.preventDefault(); cam.zoom = clamp(cam.zoom * (1 + e.deltaY * 0.001), 0.55, 1.7); }, { passive: false });
    const KEY = { arrowup: "u", w: "u", arrowdown: "d", s: "d", arrowleft: "l", a: "l", arrowright: "r", d: "r" };
    addEventListener("keydown", (e) => { const k = KEY[e.key.toLowerCase()]; if (!k || e.metaKey || e.ctrlKey || e.altKey || hooks.busy() || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return; e.preventDefault(); if (!keys.size) hooks.ground(); keys.add(k); });
    addEventListener("keyup", (e) => keys.delete(KEY[e.key.toLowerCase()])); addEventListener("blur", () => keys.clear());

    // ── every frame ──
    let last = 0, slow = 0, frames = 0; const V = new THREE.Vector3(), lookAt = new THREE.Vector3();
    function frame(now) {
      requestAnimationFrame(frame);
      const raw = (now - last) / 1000; last = now; const dt = Math.min(raw, 0.05), t = now / 1000;
      if (frames < 240 && raw < 0.5) { frames++; if (raw > 0.034) slow++; if (frames === 240 && slow > 150) { renderer.setPixelRatio(1); renderer.shadowMap.enabled = false; sun.castShadow = false; api.layout({ x: 0, y: 0, w: cam.fw, h: cam.fh }); hooks.relayout(); } }
      let vx = 0, vz = 0, sp = 6.5;
      if (keys.size && !talk) { goal = null; dest.visible = false; const f = (keys.has("u") ? 1 : 0) - (keys.has("d") ? 1 : 0), r = (keys.has("r") ? 1 : 0) - (keys.has("l") ? 1 : 0); vx = -Math.sin(cam.az) * f + Math.cos(cam.az) * r; vz = -Math.cos(cam.az) * f - Math.sin(cam.az) * r; }
      else if (goal) { vx = goal.x - me.position.x; vz = goal.z - me.position.z; const left = Math.hypot(vx, vz); sp = clamp(left * 1.6, 6.5, 17); if (left < 0.2) { goal = null; dest.visible = false; vx = vz = 0; const fn = onArrive; onArrive = null; if (fn) fn(); } }
      const len = Math.hypot(vx, vz), walk = len > 0.01;
      if (walk) { me.position.x += (vx / len) * sp * dt; me.position.z += (vz / len) * sp * dt; inBounds(me.position); const a = Math.atan2(vx, vz), d = Math.atan2(Math.sin(a - me.rotation.y), Math.cos(a - me.rotation.y)); me.rotation.y += d * Math.min(1, dt * 12); }
      else if (sel && stalls[sel] && !talk) { const a = stalls[sel].sd * Math.PI / 2, d = Math.atan2(Math.sin(a - me.rotation.y), Math.cos(a - me.rotation.y)); me.rotation.y += d * Math.min(1, dt * 6); }
      stride(me, t, walk); mark.position.set(me.position.x, 0.06, me.position.z);
      let near = null; for (const id in stalls) if (Math.hypot(me.position.x - stalls[id].x, me.position.z - stalls[id].z) < 2.6) near = id;
      if (near !== api.near) { api.near = near; hooks.near(near); }
      if (!calm) {
        crowd.forEach((p) => { if (!p.visible) return; p.position.z += p.userData.v * dt; if (p.position.z > 71) p.position.z = 18; if (p.position.z < 18) p.position.z = 71; stride(p, t * 0.6, true); });
        for (const x of [rick, ...fleet]) if (x.visible) { x.position.x += x.userData.v * dt; if (Math.abs(x.position.x) > 66) x.position.x = -Math.sign(x.userData.v) * 65; }
        cloths.forEach((m, i) => { const a = m.geometry.attributes.position, b = m.userData.base; for (let k = 0; k < a.count; k++) a.array[k * 3 + 2] = Math.sin(t * 1.8 + b[k * 3] * 0.9 + i) * 0.22 * (1.7 - b[k * 3 + 1]) * 0.5; a.needsUpdate = true; });
        world.looms.forEach((l, i) => { if (l.visible && l.userData.on) { l.userData.reed.position.z = Math.sin(t * 7 + i) * 0.5; } });
        world.smoke.forEach((s) => { s.userData.u = (s.userData.u + dt * 0.12) % 1; const u = s.userData.u; s.position.y = 10 + u * 7; s.position.x = 6.6 + u * 2; s.scale.setScalar(0.4 + u * 1.3); s.material.opacity = 0.6 * (1 - u); });
        if (rain.visible) { rain.position.set(me.position.x, -((t * 22) % 12), me.position.z); }
        kites.forEach((k, i) => { if (k.visible) { k.position.y = 17 + Math.sin(t * 0.9 + i) * 1.6; k.rotation.y = Math.sin(t + i) * 0.5; } });
        for (const id in stalls) { const s = stalls[id]; s.bead.position.y = 5.6 + Math.sin(t * 3) * 0.12; s.kp.userData.A[1].rotation.x = -0.25 + Math.sin(t * 1.3 + s.z) * 0.2; }
      }
      let dim = 1; if (night > 0) { night += dt / 1.5; dim = night >= 1 ? 1 : 1 - Math.sin(night * Math.PI) * 0.88; if (night >= 1) night = 0; }
      sky.lerp(skyTo, Math.min(1, dt * 2)); scene.fog.color.copy(sky); if (dim < 1) { scene.background = V && sky.clone().multiplyScalar(dim); scene.fog.color.copy(scene.background); } else scene.background = sky;
      sun.intensity += (lum[0] * dim - sun.intensity) * Math.min(1, dt * 8); hemi.intensity += (lum[1] * (0.3 + 0.7 * dim) - hemi.intensity) * Math.min(1, dt * 8);
      // camera: follow you, turn to a stall when its panel is open, come close for a talk
      for (const f of flags) f.visible = f.userData.z < cam.f.z - 1; const st = sel && stalls[sel], port = clamp(1.25 / (cam.fw / Math.max(1, cam.fh)), 1, 1.75), squeeze = st ? clamp(cam.H / Math.max(1, cam.fh) / 1.3, 1, 2.6) : 1; let dist = 19 * cam.zoom * port, az = cam.taz, pol = cam.pol;
      if (talk && guest) { lookAt.set((me.position.x + guest.position.x) / 2, 0.75, me.position.z); dist = 7.4 * Math.min(port, 1.3); az = 0.22; pol = 1.36; }
      else if (st) { lookAt.set(st.sd * 8.4, 2.1, st.z); dist = 12 * Math.max(Math.min(port, 1.35), squeeze); az = -st.sd * 0.95; pol = 1.2; }
      else lookAt.set(me.position.x * 0.75, 2.6, me.position.z - 2.5);
      const e = 1 - Math.exp(-dt * 4.5); cam.f.lerp(lookAt, e); cam.dist += (dist - cam.dist) * e; cam.az += Math.atan2(Math.sin(az - cam.az), Math.cos(az - cam.az)) * e; cam.p = (cam.p ?? pol) + (pol - (cam.p ?? pol)) * e; cam.ox += (cam.tox - cam.ox) * e; cam.oy += (cam.toy - cam.oy) * e;
      camera.position.set(cam.f.x + Math.sin(cam.az) * Math.sin(cam.p) * cam.dist, cam.f.y + Math.cos(cam.p) * cam.dist, cam.f.z + Math.cos(cam.az) * Math.sin(cam.p) * cam.dist); camera.position.x = clamp(camera.position.x, -12, 12); camera.lookAt(cam.f);
      sun.position.set(cam.f.x + 16, 30, cam.f.z + 14); sun.target.position.copy(cam.f);
      camera.aspect = cam.W / Math.max(1, cam.H); camera.setViewOffset(cam.W, cam.H, cam.ox, cam.oy, cam.W, cam.H); camera.updateProjectionMatrix();
      renderer.render(scene, camera);
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
    document.fonts?.ready.then(() => { for (const id in stalls) { const s = stalls[id]; s.off = label(s.d, false); s.on = label(s.d, true); s.sg.material.map = sel === id ? s.on : s.off; } const m = world.mode; world.mode = null; if (m) buildBusiness(m, world.name); hooks.relayout(true); });
    api.ok = true; api.stats = () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, me: me.position.toArray().map((x) => +x.toFixed(1)), f: cam.f.toArray().map((x) => +x.toFixed(1)), dist: +cam.dist.toFixed(1), off: [cam.ox, cam.oy].map(Math.round), frames });
    requestAnimationFrame(frame); return true;
  }
  return api;
})();
