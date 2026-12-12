/* 3D kabaddi court built with three.js (global THREE, r128).
   Units are metres: x runs along the 13 m length (mid-line at x = 0), z across the 10 m width. */
(function () {
  const HALF = 6.5, WIDTH = 10, INNER = 8, BAULK = 3.75, BONUS = 4.75, BLOCK_X = 9;

  function cssVar(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || "#888"; }

  function zoneAt(x, z) {
    const ax = Math.abs(x), az = Math.abs(z);
    if (ax < 0.28 && az <= 5.1) return "mid";
    if (Math.abs(ax - BAULK) < 0.25 && az < INNER / 2) return "baulk";
    if (Math.abs(ax - BONUS) < 0.25 && az < INNER / 2) return "bonus";
    if (Math.abs(ax - HALF) < 0.25 && az <= 5.1) return "end";
    if (ax < HALF && az >= INNER / 2 && az <= WIDTH / 2) return "lobby";
    if (Math.abs(ax - BLOCK_X) < 0.75 && az < INNER / 2 + .3) return "block";
    if (ax < HALF && az < INNER / 2) return "half";
    return null;
  }

  /* Defensive formation (depth from the mid-line, position across). Corners 1 & 7 sit furthest forward near
     the lobbies, covers 2 & 6 beside them, ins 3 & 5 and the centre 4 deepest: a cup that traps the raider. */
  const FORM = [[4.1, -3.3], [4.75, -2.2], [5.25, -1.1], [5.5, 0], [5.25, 1.1], [4.75, 2.2], [4.1, 3.3]];
  function homeSpot(team, n) { const s = team === "A" ? -1 : 1, f = FORM[n - 1]; return { x: s * f[0], z: s * f[1] }; }
  function seatSpot(team, idx) { const s = team === "A" ? -1 : 1; return { x: s * (BLOCK_X + 0.12), z: -3 + idx * 1.0 }; }

  function create(container, opts = {}) {
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.86;   // film-style grading
    container.appendChild(renderer.domElement);
    renderer.domElement.style.display = "block";
    renderer.domElement.style.touchAction = opts.lockTouch ? "none" : "pan-y";

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
    const labelLayer = document.createElement("div");
    Object.assign(labelLayer.style, { position: "absolute", inset: "0", pointerEvents: "none", overflow: "hidden" });
    if (getComputedStyle(container).position === "static") container.style.position = "relative";
    container.appendChild(labelLayer);

    scene.add(new THREE.HemisphereLight(0xfff4e6, 0x6b4a33, 0.5));
    const sun = new THREE.DirectionalLight(0xffffff, 0.85);
    sun.position.set(-8, 18, 10); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 10, bottom: -10, near: 1, far: 50 });
    sun.shadow.bias = -0.0005;
    scene.add(sun);
    const rim = new THREE.DirectionalLight(0xcfe0ff, 0.5); rim.position.set(12, 9, -14); scene.add(rim);     // cool rim light separates players from the mat
    (function softReflections() {        // a soft studio baked into a reflection map
      const e = new THREE.Scene();
      e.add(new THREE.Mesh(new THREE.BoxGeometry(60, 30, 60), new THREE.MeshBasicMaterial({ color: 0x3a2c22, side: THREE.BackSide })));
      const pl = (w, h, c, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); };
      pl(20, 8, 0xfff1dc, -10, 16, 12); pl(12, 5, 0xbfd4ff, 16, 9, -14); pl(40, 4, 0x8a6a55, 0, -8, 0);
      const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(e, 0.04).texture; pm.dispose();
    })();
    // keep the clay mat rich under the film grade
    const _lin = (c) => new THREE.Color(c).convertSRGBToLinear();

    const C = () => ({ mat: cssVar("--mat"), clay: cssVar("--clay"), indigo: cssVar("--indigo"), saffron: cssVar("--saffron"), gold: cssVar("--gold"), ground: cssVar("--surface-2"), block: cssVar("--surface"), ink: cssVar("--ink") });
    let col = C();
    const lin = (c) => new THREE.Color(c).convertSRGBToLinear();
    const std = (c, extra = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: lin(c), roughness: 0.85, metalness: 0 }, extra));

    // ground disc that fades into the page
    const gc = document.createElement("canvas"); gc.width = gc.height = 256;
    const g2 = gc.getContext("2d"); const grd = g2.createRadialGradient(128, 128, 20, 128, 128, 128);
    grd.addColorStop(0, "#fff"); grd.addColorStop(0.55, "#999"); grd.addColorStop(1, "#000");
    g2.fillStyle = grd; g2.fillRect(0, 0, 256, 256);
    const groundMat = new THREE.MeshStandardMaterial({ color: lin(col.ground), alphaMap: new THREE.CanvasTexture(gc), transparent: true, roughness: 1 });
    const ground = new THREE.Mesh(new THREE.CircleGeometry(26, 64), groundMat);
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

    // mat + lobbies
    // today's PKL mat: royal-blue field of play, red-orange lobbies, white lines, a darker blue apron round it
    const PKL = { mat: "#2457c5", lobby: "#e4543c", apron: "#173b8f" };
    const matMat = std(PKL.mat, { roughness: 0.78 }), lobbyMat = std(PKL.lobby, { roughness: 0.78 });
    const matApron = new THREE.Mesh(new THREE.BoxGeometry(2 * HALF + 1.0, 0.07, WIDTH + 1.0), std(PKL.apron, { roughness: 0.85 }));
    matApron.position.y = 0.035; matApron.receiveShadow = true; scene.add(matApron);
    const mat = new THREE.Mesh(new THREE.BoxGeometry(2 * HALF, 0.1, INNER), matMat);
    mat.position.y = 0.05; mat.receiveShadow = true; scene.add(mat);
    [-1, 1].forEach((s) => { const l = new THREE.Mesh(new THREE.BoxGeometry(2 * HALF, 0.1, 1), lobbyMat); l.position.set(0, 0.05, s * 4.5); l.receiveShadow = true; scene.add(l); });

    // lines
    const white = new THREE.MeshBasicMaterial({ color: 0xffffff }), goldM = new THREE.MeshBasicMaterial({ color: lin(col.gold) }), inkM = new THREE.MeshBasicMaterial({ color: lin(col.ink) });
    const blackLine = new THREE.MeshBasicMaterial({ color: 0x0b0b0d });
    const lineMeshes = [];
    const lineBox = (x, z, lx, lz, m = white) => { const b = new THREE.Mesh(new THREE.BoxGeometry(lx, 0.012, lz), m); b.position.set(x, 0.106, z); b.userData.ax = lx > lz ? "x" : "z"; if (opts.intro) b.scale[b.userData.ax] = 0.001; lineMeshes.push(b); scene.add(b); return b; };
    [-1, 1].forEach((s) => {
      lineBox(s * HALF, 0, 0.06, WIDTH);            // end lines
      lineBox(0, s * WIDTH / 2, 2 * HALF, 0.06);    // outer side lines
      lineBox(0, s * INNER / 2, 2 * HALF, 0.05);    // lobby lines
      lineBox(s * BAULK, 0, 0.05, INNER);           // baulk
      lineBox(s * BONUS, 0, 0.05, INNER, blackLine);   // bonus: black, so it stands apart from the white baulk line
    });
    lineBox(0, 0, 0.09, WIDTH);                     // mid-line

    // sitting blocks
    const blockMat = std("#8A6646", { roughness: 0.7 });
    [-1, 1].forEach((s) => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, INNER), blockMat); b.position.set(s * (BLOCK_X + 0.05), 0.225, 0); b.receiveShadow = true; b.castShadow = true; b.receiveShadow = true; scene.add(b); });

    // zone highlight overlay
    // bright yellow, always see-through: a translucent fill in the zone's own shape plus a crisp outline round it
    const hlMat = new THREE.MeshBasicMaterial({ color: 0xffe100, transparent: true, opacity: 0.42, depthWrite: false, toneMapped: false });
    const hlLine = hlMat.clone();                          // thin lines get a stronger (still see-through) fill
    const hlEdge = new THREE.LineBasicMaterial({ color: 0xfff27a, transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false });
    const hlGroup = new THREE.Group(); scene.add(hlGroup);
    const zoneRects = {
      mid: [[-0.15, -5, 0.15, 5]],
      baulk: [[-BAULK - .14, -4, -BAULK + .14, 4], [BAULK - .14, -4, BAULK + .14, 4]],
      bonus: [[-BONUS - .14, -4, -BONUS + .14, 4], [BONUS - .14, -4, BONUS + .14, 4]],
      end: [[-HALF - .14, -5, -HALF + .14, 5], [HALF - .14, -5, HALF + .14, 5]],
      lobby: [[-HALF, -5, HALF, -4], [-HALF, 4, HALF, 5]],
      block: [[-BLOCK_X - .5, -4, -BLOCK_X + .5, 4], [BLOCK_X - .5, -4, BLOCK_X + .5, 4]],
      half: [[0, -4, HALF, 4]]   // one half only: mirrored to the side that was picked
    };
    let hlSide = 1;   // which half a "Court Half" highlight covers
    function highlight(zone) {
      while (hlGroup.children.length) { const c = hlGroup.children[0]; hlGroup.remove(c); c.geometry.dispose(); }
      if (!zone) return;
      const isLine = ["mid", "baulk", "bonus", "end"].includes(zone);
      const add = (geo, x, y, z) => {
        const m = new THREE.Mesh(geo, isLine ? hlLine : hlMat); m.position.set(x, y, z); m.renderOrder = 2; hlGroup.add(m);
        const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo), hlEdge); e.position.copy(m.position); e.renderOrder = 3; hlGroup.add(e);
      };
      if (zone === "block") {
        // a glowing shell the shape of each sitting block, a little larger than the block itself
        [-1, 1].forEach((sd) => add(new THREE.BoxGeometry(0.55 + 0.08, 0.45 + 0.06, INNER + 0.08), sd * (BLOCK_X + 0.05), 0.225 + 0.03, 0));
        return;
      }
      // flat zones and lines: a thin slab tracing the exact rectangle of the line or area
      zoneRects[zone].map((r) => zone === "half" && hlSide < 0 ? [-r[2], r[1], -r[0], r[3]] : r).forEach(([x0, z0, x1, z1]) => add(new THREE.BoxGeometry(x1 - x0, 0.02, z1 - z0), (x0 + x1) / 2, 0.122, (z0 + z1) / 2));
    }

    // players: jointed humanoids (jersey with number, shorts, skin, shoes), animated procedurally
    const players = { A: [], B: [] };
    const L1 = 0.44, L2 = 0.44, FOOT = 0.06;
    const geo = {
      torso: new THREE.CylinderGeometry(0.2, 0.15, 0.56, 14),
      chest: new THREE.SphereGeometry(0.2, 14, 10),
      shorts: new THREE.CylinderGeometry(0.17, 0.19, 0.22, 14),
      shortLeg: new THREE.CylinderGeometry(0.1, 0.092, 0.2, 10),
      head: new THREE.SphereGeometry(0.115, 18, 14),
      hair: new THREE.SphereGeometry(0.122, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      neck: new THREE.CylinderGeometry(0.05, 0.056, 0.12, 8),
      shoulder: new THREE.SphereGeometry(0.068, 10, 8),
      upperArm: new THREE.CylinderGeometry(0.056, 0.046, 0.3, 8),
      foreArm: new THREE.CylinderGeometry(0.044, 0.036, 0.27, 8),
      hand: new THREE.SphereGeometry(0.047, 8, 6),
      thigh: new THREE.CylinderGeometry(0.088, 0.062, L1, 10),
      knee: new THREE.SphereGeometry(0.062, 8, 6),
      shin: new THREE.CylinderGeometry(0.06, 0.042, L2, 10),
      shoe: new THREE.BoxGeometry(0.1, 0.075, 0.25),
      num: new THREE.PlaneGeometry(0.22, 0.22)
    };
    const shortsMat = std("#1d1a18", { roughness: 0.8 }), shoeMat = std("#f1efe9", { roughness: 0.55 }), soleMat = std("#c0392b"), hairMat = std("#17110c", { roughness: 0.95 });
    const skinMats = ["#8d5a3b", "#a86b48", "#7a4a30", "#b97a55", "#94603f", "#6f4329"].map((c) => std(c, { roughness: 0.62 }));
    const numCanvases = [];
    function drawNum(c, n) { const x = c.getContext("2d"); x.clearRect(0, 0, 128, 128); x.fillStyle = "#fff"; x.font = "800 96px 'Barlow Condensed', 'Arial Narrow', sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(String(n), 64, 70); }
    function numTex(n) { const c = document.createElement("canvas"); c.width = c.height = 128; drawNum(c, n); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; numCanvases.push([c, n, t]); return t; }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => numCanvases.forEach(([c, n, t]) => { drawNum(c, n); t.needsUpdate = true; }));
    const POSES_READY = { crouch: 0.5, lean: 0.45, armF: 0.75, elbow: 0.7, spread: 0.3, sit: 0, pitch: 0, roll: 0, drop: 0, kick: 0, hike: 0, straddle: 0, tuck: 0 };
    const mesh = (g, m, y = 0) => { const o = new THREE.Mesh(g, m); o.position.y = y; o.castShadow = true; return o; };

    // look (optional) dresses the same body as a coach, official or substitute: shirt colour, long trousers, no number
    function makePlayer(team, n, look = {}) {
      const g = new THREE.Group();
      const jersey = std(look.shirt || (team === "A" ? col.indigo : team === "B" ? col.saffron : "#333"), { roughness: 0.55 });
      const skin = skinMats[(n * 5 + (team === "A" ? 0 : 3)) % skinMats.length];
      const legSkin = look.trousers ? std(look.trousers, { roughness: 0.8 }) : skin;
      const lowerMat = look.trousers ? legSkin : shortsMat;
      const pelvis = new THREE.Group(); g.add(pelvis);
      pelvis.add(mesh(geo.shorts, lowerMat, 0));
      const torso = new THREE.Group(); torso.position.y = 0.08; pelvis.add(torso);
      torso.add(mesh(geo.torso, jersey, 0.3));
      const chest = mesh(geo.chest, jersey, 0.53); chest.scale.set(1.08, 0.5, 0.78); torso.add(chest);
      torso.add(mesh(geo.neck, skin, 0.66));
      const head = new THREE.Group(); head.position.y = 0.8; torso.add(head);
      head.add(mesh(geo.head, skin)); const hair = mesh(geo.hair, hairMat, 0.012); hair.rotation.x = -0.3; head.add(hair);
      if (!look.noNumber) {
        const nm = new THREE.MeshBasicMaterial({ map: numTex(n), transparent: true, depthWrite: false });
        const nf = new THREE.Mesh(geo.num, nm); nf.position.set(0, 0.34, 0.186); torso.add(nf);
        const nb = new THREE.Mesh(geo.num, nm); nb.position.set(0, 0.36, -0.186); nb.rotation.y = Math.PI; torso.add(nb);
      }
      const arm = (side) => {
        const sh = new THREE.Group(); sh.position.set(side * 0.235, 0.55, 0); torso.add(sh);
        sh.add(mesh(geo.shoulder, jersey)); sh.add(mesh(geo.upperArm, skin, -0.15));
        const el = new THREE.Group(); el.position.y = -0.3; sh.add(el);
        el.add(mesh(geo.foreArm, skin, -0.135)); el.add(mesh(geo.hand, skin, -0.29));
        return { sh, el };
      };
      const leg = (side) => {
        const hip = new THREE.Group(); hip.position.set(side * 0.095, -0.02, 0); pelvis.add(hip);
        hip.add(mesh(geo.shortLeg, lowerMat, -0.08)); hip.add(mesh(geo.thigh, legSkin, -L1 / 2));
        const kn = new THREE.Group(); kn.position.y = -L1; hip.add(kn);
        kn.add(mesh(geo.knee, legSkin)); kn.add(mesh(geo.shin, legSkin, -L2 / 2));
        const ft = new THREE.Group(); ft.position.y = -L2; kn.add(ft);
        const shoe = mesh(geo.shoe, shoeMat, -0.025); shoe.position.z = 0.055; ft.add(shoe);
        return { hip, kn, ft };
      };
      const rig = { pelvis, torso, head, aL: arm(1), aR: arm(-1), lL: leg(1), lR: leg(-1) };
      const hs = look.pos || homeSpot(team, n); g.position.set(hs.x, 0.1, hs.z);
      const yaw = look.yaw != null ? look.yaw : team === "A" ? Math.PI / 2 : -Math.PI / 2; g.rotation.y = yaw;
      if (look.noShadow) g.traverse((o) => { o.castShadow = false; });
      scene.add(g);
      return { g, m: jersey, rig, team, n, target: new THREE.Vector3(hs.x, 0.1, hs.z), home: { x: hs.x, z: hs.z }, speed: 4, flash: 0,
        yaw, vel: 0, phase: Math.random() * 6, mode: "ready", look: null, locked: false, reach: 0, hit: 0, linkL: 0, linkR: 0, linkTL: 0, linkTR: 0,
        v: new THREE.Vector3(), pvx: 0, pvz: 0, accLean: 0, airY: 0, vy: 0, airborne: false, landT: 0, liftY: 0, liftT: 0, slideT: 0,
        pers: { stance: 0.88 + Math.random() * 0.24, bf: 4.4 + Math.random() * 2.4, ba: 0.02 + Math.random() * 0.025, sway: 0.06 + Math.random() * 0.14, react: 0.12 + Math.random() * 0.26, ph: Math.random() * 6.28, next: 1 + Math.random() * 3 },
        fid: null, shuf: { x: 0, z: 0 }, shufT: 0, aiX: hs.x, aiZ: hs.z, faceTravel: false, pass: false,
        pose: Object.assign({}, POSES_READY, { swing: 0 }) };
    }
    ["A", "B"].forEach((t) => { for (let n = 1; n <= 7; n++) players[t].push(makePlayer(t, n)); });
    // soft contact shadow under every player, so feet feel planted (fades and shrinks when airborne)
    const blobTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, "rgba(0,0,0,.55)"); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
    // touch highlight: a colour picked per kit to stand out against that jersey (cyan on saffron, lime on indigo, …)
    const TOUCH_CANDS = ["#00E5FF", "#7CFF2E", "#FF2BD6"].map((h) => new THREE.Color(h));
    function touchColorFor(kit) {
      const hk = {}; kit.getHSL(hk); let best = TOUCH_CANDS[0], bs = -1;
      TOUCH_CANDS.forEach((c) => {
        const hc = {}; c.getHSL(hc);
        let dh = Math.abs(hc.h - hk.h); dh = Math.min(dh, 1 - dh) * 2;   // 0..1 hue distance
        const score = dh * Math.min(1, hk.s * 2) + Math.abs(hc.l - hk.l) * 0.6;
        if (score > bs) { bs = score; best = c; }
      });
      return best.clone();
    }
    const touchRingGeo = new THREE.RingGeometry(0.42, 0.58, 40), touchBackGeo = new THREE.RingGeometry(0.36, 0.66, 40);
    function touchTint(p) {
      const f = Math.min(1, p.flash * 1.5);
      if (f <= 0) { if (p.tinted) { p.m.color.copy(p.kitCol); p.m.emissive.setRGB(0, 0, 0); p.ring.visible = false; p.tinted = false; } return; }
      p.tinted = true;
      p.m.color.copy(p.kitCol).lerp(p.touchCol, f * 0.95);
      p.m.emissive.copy(p.touchCol).multiplyScalar(f * 0.45);
      const g = p.g.position; p.ring.visible = true; p.ring.position.set(g.x, 0.12, g.z);
      const sc = 1 + (1 - p.flash) * 0.6; p.ring.scale.set(sc, sc, sc); p.ring.material.opacity = 0.95 * f; p.ring.children[0].material.opacity = 0.55 * f;
    }
    players.A.concat(players.B).forEach((p) => {
      p.blob = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, toneMapped: false }));
      p.blob.rotation.x = -Math.PI / 2; p.blob.renderOrder = 1; scene.add(p.blob);
      p.kitCol = p.m.color.clone(); p.touchCol = touchColorFor(p.kitCol);
      p.ring = new THREE.Mesh(touchRingGeo, new THREE.MeshBasicMaterial({ color: p.touchCol, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
      p.ring.rotation.x = -Math.PI / 2; p.ring.renderOrder = 3; p.ring.visible = false; scene.add(p.ring);
      const back = new THREE.Mesh(touchBackGeo, new THREE.MeshBasicMaterial({ color: 0x07080a, transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false }));
      back.position.z = -0.001; back.renderOrder = 2; p.ring.add(back);
      if (opts.intro) { const st = seatSpot(p.team, p.n - 1); p.g.position.set(st.x, 0.1, st.z * 0.95); p.aiX = st.x; p.aiZ = st.z * 0.95; p.target.copy(p.g.position); }
    });
    const P = (t, n) => players[t][n - 1];
    let outLists = { A: [], B: [] };

    const BASE = { crouch: 0, lean: 0, armF: 0, elbow: 0, spread: 0, sit: 0, pitch: 0, roll: 0, drop: 0, kick: 0, hike: 0, straddle: 0, tuck: 0 };
    const pose = (o) => Object.assign({}, BASE, o);
    const POSES = {
      ready:  pose({ crouch: 0.5,  lean: 0.45, armF: 0.75, elbow: 0.7,  spread: 0.3 }),   // defender waiting, low and hands forward
      defend: pose({ crouch: 0.72, lean: 0.55, armF: 0.95, elbow: 0.55, spread: 0.38 }),  // raider is in the half
      stand:  pose({ crouch: 0.12, lean: 0.08, armF: 0.15, elbow: 0.35, spread: 0.08 }),
      walk:   pose({ crouch: 0.1,  lean: 0.1,  armF: 0.1,  elbow: 0.4,  spread: 0.05 }),
      raid:   pose({ crouch: 0.52, lean: 0.25, armF: 0.55, elbow: 0.45, spread: 0.75 }),  // raider crouched, arms wide for balance
      toe:    pose({ crouch: 0.35, lean: -0.3, armF: 0.4,  elbow: 0.5,  spread: 0.9, kick: 1 }), // toe touch: leg shoots out
      sprint: pose({ crouch: 0.15, lean: 0.4,  armF: 0.2,  elbow: 0.95, spread: 0.08 }),
      lunge:  pose({ crouch: 0.3,  lean: 0.6,  armF: 2.4,  elbow: 0.05, spread: 0.1, pitch: 0.75, drop: 0.4 }), // dive back over the mid-line
      dive:   pose({ crouch: 0.35, lean: 0.4,  armF: 2.0,  elbow: 0.1,  spread: 0.15, pitch: 1.15, drop: 0.58 }), // ankle hold
      block:  pose({ crouch: 0.55, lean: 0.7,  armF: 1.35, elbow: 1.0,  spread: 0.12 }),   // thigh hold / wrap
      fallen: pose({ crouch: 0.6,  lean: 0.3,  armF: 0.7,  elbow: 1.0,  spread: 0.4, roll: 1.4, drop: 0.66 }),
      sit:    pose({ lean: 0.18, armF: 0.35, elbow: 1.35, spread: 0.05, sit: 1 }),
      coach:  pose({ crouch: 0.06, lean: 0.04, armF: 0.95, elbow: 2.05, spread: -0.42 }),   // arms folded, watching
      // signature raider moves
      scorpion: pose({ crouch: 0.3, lean: 0.25, armF: 1.35, elbow: 0.15, spread: 0.35, pitch: 0.85, drop: 0.22, hike: 1 }), // back to the defender, heel whips up behind
      dubki:  pose({ crouch: 0.95, lean: 0.75, armF: 0.9,  elbow: 0.35, spread: 0.2, pitch: 0.45, drop: 0.42 }),           // ducking under linked arms
      air:    pose({ crouch: 0.2,  lean: 0.5,  armF: 2.3,  elbow: 0.1,  spread: 0.12, pitch: 0.85, tuck: 0.65 }),           // lion jump in flight
      vault:  pose({ crouch: 0.35, lean: 0.6,  armF: 1.25, elbow: 0.1,  spread: 0.1, pitch: 0.45, straddle: 1, tuck: 0.3 }), // frog jump over a back
      lifted: pose({ crouch: 0.15, lean: -0.2, armF: 0.95, elbow: 0.6,  spread: 0.95, kick: 0.3 }),                         // raider hoisted by a waist hold
      shoved: pose({ crouch: 0.35, lean: -0.35, armF: 0.6, elbow: 0.3,  spread: 1.0, roll: 0.35 }),                         // knocked sideways by a dash
      fallenFwd: pose({ crouch: 0.3, lean: 0.2, armF: 2.0, elbow: 0.3,  spread: 0.3, pitch: 1.45, drop: 0.72 }),            // brought down face first
      // defender tackles
      waist:  pose({ crouch: 0.55, lean: -0.25, armF: 1.25, elbow: 1.45, spread: 0.05 }),  // arms locked round the waist, leaning back to lift
      backhold: pose({ crouch: 0.6, lean: 0.35, armF: 1.25, elbow: 1.5, spread: 0 }),      // from behind, arms locked
      dash:   pose({ crouch: 0.45, lean: 0.85, armF: 1.55, elbow: 0.25, spread: 0.35 }),   // full-speed shove
      dthigh: pose({ crouch: 0.85, lean: 0.9,  armF: 1.1,  elbow: 0.95, spread: 0.15, pitch: 0.55, drop: 0.5 }), // low, back flat, both thighs
      scissor: pose({ crouch: 0.2, lean: 0.1, armF: 0.9, elbow: 0.6, spread: 0.5, roll: 1.45, drop: 0.7, straddle: 1, kick: 0.8 }), // on the mat, legs clamped round the raider's legs
      argue:  pose({ crouch: 0.1, lean: 0.22, armF: 0.6, elbow: 0.9, spread: 0.45 })     // squaring up to an official
    };
    const FAST_MODES = new Set(["scissor", "dive", "lunge", "toe", "scorpion", "dash", "air", "vault", "dthigh", "fallen", "fallenFwd", "shoved", "lifted", "waist", "backhold", "dubki"]);
    function applyPose(p, time) {
      const Q = p.pose, R = p.rig, ph = p.phase;
      const sw = Q.swing * (1 - Math.min(1, Q.pitch + Q.roll + Q.tuck)) * (p.airY > 0.05 ? 0 : 1);
      const crouch = Math.min(1.1, Q.crouch * (Q.sit > 0.5 ? 1 : p.pers.stance) * (1 - sw * 0.55) + p.landT * 0.45);        // landing compresses the knees
      const a = crouch * 0.85 * (1 - Q.sit) + Q.sit * 1.55, b = crouch * 1.45 * (1 - Q.sit) + Q.sit * 1.55;
      const legA = Math.sin(ph) * 0.8 * sw;
      const tuckH = Q.tuck * 1.15, tuckK = Q.tuck * 1.7;
      R.lL.hip.rotation.x = -(a + legA) - tuckH - Q.straddle * 0.35;
      R.lR.hip.rotation.x = -(a - legA) - Q.kick * 1.15 - tuckH - Q.straddle * 0.35 + Q.hike * 2.3;
      R.lL.kn.rotation.x = b + sw * Math.max(0, Math.sin(ph - 1.5)) * 1.3 + tuckK;
      R.lR.kn.rotation.x = (b + sw * Math.max(0, Math.sin(ph - 1.5 + Math.PI)) * 1.3) * (1 - Q.kick * 0.9) * (1 - Q.hike * 0.75) + tuckK + Q.hike * 0.55;
      R.lL.ft.rotation.x = -(R.lL.hip.rotation.x + R.lL.kn.rotation.x) * (1 - sw * 0.4);
      R.lR.ft.rotation.x = -(R.lR.hip.rotation.x + R.lR.kn.rotation.x) * (1 - sw * 0.4) * (1 - Q.hike) + Q.hike * 0.6;
      R.lL.hip.rotation.z = 0.2 * crouch * (1 - sw) + Q.straddle * 0.95; R.lR.hip.rotation.z = -0.2 * crouch * (1 - sw) - Q.kick * 0.25 - Q.straddle * 0.95;
      const live = (p.mode === "defend" || p.mode === "raid" ? 1 : 0) * (0.5 - 0.5 * Math.cos(time * p.pers.bf * 0.55 + p.pers.ph)) * p.pers.ba; // bouncing on the toes, each to his own rhythm
      const breathe = Math.sin(time * 2.2 + p.n) * 0.012;
      R.pelvis.position.y = L1 * Math.cos(a) + L2 * Math.cos(b - a) + FOOT + Math.abs(Math.sin(ph)) * 0.06 * sw + (1 - sw) * (breathe + live) - Q.drop;
      R.pelvis.rotation.x = Q.pitch; R.pelvis.rotation.z = Q.roll;
      R.torso.rotation.x = Q.lean + sw * 0.22 - p.hit * 0.55 + p.accLean; R.torso.rotation.y = Math.sin(ph) * 0.18 * sw;
      R.torso.rotation.z = Math.sin(time * 1.3 + p.pers.ph) * p.pers.sway * 0.25 * (1 - sw) * (1 - Q.sit);   // weight shifting from foot to foot
      R.head.rotation.x = -Math.max(0, Q.lean + Q.pitch) * 0.6;
      const lk = p.linkL, rk = p.linkR;
      R.aL.sh.rotation.x = (-Q.armF + legA) * (1 - lk) - 0.35 * lk; R.aR.sh.rotation.x = (-Q.armF - legA - p.reach * 1.1) * (1 - rk) - 0.35 * rk;
      R.aL.sh.rotation.z = Q.spread * 0.55 * (1 - lk) + 1.25 * lk; R.aR.sh.rotation.z = (-Q.spread * 0.55 - p.reach * 0.3) * (1 - rk) - 1.25 * rk;
      R.aL.el.rotation.x = -(Q.elbow + sw * 0.9) * (1 - lk * 0.85); R.aR.el.rotation.x = -(Q.elbow + sw * 0.9) * (1 - p.reach * 0.8) * (1 - rk * 0.85);
      // personal habits layered on top of the pose
      if (p.fid) {
        const f = p.fid, u = (time - f.t0) / f.dur;
        if (u >= 1 || u < 0) p.fid = null;
        else {
          const w = Math.sin(Math.PI * u);
          if (f.type === "slap") {          // slap the thighs to stay sharp
            R.aL.sh.rotation.x += (0.12 - R.aL.sh.rotation.x) * w; R.aR.sh.rotation.x += (0.12 - R.aR.sh.rotation.x) * w;
            R.aL.el.rotation.x *= 1 - w; R.aR.el.rotation.x *= 1 - w;
          } else if (f.type === "clap") {   // team-mates clap the raider on
            const c = Math.abs(Math.sin(u * Math.PI * 4));
            R.aL.sh.rotation.x += (-1.1 - R.aL.sh.rotation.x) * w; R.aR.sh.rotation.x += (-1.1 - R.aR.sh.rotation.x) * w;
            R.aL.sh.rotation.z += (-0.3 + c * 0.32 - R.aL.sh.rotation.z) * w; R.aR.sh.rotation.z += (0.3 - c * 0.32 - R.aR.sh.rotation.z) * w;
            R.aL.el.rotation.x += (-0.5 - R.aL.el.rotation.x) * w; R.aR.el.rotation.x += (-0.5 - R.aR.el.rotation.x) * w;
          } else if (f.type === "roll") {   // loosen the shoulders
            R.torso.rotation.z += Math.sin(u * Math.PI * 2) * 0.12 * w; R.head.rotation.y = Math.sin(u * Math.PI * 2) * 0.3 * w;
          } else if (f.type === "look") {   // glance along the line
            R.head.rotation.y = Math.sin(Math.PI * u) * f.dir * 0.6;
          } else {
            // staff gestures: a target arm angle per joint, eased in and out by w
            const to = (j, x, z) => { j.rotation.x += (x - j.rotation.x) * w; if (z != null) j.rotation.z += (z - j.rotation.z) * w; };
            const beat = Math.sin(u * Math.PI * 6);
            if (f.type === "point") { to(R.aR.sh, -1.5, -0.15 - 0.25 * f.dir); to(R.aR.el, -0.05); }                           // instruction to the mat
            else if (f.type === "shout") { to(R.aR.sh, -1.95, -0.35); to(R.aR.el, -2.15); to(R.aL.sh, -0.9 + beat * 0.25, 0.35); to(R.aL.el, -0.4); }   // hand cupped to the mouth, other arm urging
            else if (f.type === "whistle") { to(R.aR.sh, -1.85, -0.3); to(R.aR.el, -2.25); }                               // referee's whistle
            else if (f.type === "card") { const h = Math.min(1, u * 5, (1 - u) * 5); R.aR.sh.rotation.x += (-2.95 - R.aR.sh.rotation.x) * h; R.aR.sh.rotation.z += (-0.12 - R.aR.sh.rotation.z) * h; R.aR.el.rotation.x += (-0.05 - R.aR.el.rotation.x) * h; }   // card held high, arm straight
            else if (f.type === "signal") { if (f.dir) { const arm = f.dir > 0 ? R.aL : R.aR; to(arm.sh, -2.85, f.dir > 0 ? 0.55 : -0.55); to(arm.el, -0.05); } else { to(R.aL.sh, -0.2, 1.4); to(R.aR.sh, -0.2, -1.4); to(R.aL.el, 0); to(R.aR.el, 0); } }   // arm up toward the scoring side, or both arms out: no point
            else if (f.type === "headhands") { to(R.aL.sh, -2.6, 0.75); to(R.aR.sh, -2.6, -0.75); to(R.aL.el, -2.2); to(R.aR.el, -2.2); R.torso.rotation.x -= 0.15 * w; }
            else if (f.type === "fist") { to(R.aR.sh, -2.2 - Math.max(0, beat) * 0.5, -0.2); to(R.aR.el, -1.5 + Math.max(0, beat) * 0.8); }   // fist pumps
            else if (f.type === "cheer") { to(R.aL.sh, -2.9 + beat * 0.15, 0.4); to(R.aR.sh, -2.9 - beat * 0.15, -0.4); to(R.aL.el, -0.2); to(R.aR.el, -0.2); }
            else if (f.type === "clapSlow") { const c = Math.abs(Math.sin(u * Math.PI * 3)); to(R.aL.sh, -1.0, -0.28 + c * 0.3); to(R.aR.sh, -1.0, 0.28 - c * 0.3); to(R.aL.el, -0.6); to(R.aR.el, -0.6); }
          }
        }
      }
      if (!p.fid) R.head.rotation.y *= 0.85;
    }

    function sync(out = outLists, instant = false) {
      raidToken++;
      staff.forEach((p) => { p.goto = null; });
      try { cardHud(null); } catch (e) { /* the HUD is not built yet on the first sync */ }
      if (replaying) endReplay();
      outLists = { A: [...out.A], B: [...out.B] };
      ["A", "B"].forEach((t) => players[t].forEach((p) => {
        const idx = outLists[t].indexOf(p.n);
        const s = idx >= 0 ? seatSpot(t, idx) : homeSpot(t, p.n);
        p.home = idx >= 0 ? null : { x: s.x, z: s.z };
        p.target.set(s.x, 0.1, s.z); p.speed = 3.2; p.locked = false; p.liftT = 0; p.slideT = 0;
        if (p._arrive) { const f = p._arrive; p._arrive = null; f(); }
        if (instant) { p.g.position.copy(p.target); p.v.set(0, 0, 0); }
      }));
    }

    // AI: what every player does this frame.
    // Formation per research: a cup that opens toward the mid-line. Corners (1, 7) stand furthest forward near the lobbies,
    // covers (2, 6) beside them, ins (3, 5) and centre (4) deepest. Corner-cover pairs link hands as a chain.
    // Every player has a personality (stance, bounce, reaction time) and small habits, so no two move alike.
    let raid = null, raidToken = 0, introHold = !!opts.intro;
    const PAIRS = [[1, 2], [6, 7]];
    const rhist = [];                       // recent raider positions: defenders react to where he WAS a moment ago
    function raiderAt(ms) {
      for (let i = rhist.length - 1; i >= 0; i--) if (rhist[i].t <= simNow - ms) return rhist[i];
      return rhist.length ? rhist[0] : (raid && raid.raider ? raid.raider.g.position : { x: 0, z: 0 });
    }
    function updateAI(time, ds) {
      if (raid && raid.raider) { const rp = raid.raider.g.position; rhist.push({ t: simNow, x: rp.x, z: rp.z }); while (rhist.length && rhist[0].t < simNow - 1200) rhist.shift(); }
      else rhist.length = 0;
      ["A", "B"].forEach((t) => players[t].forEach((p) => {
        const out = outLists[t].includes(p.n), gp = p.g.position;
        p.linkTL = 0; p.linkTR = 0;
        if (out) {
          const sd = Math.hypot(p.target.x - gp.x, p.target.z - gp.z);
          p.mode = sd < 0.15 ? "sit" : "walk"; p.look = { x: 0, z: gp.z }; p.aiX = p.target.x; p.aiZ = p.target.z;
          return;
        }
        if (p.locked) { p.aiX = gp.x; p.aiZ = gp.z; return; }
        const s = t === "A" ? -1 : 1; // the half this team defends
        const h = p.home || { x: gp.x, z: gp.z };
        const defending = raid && raid.raider && t === raid.D, attacking = raid && raid.raider && t !== raid.D;
        // personal habits on their own timers: shuffle steps, thigh slaps, shoulder rolls, glances, claps
        p.pers.next -= ds;
        if (p.pers.next <= 0 && !p.fid && !introHold) {
          p.pers.next = 1.4 + Math.random() * 3.2;
          const r = Math.random(), dir = Math.random() < 0.5 ? -1 : 1;
          if (attacking) p.fid = { type: r < 0.45 ? "clap" : r < 0.75 ? "look" : "slap", t0: time, dur: 1 + Math.random() * 0.6, dir };
          else if (r < 0.42) { p.shuf.x = (Math.random() - 0.5) * 0.5; p.shuf.z = (Math.random() - 0.5) * 0.7; p.shufT = 0.6 + Math.random() * 0.7; }
          else p.fid = { type: r < 0.66 ? "slap" : r < 0.86 ? "roll" : "look", t0: time, dur: 0.55 + Math.random() * 0.5, dir };
        }
        if (p.shufT > 0) { p.shufT -= ds; if (p.shufT <= 0) { p.shuf.x = 0; p.shuf.z = 0; } }
        let X, Z, sp, mode, look;
        if (defending) {
          const r = raiderAt(p.pers.react * 1000), depth = s * r.x;          // how deep the raider is in our half (as this defender saw it)
          const slide = Math.max(-0.75, Math.min(0.75, r.z * (0.24 + p.pers.stance * 0.08)));  // the chain slides with the raider
          let tx = s * h.x, tz = h.z + slide;
          const dp = raid.def;                                                // the defence plan: formation depth and the guarded corner
          if (dp) { tx += dp.formation === "aggressive" ? -0.65 : dp.formation === "deep" ? 0.5 : 0; tz += (dp.guard === "left" ? s : dp.guard === "right" ? -s : 0) * 0.55; }
          const keep = dp && dp.risk === "early" ? 1.0 : 1.35;
          const flank = Math.abs(h.z) > 1.6, sameSide = Math.sign(h.z) === Math.sign(r.z || 0.01);
          if (depth > 0) {
            if (flank && sameSide) tx += Math.min(0.9, Math.max(0, (depth - 1.5) * 0.35));        // attacked corner drops deep to draw him in
            if (flank && !sameSide) tx -= Math.min(1.5, Math.max(0, (depth - 1.2) * 0.55));        // far corner moves up to cut the return path
          }
          const dx = gp.x - r.x, dz = gp.z - r.z, dist = Math.hypot(dx, dz) || 1;
          X = s * tx + p.shuf.x * 0.5; Z = tz + p.shuf.z * 0.5;
          if (raid.phase !== "out" && dist < keep && raid.target !== p) { X += (dx / dist) * (keep - dist); Z += (dz / dist) * (keep - dist); } // keep out of reach
          if (raid.phase === "out" && ((raid.chasers && raid.chasers.includes(p)) || (raid.touched && raid.touched.has(p)))) {
            const i = raid.chasers ? raid.chasers.indexOf(p) : 0; X = r.x + s * 0.75; Z = r.z + (i > 0 ? 0.6 : -0.6);
          }
          X = s * Math.min(6.2, Math.max(0.3, s * X)); Z = Math.max(-3.85, Math.min(3.85, Z));
          sp = raid.phase === "out" ? 5 : 2.7; mode = "defend"; look = { x: r.x, z: r.z };
        } else if (attacking) {
          const rp = raid.raider.g.position;
          X = h.x + p.shuf.x * 0.4; Z = h.z + p.shuf.z * 0.4; sp = 2; mode = "stand"; look = { x: rp.x, z: rp.z };
        } else {
          X = h.x + p.shuf.x; Z = h.z + p.shuf.z;
          const far = Math.hypot(h.x - gp.x, h.z - gp.z) > 0.7;
          sp = far ? 3.2 : 1.4; mode = far ? "walk" : "ready"; look = { x: 0, z: gp.z * 0.5 };
          if (introHold) { X = gp.x; Z = gp.z; mode = "walk"; }
        }
        // smooth the aim point so targets never jump, whatever the raid does
        const kA = Math.min(1, ds * 5); p.aiX += (X - p.aiX) * kA; p.aiZ += (Z - p.aiZ) * kA;
        p.target.set(p.aiX, 0.1, p.aiZ); p.speed = sp; p.mode = mode; p.look = look;
      }));
      // corner-cover pairs hold hands while they are close and still in shape
      ["A", "B"].forEach((t) => PAIRS.forEach(([i, j]) => {
        const a = P(t, i), b = P(t, j);
        if (outLists[t].includes(i) || outLists[t].includes(j) || a.locked || b.locked || a.fid || b.fid) return;
        if (!["ready", "defend"].includes(a.mode) || !["ready", "defend"].includes(b.mode)) return;
        if (a.g.position.distanceTo(b.g.position) > 1.55) return;
        [[a, b], [b, a]].forEach(([u, v]) => {
          const dx = v.g.position.x - u.g.position.x, dz = v.g.position.z - u.g.position.z;
          const localX = dx * Math.cos(u.yaw) - dz * Math.sin(u.yaw); // + means partner is on this player's left
          if (localX > 0) u.linkTL = 1; else u.linkTR = 1;
        });
      }));
      if (raid && raid.chain) {
        const [a, b] = raid.chain;
        [[a, b], [b, a]].forEach(([u, v]) => {
          const dx = v.g.position.x - u.g.position.x, dz = v.g.position.z - u.g.position.z;
          if (dx * Math.cos(u.yaw) - dz * Math.sin(u.yaw) > 0) u.linkTL = 1; else u.linkTR = 1;
        });
      }
      if (raid && raid.raider) {
        const rd = raid.raider, r = rd.g.position;
        rd.mode = raid.rmode || "raid";
        if (["sprint", "lunge", "walk", "air", "vault", "dubki", "shoved"].includes(rd.mode)) rd.look = { x: r.x - raid.s * 5, z: r.z };
        else {
          let best = null, bd = 1e9;
          players[raid.D].forEach((d) => { if (outLists[raid.D].includes(d.n)) return; const dd = Math.hypot(d.g.position.x - r.x, d.g.position.z - r.z); if (dd < bd) { bd = dd; best = d; } });
          rd.look = raid.lookAt || (best ? { x: best.g.position.x, z: best.g.position.z } : { x: r.x + raid.s, z: r.z });
        }
      }
    }

    // ================= ARENA: field-of-play mat, benches, officials' table, LED boards, stands, crowd, staff =================
    // Layout follows a professional match: the court sits on a larger field-of-play mat (AKFI: up to 20 × 20 m); team benches
    // with coaches and five substitutes sit beside their own half on the referee side, the scorers' table between them;
    // the referee and umpire U1 work the far side, U2 the near side, two line umpires patrol the corners; LED boards ring the
    // mat and tiered stands rise behind them.
    const lowSpec = Math.min(window.innerWidth, window.innerHeight) < 700 || (navigator.hardwareConcurrency || 8) <= 4;
    const FOP_X = 12.2, FOP_Z = 9.6, BENCH_Z = -10.9, BOARD_FAR = -12.1, BOARD_NEAR = 10.6, BOARD_END = 12.85;
    const apronMat = std("#2c2f38", { roughness: 0.9 });
    const apron = new THREE.Mesh(new THREE.BoxGeometry(FOP_X * 2, 0.04, FOP_Z * 2), apronMat); apron.position.y = 0.02; apron.receiveShadow = true; scene.add(apron);
    const benchMat = std("#2a2420", { roughness: 0.6 }), tableMat = std("#18203a", { roughness: 0.5 }), tableTop = std("#0f1424", { roughness: 0.35, metalness: 0.2 });
    [[-1, "A"], [1, "B"]].forEach(([sx]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.45, 0.55), benchMat); b.position.set(sx * 4.45, 0.225, BENCH_Z - 0.15); b.castShadow = b.receiveShadow = true; scene.add(b); });
    const table = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.74, 0.8), tableMat); table.position.set(0, 0.37, BENCH_Z + 0.05); table.castShadow = table.receiveShadow = true; scene.add(table);
    const tTop = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.04, 0.9), tableTop); tTop.position.set(0, 0.76, BENCH_Z + 0.05); scene.add(tTop);
    // a lit LED panel on the table's court-facing side (painted once the LED texture exists, below)
    const tableFront = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.52), new THREE.MeshBasicMaterial({ color: 0x2457c5, toneMapped: false }));
    tableFront.position.set(0, 0.4, BENCH_Z + 0.46); scene.add(tableFront);
    const tableChairs = std("#1d1916"); [-0.6, 0.6].forEach((x) => { const c = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.45, 0.5), tableChairs); c.position.set(x, 0.225, BENCH_Z - 0.6); scene.add(c); });

    // LED advertising boards with scrolling text
    const ledCanvas = document.createElement("canvas"); ledCanvas.width = 2048; ledCanvas.height = 64;
    (function paintLed() {
      const x = ledCanvas.getContext("2d"); x.fillStyle = "#120d0a"; x.fillRect(0, 0, 2048, 64);
      const words = ["KABADDI", "ONE BREATH", "RAID", "TACKLE", "SUPER RAID", "ALL OUT", "DO OR DIE", "BONUS"];
      x.font = "900 38px 'Barlow Condensed', 'Arial Narrow', sans-serif"; x.textBaseline = "middle";
      let px = 20, i = 0;
      while (px < 2048) { const w = words[i % words.length]; x.fillStyle = i % 2 ? "#f0a83a" : "#ffffff"; x.fillText(w, px, 34); px += x.measureText(w).width + 26; x.fillStyle = "#e0733f"; x.fillText("●", px, 33); px += 46; i++; }
    })();
    const ledTex = new THREE.CanvasTexture(ledCanvas); ledTex.wrapS = THREE.RepeatWrapping; ledTex.encoding = THREE.sRGBEncoding;
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ledTex.needsUpdate = true);
    const boards = [];
    function board(len, x, z, ry) {
      const t = ledTex.clone(); t.needsUpdate = true; t.repeat.set(len / 9, 1);
      const m = new THREE.Mesh(new THREE.BoxGeometry(len, 0.62, 0.08), [benchMat, benchMat, benchMat, benchMat, new THREE.MeshBasicMaterial({ map: t, toneMapped: false }), benchMat]);
      m.position.set(x, 0.31, z); m.rotation.y = ry; scene.add(m); boards.push(t);
    }
    { const t = ledTex.clone(); t.needsUpdate = true; t.repeat.set(2.5 / 9, 1); tableFront.material = new THREE.MeshBasicMaterial({ map: t, toneMapped: false }); boards.push(t); }
    board(FOP_X * 2 + 1.4, 0, BOARD_FAR, 0); board(FOP_X * 2 + 1.4, 0, BOARD_NEAR, Math.PI);
    board(FOP_Z * 2 + 2.6, -BOARD_END, -0.75, Math.PI / 2); board(FOP_Z * 2 + 2.6, BOARD_END, -0.75, -Math.PI / 2);

    // tiered stands
    const standMat = std("#5b4c42", { roughness: 0.85 }), standEdge = std("#3a302a", { roughness: 0.8 });
    const seats = [];   // every seat: position, facing and which team its occupant supports
    function stand(rows, len, origin, out, along, yaw) {   // origin = front-centre of row 0; out = unit step away from court; along = unit along the stand
      for (let r = 0; r < rows; r++) {
        const h = 0.5 + r * 0.42, cx = origin.x + out.x * (r * 0.86 + 0.43), cz = origin.z + out.z * (r * 0.86 + 0.43);
        const step = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(along.x) * len + Math.abs(out.x) * 0.86, h, Math.abs(along.z) * len + Math.abs(out.z) * 0.86), r % 2 ? standMat : standEdge);
        step.position.set(cx, h / 2, cz); step.receiveShadow = true; scene.add(step);
        const gap = lowSpec ? 0.78 : 0.62, n = Math.floor(len / gap);
        for (let i = 0; i < n; i++) {
          if (Math.random() > (lowSpec ? 0.7 : 0.86)) continue;                 // a few empty seats
          const a = -len / 2 + gap * (i + 0.5) + (Math.random() - 0.5) * 0.08;
          const x = cx + along.x * a, z = cz + along.z * a;
          const fan = x < -2.5 ? (Math.random() < 0.62 ? "A" : Math.random() < 0.5 ? "B" : "N") : x > 2.5 ? (Math.random() < 0.62 ? "B" : Math.random() < 0.5 ? "A" : "N") : (Math.random() < 0.34 ? "A" : Math.random() < 0.5 ? "B" : "N");
          seats.push({ x, z, y: h, yaw: Math.atan2(-x, -z) * 0.25 + yaw * 0.75, fan, ang: Math.atan2(z, x) });
        }
      }
    }
    stand(6, 30, { x: 0, z: -12.75 }, { x: 0, z: -1 }, { x: 1, z: 0 }, 0);              // far side, behind the benches
    stand(4, 30, { x: 0, z: 11.25 }, { x: 0, z: 1 }, { x: 1, z: 0 }, Math.PI);           // near side (lower, so the camera sees over it)
    stand(5, 22, { x: -13.6, z: -0.75 }, { x: -1, z: 0 }, { x: 0, z: 1 }, Math.PI / 2);   // Team A end
    stand(5, 22, { x: 13.6, z: -0.75 }, { x: 1, z: 0 }, { x: 0, z: 1 }, -Math.PI / 2);    // Team B end

    // ---------- floodlights on masts behind the stands ----------
    const FAR_W = -12.75 - 6 * 0.86 - 0.2, END_W = 13.6 + 5 * 0.86 + 0.2;
    // floodlight banks on the walls, each aimed at the court: a dark frame, a grid of lamps, a soft glow and a faint beam
    const glowC = document.createElement("canvas"); glowC.width = glowC.height = 64;
    { const g = glowC.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.25, "rgba(255,246,225,.55)"); r.addColorStop(1, "rgba(255,240,210,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }
    const glowMat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(glowC), color: 0xfff3dc, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const frameMat = std("#202329", { roughness: 0.6, metalness: 0.4 }), lampMat = new THREE.MeshBasicMaterial({ color: 0xfffaf0, toneMapped: false });
    const beamMat = new THREE.MeshBasicMaterial({ color: 0xfff2d6, transparent: true, opacity: lowSpec ? 0.025 : 0.035, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
    const lampGeo = new THREE.CircleGeometry(0.15, 14), beamGeo = new THREE.ConeGeometry(2.6, 1, 20, 1, true);
    beamGeo.translate(0, -0.5, 0); beamGeo.rotateX(-Math.PI / 2);                 // tip at the lamp, opening along +z
    const floods = [];
    function floodBank(x, y, z) {
      const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, y, 8), frameMat); mast.position.set(x, y / 2, z); scene.add(mast);
      const aim = new THREE.Vector3(x * 0.25, 0, z * 0.15); g.lookAt(aim);     // the bank's +z faces the court
      const fr = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.3, 0.16), frameMat); g.add(fr);
      for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) { const l = new THREE.Mesh(lampGeo, lampMat); l.position.set(-0.8 + c * 0.4, 0.4 - r * 0.4, 0.085); g.add(l); }
      const glow = new THREE.Sprite(glowMat); glow.scale.set(4.2, 4.2, 1); glow.position.set(0, 0, 0.3); g.add(glow);
      const beam = new THREE.Mesh(beamGeo, beamMat); beam.scale.set(1, 1, g.position.distanceTo(aim) * 0.9); beam.position.z = 0.1; g.add(beam);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.9), frameMat); arm.position.set(0, 0, -0.5); g.add(arm);
      floods.push({ glow, ph: Math.random() * 6 });
    }
    // one tall mast at each corner of the arena, in the gap between the stands
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => floodBank(sx * 16.2, sz < 0 ? 5.4 : 5.0, sz < 0 ? -14.6 : 12.4));
    // the floodlights actually light the mat: two broad spots from the long sides
    [-1, 1].forEach((sd) => { const sp = new THREE.SpotLight(0xfff4e2, 0.35, 60, 0.75, 0.6, 1); sp.position.set(0, 9, sd * 14); sp.target.position.set(0, 0, 0); scene.add(sp); scene.add(sp.target); });

    // the crowd: instanced bodies, heads and arms so hundreds of fans stay cheap to draw
    const NS = seats.length;
    const shirtCols = { A: ["#2f3e7a", "#3b4f9c", "#26336a", "#f4f1ea"], B: ["#e39b1b", "#d88a14", "#f0b53c", "#f4f1ea"], N: ["#7d1f2e", "#1f6b4f", "#e6e1d7", "#4a4a4a", "#9a6443", "#c8551f"] };
    const fanSkin = ["#8d5a3b", "#a66a46", "#7a4a30", "#b37650", "#6c4128", "#c99a74"];
    const cBodyGeo = new THREE.CylinderGeometry(0.16, 0.19, 0.5, 8); cBodyGeo.translate(0, 0.25, 0);
    const cHeadGeo = new THREE.SphereGeometry(0.105, 10, 8);
    const cArmGeo = new THREE.CylinderGeometry(0.045, 0.04, 0.5, 6); cArmGeo.translate(0, -0.25, 0);
    const cMat = new THREE.MeshStandardMaterial({ roughness: 0.8 }), cSkinMat = new THREE.MeshStandardMaterial({ roughness: 0.7 });
    const crowdBody = new THREE.InstancedMesh(cBodyGeo, cMat, NS), crowdHead = new THREE.InstancedMesh(cHeadGeo, cSkinMat, NS);
    const crowdArmL = new THREE.InstancedMesh(cArmGeo, cMat, NS), crowdArmR = new THREE.InstancedMesh(cArmGeo, cMat, NS);
    [crowdBody, crowdHead, crowdArmL, crowdArmR].forEach((m) => { m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.castShadow = false; scene.add(m); });
    const tc = new THREE.Color();
    seats.forEach((st, i) => {
      const pal = shirtCols[st.fan]; tc.set(pal[(Math.random() * pal.length) | 0]).convertSRGBToLinear();
      crowdBody.setColorAt(i, tc); crowdArmL.setColorAt(i, tc); crowdArmR.setColorAt(i, tc);
      tc.set(fanSkin[(Math.random() * fanSkin.length) | 0]).convertSRGBToLinear(); crowdHead.setColorAt(i, tc);
      st.ph = Math.random() * 6.28; st.delay = 0.05 + Math.random() * 0.45; st.zeal = 0.55 + Math.random() * 0.45; st.stand = 0; st.raise = 0.25; st.clapF = 3.2 + Math.random() * 0.8;
    });
    [crowdBody, crowdHead, crowdArmL, crowdArmR].forEach((m) => { if (m.instanceColor) m.instanceColor.needsUpdate = true; });
    const crowd = { clap: 0, clapT: 0, cheer: { A: 0, B: 0, N: 0 }, cheerAt: { A: -9, B: -9, N: -9 }, wave: null, nextWave: 18 + Math.random() * 10, t: 0 };
    const dObj = new THREE.Object3D(), qa = new THREE.Quaternion(), ea = new THREE.Euler(0, 0, 0, "YXZ");
    function updateCrowd(time, dt) {
      crowd.t = time;
      crowd.clap += ((raid && raid.raider ? 1 : 0) - crowd.clap) * Math.min(1, dt * 2.5);
      ["A", "B", "N"].forEach((k) => { crowd.cheer[k] = Math.max(0, crowd.cheer[k] - dt * 0.5); });
      if (!raid && !crowd.wave) { crowd.nextWave -= dt; if (crowd.nextWave <= 0) { crowd.wave = { t0: time }; crowd.nextWave = 28 + Math.random() * 18; } }
      const waveA = crowd.wave ? (time - crowd.wave.t0) * 1.6 - Math.PI : null;    // the Mexican wave sweeps once round the arena
      if (crowd.wave && waveA > Math.PI + 0.6) crowd.wave = null;
      for (let i = 0; i < NS; i++) {
        const st = seats[i];
        const cheer = Math.max(crowd.cheer[st.fan], st.fan === "N" ? Math.max(crowd.cheer.A, crowd.cheer.B) * 0.5 : 0) * (time - crowd.cheerAt[st.fan] > st.delay || st.fan === "N" ? 1 : 0);
        let wave = 0;
        if (waveA !== null) { let dA = st.ang - waveA; dA = Math.atan2(Math.sin(dA), Math.cos(dA)); wave = Math.exp(-dA * dA * 9); }
        const wantStand = Math.max(cheer > 0.15 ? st.zeal : 0, wave);
        st.stand += (wantStand - st.stand) * Math.min(1, dt * 7);
        const clap = crowd.clap * (1 - st.stand) * st.zeal;
        // arm angle: rest on knees → forward to clap → straight up to cheer or ride the wave
        let raise = 0.35 + clap * 0.95, spread = 0.18 - clap * 0.32, pump = 0;
        if (st.stand > 0.2) { raise = 0.35 + st.stand * 2.45; spread = 0.25; pump = cheer > 0.15 ? Math.sin(time * 9 + st.ph) * 0.25 : 0; }
        const clapBeat = clap > 0.2 ? Math.abs(Math.sin(time * st.clapF + st.ph)) : 0;
        st.raise += (raise - st.raise) * Math.min(1, dt * 9);
        const sway = Math.sin(time * 1.1 + st.ph) * 0.03, bounce = st.stand * (cheer > 0.15 ? Math.abs(Math.sin(time * 6 + st.ph)) * 0.12 : 0);
        const baseY = st.y + 0.08 + st.stand * 0.42 + bounce;
        const cs = Math.cos(st.yaw), sn = Math.sin(st.yaw);
        dObj.position.set(st.x, baseY, st.z); dObj.rotation.set(0, st.yaw, sway); dObj.scale.set(1, 1, 1); dObj.updateMatrix(); crowdBody.setMatrixAt(i, dObj.matrix);
        dObj.position.set(st.x + sn * 0.02, baseY + 0.62, st.z + cs * 0.02); dObj.updateMatrix(); crowdHead.setMatrixAt(i, dObj.matrix);
        for (const [m, sd] of [[crowdArmL, 1], [crowdArmR, -1]]) {
          const ox = sd * 0.2, sx = st.x + cs * ox, sz = st.z - sn * ox;             // shoulder, offset sideways in the fan's own frame
          ea.set(-(st.raise + pump * sd) , st.yaw, sd * (spread - clapBeat * 0.12)); qa.setFromEuler(ea);
          dObj.position.set(sx, baseY + 0.46, sz); dObj.quaternion.copy(qa); dObj.updateMatrix(); m.setMatrixAt(i, dObj.matrix);
        }
      }
      [crowdBody, crowdHead, crowdArmL, crowdArmR].forEach((m) => { m.instanceMatrix.needsUpdate = true; });
      boards.forEach((t) => { t.offset.x = (t.offset.x + dt * 0.035) % 1; });
      floods.forEach((f) => { const k = 4.1 + Math.sin(time * 0.7 + f.ph) * 0.1; f.glow.scale.set(k, k, 1); });
    }

    // ---------- staff: coaches, substitutes, officials ----------
    const staff = [];
    const addStaff = (team, n, look, role, extra = {}) => {
      const p = makePlayer(team, n, look); p.role = role; p.mode = extra.sit ? "sit" : "stand"; p.home = { x: look.pos.x, z: look.pos.z };
      p.sitYaw = look.yaw; Object.assign(p, extra); staff.push(p); return p;
    };
    const darker = { A: "#1f2a55", B: "#a8650e" };
    ["A", "B"].forEach((t) => {
      const sx = t === "A" ? -1 : 1;
      addStaff(t, 20, { shirt: darker[t], trousers: "#1c1a19", noNumber: true, pos: { x: sx * 4.2, z: -9.9 }, yaw: 0 }, "coach", { range: [sx * 2.0, sx * 5.3].sort((a, b) => a - b) });
      addStaff(t, 21, { shirt: darker[t], trousers: "#1c1a19", noNumber: true, pos: { x: sx * 7.2, z: -10.1 }, yaw: 0 }, "assistant", { range: [sx * 6.6, sx * 7.6].sort((a, b) => a - b) });
      for (let k = 0; k < 5; k++) addStaff(t, 8 + k, { pos: { x: sx * (2.75 + k * 0.85), z: BENCH_Z - 0.15 }, yaw: 0, noShadow: lowSpec }, "sub", { sit: true });
    });
    const offShirt = "#151515", umpShirt = "#f1efe9";
    const referee = addStaff("O", 30, { shirt: offShirt, trousers: "#2b2b2b", noNumber: true, pos: { x: 0.4, z: -6.7 }, yaw: 0 }, "referee", { range: [-1.6, 1.6], lane: -6.7 });
    const u1 = addStaff("O", 31, { shirt: umpShirt, trousers: "#2b2b2b", noNumber: true, pos: { x: -3.2, z: -7.2 }, yaw: 0 }, "umpire", { range: [-5.6, 5.6], lane: -7.2 });
    const u2 = addStaff("O", 32, { shirt: umpShirt, trousers: "#2b2b2b", noNumber: true, pos: { x: 2.0, z: 6.7 }, yaw: Math.PI }, "umpire", { range: [-5.6, 5.6], lane: 6.7 });
    addStaff("O", 33, { shirt: umpShirt, trousers: "#2b2b2b", noNumber: true, pos: { x: -7.6, z: 3.6 }, yaw: Math.PI / 2 }, "line", { corner: -1 });
    addStaff("O", 34, { shirt: umpShirt, trousers: "#2b2b2b", noNumber: true, pos: { x: 7.6, z: -3.6 }, yaw: -Math.PI / 2 }, "line", { corner: 1 });
    [-0.6, 0.6].forEach((x, i) => addStaff("O", 35 + i, { shirt: "#5a5f66", trousers: "#2b2b2b", noNumber: true, pos: { x, z: BENCH_Z - 0.6 }, yaw: 0, noShadow: true }, "scorer", { sit: true }));
    staff.forEach((p) => { p.blob = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, toneMapped: false })); p.blob.rotation.x = -Math.PI / 2; p.blob.renderOrder = 1; scene.add(p.blob); });
    // the card the referee holds up (hidden until he shows it)
    const cardMesh = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, 0.008), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }));
    cardMesh.position.set(0, -0.4, 0.02); cardMesh.visible = false; referee.rig.aR.el.add(cardMesh);
    const later = (ms, f) => setTimeout(f, ms);
    function gesture(p, type, dur, dir = 1) { p.fid = { type, t0: performance.now() / 1000, dur, dir }; }

    // events from the match drive the coaches, benches, officials and the crowd
    function emit(type, data) {
      if (type === "raid") {
        const R = data.team, D = R === "A" ? "B" : "A";
        staff.forEach((p) => { if (p.role === "coach") { p.pers.next = 0.4; } });
        staff.filter((p) => p.role === "coach" && p.team === D).forEach((p) => gesture(p, "shout", 1.2));
        gesture(referee, "whistle", 0.8);
      } else if (type === "result") {
        const r = data, D = r.team === "A" ? "B" : "A", win = r.tackled ? D : r.points > 0 ? r.team : null;
        later(250, () => gesture(referee, "whistle", 0.7));
        if (win) {
          later(900, () => gesture(referee, "signal", 1.6, win === "A" ? 1 : -1));
          const lose = win === "A" ? "B" : "A";
          crowd.cheer[win] = r.superTackle || r.points >= 3 ? 1.6 : 1.1; crowd.cheerAt[win] = crowd.t;
          staff.forEach((p) => {
            if (p.team === win && (p.role === "coach" || p.role === "assistant")) later(200 + Math.random() * 300, () => gesture(p, "fist", 1.5));
            if (p.team === lose && p.role === "coach") later(400, () => gesture(p, "headhands", 1.8));
            if (p.team === win && p.role === "sub") later(Math.random() * 400, () => { p.standUntil = performance.now() + 1800 + Math.random() * 800; gesture(p, Math.random() < 0.5 ? "cheer" : "clap", 1.6); });
          });
        } else later(900, () => gesture(referee, "signal", 1.2, 0));
      } else if (type === "allout") {
        ["A", "B", "N"].forEach((k) => { crowd.cheer[k] = 1.8; crowd.cheerAt[k] = crowd.t; });
      }
    }

    function updateStaff(time, ds) {
      const rp = raid && raid.raider ? raid.raider.g.position : null;
      staff.forEach((p) => {
        const gp = p.g.position;
        if (p.role === "sub" || p.role === "scorer") {
          const up = p.standUntil && performance.now() < p.standUntil;
          p.mode = up ? "stand" : "sit"; p.target.set(p.home.x, 0.1, p.home.z + (up ? 0.35 : 0)); p.speed = 1.5;
          p.look = { x: rp ? rp.x : gp.x * 0.6, z: 0 }; return;
        }
        let X = p.home.x, Z = p.home.z, look = { x: rp ? rp.x : gp.x * 0.5, z: rp ? rp.z : 0 }, sp = 1.6;
        if (p.goto) { X = p.goto.x; Z = p.goto.z; sp = 2.8; look = p.goto.look || look; }   // an official walking in to deal with a foul
        else if (p.role === "coach") {
          // pace the touchline: follow the raid in their half, otherwise drift between marks
          p.pers.next -= ds;
          if (p.pers.next <= 0) {
            p.pers.next = (rp ? 1.4 : 3.5) + Math.random() * 2.5;
            p.mark = p.range[0] + Math.random() * (p.range[1] - p.range[0]);
            if (!p.fid) gesture(p, rp ? (Math.random() < 0.6 ? "point" : "shout") : (Math.random() < 0.5 ? "clapSlow" : "look"), 1 + Math.random() * 0.6, Math.random() < 0.5 ? -1 : 1);
          }
          X = p.mark != null ? p.mark : p.home.x; sp = rp ? 1.9 : 1.1;
        } else if (p.role === "assistant") {
          X = p.home.x + Math.sin(time * 0.4 + p.pers.ph) * 0.4;
        } else if (p.role === "referee" || p.role === "umpire") {
          // officials shadow the raider along their line, keeping a clear view of the touch and the mid-line
          X = rp ? Math.max(p.range[0], Math.min(p.range[1], rp.x * (p.role === "referee" ? 0.35 : 0.9))) : p.home.x;
          Z = p.lane; sp = 2.6; look = rp ? { x: rp.x, z: rp.z } : { x: gp.x, z: 0 };
        } else if (p.role === "line") {
          // line umpires walk between the corners of their end, watching the back line
          X = p.corner * 7.6; Z = rp && Math.sign(rp.x) === p.corner ? Math.max(-4.4, Math.min(4.4, rp.z)) : Math.sin(time * 0.15 + p.pers.ph) * 3.6; sp = 1.8;
          look = { x: p.corner * 5, z: Z };
        }
        p.mode = Math.hypot(X - gp.x, Z - gp.z) > 0.35 ? "walk" : p.role === "coach" && !rp ? "coach" : "stand";
        const kA = Math.min(1, ds * 4); p.aiX += (X - p.aiX) * kA; p.aiZ += (Z - p.aiZ) * kA;
        p.target.set(p.aiX, 0.1, p.aiZ); p.speed = sp; p.look = look;
      });
    }

    // labels
    const labels = [];
    function addLabel(text, pos, cls = "", group = "court") {
      const el = document.createElement("div");
      el.className = "k3-label " + cls; el.textContent = text;
      Object.assign(el.style, { position: "absolute", left: 0, top: 0, transform: "translate(-50%,-50%)", whiteSpace: "nowrap", font: "600 11px/1.2 'Barlow Semi Condensed', sans-serif", padding: "3px 7px", borderRadius: "4px", background: "rgba(20,16,12,.78)", color: "#fff", transition: "opacity .3s", opacity: 0 });
      labelLayer.appendChild(el);
      const L = { el, pos: new THREE.Vector3(pos[0], pos[1], pos[2]), group, follow: null };
      labels.push(L); return L;
    }
    addLabel("Mid-line", [0, 0.2, -5.6]);
    addLabel("Baulk line", [BAULK, 0.2, -4.4]); addLabel("Bonus line", [BONUS + .2, 0.2, 4.4]);
    addLabel("End line", [HALF, 0.2, -5.6]);
    addLabel("Lobby · 1 m", [-3.3, 0.2, 4.5]);
    addLabel("Sitting block", [-BLOCK_X, 0.2, 4.6]);
    addLabel("3.75 m", [BAULK / 2, 0.2, 0.35], "dim"); addLabel("1 m", [(BAULK + BONUS) / 2, 0.2, 0.9], "dim"); addLabel("1.75 m", [(BONUS + HALF) / 2, 0.2, 0.35], "dim");
    addLabel("13 m × 10 m", [0, 0.2, 5.9], "dim");
    addLabel("Team A sitting block", [-BLOCK_X, 0.4, 4.7], "", "block"); addLabel("Team B sitting block", [BLOCK_X, 0.4, 4.7], "", "block");
    const chantLabel = addLabel("", [0, 2, 0], "chant", "chant"); chantLabel.el.style.display = "none"; // anchor only; words float separately
    const words = []; let lastWord = 0, wordSide = 1;
    let showGroups = { court: false, chant: false, block: false };

    // camera rig (spherical around a target, with user drag offsets)
    const VIEWS = {
      hero:    { r: 36, theta: -0.55, phi: 0.95, target: [0, 0, 0] },
      wide:    { r: 33, theta: 0.0, phi: 0.85, target: [0, 0, 0] },
      top:     { r: 34, theta: 0.0, phi: 0.06, target: [0, 0, 0] },
      court:   { r: 27, theta: 0.0, phi: 0.5, target: [0.5, 0, 0] },
      raid:    { r: 14, theta: -1.2, phi: 0.9, target: [2, 0, 0] },
      follow:  { r: 17, theta: 0.0, phi: 0.78, target: [1.5, 0, 0] },
      block:   { r: 15, theta: 0.0, phi: 0.8, target: [-6.8, 0, 0] },
      blockB:  { r: 15, theta: 0.0, phi: 0.8, target: [6.8, 0, 0] },
      low:     { r: 24, theta: 0.6, phi: 1.15, target: [0, 0.5, 0] },
      // inspect-court close-ups, one per line or zone
      z_mid:   { r: 17, theta: 0.5, phi: 0.7, target: [0, 0, 0] },
      z_baulk: { r: 16, theta: -0.45, phi: 0.66, target: [3.75, 0, 0] },
      z_bonus: { r: 16, theta: -0.4, phi: 0.68, target: [4.75, 0, 0] },
      z_end:   { r: 16, theta: -0.8, phi: 0.7, target: [6.3, 0, 0] },
      z_lobby: { r: 18, theta: 0.12, phi: 0.75, target: [0, 0, 3.6] },
      z_block: { r: 13.5, theta: -0.75, phi: 0.78, target: [8.6, 0, 0] },
      z_half:  { r: 20, theta: 0.05, phi: 0.6, target: [3.25, 0, 0] }
    };
    const cam = { r: 25, theta: -0.55, phi: 0.95, target: new THREE.Vector3() };
    let goal = { ...VIEWS.hero, target: new THREE.Vector3(...VIEWS.hero.target) };
    const user = { theta: 0, phi: 0, zoom: 1 };
    let autoRotate = !!opts.autoRotate, spin = 0;
    let viewName = "hero", flight = null, angle = "broadcast", angleT = 0, camInit = false;
    const camBase = new THREE.Vector3(), camPosS = new THREE.Vector3(), camLookS = new THREE.Vector3(), tmp2 = new THREE.Vector3(), tmp3 = new THREE.Vector3();
    const TRACK_VIEWS = new Set(["raid", "follow", "wide", "hero", "low"]);
    const track = new THREE.Vector3(), trackGoal = new THREE.Vector3();
    function setView(name) {
      const v = VIEWS[name] || VIEWS.hero;
      const to = { ...v, target: new THREE.Vector3(...v.target) };
      if (name !== viewName || !flight) {
        // glide along a curved path: ease in and out, rising and pulling back mid-way like a crane shot
        const from = { r: cam.r, theta: cam.theta, phi: cam.phi, target: camBase.clone() };
        const lift = Math.min(4, from.target.distanceTo(to.target) * 0.3 + Math.abs(to.r - from.r) * 0.15 + 1.5);
        flight = { from, to, t0: performance.now(), dur: 1500, lift };
      }
      viewName = name; goal = to;
      showGroups.court = name === "court" || name === "top"; showGroups.block = name === "block" || name === "blockB";
    }

    // drag to rotate
    let drag = null;
    const el = renderer.domElement;
    el.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, y: e.clientY, moved: 0 }; el.setPointerCapture(e.pointerId); });
    el.addEventListener("pointermove", (e) => {
      if (drag) {
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved += Math.abs(dx) + Math.abs(dy);
        user.theta -= dx * 0.006;
        if (e.pointerType !== "touch" || opts.lockTouch) user.phi = Math.max(-0.8, Math.min(0.5, user.phi - dy * 0.004)); // on touch, vertical drags scroll the page
        drag.x = e.clientX; drag.y = e.clientY;
      } else hover(e);
    });
    el.addEventListener("pointerup", (e) => { if (drag && drag.moved < 6) click(e); drag = null; });
    el.addEventListener("wheel", (e) => { if (!opts.wheelZoom) return; e.preventDefault(); user.zoom = Math.max(0.35, Math.min(1.6, user.zoom * (1 + e.deltaY * 0.001))); }, { passive: false });
    // inspect mode: free look (drag in both directions, wheel and pinch zoom), players step off the court so the lines are clear
    let inspecting = false;
    const pinch = new Map(); let pinchD = 0;
    el.addEventListener("pointerdown", (e) => { if (inspecting && e.pointerType === "touch") pinch.set(e.pointerId, { x: e.clientX, y: e.clientY }); });
    el.addEventListener("pointermove", (e) => {
      if (!inspecting || !pinch.has(e.pointerId)) return; pinch.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch.size === 2) { const [a, b] = [...pinch.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinchD) user.zoom = Math.max(0.35, Math.min(1.6, user.zoom * pinchD / d)); pinchD = d; if (drag) drag.moved = 99; }
    });
    const endPinch = (e) => { pinch.delete(e.pointerId); pinchD = 0; };
    el.addEventListener("pointerup", endPinch); el.addEventListener("pointercancel", endPinch);
    function inspect(on) {
      inspecting = on; opts.wheelZoom = on; opts.lockTouch = on; el.style.touchAction = on ? "none" : "";
      players.A.concat(players.B).forEach((p) => { p.g.visible = !on; if (p.blob) p.blob.visible = !on; if (on && p.ring) p.ring.visible = false; });
      user.theta = 0; user.phi = 0; user.zoom = 1;
      if (!on) { pinned = null; highlight(null); setZoneCard(null); }
    }
    function focusZone(z, side = 1) {
      if (!VIEWS["z_" + z]) return;
      hlSide = side; pinSide = side; if (z === "half") VIEWS.z_half.target[0] = 3.25 * side;
      pinned = z; highlight(z); user.theta = 0; user.phi = 0; user.zoom = 1; setView("z_" + z);
      zcPan.tx = 0; zcPan.ty = 0; zcPan.tz = 1; zcSlot = -1;
    }
    function zoomBy(f) { user.zoom = Math.max(0.35, Math.min(1.6, user.zoom * f)); }

    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.1), hitP = new THREE.Vector3();
    function pick(e) {
      const r = el.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      if (!ray.ray.intersectPlane(plane, hitP)) return null;
      const z = zoneAt(hitP.x, hitP.z); if (z === "half") pickSide = hitP.x < 0 ? -1 : 1; return z;
    }
    let hoverZone = null, pinned = null, pickSide = 1, pinSide = 1;
    function hover(e) {
      if (!opts.clickZones) return; const z = pick(e);
      if (z !== hoverZone) {
        hoverZone = z; el.style.cursor = z ? "pointer" : "grab";
        hlSide = z === "half" ? pickSide : pinSide;
        highlight(z || pinned);
        if (inspecting && opts.onHover) opts.onHover(z || pinned);   // inspecting: the card follows the cursor's zone, then returns to the opened one
      }
    }
    el.addEventListener("pointerleave", () => { if (hoverZone) { hoverZone = null; hlSide = pinSide; highlight(pinned); if (inspecting && opts.onHover) opts.onHover(pinned); } });
    function click(e) { if (!opts.clickZones) return; const z = pick(e); if (inspecting && z) focusZone(z, z === "half" ? pickSide : 1); else { if (z === "half") hlSide = pickSide; pinned = z; highlight(z); } opts.onZone && opts.onZone(z); }

    // ---------- choreography helpers ----------
    // Everything runs on simulation time, so slow motion slows the moves, the waits and the physics together.
    const GRAV = 9.8;
    let simNow = 0, timeScale = 1, tsTarget = 1, slowUntil = 0;
    const timers = [];
    const wait = (ms) => new Promise((r) => timers.push({ t: simNow + ms, r }));
    function slowmo(ms) { tsTarget = 0.22; slowUntil = performance.now() + ms; if (recording && !replaying && !recording.key) recording.key = performance.now(); }
    function setSlow(on) { tsTarget = on ? 0.1 : 1; slowUntil = 0; }   // held slow motion for timing moments
    function moveTo(p, x, z, speed = 4, pass = false) { p.target.set(x, 0.1, z); p.speed = speed; p.pass = pass; return new Promise((res) => { p._arrive = res; }); }
    function jump(p, apex) { p.vy = Math.sqrt(2 * GRAV * apex); p.airborne = true; return new Promise((res) => { p._land = res; }); }
    // the move's name floats above the player for a moment (one at a time)
    const tags = [];
    function showMove(name, p) {
      tags.forEach((t) => t.el.remove()); tags.length = 0;
      const el = document.createElement("div"); el.textContent = name;
      Object.assign(el.style, { position: "absolute", left: 0, top: 0, whiteSpace: "nowrap", pointerEvents: "none", willChange: "transform, opacity",
        font: "900 19px/1 'Barlow Condensed', 'Arial Narrow', sans-serif", letterSpacing: ".14em", color: "#1c140f",
        textShadow: "0 0 2px #fff, 0 0 6px #fff, 0 0 14px rgba(255,255,255,.9)" });
      labelLayer.appendChild(el); tags.push({ el, p, born: performance.now() });
      if (recording && !replaying) recording.tags.push({ rt: performance.now(), name, team: p.team, n: p.n });
    }
    let raiding = false;
    const tickHooks = [];
    let followP = null, followS = 1;
    const onCourt = (t) => players[t].filter((p) => !outLists[t].includes(p.n));
    const nearest = (list, pos, k) => [...list].sort((a, b) => a.g.position.distanceTo(pos) - b.g.position.distanceTo(pos)).slice(0, k);
    const V = (x, z) => new THREE.Vector3(x, 0.1, z);
    const pickOne = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const MOVES = { attack: ["toe", "hand", "scorpion"], escape: ["run", "run", "dubki", "lion", "frog"], tackle: ["ankle", "thigh", "waist", "dash", "back", "block"] };

    /* A raid, driven by the plan it is given (raider, corner, touch, aim, escape; the defence's formation, guarded
       corner, tackle and timing). Every contact is physical: the raider has to reach a defender to touch him, a tackler
       has to reach the raider before he goes down, a dash transfers the dasher's momentum, jumps follow gravity. */
    async function playRaid(o = {}) {
      if (raiding || replaying) return; raiding = true;
      const focus = !!o.focus;
      let { team = "A", touches, bonus, tackled, quick = false, attack = null, escape = null, tackle = null, vary = false, random = false, raiderN = null, victimsN = null, zone = null, def = null } = o;
      const s = team === "A" ? 1 : -1, D = team === "A" ? "B" : "A";
      const pool = onCourt(team);
      if (random) {
        vary = true;
        if (touches == null) { const r = Math.random(); touches = r < 0.15 ? 0 : r < 0.6 ? 1 : r < 0.88 ? 2 : 3; }
        if (bonus == null) bonus = Math.random() < 0.25;
        if (tackled == null) tackled = Math.random() < 0.35;
      }
      touches = Math.min(touches == null ? 1 : touches, onCourt(D).length); bonus = !!bonus && onCourt(D).length >= 6; tackled = !!tackled;
      if (vary) { attack = attack || pickOne(MOVES.attack); escape = escape || pickOne(MOVES.escape); tackle = tackle || pickOne(MOVES.tackle); }
      escape = escape === "sprint" ? "run" : escape || "run"; tackle = tackle || "ankle";
      if (escape === "frog" && touches === 0) escape = "lion";          // a frog jump plants a hand on the defender's back: that is a touch
      zone = zone || pickOne(["left", "centre", "right"]);
      def = def || { formation: "standard", guard: pickOne(["left", "centre", "right"]), risk: "wait" };
      const raider = raiderN ? P(team, raiderN) : random ? pickOne(pool) : pool[0];
      if (!raider || outLists[team].includes(raider.n)) { raiding = false; return; }
      const tok = raidToken, ABORT = {};
      const guard = () => { if (tok !== raidToken) throw ABORT; };
      const mv = async (...a) => { await moveTo(...a); guard(); };
      const wt = async (ms) => { await wait(quick ? ms * 0.6 : ms); guard(); };
      const jp = async (p, apex) => { await jump(p, apex); guard(); };
      const until = async (cond, maxMs = 3000) => { const t0 = simNow; while (!cond() && simNow - t0 < maxMs) await wt(40); };
      const k = quick ? 1.3 : 1;
      const slow = () => slowmo(quick ? 650 : 1000);
      const contacts = new Set(), touched = new Set();
      const lockAs = (p, mode, look) => { p.locked = true; p.mode = mode; if (look) p.look = look; contacts.add(p); };
      const rpos = () => raider.g.position;
      const at = () => ({ x: rpos().x, z: rpos().z });
      const gap = (a, b) => Math.hypot(a.g.position.x - b.g.position.x, a.g.position.z - b.g.position.z);
      const clampZ = (z) => Math.max(-3.3, Math.min(3.3, z));
      const free = (except = []) => onCourt(D).filter((p) => !p.locked && !except.includes(p));
      // chase a moving player: re-aim every frame-ish until within reach
      const chase = async (p, aim, reach, speed, maxMs = 2500) => { const t0 = simNow; while (simNow - t0 < maxMs) { const a = aim(); moveTo(p, a.x, a.z, speed); if (gap(p, raider) <= reach) return true; await wt(40); } return false; };
      const homeDive = async () => { raid.rmode = "lunge"; await mv(raider, -s * 0.9, rpos().z, 4.4); await wt(380); raid.rmode = "stand"; await wt(250); };
      const halt = () => { raider.v.set(0, 0, 0); moveTo(raider, rpos().x, rpos().z, 0.3); };
      const pileOn = (exclude, n = 1) => nearest(free(exclude), rpos(), n).forEach((c, i) => { lockAs(c, "block", at()); const a = (i ? -1 : 1) * 1.1; moveTo(c, rpos().x + s * 0.45 * Math.cos(a), rpos().z + 0.45 * Math.sin(a), 6); });
      const used = { attack: null, escape: null, tackle: null };
      // corners as the raider sees them: left corner = defenders 1-2-3 side
      const zt = zone === "left" ? -s * 2.3 : zone === "right" ? s * 2.3 : 0;
      try {
        raider.locked = true;
        startRecording(raider);
        raid = { raider, D, s, phase: "enter", rmode: "walk", chasers: null, lookAt: null, chain: null, contacts, touched, target: null, def, start: simNow, team };
        emit("raid", { team });
        await mv(raider, -s * 0.45, rpos().z * 0.3, 2.0 * k);
        showGroups.chant = true; chantLabel.follow = raider; await wt(220 + Math.random() * 160);   // chant starts before crossing (Rule 32)
        raid.rmode = "raid"; raid.phase = "probe";
        // feint toward the other side, then cut into the chosen corner
        await mv(raider, s * 1.4, clampZ(-zt * 0.35 + (Math.random() - 0.5) * 0.6), 2.2 * k, true);
        await mv(raider, s * 2.15, clampZ(-zt * 0.55 + (Math.random() - 0.5) * 0.5), 1.9 * k);
        await wt(140 + Math.random() * 180);                                   // reading the defence
        await mv(raider, s * 2.6, clampZ(zt * 0.6), 2.4 * k, true);
        raid.phase = "attack";
        if (bonus) {
          await mv(raider, s * (BONUS + 0.15), clampZ(zt * 0.5), 2.8 * k);
          raid.rmode = "toe"; showMove("BONUS", raider); if (focus) slow(); await wt(380); raid.rmode = "raid";   // foot over the bonus line, other leg up
        } else {
          await mv(raider, s * (BAULK + 0.25), clampZ(zt * 0.55), 2.6 * k);       // foot past the baulk line
          await wt(80 + Math.random() * 100);
        }
        let victims;
        if (victimsN) victims = victimsN.map((n) => P(D, n)).filter((v) => !outLists[D].includes(v.n));
        else victims = nearest(onCourt(D), V(s * 4.8, zt * 1.3), touches);
        victims = victims.slice(0, touches);
        const escVictim = !tackled && victims.length && ["dubki", "frog", "lion"].includes(escape) ? victims[victims.length - 1] : null;
        const attackVictims = victims.filter((v) => v !== escVictim);

        // a touch: the defender braces (he cannot back off out of reach), the raider closes to his reach and tags him
        const touchOne = async (v, how, counted = true) => {
          raid.target = v; v.locked = true; v.mode = "defend"; v.look = at(); contacts.add(v);
          const reach = how === "toe" ? 1.15 : how === "scorpion" ? 1.2 : 0.85;
          for (let i = 0; i < 3; i++) {                                      // he may shift as the raider closes: re-aim
            const vp = v.g.position, dx = rpos().x - vp.x, dz = rpos().z - vp.z, d = Math.hypot(dx, dz) || 1;
            await mv(raider, vp.x + (dx / d) * reach, vp.z + (dz / d) * reach, 3.1 * k);
            if (gap(raider, v) <= reach + 0.12) break;
          }
          raid.lookAt = { x: v.g.position.x, z: v.g.position.z };
          if (how === "scorpion") {
            const dx = rpos().x - v.g.position.x, dz = rpos().z - v.g.position.z, d = Math.hypot(dx, dz) || 1;
            raid.lookAt = { x: rpos().x + dx / d * 3, z: rpos().z + dz / d * 3 };   // turns his back on him
            await wt(280);
            raid.rmode = "scorpion"; if (counted) { showMove("SCORPION KICK", raider); slow(); } await wt(200);
          } else if (how === "toe") { raid.rmode = "toe"; if (counted) { showMove("TOE TOUCH", raider); if (focus) slow(); } await wt(120); }
          else { raider.reach = 1; if (counted) { showMove("HAND TOUCH", raider); if (focus) slow(); } await wt(100); }
          if (counted) { v.flash = 1; v.hit = 1; touched.add(v); }
          else { const vp = v.g.position, dx = vp.x - rpos().x, dz = vp.z - rpos().z, d = Math.hypot(dx, dz) || 1; moveTo(v, vp.x + dx / d * 0.55, vp.z + dz / d * 0.55, 5); }   // sways out of reach
          await wt(counted ? 300 : 240);
          raid.rmode = "raid"; raid.lookAt = null; raid.target = null;
          v.locked = false;
        };

        const early = tackled && def.risk === "early";
        if (!early) {
          for (let i = 0; i < attackVictims.length; i++) {
            const how = attack || (i % 2 === 0 ? "toe" : "hand");
            if (i === 0) used.attack = how;
            await touchOne(attackVictims[i], how);
          }
          if (tackled && !attackVictims.length) {                              // a touch attempt that does not land
            const t = nearest(onCourt(D), V(s * 4.6, zt), 1)[0];
            if (t) await touchOne(t, attack || "hand", false);
          }
        }
        const defendersLeft = onCourt(D).length;
        if (tackled) used.tackle = tackle; else used.escape = escape;
        const rz = clampZ(rpos().z);
        const lead = escape === "dubki" ? "dubki" : "sprint";                  // the escape he was going for when they hit him

        if (tackled) {
          raid.phase = "tackle";
          if (tackle === "ankle") {
            const diver = nearest(free(), rpos(), 1)[0];
            raid.rmode = lead; moveTo(raider, s * 0.8, rz, 3.4);
            await wt(140);
            if (diver) {
              lockAs(diver, "dive", at());
              await chase(diver, () => ({ x: rpos().x + s * 0.35, z: rpos().z }), 0.6, 7.5);   // dives at the trailing ankle
              moveTo(diver, diver.g.position.x, diver.g.position.z, 1);
            }
            showMove("ANKLE HOLD", diver || raider); slow();
            moveTo(raider, rpos().x - s * 0.45, rpos().z, 1.6); raid.rmode = "fallenFwd";      // held by the ankle, his momentum pitches him forward
            await wt(380); halt(); pileOn([diver]); await wt(1100);
          } else if (tackle === "thigh" || tackle === "waist") {
            raid.rmode = lead; moveTo(raider, s * 0.8, rz, 3.2);
            const g0 = nearest(free(), V(rpos().x - s * 1.3, rz), 1)[0];         // the defender nearest his path home cuts across
            if (g0) {
              lockAs(g0, "defend", at());
              await chase(g0, () => ({ x: rpos().x - s * 0.9, z: rpos().z }), 1.05, 6.5);
              g0.mode = tackle === "thigh" ? "dthigh" : "waist"; g0.look = at();
              await chase(g0, () => ({ x: rpos().x - s * 0.4, z: rpos().z }), 0.55, 6);
              moveTo(g0, g0.g.position.x, g0.g.position.z, 1);
            }
            raider.v.set(0, 0, 0); moveTo(raider, rpos().x, rpos().z, 0.6);    // stopped dead
            if (tackle === "thigh") {
              showMove("THIGH HOLD", g0 || raider); slow(); raid.rmode = "fallen";
              await wt(300); pileOn([g0]); await wt(1100);
            } else {
              showMove("WAIST HOLD", g0 || raider); slow(); raid.rmode = "lifted"; raider.liftT = 0.45;
              moveTo(raider, rpos().x + s * 0.35, rpos().z, 0.8); if (g0) moveTo(g0, g0.g.position.x + s * 0.35, g0.g.position.z, 0.8);   // carried back a step
              await wt(900); raider.liftT = 0; raid.rmode = "fallen"; await wt(1000);
            }
          } else if (tackle === "dash") {
            // pushed over the side line nearest him, by the defender from the far end of the chain
            const zs = Math.abs(rpos().z) > 0.6 ? Math.sign(rpos().z) : (Math.random() < 0.5 ? -1 : 1);
            const dasher = free().sort((a, b) => zs * a.g.position.z - zs * b.g.position.z)[0];
            raid.rmode = "sprint"; moveTo(raider, s * 0.8, rz, 3.2);           // he runs straight home in his lane
            if (dasher) {
              lockAs(dasher, "dash");
              await chase(dasher, () => ({ x: rpos().x - s * 0.3, z: rpos().z }), 0.62, 7.6);
            }
            showMove("DASH", dasher || raider); slow();
            // the shove: the dasher's momentum goes into the raider and carries him out of the field of play
            const dvx = dasher ? dasher.v.x : 0, dvz = dasher ? dasher.v.z : 0;
            raider.v.set(dvx * 0.15, 0, zs * Math.max(4.6, Math.abs(dvz) * 0.95)); raider.slideT = 2.0; raider.slideK = 0.95; raid.rmode = "shoved";
            if (dasher) { dasher.mode = "stand"; moveTo(dasher, rpos().x, zs * 3.6, 2.2); }   // he checks his run and stays inside
            await until(() => Math.abs(rpos().z) > 5.2, 2200);
            raid.rmode = "fallen"; await until(() => raider.slideT <= 0, 1500); halt(); await wt(900);
          } else if (tackle === "back") {
            raid.rmode = lead; moveTo(raider, s * 0.8, rz, 3.2);
            const g0 = free().filter((p) => s * (p.g.position.x - rpos().x) > -0.2).sort((a, b) => gap(a, raider) - gap(b, raider))[0] || nearest(free(), rpos(), 1)[0];
            if (g0) { lockAs(g0, "sprint"); await chase(g0, () => ({ x: rpos().x + s * 0.45, z: rpos().z }), 0.6, 6.8); g0.mode = "backhold"; g0.look = at(); }
            showMove("BACK HOLD", g0 || raider); slow();
            raid.rmode = "raid"; moveTo(raider, rpos().x + s * 0.7, rpos().z, 1.3);    // dragged back, still struggling
            if (g0) moveTo(g0, g0.g.position.x + s * 0.7, g0.g.position.z, 1.3);
            await wt(800); raid.rmode = "fallen"; await wt(1000);
          } else { // block + double thigh hold: he steps into the lane at the mid-line
            const g0 = nearest(free(), V(s * 1.6, rz), 1)[0];               // the defender nearest the mid-line in his lane
            raid.rmode = lead; moveTo(raider, s * 0.8, rz, 3.4);
            if (g0) { lockAs(g0, "block", at()); await chase(g0, () => ({ x: Math.max(s * 0.7 * s, s * (rpos().x - s * 0.8) * s) * s, z: rpos().z }), 0.62, 7.2); }   // gets into his path, between him and the line
            showMove("BLOCK + DOUBLE THIGH HOLD", g0 || raider); slow();
            raider.v.set(s * 1.4, 0, 0); raider.slideT = 0.3;                // runs into him and bounces back
            if (g0) { g0.mode = "dthigh"; moveTo(g0, rpos().x - s * 0.4, rpos().z, 3); }
            await wt(300); raid.rmode = "fallenFwd"; moveTo(raider, rpos().x, rpos().z, 1); await wt(1100);
          }
        } else if (escape === "dubki") {
          // two defenders (the one he touches and his neighbour) link arms across his path; he slips under them
          const first = escVictim || nearest(free(), V(s * 1.6, rz), 1)[0];
          const partner = first ? nearest(free([first]), first.g.position, 1)[0] : null;
          const chain = [first, partner].filter(Boolean), cx = s * 1.35;
          chain.forEach((c, i) => { lockAs(c, "block", at()); moveTo(c, cx, rz + (i ? 0.45 : -0.45), 6); });
          raid.chain = chain.length === 2 ? chain : null; raid.phase = "out";
          await until(() => chain.every((c) => Math.abs(c.g.position.x - cx) < 0.2), 2200);
          await mv(raider, s * 2.3, rz, 2.6 * k); await wt(180);
          raid.rmode = "dubki"; showMove("DUBKI", raider); slow();
          moveTo(raider, s * 0.5, rz, 3.0);
          await until(() => s * (rpos().x - cx) < 0.25, 2500);
          if (escVictim) { escVictim.flash = 1; escVictim.hit = 1; raider.reach = 1; touched.add(escVictim); }   // tags him as he passes under
          chain.forEach((c) => { c.mode = "dive"; c.look = at(); });            // the chain collapses a moment too late
          raid.chain = null;
          await until(() => s * rpos().x < 0.6, 1500);
          raid.rmode = "sprint"; await homeDive();
        } else if (escape === "frog") {
          // the defender drops low in his path; a hand on his back (the touch) and the raider vaults over him
          const back = escVictim, bx = s * 1.4;
          lockAs(back, "defend", at()); moveTo(back, bx, rz, 6);
          raid.phase = "out";
          await until(() => Math.abs(back.g.position.x - bx) < 0.2 && Math.abs(back.g.position.z - rz) < 0.2, 2200);
          back.mode = "dthigh";
          raid.rmode = "sprint"; moveTo(raider, -s * 0.9, rz, 4.6);
          await until(() => s * (rpos().x - back.g.position.x) < 0.85, 3000);
          back.flash = 1; back.hit = 1; raider.reach = 1; touched.add(back);
          raid.rmode = "vault"; showMove("FROG JUMP", raider); slow();
          raider.v.set(-s * 3.4, 0, 0); moveTo(raider, -s * 0.9, rz, 3.4);
          await jp(raider, 0.72);
          back.mode = "defend";
          raid.rmode = "sprint"; await homeDive();
        } else if (escape === "lion") {
          // a defender dives at his legs; he leaps over, brushing him with his trailing foot (the touch)
          const diver = escVictim || nearest(free(), V(s * 1.6, rz), 1)[0];
          if (diver) { lockAs(diver, "defend", at()); moveTo(diver, s * 1.5, rz, 6); await until(() => Math.abs(diver.g.position.x - s * 1.5) < 0.2, 2200); }
          raid.phase = "out"; raid.rmode = "sprint"; moveTo(raider, -s * 0.9, rz, 4.8);
          if (diver) {
            await until(() => s * (rpos().x - diver.g.position.x) < 1.7, 3000);
            diver.mode = "dive"; diver.look = at(); moveTo(diver, diver.g.position.x + s * 0.9, rz, 6.5);
            await until(() => s * (rpos().x - diver.g.position.x) < 1.15, 1500);
          }
          raid.rmode = "air"; showMove("LION JUMP", raider); slow();
          raider.v.set(-s * 4.6, 0, 0);
          const land = jump(raider, 0.85);
          if (diver && escVictim) { await until(() => Math.abs(rpos().x - diver.g.position.x) < 0.3, 1400); escVictim.flash = 1; escVictim.hit = 1; touched.add(escVictim); }
          await land; guard();
          raid.rmode = "sprint"; await homeDive();
        } else {
          // sprint home; a touched defender dives at his feet and lands just behind him
          raid.phase = "out"; raid.chasers = nearest(free(), rpos(), 2);
          const diver = nearest(free(), rpos(), 1)[0];
          raid.rmode = "sprint"; moveTo(raider, s * 0.6, rpos().z * 0.6, 5 * k, true);
          await wt(260);
          if (diver) { lockAs(diver, "dive", at()); moveTo(diver, rpos().x + s * 0.7, rpos().z, 6); }
          await until(() => s * rpos().x < 0.7, 2500);
          await homeDive();
        }
        const pts = tackled ? 0 : touched.size + (bonus ? 1 : 0);
        victims = victims.filter((v) => touched.has(v));
        const result = { raider, raiderN: raider.n, team, victims, touches: victims.length, bonus, tackled, superTackle: tackled && defendersLeft <= 3, points: pts, used };
        // TV-style result banner
        if (o.override) Object.assign(result, o.override);   // the caller's match engine has the final word on the result
        if (o.bannerText) banner(o.bannerText, o.bannerTone || "clay");
        else if (tackled) banner(result.superTackle ? "SUPER TACKLE · +2" : "TACKLE · +1 DEFENCE", "indigo");
        else if (pts >= 3) banner(`SUPER RAID · +${pts}`, "gold");
        else if (pts > 0) banner(`+${pts} POINT${pts > 1 ? "S" : ""} · ${team === "A" ? "TEAM A" : "TEAM B"}`, "clay");
        else banner("EMPTY RAID", "dark");
        lastResult = result; emit("result", result);
        return result;
      } catch (e) { if (e !== ABORT) throw e; return null; }
      finally {
        stopRecording();
        showGroups.chant = false; raid = null; raiding = false;
        players.A.concat(players.B).forEach((d) => { d.locked = false; d.liftT = 0; });
      }
    }
    /* ---------- fouls and cards, acted out: the incident, the whistle, the official's signal, the card and what follows ----------
       kind: hold · dangerous · cant · scissor · boundary · improper · unsporting · violent
       card: null | "green" | "yellow" | "red" (yellow = the offender sits out a 2-minute suspension, red = he leaves the match) */
    async function playScene(kind, card = null, note = "") {
      if (raiding || replaying) return null; raiding = true;
      const team = "A", s = 1, D = "B";
      const tok = raidToken, ABORT = {};
      const guard = () => { if (tok !== raidToken) throw ABORT; };
      const mv = async (...a) => { await moveTo(...a); guard(); };
      const wt = async (ms) => { await wait(ms); guard(); };
      const until = async (cond, maxMs = 3000) => { const t0 = simNow; while (!cond() && simNow - t0 < maxMs) await wt(40); };
      const contacts = new Set(), touched = new Set();
      const raider = onCourt(team)[0];
      const rpos = () => raider.g.position, at = () => ({ x: rpos().x, z: rpos().z });
      const gap = (a, b) => Math.hypot(a.g.position.x - b.g.position.x, a.g.position.z - b.g.position.z);
      const lockAs = (p, mode, look) => { p.locked = true; p.mode = mode; if (look) p.look = look; contacts.add(p); };
      const free = (except = []) => onCourt(D).filter((p) => !p.locked && !except.includes(p));
      const chase = async (p, aim, reach, speed, maxMs = 2500) => { const t0 = simNow; while (simNow - t0 < maxMs) { const a = aim(); moveTo(p, a.x, a.z, speed); if (gap(p, raider) <= reach) return true; await wt(40); } return false; };
      const halt = () => { raider.v.set(0, 0, 0); moveTo(raider, rpos().x, rpos().z, 0.3); };
      const hold = async (p, ms, f) => { const t0 = simNow; while (simNow - t0 < ms) { f(p); await wt(40); } };
      const whistle = () => { gesture(referee, "whistle", 0.9); gesture(u1, "whistle", 0.9); showGroups.chant = false; };   // the whistle stops play, and the chant
      const point = (to) => gesture(referee, "signal", 1.8, to === "A" ? 1 : -1);
      const touchOne = async (v) => {
        lockAs(v, "defend", at());
        for (let i = 0; i < 3; i++) { const vp = v.g.position, dx = rpos().x - vp.x, dz = rpos().z - vp.z, d = Math.hypot(dx, dz) || 1; await mv(raider, vp.x + dx / d * 0.85, vp.z + dz / d * 0.85, 3.1); if (gap(raider, v) < 1) break; }
        raid.lookAt = { x: v.g.position.x, z: v.g.position.z }; raider.reach = 1; showMove("HAND TOUCH", raider); v.flash = 1; v.hit = 1; touched.add(v);
        await wt(380); raid.lookAt = null; v.locked = false;
      };
      // the referee walks in, holds the card up over the offender and explains it on screen
      const showCard = async (off, c, text) => {
        const op = off.g.position, dz = -6.7 - op.z;
        referee.goto = { x: op.x * 0.9, z: op.z + Math.sign(dz || -1) * 1.5, look: { x: op.x, z: op.z } };
        off.locked = true; off.mode = "stand"; off.look = { x: referee.g.position.x, z: referee.g.position.z };
        await until(() => Math.hypot(referee.g.position.x - referee.goto.x, referee.g.position.z - referee.goto.z) < 0.4, 3000);
        off.look = { x: referee.g.position.x, z: referee.g.position.z };
        cardMesh.material.color.copy(lin(CARD_COL[c])); cardMesh.visible = true; gesture(referee, "card", 2.4);
        showMove(`${c.toUpperCase()} CARD · #${off.n}`, off); cardHud(c, text, 0);
        await wt(2300); cardMesh.visible = false; referee.goto = null;
      };
      let result = { kind, card };
      try {
        raider.locked = true; startRecording(raider);
        raid = { raider, D, s, phase: "enter", rmode: "walk", chasers: null, lookAt: null, chain: null, contacts, touched, target: null, def: { formation: "standard", guard: "centre", risk: "wait" }, start: simNow, team };
        emit("raid", { team });
        await mv(raider, -s * 0.45, 0, 2.0);
        if (kind !== "improper") { showGroups.chant = true; chantLabel.follow = raider; await wt(260); }
        raid.rmode = "raid"; raid.phase = "probe";

        if (kind === "improper") {
          // he crosses the mid-line without starting the cant: the umpire stops him at once
          await mv(raider, s * 1.25, 0.4, 2.3);
          showMove("NO CANT!", raider); slowmo(900); whistle(); halt(); raid.rmode = "stand";
          await wt(900); point("B");
          banner("IMPROPER RAID · TECHNICAL POINT TO TEAM B", "indigo");
          raid.rmode = "walk"; await mv(raider, -s * 0.9, 0, 1.8);
          result.points = { B: 1 };
        } else if (kind === "boundary") {
          // a corner backs away from the raider and steps over the side line with no contact: he is out
          await mv(raider, s * 2.4, -1.4, 2.2); await mv(raider, s * 3.2, -2.6, 2.2);
          const c = onCourt(D).sort((a, b) => a.g.position.z - b.g.position.z)[0];
          lockAs(c, "defend", at()); await mv(c, c.g.position.x + 0.3, -5.45, 1.6);
          showMove("STEPPED OUT", c); slowmo(1000); whistle(); gesture(staff.find((p) => p.role === "line" && p.corner === 1) || u1, "signal", 1.6, 0);
          await wt(700); point("A"); c.flash = 1;
          banner("OUT OF BOUNDS · DEFENDER OUT · +1 TEAM A", "clay");
          raid.rmode = "sprint"; await mv(raider, -s * 0.9, rpos().z * 0.5, 4);
          raid.rmode = "stand"; c.mode = "walk"; await mv(c, seatSpot(D, 0).x, seatSpot(D, 0).z, 2.4); c.mode = "sit";
          result.points = { A: 1 }; result.out = { B: [c.n] };
        } else if (kind === "unsporting" || kind === "violent") {
          // a raid ends in a tackle; then a player loses his temper
          await mv(raider, s * 2.6, 0.6, 2.4); await mv(raider, s * (BAULK + 0.25), 0.8, 2.6);
          const v = onCourt(D).sort((a, b) => gap(a, raider) - gap(b, raider))[0];
          await touchOne(v);
          raid.rmode = "sprint"; moveTo(raider, s * 0.8, rpos().z, 3.2);
          const g0 = free([v]).sort((a, b) => gap(a, raider) - gap(b, raider))[0];
          lockAs(g0, "defend", at()); await chase(g0, () => ({ x: rpos().x - s * 0.5, z: rpos().z }), 0.6, 6.5);
          g0.mode = "dthigh"; raider.v.set(0, 0, 0); halt(); raid.rmode = "fallen"; showMove("THIGH HOLD", g0);
          await wt(900); whistle(); banner("TACKLE · +1 TEAM B", "indigo"); point("B");
          showGroups.chant = false; g0.mode = "stand"; await wt(700); raid.rmode = "stand"; await wt(500);
          if (kind === "unsporting") {
            // the raider storms over to the referee to dispute the call
            raid.rmode = "walk"; await mv(raider, rpos().x * 0.5, -5.6, 2.6);
            raid.rmode = "argue"; raid.lookAt = { x: referee.g.position.x, z: referee.g.position.z };
            gesture(raider, "shout", 1.4); showMove("ARGUING WITH THE REFEREE", raider); slowmo(900);
            await wt(1300); gesture(raider, "headhands", 1.2); await wt(900);
            whistle(); await wt(500);
            raid.lookAt = null;
            await showCard(raider, card || "green", card === "yellow" ? "YELLOW · OFF FOR 2 MINUTES" : card === "red" ? "RED · OUT OF THE MATCH" : "GREEN · OFFICIAL WARNING");
            banner("UNSPORTING CONDUCT · TECHNICAL POINT TO TEAM B", "indigo");
            result.points = { B: 2 };
          } else {
            // after the whistle the raider shoves the tackler: violent conduct
            raid.rmode = "argue"; raid.lookAt = at();
            raid.lookAt = { x: g0.g.position.x, z: g0.g.position.z };
            await wt(300); raid.rmode = "dash"; showMove("SHOVE AFTER THE WHISTLE", raider); slowmo(1100);
            moveTo(raider, g0.g.position.x - 0.5, g0.g.position.z, 4);
            await wt(280); g0.v.set(2.6, 0, 0); g0.slideT = 0.5; g0.mode = "shoved"; g0.hit = 1;
            await wt(600); g0.mode = "fallen"; raid.rmode = "argue"; whistle(); gesture(u2, "whistle", 0.9);
            await wt(600); raid.lookAt = null;
            await showCard(raider, card || "red", "RED · OUT OF THE MATCH");
            banner("VIOLENT CONDUCT · RED CARD", "dark");
            g0.mode = "stand";
            result.points = { B: 2 };
          }
          if (card === "yellow" || card === "red" || (kind === "violent" && !card)) result.off = raider;
        } else {
          // hold · dangerous · cant · scissor: an illegal tackle on a raider who has just touched someone
          await mv(raider, s * 2.6, -0.4, 2.4); await mv(raider, s * (BAULK + 0.25), -0.6, 2.6);
          const v = onCourt(D).sort((a, b) => gap(a, raider) - gap(b, raider))[0];
          if (kind === "cant") {
            // a defender steps in front and clamps a hand over the raider's mouth to stop the chant
            const g0 = free().sort((a, b) => gap(a, raider) - gap(b, raider))[0];
            lockAs(g0, "stand", at()); await chase(g0, () => ({ x: rpos().x + s * 0.55, z: rpos().z }), 0.62, 4.5);
            halt(); raid.rmode = "stand"; raid.lookAt = { x: g0.g.position.x, z: g0.g.position.z };
            showMove("HAND OVER THE MOUTH", g0); slowmo(1100);
            await hold(g0, 1400, (p) => { p.reach = 1; p.look = at(); showGroups.chant = false; });
            whistle(); g0.mode = "stand"; await wt(600); point("A");
            banner("CANT STIFLED · RAIDER NOT OUT · +1 TEAM A", "clay");
            raid.lookAt = null; raid.rmode = "sprint"; await mv(raider, -s * 0.9, rpos().z, 4);
            result.points = { A: 1 }; result.offender = g0;
          } else {
            await touchOne(v);
            raid.rmode = "sprint"; moveTo(raider, s * 0.8, rpos().z, 3.2);
            const g0 = free([v]).sort((a, b) => gap(a, raider) - gap(b, raider))[0];
            if (kind === "hold") {
              // grabs the jersey from behind and drags him back
              lockAs(g0, "sprint"); await chase(g0, () => ({ x: rpos().x + s * 0.5, z: rpos().z }), 0.65, 6.6);
              g0.mode = "defend"; showMove("HOLDING THE JERSEY", g0); slowmo(1100);
              raider.v.set(s * 1.1, 0, 0); raider.slideT = 0.35; raid.rmode = "shoved";
              await hold(g0, 1200, (p) => { p.reach = 1; p.look = at(); moveTo(raider, rpos().x + s * 0.05, rpos().z, 0.6); });
              whistle(); raid.rmode = "stand"; g0.mode = "stand"; await wt(500); point("A");
              banner("HOLDING THE JERSEY · RAIDER NOT OUT · +1 TEAM A", "clay");
            } else if (kind === "dangerous") {
              // lifts him by the waist and drops him head first
              lockAs(g0, "defend", at()); await chase(g0, () => ({ x: rpos().x - s * 0.45, z: rpos().z }), 0.55, 6.5);
              g0.mode = "waist"; raider.v.set(0, 0, 0); halt(); raid.rmode = "lifted"; raider.liftT = 0.6;
              await wt(650); showMove("DANGEROUS TACKLE", g0); slowmo(1200);
              raider.liftT = 0; raid.rmode = "fallenFwd"; raider.hit = 1; await wt(700);
              whistle(); g0.mode = "stand"; await wt(500); point("A");
              banner("DANGEROUS TACKLE · RAIDER NOT OUT · +1 TEAM A", "clay");
            } else {
              // scissors: dives sideways and clamps both legs round the raider's legs
              lockAs(g0, "defend", at()); await chase(g0, () => ({ x: rpos().x + s * 0.15, z: rpos().z + 0.6 }), 0.75, 6.5);
              g0.mode = "scissor"; moveTo(g0, rpos().x + s * 0.1, rpos().z + 0.45, 5); showMove("ILLEGAL SCISSORS", g0); slowmo(1100);
              raider.v.set(0, 0, 0); halt(); raid.rmode = "fallenFwd"; await wt(1000);
              whistle(); await wt(500); point("A");
              banner("ILLEGAL SCISSORS · RAIDER NOT OUT · +1 TEAM A", "clay");
            }
            await wt(500); raid.rmode = "walk"; await mv(raider, -s * 0.9, rpos().z * 0.5, 2.6);
            result.points = { A: 1 }; result.offender = g0;
          }
          if (card && card !== "none") {
            const off = result.offender; raid.rmode = "stand";
            await showCard(off, card, card === "yellow" ? "YELLOW · OFF FOR 2 MINUTES" : card === "red" ? "RED · OUT OF THE MATCH" : "GREEN · OFFICIAL WARNING");
            if (card !== "green") result.off = off;
          }
        }
        raid.rmode = "stand"; showGroups.chant = false;
        // what the card means for the player: yellow sits out 2 minutes, red leaves the match
        const off = result.off;
        if (off) {
          const T = off.team, sp = card === "yellow" || (kind === "unsporting" && card === "yellow") ? seatSpot(T, 0) : { x: (T === "A" ? -1 : 1) * 11.6, z: -8.2 };
          off.locked = true; off.mode = "walk"; await mv(off, sp.x, sp.z, 2.4);
          if (card === "yellow") {
            off.mode = "sit"; off.sitYaw = T === "A" ? Math.PI / 2 : -Math.PI / 2;
            const t0 = performance.now(), span = 5200;
            while (performance.now() - t0 < span) {
              const left = Math.max(0, 120 - Math.round((performance.now() - t0) / span * 120));
              cardHud("yellow", `#${off.n} SUSPENDED · ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`, 0); await wt(100);
            }
            cardHud("yellow", `#${off.n} BACK ON THE MAT`, 1800);
            off.mode = "walk"; const h = homeSpot(T, off.n); await mv(off, h.x, h.z, 2.6);
          } else { off.mode = "stand"; off.look = { x: 0, z: 0 }; cardHud("red", `#${off.n} OFF · TEAM ${T} PLAYS WITH 6`, 3200); await wt(1400); }
        } else if (card) cardHud(card, note || (card === "green" ? "GREEN · WARNING ONLY, PLAY ON" : card === "none" ? "NO CARD · PLAY ON" : ""), 3600);
        lastResult = result;
        return result;
      } catch (e) { if (e !== ABORT) throw e; return null; }
      finally {
        stopRecording(); cardMesh.visible = false; referee.goto = null;
        showGroups.chant = false; raid = null; raiding = false;
        players.A.concat(players.B).forEach((d) => { d.locked = false; d.liftT = 0; d.sitYaw = null; });
      }
    }
    let lastM = null;
    function raiderTo(m) {
      const r = P("A", 1);
      r.locked = true; r.target.set(m, 0.1, 0); r.speed = 30;
      if (!raid) raid = { raider: r, D: "B", s: 1, phase: "probe", rmode: "raid", chasers: null, lookAt: null, chain: null, contacts: new Set() };
      if (lastM !== null && m < lastM - 0.001 && raid.phase !== "out") { raid.phase = "out"; raid.rmode = "sprint"; raid.chasers = nearest(onCourt("B"), r.g.position, 2); }
      lastM = m; chantLabel.follow = r;
    }
    function chant(on) {
      showGroups.chant = on; chantLabel.follow = chantLabel.follow || P("A", 1);
      if (!on) { raid = null; lastM = null; const r = P("A", 1); r.locked = false; r.speed = 3.2; r.v.set(0, 0, 0); }
    }

    // ---------- replay: every raid is recorded frame by frame and can be played back from any angle ----------
    let recording = null, lastRec = null, replaying = null, lastResult = null;
    const REC_KEYS = Object.keys(BASE).concat(["swing"]), MODE_LIST = Object.keys(POSES), PER = 14 + REC_KEYS.length;
    const ALLP = () => players.A.concat(players.B);
    function capture() {
      const all = ALLP(), a = new Float32Array(all.length * PER); let i = 0;
      all.forEach((p) => { const g = p.g.position; a[i++] = g.x; a[i++] = g.y; a[i++] = g.z; a[i++] = p.yaw; a[i++] = p.phase; a[i++] = p.accLean; a[i++] = p.landT; a[i++] = p.reach; a[i++] = p.hit;
        a[i++] = p.linkL; a[i++] = p.linkR; a[i++] = p.flash; a[i++] = p.airY; a[i++] = MODE_LIST.indexOf(p.mode); REC_KEYS.forEach((key) => { a[i++] = p.pose[key]; }); });
      return a;
    }
    function restore(a) {
      let i = 0;
      ALLP().forEach((p) => { p.g.position.set(a[i], a[i + 1], a[i + 2]); p.yaw = a[i + 3]; p.g.rotation.y = p.yaw; p.phase = a[i + 4]; p.accLean = a[i + 5]; p.landT = a[i + 6];
        p.reach = a[i + 7]; p.hit = a[i + 8]; p.linkL = a[i + 9]; p.linkR = a[i + 10]; p.flash = a[i + 11]; p.airY = a[i + 12]; p.mode = MODE_LIST[a[i + 13]] || p.mode; i += 14;
        REC_KEYS.forEach((key) => { p.pose[key] = a[i++]; }); });
    }
    function startRecording(subject) { recording = { frames: [], tags: [], subject }; }
    function recordFrame(now) { if (recording.frames.length < 3000) recording.frames.push({ rt: now, d: capture(), chant: showGroups.chant }); }
    function stopRecording() { if (recording && recording.frames.length > 10) lastRec = recording; recording = null; }
    // replay(): the whole raid at full speed · replay({ slow: true }): the key moment again at half speed
    function replay(opt = {}) {
      if (!lastRec || raiding || replaying) return Promise.resolve(false);
      tags.forEach((t) => t.el.remove()); tags.length = 0;
      const fr = lastRec.frames, base = fr[0].rt, key = opt.slow && lastRec.key ? lastRec.key : null;
      const from = key ? Math.max(base, key - 1500) : base, to = key ? key + 1900 : Infinity;
      let fi = 0; while (fi < fr.length - 1 && fr[fi + 1].rt <= from) fi++;
      let ti = 0; while (ti < lastRec.tags.length && lastRec.tags[ti].rt < from - 400) ti++;
      return new Promise((res) => { replaying = { rec: lastRec, t0: performance.now(), live: capture(), done: res, subject: lastRec.subject, fi, ti, from, to, speed: key ? 0.5 : 1 }; });
    }
    function playReplay(now, time) {
      const R = replaying, fr = R.rec.frames, at = R.from + (now - R.t0) * R.speed;
      while (R.fi < fr.length - 1 && fr[R.fi + 1].rt <= at) R.fi++;
      restore(fr[R.fi].d);
      ALLP().forEach((p) => { applyPose(p, time); touchTint(p); });
      showGroups.chant = fr[R.fi].chant; chantLabel.follow = R.subject;
      while (R.ti < R.rec.tags.length && R.rec.tags[R.ti].rt <= at) { const tg = R.rec.tags[R.ti++]; showMove(tg.name, P(tg.team, tg.n)); }
      if (R.fi >= fr.length - 1 || at > R.to) endReplay();
    }
    function endReplay() {
      const R = replaying; if (!R) return;
      restore(R.live); showGroups.chant = false; replaying = null;
      ALLP().forEach((p) => { p.flash = 0; touchTint(p); });
      R.done(true);
    }
    function updateBlobs() {
      ALLP().concat(staff).forEach((p) => { const g = p.g.position, h = Math.max(0, g.y - 0.1); p.blob.position.set(g.x, 0.113, g.z); const sc = 1 - Math.min(0.55, h * 0.7); p.blob.scale.set(sc, sc, sc); p.blob.material.opacity = 0.9 - Math.min(0.6, h); });
    }

    // ---------- broadcast graphics: raid clock, score bug, result banners ----------
    const hud = document.createElement("div");
    Object.assign(hud.style, { position: "absolute", inset: "0", pointerEvents: "none", overflow: "hidden", zIndex: 4 });
    container.appendChild(hud);
    const pill = "display:flex;align-items:center;gap:8px;background:rgba(18,13,10,.88);color:#fff;border-radius:7px;padding:5px 11px;box-shadow:0 6px 20px rgba(0,0,0,.25);transition:opacity .35s, transform .35s;";
    hud.innerHTML = `<div data-row style="position:absolute;top:calc(env(safe-area-inset-top,0px) + 66px);display:flex;gap:8px;transform:translateX(-50%);">
        <div data-score style="${pill}opacity:0;font:700 12px/1 'Barlow Semi Condensed',sans-serif;letter-spacing:.08em;">
          <span data-na style="color:#9fb0ff">A</span><b data-sa style="font:900 22px/1 'Barlow Condensed',sans-serif;font-variant-numeric:tabular-nums">0</b><span style="opacity:.5">–</span><b data-sb style="font:900 22px/1 'Barlow Condensed',sans-serif;font-variant-numeric:tabular-nums">0</b><span data-nb style="color:#f3b552">B</span></div>
        <div data-clock style="${pill}opacity:0;border-left:3px solid #e0733f;font:700 11px/1 'Barlow Semi Condensed',sans-serif;letter-spacing:.1em;">
          <span data-lab style="white-space:nowrap">RAID</span><b data-time style="font:900 22px/1 'Barlow Condensed',sans-serif;font-variant-numeric:tabular-nums;min-width:2.6em;text-align:center">0:30</b><span data-who style="opacity:.75;white-space:nowrap"></span></div>
      </div>
      <div data-card style="position:absolute;right:16px;bottom:52px;display:flex;align-items:center;gap:10px;opacity:0;transition:opacity .3s, transform .3s;transform:translateY(8px)">
        <i data-cardc style="width:36px;height:50px;border-radius:5px;display:block;transform:rotate(-8deg);box-shadow:0 8px 20px rgba(0,0,0,.35),inset 0 0 0 2px rgba(255,255,255,.35)"></i>
        <span data-cardt style="font:800 15px/1.15 'Barlow Condensed',sans-serif;letter-spacing:.06em;color:#fff;background:rgba(18,13,10,.88);padding:7px 11px;border-radius:7px;max-width:220px"></span></div>
      <div data-banner style="position:absolute;bottom:52px;transform:translateX(-50%);opacity:0;white-space:nowrap;color:#fff;font:900 clamp(20px,3vw,30px)/1 'Barlow Condensed',sans-serif;letter-spacing:.06em;padding:9px 22px;clip-path:polygon(10px 0,100% 0,calc(100% - 10px) 100%,0 100%);box-shadow:0 10px 30px rgba(0,0,0,.3)"></div>`;
    const Hq = (k) => hud.querySelector(`[data-${k}]`);
    const hudRow = Hq("row"), clockEl = Hq("clock"), scoreEl = Hq("score"), bannerEl = Hq("banner");
    let hudX = 0, scoreOn = false;
    // ---------- inspect: the zone's explanation sits on the court, never over the highlighted shape ----------
    const zc = document.createElement("div"), zcSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    Object.assign(zcSvg.style, { position: "absolute", inset: "0", width: "100%", height: "100%", pointerEvents: "none", overflow: "visible", opacity: "0", transition: "opacity .3s" });
    zcSvg.innerHTML = `<line stroke="#ffe100" stroke-width="1.5" stroke-dasharray="3 4" stroke-linecap="round" opacity=".9"/><circle r="4.5" fill="#ffe100" stroke="rgba(18,13,10,.85)" stroke-width="2"/>`;
    const zcLine = zcSvg.querySelector("line"), zcDot = zcSvg.querySelector("circle");
    zc.className = "kb-zonecard";
    Object.assign(zc.style, { position: "absolute", left: "0", top: "0", opacity: "0", pointerEvents: "none", boxSizing: "border-box",
      background: "rgba(18,13,10,.86)", color: "#fff", borderRadius: "10px", borderLeft: "3px solid #ffe100", boxShadow: "0 12px 34px rgba(0,0,0,.32)",
      backdropFilter: "blur(6px)", WebkitBackdropFilter: "blur(6px)", display: "grid", gap: "5px", transition: "opacity .3s, transform .45s cubic-bezier(.2,.8,.2,1)" });
    hud.appendChild(zcSvg); hud.appendChild(zc);
    let zcDt = 0.016, zcHtml = null, zcW = 0, zcH = 0, zcSlot = -1, zcShown = false;
    const zcPan = { x: 0, y: 0, tx: 0, ty: 0, zoom: 1, tz: 1 };
    let stageW = 1, stageH = 1;
    function zcStyle() {
      const small = stageW < 560;
      Object.assign(zc.style, { width: small ? (stageW - 20) + "px" : "", maxWidth: (small ? stageW - 20 : 300) + "px", padding: small ? "9px 11px" : "13px 16px" });
      zc.querySelectorAll(".zc-n").forEach((e) => { e.style.font = `900 ${small ? 17 : 22}px/1 'Barlow Condensed',sans-serif`; e.style.letterSpacing = ".05em"; e.style.textTransform = "uppercase"; });
      zc.querySelectorAll(".zc-s").forEach((e) => { e.style.font = `600 ${small ? 9.5 : 11}px/1.35 'Barlow Semi Condensed',sans-serif`; e.style.color = "#ffe56a"; e.style.letterSpacing = ".02em";
        e.querySelectorAll("b").forEach((t) => Object.assign(t.style, { display: "inline-block", minWidth: "4.6em", color: "rgba(255,255,255,.62)", fontWeight: "700", textTransform: "uppercase", letterSpacing: ".08em" })); });
      zc.querySelectorAll(".zc-t").forEach((e) => { e.style.font = `400 ${small ? 11.5 : 13.5}px/1.5 Barlow,system-ui,sans-serif`; e.style.color = "rgba(255,255,255,.88)"; });
      zcW = zc.offsetWidth; zcH = zc.offsetHeight;
    }
    function setZoneCard(html) {
      html = html || null; if (html === zcHtml) return;
      zcHtml = html; zcSlot = -1;
      if (!zcHtml) { zcShown = false; zc.style.opacity = "0"; zcSvg.style.opacity = "0"; return; }
      zc.innerHTML = zcHtml; zcStyle();
    }
    // 2D helpers: convex hull + separating-axis test against the card's rectangle
    function hull(pts) {
      pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
      const lo = [], up = [];
      for (const p of pts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
      for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
      return lo.slice(0, -1).concat(up.slice(0, -1));
    }
    function hits(poly, r) {
      const rp = [[r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.h], [r.x, r.y + r.h]];
      const axes = [[1, 0], [0, 1]];
      for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; axes.push([a[1] - b[1], b[0] - a[0]]); }
      for (const [ax, ay] of axes) {
        let p0 = Infinity, p1 = -Infinity, q0 = Infinity, q1 = -Infinity;
        for (const p of poly) { const d = p[0] * ax + p[1] * ay; p0 = Math.min(p0, d); p1 = Math.max(p1, d); }
        for (const p of rp) { const d = p[0] * ax + p[1] * ay; q0 = Math.min(q0, d); q1 = Math.max(q1, d); }
        if (p1 < q0 || q1 < p0) return false;
      }
      return true;
    }
    const zcV = new THREE.Vector3(), zcBox = new THREE.Box3();
    function zonePolys() {
      const polys = [];
      hlGroup.children.forEach((m) => {
        if (!m.isMesh) return;
        if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
        zcBox.copy(m.geometry.boundingBox); const pts = [];
        for (let i = 0; i < 8; i++) {
          zcV.set(i & 1 ? zcBox.max.x : zcBox.min.x, i & 2 ? zcBox.max.y : zcBox.min.y, i & 4 ? zcBox.max.z : zcBox.min.z).add(m.position).project(camera);
          if (zcV.z > 1) continue;
          pts.push([(zcV.x + 1) / 2 * stageW, (1 - zcV.y) / 2 * stageH]);
        }
        if (pts.length >= 3) polys.push(hull(pts));
      });
      return polys;
    }
    function zcSlots() {
      const m = stageW < 560 ? 10 : 16, top = m, bot = stageH - zcH - (stageW < 560 ? 42 : m), lft = m, rgt = stageW - zcW - m;
      const cx = (stageW - zcW) / 2, cy = (stageH - zcH) / 2;
      if (stageW < 560) return [[lft, top], [lft, bot]];   // phones: a full-width strip above or below the court
      return [[rgt, top], [lft, top], [rgt, bot], [lft, bot], [cx, top], [cx, bot], [lft, cy], [rgt, cy]];
    }
    function updateZoneCard() {
      const on = zcHtml && !flight;
      if (!on) {
        if (zcShown) { zc.style.opacity = "0"; zcSvg.style.opacity = "0"; zcShown = false; }
        if (!zcHtml) { zcPan.tx = 0; zcPan.ty = 0; zcPan.tz = 1; }
        return;
      }
      const polys = zonePolys(), PAD = 12, slots = zcSlots();
      const clear = (s) => { const r = { x: s[0] - PAD, y: s[1] - PAD, w: zcW + 2 * PAD, h: zcH + 2 * PAD }; return !polys.some((p) => hits(p, r)); };
      if (zcSlot < 0 || !clear(slots[zcSlot])) {
        const free = slots.findIndex(clear);
        if (free >= 0) zcSlot = free;
        else {
          // nowhere is clear yet: keep the card in the first corner and slide the court away from it
          if (zcSlot < 0) zcSlot = 0;
          const s = slots[zcSlot], dy = Math.sign(stageH / 2 - (s[1] + zcH / 2)) || 1, dx = stageW >= 560 && zcPan.ty * dy >= stageH * 0.22 ? Math.sign(stageW / 2 - (s[0] + zcW / 2)) * 0.6 : 0, d = Math.hypot(dx, dy);   // slide straight down/up first, sideways only if that is not enough
          if (Math.abs(zcPan.tz - zcPan.zoom) > 0.01 || Math.abs(zcPan.tx - zcPan.x) > 3 || Math.abs(zcPan.ty - zcPan.y) > 3) { zc.style.opacity = "0"; zcSvg.style.opacity = "0"; zcShown = false; return; }   // let the camera catch up before stepping again
          const lim = { x: stageW * 0.2, y: stageH * (stageW < 560 ? 0.5 : 0.3) }, st = Math.min(stageW, stageH) * 0.05;
          zcPan.tx = Math.max(-lim.x, Math.min(lim.x, zcPan.tx + dx / d * st)); zcPan.ty = Math.max(-lim.y, Math.min(lim.y, zcPan.ty + dy / d * st));
          if (Math.abs(zcPan.ty) >= stageH * 0.15) zcPan.tz = Math.min(1.6, zcPan.tz * 1.025);   // and pull back a little so the court shrinks away from the corner
          zc.style.opacity = "0"; zcSvg.style.opacity = "0"; zcShown = false;   // hidden until it no longer covers the shape
          return;
        }
      }
      const s = slots[zcSlot];
      zc.style.transform = `translate(${Math.round(s[0])}px, ${Math.round(s[1])}px)`;
      if (!zcShown) { zc.style.opacity = "1"; zcSvg.style.opacity = "1"; zcShown = true; }
      // leader: from the card's nearest edge to the nearest point of the highlighted shape
      const cx = s[0] + zcW / 2, cy = s[1] + zcH / 2; let best = null, bd = Infinity;
      polys.forEach((p) => p.forEach((a, i) => {
        const b = p[(i + 1) % p.length], ex = b[0] - a[0], ey = b[1] - a[1], L = ex * ex + ey * ey || 1;
        const t = Math.max(0, Math.min(1, ((cx - a[0]) * ex + (cy - a[1]) * ey) / L)), qx = a[0] + t * ex, qy = a[1] + t * ey, dd = Math.hypot(qx - cx, qy - cy);
        if (dd < bd && qx > -20 && qy > -20 && qx < stageW + 20 && qy < stageH + 20) { bd = dd; best = [qx, qy]; }
      }));
      if (best) {
        const ex = Math.max(s[0], Math.min(s[0] + zcW, best[0])), ey = Math.max(s[1], Math.min(s[1] + zcH, best[1]));
        zcLine.setAttribute("x1", ex); zcLine.setAttribute("y1", ey); zcLine.setAttribute("x2", best[0]); zcLine.setAttribute("y2", best[1]);
        zcDot.setAttribute("cx", best[0]); zcDot.setAttribute("cy", best[1]); zcSvg.style.display = "";
      } else zcSvg.style.display = "none";
    }
    const TONES = { clay: "#c8551f", indigo: "#2f3e7a", gold: "#a8790c", dark: "#2a201a" };
    function banner(text, tone = "clay") {
      if (replaying) return;
      bannerEl.textContent = text; bannerEl.style.background = TONES[tone] || TONES.clay;
      if (/ALL OUT/.test(text)) emit("allout");
      if (bannerEl.getAnimations) bannerEl.getAnimations().forEach((a) => a.cancel());
      if (bannerEl.animate) bannerEl.animate([
        { opacity: 0, transform: "translateX(-50%) translateY(14px) scale(.96)" },
        { opacity: 1, transform: "translateX(-50%) translateY(0) scale(1)", offset: 0.1 },
        { opacity: 1, transform: "translateX(-50%) translateY(0) scale(1)", offset: 0.82 },
        { opacity: 0, transform: "translateX(-50%) translateY(-8px) scale(1)" }
      ], { duration: 2600, easing: "cubic-bezier(.2,.8,.2,1)", fill: "both" });
    }
    const CARD_COL = { green: "#2e9e4f", yellow: "#f2c014", red: "#d2302c", none: "#4a4f57" };   // none: a grey "no card" tile
    let cardTimer = 0;
    function cardHud(c, text, ms = 3600) {
      const w = Hq("card"); clearTimeout(cardTimer);
      if (!c) { w.style.opacity = 0; w.style.transform = "translateY(8px)"; return; }
      Hq("cardc").style.background = CARD_COL[c]; Hq("cardt").textContent = text; w.style.opacity = 1; w.style.transform = "none";
      if (ms) cardTimer = setTimeout(() => cardHud(null), ms);
    }
    const teamName = { A: "TEAM A", B: "TEAM B" };
    function setScore(a, b) { scoreOn = a != null; if (scoreOn) { Hq("sa").textContent = a; Hq("sb").textContent = b; } }
    function setNames(na, nb, ca, cb) { Hq("na").textContent = na; Hq("nb").textContent = nb; teamName.A = na; teamName.B = nb; if (ca) Hq("na").style.color = ca; if (cb) Hq("nb").style.color = cb; }
    function updateHud() {
      hudRow.style.left = hudX + "px"; bannerEl.style.left = hudX + "px";
      const live = raid && raid.raider && raid.start != null;
      if (replaying) { Hq("lab").textContent = replaying.speed < 1 ? "SLOW-MO REPLAY" : "REPLAY"; Hq("time").textContent = "▶"; Hq("who").textContent = replaying.speed < 1 ? "½×" : ""; }
      else if (live) {
        const left = Math.max(0, 30 - (simNow - raid.start) / 1000);
        Hq("lab").textContent = "RAID"; Hq("time").textContent = "0:" + String(Math.ceil(left)).padStart(2, "0");
        Hq("who").textContent = `${teamName[raid.team]} · #${raid.raider.n}`;
      }
      clockEl.style.opacity = live || replaying ? 1 : 0;
      scoreEl.style.opacity = scoreOn ? 1 : 0; scoreEl.style.display = scoreOn ? "flex" : "none";
    }

    // theme updates
    function retheme() {
      col = C();
      groundMat.color.copy(lin(col.ground));
      goldM.color.copy(lin(col.gold)); inkM.color.copy(lin(col.ink));
      const rekit = (p, hex) => { p.kitCol.copy(lin(hex)); p.touchCol.copy(touchColorFor(p.kitCol)); p.ring.material.color.copy(p.touchCol); p.m.color.copy(p.kitCol); p.tinted = true; touchTint(p); };
      players.A.forEach((p) => rekit(p, col.indigo)); players.B.forEach((p) => rekit(p, col.saffron));
      applyKits();
    }
    const kits = {};
    function shade(hex, f) { const c = new THREE.Color(hex); c.multiplyScalar(f); return "#" + c.getHexString(); }
    function applyKits() {
      ["A", "B"].forEach((t) => {
        if (!kits[t]) return;
        players[t].forEach((p) => { p.kitCol.copy(lin(kits[t])); p.m.color.copy(p.kitCol); p.touchCol.copy(touchColorFor(p.kitCol)); p.ring.material.color.copy(p.touchCol); p.tinted = true; touchTint(p); });
        staff.forEach((p) => { if (p.team !== t) return; if (p.role === "sub") p.m.color.copy(lin(kits[t])); if (p.role === "coach" || p.role === "assistant") p.m.color.copy(lin(shade(kits[t], 0.62))); });
      });
    }
    function setKit(team, hex) { kits[team] = hex; applyKits(); }
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener && mq.addEventListener("change", () => setTimeout(retheme, 30));
    new MutationObserver(() => setTimeout(retheme, 30)).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    // resize
    function resize() {
      const w = container.clientWidth, hgt = container.clientHeight;
      renderer.setSize(w, hgt, false); renderer.domElement.style.width = w + "px"; renderer.domElement.style.height = hgt + "px";
      stageW = w; stageH = hgt; if (zcHtml) { zcStyle(); zcSlot = -1; }
      camera.aspect = w / Math.max(1, hgt);
      camera.fov = camera.aspect < 0.8 ? 58 : camera.aspect < 1.2 ? 46 : 38;
      const sh = opts.shift ? opts.shift(w, hgt) : null;
      if (sh) camera.setViewOffset(w, hgt, -w * sh[0], hgt * sh[1], w, hgt); else camera.clearViewOffset();
      hudX = w * (0.5 + (sh ? sh[0] : 0));
      camera.updateProjectionMatrix();
    }
    new ResizeObserver(resize).observe(container); resize();

    // loop
    let last = performance.now(), visible = true, introT = opts.intro ? 0 : 99;
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(container);
    const tmp = new THREE.Vector3();
    function frame(now) {
      if (hlGroup.children.length) { const w = Math.sin(now * 0.005); hlMat.opacity = 0.36 + 0.12 * w; hlLine.opacity = 0.6 + 0.12 * w; hlEdge.opacity = 0.7 + 0.15 * w; }   // gentle pulse, never opaque
      requestAnimationFrame(frame);
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = Math.max(last, now);   // never step backwards: the first frame timestamp can predate start-up
      if (!visible) return;
      const k = 1 - Math.pow(0.02, dt);
      if (introT < 6 && opts.intro) {
        introT += dt;   // intro: court lines draw themselves, then the players jog on
        lineMeshes.forEach((b, i) => { const u = Math.max(0, Math.min(1, (introT - 0.15 - i * 0.07) / 0.6)); b.scale[b.userData.ax] = Math.max(0.001, 1 - Math.pow(1 - u, 3)); });
        if (introHold && introT > 1.2) introHold = false;
      }
      if (flight) {
        const u = Math.min(1, (now - flight.t0) / flight.dur), e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2, arc = Math.sin(Math.PI * u);
        const F = flight.from, T = flight.to;
        cam.r = F.r + (T.r - F.r) * e + arc * flight.lift; cam.theta = F.theta + (T.theta - F.theta) * e; cam.phi = F.phi + (T.phi - F.phi) * e - arc * 0.1;
        camBase.lerpVectors(F.target, T.target, e);
        if (u >= 1) flight = null;
      } else {
        cam.r += (goal.r - cam.r) * k; cam.theta += (goal.theta - cam.theta) * k; cam.phi += (goal.phi - cam.phi) * k; camBase.lerp(goal.target, k);
      }
      // follow the raider so every move stays in frame
      const subj = raid && raid.raider ? raid.raider : replaying ? replaying.subject : null;
      if (subj && TRACK_VIEWS.has(viewName)) { const rp = subj.g.position; trackGoal.set((rp.x - goal.target.x) * 0.6, 0, (rp.z - goal.target.z) * 0.6); }
      else trackGoal.set(0, 0, 0);
      track.lerp(trackGoal, Math.min(1, dt * 2.2));
      cam.target.copy(camBase).add(track);
      if (autoRotate && !drag) spin += dt * 0.08;
      const th = cam.theta + user.theta + spin, ph = Math.max(0.04, Math.min(1.45, cam.phi + user.phi)), r = cam.r * user.zoom * zcPan.zoom * (camera.aspect < 0.8 ? 1.05 : camera.aspect < 1.3 ? 0.86 : camera.aspect < 1.6 ? 0.95 : 1);
      camera.position.set(cam.target.x + r * Math.sin(ph) * Math.sin(th), cam.target.y + r * Math.cos(ph), cam.target.z + r * Math.sin(ph) * Math.cos(th));
      // camera angles: broadcast (the chapter's view), raider cam (behind his shoulder), overhead
      tmp2.copy(camera.position); tmp3.copy(cam.target);
      const who = subj || (lastResult && lastResult.raider);
      if (angle === "chase" && followP) {
        const fp = followP.g.position;
        tmp2.set(fp.x - followS * 6.4, 4.6, fp.z * 0.6); tmp3.set(fp.x + followS * 3.4, 0.4, fp.z * 0.7);   // high and back enough to read the whole half
      } else if (angle === "raider" && who) {
        const rp = who.g.position, fx = Math.sin(who.yaw), fz = Math.cos(who.yaw);
        tmp2.set(rp.x - fx * 3.2, 2.2, rp.z - fz * 3.2); tmp3.set(rp.x + fx * 2.5, 0.9, rp.z + fz * 2.5);
      } else if (angle === "overhead") { tmp3.copy(cam.target); tmp2.set(tmp3.x, 22 * (camera.aspect < 1 ? 1.3 : 1), tmp3.z + 4); }
      const ka = !camInit || now - angleT > 1400 && angle === "broadcast" ? 1 : Math.min(1, dt * (now - angleT < 1400 ? 3.2 : 6));
      camPosS.lerp(tmp2, ka); camLookS.lerp(tmp3, ka); camInit = true;
      camera.position.copy(camPosS); camera.lookAt(camLookS);

      const time = now / 1000;
      if (slowUntil && now > slowUntil) { tsTarget = 1; slowUntil = 0; }
      timeScale += (tsTarget - timeScale) * Math.min(1, dt * 10);
      const ds = dt * timeScale;                       // simulation step (slows down in slow motion)
      simNow += ds * 1000;
      for (let i = timers.length - 1; i >= 0; i--) if (timers[i].t <= simNow) { const f = timers[i].r; timers.splice(i, 1); f(); }
      const stepOne = (p) => {
        const t = p.team;
        const pos = p.g.position, ox = pos.x, oz = pos.z;
        const d = tmp.copy(p.target).sub(pos); d.y = 0; const dist = d.length();
        // physics: players accelerate and brake instead of moving at constant speed; airborne they keep momentum
        if (p.speed >= 20) { pos.x = p.target.x; pos.z = p.target.z; if (ds > 0) p.v.set((pos.x - ox) / ds, 0, (pos.z - oz) / ds); }        // directly driven (hold-to-chant game)
        else {
          if (p.slideT > 0) { p.slideT -= ds; const f = Math.max(0, 1 - (p.slideK || 3.0) * ds); p.v.x *= f; p.v.z *= f; if (p.slideT <= 0) p.slideK = 0; }   // shoved: momentum and friction
          else {
            if (!p.pass && !p.airborne && dist < 0.04 && Math.hypot(p.v.x, p.v.z) < 0.25) { p.v.x *= 0.6; p.v.z *= 0.6; }
            const acc = p.airborne ? 1.2 : 10;
            const want = dist > 0.01 ? (p.pass ? p.speed : Math.min(p.speed, Math.sqrt(2 * 7 * dist))) : 0;   // run through waypoints, brake only at the last one
            const dvx = (dist > 0.01 ? (d.x / dist) * want : 0) - p.v.x, dvz = (dist > 0.01 ? (d.z / dist) * want : 0) - p.v.z;
            const dl = Math.hypot(dvx, dvz), lim = acc * ds, f = dl > lim ? lim / dl : 1;
            p.v.x += dvx * f; p.v.z += dvz * f;
          }
          pos.x += p.v.x * ds; pos.z += p.v.z * ds;
        }
        // vertical: gravity-driven jumps and the waist-hold lift
        if (p.airborne) {
          p.vy -= GRAV * ds; p.airY += p.vy * ds;
          if (p.airY <= 0) { p.airY = 0; p.vy = 0; p.airborne = false; p.landT = 1; if (p._land) { const f = p._land; p._land = null; f(); } }
        }
        p.liftY += (p.liftT - p.liftY) * Math.min(1, ds * 6);
        pos.y = 0.1 + Math.max(p.airY, p.liftY);
        p.landT = Math.max(0, p.landT - ds * 3.5);
        const sp = Math.hypot(pos.x - ox, pos.z - oz) / Math.max(ds, 1e-4);
        if (p._arrive && ((p.pass && dist <= 0.45) || dist <= 0.02 || (dist <= 0.07 && sp < 1.2) || p.speed >= 20)) { const f = p._arrive; p._arrive = null; f(); }
        // lean into acceleration and braking
        const fwdX = Math.sin(p.yaw), fwdZ = Math.cos(p.yaw);
        const aF = ds > 0 ? ((p.v.x - p.pvx) * fwdX + (p.v.z - p.pvz) * fwdZ) / ds : 0;
        p.pvx = p.v.x; p.pvz = p.v.z;
        p.accLean += (Math.max(-0.3, Math.min(0.3, aF * 0.03)) - p.accLean) * Math.min(1, ds * 8);
        p.vel += (sp - p.vel) * Math.min(1, ds * 10);
        if (sp > 0.35) p.phase += sp * ds * 5.2;
        let yaw = p.yaw;
        const facesTravel = p.mode === "walk" || p.mode === "sprint" || p.mode === "stand" || p.mode === "dash";
        if (facesTravel) { if (p.vel > 1.1) p.faceTravel = true; else if (p.vel < 0.55) p.faceTravel = false; } else p.faceTravel = false;   // hysteresis: no flicking
        if (p.airY > 0.05) yaw = p.yaw;
        else if (p.faceTravel && Math.hypot(p.v.x, p.v.z) > 0.2) yaw = Math.atan2(p.v.x, p.v.z);
        else if (p.mode === "sit") yaw = p.sitYaw != null ? p.sitYaw : t === "A" ? Math.PI / 2 : -Math.PI / 2;
        else if (p.look) yaw = Math.atan2(p.look.x - pos.x, p.look.z - pos.z);
        let dy = yaw - p.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
        const turn = dy * Math.min(1, ds * 8), maxTurn = 7.5 * ds; p.yaw += Math.max(-maxTurn, Math.min(maxTurn, turn)); p.g.rotation.y = p.yaw;   // human turning speed
        const tg = POSES[p.mode] || POSES.ready, kk = Math.min(1, ds * (FAST_MODES.has(p.mode) ? 10 : 6));
        for (const key in tg) p.pose[key] += (tg[key] - p.pose[key]) * kk;
        p.pose.swing += (Math.max(0, Math.min(1, (p.vel - 0.35) / 2.1)) - p.pose.swing) * Math.min(1, ds * 6);
        p.reach = Math.max(0, p.reach - ds * 2.2); p.hit = Math.max(0, p.hit - ds * 2.2);
        p.linkL += (p.linkTL - p.linkL) * Math.min(1, ds * 6); p.linkR += (p.linkTR - p.linkR) * Math.min(1, ds * 6);
        applyPose(p, time);
        if (p.flash > 0 || p.tinted) { p.flash = Math.max(0, p.flash - ds * 0.9); touchTint(p); }
      };
      updateStaff(time, ds);
      updateCrowd(time, dt);
      if (replaying) { playReplay(now, time); staff.forEach(stepOne); }
      else {
      updateAI(time, ds);
      for (const f of tickHooks) f(dt, ds, time);
      players.A.concat(players.B, staff).forEach(stepOne);
      // no overlapping bodies: keep players a body-width apart, except the ones actually grabbing the raider
      const liveP = players.A.concat(players.B).filter((p) => !outLists[p.team].includes(p.n) && p.airY < 0.2 && p.liftY < 0.15).concat(staff.filter((p) => p.mode !== "sit"));
      for (let i = 0; i < liveP.length; i++) for (let j = i + 1; j < liveP.length; j++) {
        const a = liveP[i], b = liveP[j], pa = a.g.position, pb = b.g.position;
        const dx = pb.x - pa.x, dz = pb.z - pa.z, dd = Math.hypot(dx, dz);
        let minD = 0.5;
        if (raid && raid.contacts) {
          const ra = a === raid.raider, rb = b === raid.raider;
          if ((ra && raid.contacts.has(b)) || (rb && raid.contacts.has(a))) minD = raid.rmode === "dubki" ? 0.18 : 0.3;
          else if (raid.contacts.has(a) && raid.contacts.has(b)) minD = 0.38;
        }
        if (dd < minD && dd > 1e-4) { const push = (minD - dd) / 2 * Math.min(1, ds * 14), nx = dx / dd, nz = dz / dd; pa.x -= nx * push; pa.z -= nz * push; pb.x += nx * push; pb.z += nz * push; }
      }

      }
      if (recording && !replaying) recordFrame(now);
      updateBlobs();
      updateHud();
      const w = container.clientWidth, hgt = container.clientHeight;
      labels.forEach((L) => {
        const on = showGroups[L.group];
        L.el.style.opacity = on ? 1 : 0;
        if (!on) return;
        if (L.follow) L.pos.set(L.follow.g.position.x, 1.9, L.follow.g.position.z);
        tmp.copy(L.pos).project(camera);
        L.el.style.transform = `translate(-50%,-50%) translate(${(tmp.x * 0.5 + 0.5) * w}px, ${(-tmp.y * 0.5 + 0.5) * hgt}px)`;
      });
      // floating chant: one "KABADDI" at a time, popping up at a new spot around the raider's body and fading away
      if (showGroups.chant && chantLabel.follow) {
        if (now - lastWord > 560) {
          lastWord = now;
          const el = document.createElement("div");
          el.textContent = "KABADDI";
          Object.assign(el.style, { position: "absolute", left: 0, top: 0, whiteSpace: "nowrap", pointerEvents: "none", willChange: "transform, opacity",
            font: "800 19px/1 'Barlow Condensed', 'Arial Narrow', sans-serif", letterSpacing: ".1em", color: col.clay,
            textShadow: "0 0 3px rgba(255,255,255,.95), 0 0 8px rgba(255,255,255,.7), 0 1px 0 rgba(255,255,255,.9)" });
          labelLayer.appendChild(el);
          wordSide = -wordSide;
          const ang = (wordSide > 0 ? 0.35 : Math.PI - 0.35) + (Math.random() - 0.5) * 0.9;
          words.push({ el, born: now, ox: Math.cos(ang) * (0.55 + Math.random() * 0.25), oz: Math.sin(ang) * 0.3, oy: 1.3 + Math.random() * 0.55, tilt: (Math.random() - 0.5) * 16 });
        }
      }
      for (let i = words.length - 1; i >= 0; i--) {
        const wd = words[i], age = (now - wd.born) / 720;
        if (age >= 1 || !chantLabel.follow) { wd.el.remove(); words.splice(i, 1); continue; }
        const fp = chantLabel.follow.g.position;
        // offsets are in camera-facing space: sideways (ox) relative to the screen so words flank the body
        tmp.set(fp.x, fp.y + wd.oy + age * 0.3, fp.z).project(camera);
        const sx = Math.max(50, Math.min(w - 110, (tmp.x * 0.5 + 0.5) * w + wd.ox * 70)), sy = Math.max(100, (-tmp.y * 0.5 + 0.5) * hgt);
        const op = age < 0.18 ? age / 0.18 : 1 - Math.pow((age - 0.18) / 0.82, 1.6);
        wd.el.style.opacity = Math.max(0, op).toFixed(3);
        wd.el.style.transform = `translate(-50%,-50%) translate(${sx}px, ${sy}px) rotate(${wd.tilt}deg) scale(${0.8 + age * 0.4})`;
      }
      for (let i = tags.length - 1; i >= 0; i--) {
        const tg = tags[i], age = (now - tg.born) / 1800;
        if (age >= 1) { tg.el.remove(); tags.splice(i, 1); continue; }
        const tp = tg.p.g.position;
        tmp.set(tp.x, tp.y + 2.75, tp.z).project(camera);
        const op = age < 0.1 ? age / 0.1 : age > 0.75 ? (1 - age) / 0.25 : 1;
        tg.el.style.opacity = op.toFixed(3);
        const tx = Math.max(90, Math.min(w - 150, (tmp.x * 0.5 + 0.5) * w)), ty = Math.max(78, (-tmp.y * 0.5 + 0.5) * hgt - age * 14); // stay clear of the header and edges
        tg.el.style.transform = `translate(-50%,-50%) translate(${tx}px, ${ty}px)`;
      }
      { const kp = Math.min(1, dt * 8); zcPan.x += (zcPan.tx - zcPan.x) * kp; zcPan.y += (zcPan.ty - zcPan.y) * kp; zcPan.zoom += (zcPan.tz - zcPan.zoom) * kp;
        if (Math.abs(zcPan.x) > 0.3 || Math.abs(zcPan.y) > 0.3) { camera.setViewOffset(stageW, stageH, -zcPan.x, -zcPan.y, stageW, stageH); camera.updateProjectionMatrix(); zcPan.off = true; }
        else if (zcPan.off) { camera.clearViewOffset(); camera.updateProjectionMatrix(); zcPan.off = false; } }
      renderer.render(scene, camera);
      zcDt = dt; updateZoneCard();
    }
    requestAnimationFrame(frame);
    setView(opts.view || "hero");

    return {
      setView, highlight: (z) => { pinned = z; highlight(z); }, sync, playRaid, raiderTo, chant,
      setAutoRotate: (v) => { autoRotate = v; }, resetUser: () => { user.theta = 0; user.phi = 0; user.zoom = 1; }, inspect, focusZone, zoomBy, setZoneCard: (h) => setZoneCard(h), get inspecting() { return inspecting; },
      setLabels: (on) => { showGroups.court = on; },
      get busy() { return raiding || !!replaying; }, outLists: () => outLists, players,
      onTick: (f) => { tickHooks.push(f); return () => { const i = tickHooks.indexOf(f); if (i >= 0) tickHooks.splice(i, 1); }; },
      setRaid: (o) => { raid = o; }, getRaid: () => raid, simTime: () => simNow, wait, jump, moveTo, slowmo, showMove, emit,
      setSlow,
      setChant: (on, p) => { showGroups.chant = on; if (p) chantLabel.follow = p; },
      setFollow: (p, side) => { followP = p; followS = side || 1; },
      scene, setKit, setNames, camera, replay, hasReplay: () => !!lastRec, playScene, cardHud, setAngle: (m) => { angle = m; angleT = performance.now(); }, banner, setScore, get lastResult() { return lastResult; }
    };
  }

  window.KB3D = { create, zoneAt };
})();
