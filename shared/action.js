/* Action kabaddi: you control the raider, then defend by timing tackles. Runs on top of the 3D court (court3d.js)
   and the match rules (game.js). Everything is physical: a touch needs reach, a tackle needs the defender to reach
   the raider, dives follow a committed path you can dodge, jumps follow gravity.

   Raider limits per raid (real-game feel): hand touch ×3, toe touch ×2, scorpion kick ×1.
   Momentum ("josh") fills with touches, bonus and dodges; specials spend it:
     dubki 30 · lion jump 40 · frog jump 50 · scorpion kick 60
   Counters: ankle hold → lion jump, thigh hold → frog jump, block / chain / waist hold / dash → dubki. A sidestep
   (changing direction during the wind-up) beats any dive. */
(function () {
  const HALF = 6.5, BAULK = 3.75, BONUS = 4.75;
  const BREATH = 9;                    // seconds of chant in one breath
  const RAID_CLOCK = 30;
  const LIMITS = { hand: 3, toe: 2, scorpion: 1 };
  const COST = { dubki: 30, lion: 40, frog: 50, scorpion: 60 };
  const DIFF = {
    easy:   { windup: 0.62, lead: 0.3, hunt: 2.7, dive: 6.0, ring: 1.05, cpuDodge: 0.12, cpuTouches: 1, stretch: 4, cpuStretch: 0.2 },
    medium: { windup: 0.46, lead: 0.55, hunt: 3.1, dive: 6.7, ring: 0.9, cpuDodge: 0.28, cpuTouches: 2, stretch: 5, cpuStretch: 0.35 },
    hard:   { windup: 0.34, lead: 0.8, hunt: 3.5, dive: 7.3, ring: 0.78, cpuDodge: 0.45, cpuTouches: 3, stretch: 6, cpuStretch: 0.5 }
  };
  const ROLE = (n) => (n === 1 || n === 7 ? "ankle" : n === 2 || n === 6 ? "thigh" : n === 4 ? "block" : "waist");
  const COUNTER = { ankle: "lion", thigh: "frog", block: "dubki", chain: "dubki", waist: "dubki", dash: "dubki" };
  const POSE = { ankle: "dive", thigh: "dthigh", block: "block", chain: "block", waist: "waist", dash: "dash" };
  const SPECIAL_NAME = { dubki: "Dubki", lion: "Lion jump", frog: "Frog jump", scorpion: "Scorpion kick", stretch: "Stretch!" };
  const TACKLE_NAME = { ankle: "ANKLE HOLD", thigh: "THIGH HOLD", block: "BLOCK", chain: "CHAIN TACKLE", waist: "WAIST HOLD", dash: "DASH" };

  function create(C, G, ui) {
    const THREE = window.THREE;
    const scene = C.scene || null;
    const P = (t, n) => C.players[t][n - 1];
    const gpos = (p) => p.g.position;
    const dist = (a, b) => Math.hypot(gpos(a).x - gpos(b).x, gpos(a).z - gpos(b).z);
    const rnd = Math.random;

    /* ---------- input ---------- */
    const input = { x: 0, y: 0, chant: false, queue: [], keys: {} };
    function press(btn) { input.queue.push(btn); }
    function setStick(x, y) { input.x = x; input.y = y; }
    function setChant(on) { input.chant = on; }

    /* ---------- rings drawn on the mat (wind-up warnings, tackle timing) ---------- */
    const rings = [];
    function ring(color) {
      if (!scene) return null;
      const m = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 48), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
      m.rotation.x = -Math.PI / 2; m.renderOrder = 3; m.visible = false; scene.add(m); rings.push(m); return m;
    }
    const warnRings = [ring(0xe0392b), ring(0xe0392b)];
    const timingRing = ring(0xffffff), targetRing = ring(0x2ecc71);

    /* ---------- match state ---------- */
    let M = null, R = null, difficulty = "medium", josh = { A: 0, B: 0 }, running = false, camMode = "chase";
    const addJosh = (t, v) => { josh[t] = Math.max(0, Math.min(100, josh[t] + v)); };

    function startMatch(opts) {
      difficulty = opts.difficulty || "medium";
      M = G.newMatch({ difficulty, raidsEach: 5 });
      josh = { A: 0, B: 0 };
      running = true;
      C.sync({ A: [], B: [] });
      ui.board(M, josh);
      setTimeout(nextRaid, 1200);
    }
    function stop() { running = false; endRaidState(); }

    function nextRaid() {
      if (!running) return;
      if (M.over) { running = false; ui.finish(M); return; }
      const team = M.raiding, n = G.nextRaider(M, team);
      beginRaid(team, n);
    }

    /* ---------- a raid ---------- */
    function beginRaid(team, raiderN) {
      const s = team === "A" ? 1 : -1, D = G.other(team), raider = P(team, raiderN);
      R = {
        team, s, D, raider, user: team === "A", breath: 1, chanting: false, crossed: false, baulk: false, bonus: false, contact: false,
        touched: new Set(), counts: { hand: 0, toe: 0, scorpion: 0 }, hunters: new Map(), t: 0, phase: "walkon", lunge: null,
        immune: null, caught: null, ended: false, dod: G.isDoOrDie(M, team), specials: 0, cpu: null, ringState: null, cooldown: 0
      };
      raider.locked = true; raider.mode = "walk";
      const startX = -s * 1.4;
      C.moveTo(raider, startX, 0, 3);
      C.setRaid({ raider, D, s, phase: "probe", rmode: "walk", chasers: null, lookAt: null, chain: null, contacts: new Set(), touched: new Set(), target: null, def: null, start: null, team });
      C.setFollow(raider, s);
      C.setAngle(camMode === "chase" ? "chase" : "broadcast");
      C.setView("wide");
      C.emit("raid", { team });
      ui.raidStart(R, M);
      if (!R.user) R.cpu = cpuPlan();
    }

    function endRaidState() {
      warnRings.forEach((r) => r && (r.visible = false)); if (timingRing) timingRing.visible = false; if (targetRing) targetRing.visible = false;
      C.setChant(false);
    }

    function finishRaid(ev) {
      if (!R || R.ended) return;
      R.ended = true; R.phase = "done";
      const r = R;
      endRaidState();
      const sum = G.applyEvent(M, Object.assign({ R: r.team, raider: r.raider.n }, ev));
      // momentum for the side that won the raid
      if (sum.raiderOut) addJosh(r.D, 15); else if (ev.touched && ev.touched.length) addJosh(r.team, 10);
      C.banner(sum.banner, sum.tone);
      C.emit("result", { team: r.team, tackled: sum.raiderOut, points: sum.pts[r.team], superTackle: /SUPER TACKLE/.test(sum.banner) });
      ui.raidEnd(sum, M, josh);
      setTimeout(() => {
        C.hunt && C.hunt(null);
        C.players.A.concat(C.players.B).forEach((p) => { p.locked = false; p.liftT = 0; p.slideT = 0; });
        C.setRaid(null);
        C.sync({ A: M.A.out, B: M.B.out });
        R = null;
        waitSeated(() => setTimeout(nextRaid, 700));
      }, 1500);
    }
    function waitSeated(cb) {
      const t0 = C.simTime();                                          // game time, so a slow device still waits long enough
      const check = () => {
        const walking = ["A", "B"].some((t) => G.ALL.some((n) => (M[t].out.includes(n) ? Math.abs(gpos(P(t, n)).x) < 8.6 : Math.abs(gpos(P(t, n)).x) > 7.2)));   // out players seated, revived ones back on court
        if (!walking || C.simTime() - t0 > 15000) cb(); else setTimeout(check, 200);
      };
      check();
    }

    /* ---------- touches ---------- */
    function defendersOnCourt() { return G.onCourt(M, R.D).map((n) => P(R.D, n)); }
    function nearestDefender(pred = () => true) {
      let best = null, bd = 1e9;
      for (const d of defendersOnCourt()) { if (!pred(d)) continue; const dd = dist(d, R.raider); if (dd < bd) { bd = dd; best = d; } }
      return best ? { d: best, dist: bd } : null;
    }
    function tryTouch(kind) {
      if (!R.crossed || R.caught || R.lunge) return;
      if (R.counts[kind] >= LIMITS[kind]) { ui.flash(`No ${kind === "hand" ? "hand touches" : "toe touches"} left this raid`); return; }
      const reach = kind === "hand" ? 1.5 : 1.8, end = kind === "hand" ? 0.78 : 1.08;
      const t = nearestDefender((d) => !R.touched.has(d.n));
      if (!t || t.dist > reach) { R.raider.reach = kind === "hand" ? 1 : 0; ui.flash("Too far: get closer"); return; }
      R.lunge = { kind, d: t.d, t: 0, end };
    }
    function registerTouch(d, label) {
      if (R.touched.has(d.n)) return;
      R.touched.add(d.n); R.contact = true; d.flash = 1; d.hit = 1;
      C.getRaid() && C.getRaid().touched.add(d);
      C.showMove(label, R.raider);
      addJosh(R.team, label === "TOE TOUCH" ? 20 : 15);
      // the touched defender knows he is out unless the raider is stopped: he goes after him at once
      addHunter(d, 0.2);
      ui.raidUpdate(R, josh);
    }

    /* ---------- hunters: defenders who go for the tackle ---------- */
    function addHunter(d, delay = 0) {
      if (R.hunters.has(d.n) || M[R.D].out.includes(d.n)) return;
      R.hunters.set(d.n, { d, state: "stalk", t: -delay, type: ROLE(d.n), aim: null, side: rnd() < 0.5 ? -1 : 1 });
    }
    function activeAttack() { for (const h of R.hunters.values()) if (h.state === "windup" || h.state === "attack") return h; return null; }

    /* ---------- specials ---------- */
    function trySpecial() {
      if (!R || R.ended) return;
      if (R.caught && R.caught.canStretch) { R.caught.presses++; return; }
      if (R.caught || R.immune) return;
      const threat = activeAttack();
      const t = josh[R.team];
      if (threat && dist(threat.d, R.raider) < 2.6) {
        const move = COUNTER[threat.type];
        if (t < COST[move]) { ui.flash(`${SPECIAL_NAME[move]} needs ${COST[move]} josh`); return; }
        doSpecial(move, threat);
        return;
      }
      if (R.counts.scorpion < LIMITS.scorpion && R.crossed) {
        if (t < COST.scorpion) { ui.flash(`Scorpion kick needs ${COST.scorpion} josh`); return; }
        const tgt = nearestDefender((d) => !R.touched.has(d.n));
        if (!tgt || tgt.dist > 1.9) { ui.flash("Scorpion kick: get a defender within reach"); return; }
        doSpecial("scorpion", null, tgt.d);
      } else if (R.counts.scorpion >= LIMITS.scorpion) ui.flash("Scorpion kick already used this raid");
    }
    function doSpecial(move, threat, target) {
      addJosh(R.team, -COST[move]); R.specials++; M.stats[R.team].specials++;
      const r = R.raider, s = R.s, raid = C.getRaid();
      C.showMove(SPECIAL_NAME[move].toUpperCase(), r); C.slowmo(900);
      if (move === "scorpion") {
        R.counts.scorpion++;
        const d = target, dx = gpos(r).x - gpos(d).x, dz = gpos(r).z - gpos(d).z, dd = Math.hypot(dx, dz) || 1;
        raid.lookAt = { x: gpos(r).x + dx / dd * 3, z: gpos(r).z + dz / dd * 3 };   // turns his back, heel whips up
        raid.rmode = "scorpion"; R.special = { move, t: 0, dur: 0.75, d };
        return;
      }
      const toward = threat ? threat.d : null;
      if (move === "dubki") { R.immune = { types: ["block", "chain", "waist", "dash"], until: R.t + 0.8 }; raid.rmode = "dubki"; R.special = { move, t: 0, dur: 0.8 };
        if (toward && !R.touched.has(toward.n)) registerTouch(toward, "DUBKI");   // tags him as he slips under
      } else {
        // lion and frog: a real jump with forward momentum over the defender
        const hx = toward ? gpos(toward).x : gpos(r).x - s, hz = toward ? gpos(toward).z : gpos(r).z;
        const dx = hx - gpos(r).x, dz = hz - gpos(r).z, dd = Math.hypot(dx, dz) || 1;
        const v = move === "lion" ? 4.6 : 3.8;
        r.v.set(dx / dd * v, 0, dz / dd * v); r.target.set(gpos(r).x + dx / dd * 3, 0.1, gpos(r).z + dz / dd * 3); r.speed = v;
        C.jump(r, move === "lion" ? 0.85 : 0.72);
        raid.rmode = move === "lion" ? "air" : "vault";
        R.immune = { types: move === "lion" ? ["ankle", "thigh"] : ["thigh", "ankle", "block"], until: R.t + 0.9 };
        R.special = { move, t: 0, dur: 0.9 };
        if (toward && !R.touched.has(toward.n)) registerTouch(toward, move === "frog" ? "FROG JUMP" : "LION JUMP");   // hand on the back / trailing foot
      }
    }

    /* ---------- caught ---------- */
    function caught(h) {
      const r = R.raider, s = R.s, raid = C.getRaid();
      R.caught = { h, type: h.type, t: 0, presses: 0, canStretch: s * gpos(r).x < 1.15 && h.type !== "dash", support: [] };
      R.contact = true;
      h.state = "hold"; h.d.mode = POSE[h.type]; h.d.look = { x: gpos(r).x, z: gpos(r).z };
      raid.contacts.add(h.d);
      C.showMove(TACKLE_NAME[h.type], h.d); C.slowmo(1000);
      r.v.set(0, 0, 0);
      if (h.type === "dash") {
        // the dasher's momentum shoves the raider out over the side line
        const zs = Math.sign(gpos(r).z) || 1;
        r.v.set(h.d.v.x * 0.15, 0, zs * Math.max(4.6, Math.abs(h.d.v.z))); r.slideT = 2; r.slideK = 0.95; raid.rmode = "shoved";
        h.d.mode = "stand"; C.moveTo(h.d, gpos(h.d).x, zs * 3.6, 2.2);
      } else if (h.type === "waist") { raid.rmode = "lifted"; r.liftT = 0.45; }
      else raid.rmode = h.type === "ankle" || h.type === "block" ? "fallenFwd" : "fallen";
      C.moveTo(r, gpos(r).x, gpos(r).z, 0.4);
      // a team-mate piles in beside him
      const sup = defendersOnCourt().filter((d) => d !== h.d && !R.hunters.has(d.n)).sort((a, b) => dist(a, r) - dist(b, r))[0];
      if (sup && h.type !== "dash") { sup.locked = true; sup.mode = "block"; sup.look = { x: gpos(r).x, z: gpos(r).z }; raid.contacts.add(sup); C.moveTo(sup, gpos(r).x + s * 0.5, gpos(r).z + 0.4, 5); R.caught.support.push(sup); }
      ui.caught(R);
    }
    function resolveCaught(dt) {
      const c = R.caught, r = R.raider, s = R.s;
      c.t += dt;
      if (c.h.type === "dash") {
        if (Math.abs(gpos(r).z) > 5.1 || c.t > 2.2) finishRaid({ touched: [], bonus: R.bonus, raiderOut: true, how: "dash" });
        return;
      }
      const need = DIFF[difficulty].stretch;
      if (c.canStretch) {
        const cpuWins = !R.user && c.t > 0.5 && !c.cpuDone && (c.cpuDone = true) && rnd() < DIFF[difficulty].cpuStretch;
        if ((R.user && c.presses >= need) || cpuWins) {
          // he stretches over the line: safe, and the defenders holding him are out too
          const raid = C.getRaid(); raid.rmode = "lunge"; r.liftT = 0;
          C.moveTo(r, -s * 0.2, gpos(r).z, 3.5);
          C.showMove("STRETCH · SAFE!", r);
          const holders = [c.h.d, ...c.support].map((d) => d.n);
          setTimeout(() => finishRaid({ touched: [...R.touched, ...holders], bonus: R.bonus, raiderOut: false, stretch: true }), 700);
          c.done = true; return;
        }
      }
      if (c.t > (c.canStretch ? 1.4 : 1.1) && !c.done) { c.done = true; r.liftT = 0; finishRaid({ touched: [], bonus: R.bonus, raiderOut: true, how: "tackle" }); }
    }

    /* ---------- rules checks every frame ---------- */
    function rulesCheck() {
      const r = R.raider, s = R.s, x = gpos(r).x, z = gpos(r).z, depth = s * x;
      if (!R.crossed && depth > 0.05) {
        if (!R.chanting) { R.ended = true; const sum = G.technical(M, R.team); C.banner(sum.banner, sum.tone); ui.raidEnd(sum, M, josh, true);
          setTimeout(() => { C.setRaid(null); r.locked = false; C.sync({ A: M.A.out, B: M.B.out }); R = null; setTimeout(nextRaid, 900); }, 1300); return true; }
        R.crossed = true; C.getRaid().start = C.simTime(); C.getRaid().phase = "probe";
      }
      if (!R.crossed) return false;
      if (depth > 0) {
        if (!R.chanting && !R.caught) { finishRaid({ touched: [], bonus: R.bonus, raiderOut: true, how: "cant" }); return true; }
        if (R.breath <= 0 && !R.caught) { finishRaid({ touched: [], bonus: R.bonus, raiderOut: true, how: "breath" }); return true; }
        if (R.t > RAID_CLOCK && !R.caught) { finishRaid({ touched: [], bonus: R.bonus, raiderOut: true, how: "clock" }); return true; }
        if (Math.abs(z) > 4 && !R.contact && r.airY < 0.05) { finishRaid({ touched: [], bonus: R.bonus, raiderOut: true, how: "lobby" }); return true; }
        if (Math.abs(z) > 5.05 || depth > HALF + 0.05) { if (!R.caught) { finishRaid({ touched: [], bonus: R.bonus, raiderOut: true, how: "bounds" }); return true; } }
        if (depth > BAULK) R.baulk = true;
        if (depth > BONUS && !R.bonus && G.bonusAllowed(M, R.team)) { R.bonus = true; C.showMove("BONUS", r); if (R.user) addJosh(R.team, 10); ui.raidUpdate(R, josh); }
      } else if (!R.caught) {
        // home: across the mid-line
        if (!R.baulk && !R.touched.size && !R.bonus) finishRaid({ touched: [], bonus: false, raiderOut: true, how: "baulk" });
        else finishRaid({ touched: [...R.touched], bonus: R.bonus, raiderOut: false });
        return true;
      }
      return false;
    }

    /* ---------- defenders' tackle brain when the user raids ---------- */
    function huntersTick(dt) {
      const r = R.raider, s = R.s, rp = gpos(r), d = DIFF[difficulty];
      const homeward = R.user ? -s * r.v.x > 1.2 : R.cpu && R.cpu.phase === "retreat";
      // pressure builds: once he has touched, turns for home or lingers, the nearest defender in his path comes for him
      if (R.crossed && !R.caught && (homeward || R.touched.size || R.t > 7) && R.hunters.size < 2 && R.cooldown <= 0) {
        const cand = defendersOnCourt().filter((p) => !R.hunters.has(p.n)).sort((a, b) => {
          const pa = Math.hypot(gpos(a).x - (rp.x - s * 1.2), gpos(a).z - rp.z), pb = Math.hypot(gpos(b).x - (rp.x - s * 1.2), gpos(b).z - rp.z);
          return pa - pb; })[0];
        if (cand) { addHunter(cand, 0.15); R.cooldown = 1.4; }
      }
      R.cooldown -= dt;
      const busy = activeAttack();
      let wi = 0;
      // two hunters close together in front of him link arms: a chain
      const hs = [...R.hunters.values()].filter((h) => h.state === "stalk");
      if (hs.length === 2 && dist(hs[0].d, hs[1].d) < 1.7) { hs.forEach((h) => (h.type = "chain")); C.getRaid().chain = [hs[0].d, hs[1].d]; } else C.getRaid().chain = null;
      for (const h of R.hunters.values()) {
        const p = h.d; h.t += dt;
        if (M[R.D].out.includes(p.n)) continue;
        if (h.t < 0) continue;
        p.locked = true; C.getRaid().contacts.add(p);
        if (h.state === "stalk") {
          // dash: a defender on the inside when the raider is near a side line
          if (Math.abs(rp.z) > 2.6 && Math.abs(gpos(p).z) < Math.abs(rp.z) - 0.8 && h.type !== "chain") h.type = "dash";
          else if (h.type === "dash") h.type = ROLE(p.n);
          const ax = rp.x - s * 1.2, az = rp.z + h.side * 0.45;          // cut off his path home
          C.moveTo(p, ax, Math.max(-3.9, Math.min(3.9, az)), d.hunt);
          p.mode = h.type === "chain" ? "block" : "defend"; p.look = { x: rp.x, z: rp.z };
          if (dist(p, r) < (h.type === "dash" ? 2.4 : 1.8) && !busy && !R.caught && r.airY < 0.05) { h.state = "windup"; h.t = 0; h.dur = d.windup * (0.85 + rnd() * 0.3); }
        } else if (h.state === "windup") {
          C.moveTo(p, gpos(p).x, gpos(p).z, 1); p.mode = "defend"; p.look = { x: rp.x, z: rp.z };
          const wr = warnRings[wi++]; if (wr) { wr.visible = true; wr.position.set(gpos(p).x, 0.13, gpos(p).z); const k = 0.5 + 0.7 * (1 - h.t / h.dur); wr.scale.set(k, k, k); }
          if (h.t >= h.dur) {
            h.state = "attack"; h.t = 0;
            h.aim = { x: rp.x + r.v.x * d.lead * 0.5, z: rp.z + r.v.z * d.lead * 0.5 };    // committed: he dives where he expects the raider to be
            p.mode = POSE[h.type];
          }
        } else if (h.state === "attack") {
          const sp = h.type === "block" || h.type === "chain" ? 4.8 : h.type === "dash" ? 7.6 : d.dive;
          const ax = h.type === "dash" ? rp.x : h.aim.x, az = h.type === "dash" ? rp.z : h.aim.z;   // a dasher keeps steering into him
          C.moveTo(p, ax, az, sp);
          const im = R.immune && R.t < R.immune.until && R.immune.types.includes(h.type);
          if (!R.caught && !im && dist(p, r) < 0.62 && r.airY < 0.25) { caught(h); return; }
          if (h.t > (h.type === "dash" ? 0.8 : 0.5)) {
            // missed: a near miss is a dodge
            h.state = "down"; h.t = 0; p.mode = h.type === "block" || h.type === "chain" || h.type === "dash" ? "stand" : "fallen"; C.moveTo(p, gpos(p).x, gpos(p).z, 1);
            if (dist(p, r) < 2.4) { addJosh(R.team, 20); C.showMove(im ? "EVADED" : "DODGED", r); ui.raidUpdate(R, josh); }
          }
        } else if (h.state === "down") {
          if (h.t > 1.1) { h.state = "stalk"; h.t = 0; p.mode = "defend"; if (h.type !== "dash" && h.type !== "chain") h.type = ROLE(p.n); }
        }
      }
      if (!activeAttack()) warnRings.forEach((w) => w && (w.visible = false));
      else for (let i = wi; i < warnRings.length; i++) if (warnRings[i]) warnRings[i].visible = false;
    }

    /* ---------- the user's raider ---------- */
    function userRaiderTick(dt) {
      const r = R.raider, s = R.s, raid = C.getRaid();
      // chant and breath
      R.chanting = input.chant;
      if (R.chanting && s * gpos(r).x > 0) R.breath = Math.max(0, R.breath - dt / BREATH);
      C.setChant(R.chanting, r);
      // buttons
      while (input.queue.length) {
        const b = input.queue.shift();
        if (b === "hand" || b === "toe") tryTouch(b); else if (b === "special") trySpecial();
      }
      if (R.caught) { resolveCaught(dt); return; }
      // a special in progress
      if (R.special) {
        R.special.t += dt;
        if (R.special.move === "scorpion" && !R.special.hit && R.special.t > 0.3) {
          R.special.hit = true; const dd = R.special.d;
          if (dist(dd, r) < 2.1) registerTouch(dd, "SCORPION KICK"); else C.showMove("MISSED", r);
        }
        if (R.special.t > R.special.dur) { R.special = null; raid.rmode = "raid"; raid.lookAt = null; }
        else if (R.special.move === "scorpion") { C.moveTo(r, gpos(r).x, gpos(r).z, 1); return; }
        else if (r.airborne) return;
      }
      // a lunge for a touch
      if (R.lunge) {
        const L = R.lunge, d = L.d; L.t += dt;
        const dx = gpos(d).x - gpos(r).x, dz = gpos(d).z - gpos(r).z, dd = Math.hypot(dx, dz) || 1;
        raid.lookAt = { x: gpos(d).x, z: gpos(d).z };
        C.moveTo(r, gpos(d).x - dx / dd * L.end, gpos(d).z - dz / dd * L.end, 6.5);
        if (L.kind === "toe") raid.rmode = "toe"; else r.reach = 1;
        if (!L.hit && dd <= L.end + 0.25) { L.hit = true; R.counts[L.kind]++; registerTouch(d, L.kind === "toe" ? "TOE TOUCH" : "HAND TOUCH"); }
        if (L.t > (L.kind === "toe" ? 0.38 : 0.22)) {
          if (!L.hit) { R.counts[L.kind]++; C.showMove("MISSED", r); ui.raidUpdate(R, josh); }
          R.lunge = null; raid.rmode = "raid"; raid.lookAt = null;
        }
        return;
      }
      // move with the stick, relative to the camera
      const cam = C.camera; let fx = 0, fz = -1;
      if (cam) { const v = new THREE.Vector3(); cam.getWorldDirection(v); const l = Math.hypot(v.x, v.z) || 1; fx = v.x / l; fz = v.z / l; }
      const rx = -fz, rz = fx;                                     // right = forward × up
      let mx = rx * input.x + fx * input.y, mz = rz * input.x + fz * input.y;
      const ml = Math.hypot(mx, mz);
      const p = gpos(r);
      if (ml > 0.1) {
        mx /= Math.max(1, ml); mz /= Math.max(1, ml);
        C.moveTo(r, p.x + mx * 1.4, p.z + mz * 1.4, 3.9 * Math.min(1, ml), true);
      } else C.moveTo(r, p.x, p.z, 3.9);
      const homeward = -s * r.v.x > 1.3;
      raid.rmode = R.crossed ? (homeward ? "sprint" : "raid") : "walk";
      raid.phase = homeward ? "out" : "probe";
    }

    /* ---------- the computer's raider ---------- */
    function cpuPlan() {
      const d = DIFF[difficulty], greedy = Math.max(1, Math.min(d.cpuTouches, 1 + Math.floor(rnd() * d.cpuTouches)));
      return { phase: "approach", want: greedy, bonus: G.bonusAllowed(M, R.team) && rnd() < 0.35, t: 0, zig: 0, target: null };
    }
    function cpuRaiderTick(dt) {
      const r = R.raider, s = R.s, raid = C.getRaid(), cp = R.cpu, p = gpos(r), d = DIFF[difficulty];
      cp.t += dt;
      R.chanting = true;
      if (s * p.x > 0) R.breath = Math.max(0, R.breath - dt / BREATH);
      C.setChant(true, r);
      if (R.caught) { resolveCaught(dt); return; }
      if (R.special) { R.special.t += dt; if (R.special.t > R.special.dur) { R.special = null; raid.rmode = "raid"; } else if (r.airborne || R.special.move === "dubki") return; }
      if (cp.phase === "approach") {
        C.moveTo(r, s * 1.8, (rnd() - 0.5) * 0.4, 2.6); raid.rmode = "raid";
        if (s * p.x > 1.6) { cp.phase = cp.bonus ? "bonus" : "attack"; cp.t = 0; }
      } else if (cp.phase === "bonus") {
        C.moveTo(r, s * (BONUS + 0.25), p.z * 0.6, 3.2);
        if (R.bonus || cp.t > 3) { cp.phase = "attack"; cp.t = 0; }
      } else if (cp.phase === "attack") {
        if (R.touched.size >= cp.want || cp.t > 9 || R.breath < 0.42) { cp.phase = "retreat"; cp.t = 0; }
        else {
          const tg = nearestDefender((x) => !R.touched.has(x.n));
          if (!tg) { cp.phase = "retreat"; }
          else {
            const kind = R.counts.hand < LIMITS.hand ? "hand" : R.counts.toe < LIMITS.toe ? "toe" : null;
            if (!kind) cp.phase = "retreat";
            else {
              cp.zig += dt;
              const zig = Math.sin(cp.zig * 3) * 0.6;                         // feints as he closes
              const dx = gpos(tg.d).x - p.x, dz = gpos(tg.d).z - p.z, dd = Math.hypot(dx, dz) || 1;
              C.moveTo(r, gpos(tg.d).x - dx / dd * 1.0, gpos(tg.d).z - dz / dd * 1.0 + zig, 3.3);
              raid.lookAt = { x: gpos(tg.d).x, z: gpos(tg.d).z };
              if (tg.dist < (kind === "hand" ? 1.25 : 1.55)) {
                R.counts[kind]++; registerTouch(tg.d, kind === "toe" ? "TOE TOUCH" : "HAND TOUCH");
                if (kind === "toe") { raid.rmode = "toe"; setTimeout(() => { if (R && raid === C.getRaid()) raid.rmode = "raid"; }, 330); } else r.reach = 1;
              }
            }
          }
        }
      } else if (cp.phase === "retreat") {
        // run home, steering away from the nearest defender
        const nd = nearestDefender();
        let zz = p.z;
        if (nd && nd.dist < 2.2) zz += Math.sign(p.z - gpos(nd.d).z || 1) * 0.9;
        C.moveTo(r, -s * 0.6, Math.max(-3.6, Math.min(3.6, zz)), 4.3, true);
        raid.rmode = "sprint"; raid.lookAt = null; raid.phase = "out";
      }
      // the computer raider reads a dive and may use its own special
      if (R.tackleCommit && !R.caught && !R.immune) {
        const tc = R.tackleCommit, move = COUNTER[tc.type];
        const chance = tc.quality === "perfect" ? d.cpuDodge * 0.5 : tc.quality === "good" ? d.cpuDodge * 1.3 : 1;
        if (josh.B >= COST[move] && rnd() < chance) { addJosh("B", -COST[move]); doSpecial(move, { d: tc.d, type: tc.type }); }
        else if (tc.quality === "good" && rnd() < 0.25) { C.showMove("SIDESTEP", r); R.immune = { types: [tc.type], until: R.t + 0.6 }; C.moveTo(r, p.x - s * 0.4, p.z + (rnd() < 0.5 ? -1 : 1) * 1.2, 5); }
        R.tackleCommit = null;
      }
    }

    /* ---------- the user's tackle by timing (when the computer raids) ---------- */
    function userDefenceTick(dt) {
      const r = R.raider, rp = gpos(r), s = R.s, d = DIFF[difficulty];
      let st = R.ringState;
      while (input.queue.length) {
        const b = input.queue.shift();
        if ((b === "tackle" || b === "special" || b === "hand") && st && st.phase === "ring") {
          const err = Math.abs(st.t - st.dur);
          st.quality = err <= 0.12 ? "perfect" : err <= 0.24 ? "good" : "miss";
          ui.timing(st.quality, st.t < st.dur ? "early" : "late");
          commitTackle(st);
        }
      }
      if (R.caught) return;
      const live = R.crossed && s * rp.x > 0.2 && (R.touched.size || (R.cpu && R.cpu.phase === "retreat") || R.t > 6);
      if (!st && live && R.cooldown <= 0) {
        const cand = defendersOnCourt().filter((p) => !p.locked).sort((a, b) => dist(a, r) - dist(b, r))[0];
        if (cand && dist(cand, r) < 2.1) { st = R.ringState = { phase: "ring", d: cand, t: 0, dur: d.ring, type: ROLE(cand.n) }; cand.locked = true; cand.mode = "defend"; ui.prompt("TACKLE!"); }
      }
      R.cooldown -= dt;
      if (st && st.phase === "ring") {
        st.t += dt;
        const p = st.d; C.moveTo(p, gpos(p).x, gpos(p).z, 1); p.look = { x: rp.x, z: rp.z };
        if (timingRing) { timingRing.visible = true; const k = 0.55 + 0.95 * Math.max(0, 1 - st.t / st.dur); timingRing.scale.set(k, k, k); timingRing.position.set(gpos(p).x, 0.14, gpos(p).z); }
        if (targetRing) { targetRing.visible = true; targetRing.scale.set(0.55, 0.55, 0.55); targetRing.position.set(gpos(p).x, 0.135, gpos(p).z); }
        if (st.t > st.dur + 0.3) { st.quality = "none"; ui.timing("none"); releaseRing(st, 0.6); }
      } else if (st && st.phase === "dive") {
        st.t += dt; const p = st.d;
        if (Math.abs(rp.z) > 2.6 && st.type !== "dash" && Math.abs(gpos(p).z) < Math.abs(rp.z)) st.type = "dash";
        C.moveTo(p, st.type === "dash" ? rp.x : st.aim.x, st.type === "dash" ? rp.z : st.aim.z, st.type === "dash" ? 7.6 : 7);
        p.mode = POSE[st.type];
        const im = R.immune && R.t < R.immune.until && R.immune.types.includes(st.type);
        if (st.quality !== "miss" && !im && dist(p, r) < 0.65 && r.airY < 0.25) { caught({ d: p, type: st.type, state: "attack" }); R.ringState = null; return; }
        if (st.t > 0.55) { p.mode = st.type === "dash" ? "stand" : "fallen"; C.moveTo(p, gpos(p).x, gpos(p).z, 1); if (!im) C.showMove("MISSED TACKLE", p); else C.showMove("EVADED", r); releaseRing(st, 1.2); }
      }
    }
    function commitTackle(st) {
      const r = R.raider, rp = gpos(R.raider);
      timingRing && (timingRing.visible = false); targetRing && (targetRing.visible = false);
      st.phase = "dive"; st.t = 0;
      // a good tackle aims where he is going; a mistimed one goes where he was
      const lead = st.quality === "perfect" ? 0.35 : st.quality === "good" ? 0.2 : -0.25;
      st.aim = { x: rp.x + r.v.x * lead, z: rp.z + r.v.z * lead };
      if (st.quality === "miss") st.aim = { x: rp.x - r.v.x * 0.35 + (Math.random() - 0.5) * 0.8, z: rp.z - r.v.z * 0.35 };
      R.contact = true;
      C.getRaid().contacts.add(st.d);
      if (st.quality !== "miss") R.tackleCommit = { quality: st.quality, d: st.d, type: st.type };
    }
    function releaseRing(st, cd) {
      timingRing && (timingRing.visible = false); targetRing && (targetRing.visible = false);
      setTimeout(() => { if (st.d) st.d.locked = false; }, 1000);
      R.ringState = null; R.cooldown = cd;
    }

    /* ---------- frame ---------- */
    C.onTick((dt, ds) => {
      if (!R || R.ended || !M) return;
      R.t += R.crossed ? ds : 0;
      if (R.immune && R.t > R.immune.until) R.immune = null;
      if (R.phase === "walkon") {
        // the raider walks to the mid-line; control begins when he is ready
        const p = gpos(R.raider); C.getRaid().rmode = "walk";
        if (Math.abs(p.x + R.s * 1.4) < 0.2) { R.phase = "live"; ui.ready(R); }
        return;
      }
      if (R.user) userRaiderTick(ds); else cpuRaiderTick(ds);
      if (R && !R.ended) {
        if (rulesCheck()) return;
        if (R.user) huntersTick(ds); else userDefenceTick(ds);
        ui.raidTick(R, josh);
      }
    });

    return {
      startMatch, stop, press, setStick, setChant,
      setCamera(mode) { camMode = mode; if (R) C.setAngle(mode === "chase" ? "chase" : "broadcast"); },
      get state() { return { M, R, josh }; }, LIMITS, COST, SPECIAL_NAME, COUNTER
    };
  }

  window.KBAction = { create, LIMITS, COST, BREATH, RAID_CLOCK };
})();
