/* Kabaddi timing game: the raiders move on their own; you win raids and tackles by tapping arrow sequences in time.
   A meter shows four zones: grey (too early), yellow (Early), green (Perfect), orange (Late). Tap the arrows in order;
   the LAST arrow is judged by where the marker is.

   Your raid      touch:  any coloured zone lands the touch; Perfect also stuns him (no dive), Early/Late and he dives at you.
                  dodge:  Perfect = matching special + touch the diver · Early/Late = sidestep · miss = tackled.
   Your defence   tackle: Perfect = tackled · Early = he dodges and touches your diver · Late = he escapes home ·
                          miss = he escapes and touches your diver.
   Limits per raid: hand touch ×3, toe touch ×2, scorpion kick ×1 (needs 60 josh). Breath: the 30 s raid clock, as in PKL. */
(function () {
  const BAULK = 3.75, BONUS = 4.75, BREATH_MS = 30000;
  const DIFF = {
    easy:   { len: 2, dur: 2.1, zones: [0.30, 0.56, 0.78] },   // grey | yellow | green | orange (boundaries as fractions)
    medium: { len: 3, dur: 1.8, zones: [0.34, 0.60, 0.74] },
    hard:   { len: 4, dur: 1.55, zones: [0.38, 0.64, 0.73] }
  };
  const CPU_TOUCHES = { easy: [1, 1], medium: [1, 2], hard: [1, 3] };
  const LIMITS = { hand: 3, toe: 2, scorpion: 1 };
  const ROLE = (n) => (n === 1 || n === 7 ? "ankle" : n === 2 || n === 6 ? "thigh" : n === 4 ? "block" : "waist");
  const COUNTER = { ankle: "lion", thigh: "frog", block: "dubki", waist: "dubki", dash: "dubki" };
  const POSE = { ankle: "dive", thigh: "dthigh", block: "block", waist: "waist", dash: "dash" };
  const TACKLE = { ankle: "Ankle hold", thigh: "Thigh hold", block: "Block", waist: "Waist hold", dash: "Dash" };
  const SPECIAL = { lion: "LION JUMP", frog: "FROG JUMP", dubki: "DUBKI" };
  const DIRS = ["up", "left", "right", "down"], GLYPH = { up: "↑", left: "←", right: "→", down: "↓" };
  const rnd = Math.random;

  function create(C, G, ui, host) {
    const P = (t, n) => C.players[t][n - 1];
    const gp = (p) => p.g.position;
    const dist = (a, b) => Math.hypot(gp(a).x - gp(b).x, gp(a).z - gp(b).z);
    const sleep = (ms) => C.wait(ms);
    const go = (p, x, z, sp, maxMs = 4500) => Promise.race([C.moveTo(p, x, z, sp), C.wait(maxMs)]);

    /* ---------- overlay: arrow sequence + timing meter, and arrow choices ---------- */
    host.insertAdjacentHTML("beforeend", `<div class="qte" id="qte" hidden>
      <div class="qte-title"></div><div class="qte-arrows"></div>
      <div class="qte-meter"><i class="z z0"></i><i class="z z1"></i><i class="z z2"></i><i class="z z3"></i><b class="mk"></b></div>
      <div class="qte-legend"><span class="l1">Early</span><span class="l2">Perfect</span><span class="l3">Late</span></div>
      <div class="qte-result"></div></div>
      <div class="qch" id="qch" hidden><div class="qch-title"></div><div class="qch-opts"></div><div class="qch-bar"><i></i></div></div>`);
    const Q = host.querySelector("#qte"), CH = host.querySelector("#qch");
    let active = null;            // the running sequence or choice

    function sequence(title, n) {
      const d = DIFF[difficulty], z = d.zones;
      const arrows = Array.from({ length: Math.max(1, n) }, () => DIRS[Math.floor(rnd() * 4)]);
      Q.hidden = false; Q.classList.remove("done");
      Q.querySelector(".qte-title").textContent = title;
      Q.querySelector(".qte-arrows").innerHTML = arrows.map((a, i) => `<span data-i="${i}">${GLYPH[a]}</span>`).join("");
      const zs = Q.querySelectorAll(".z");
      const bounds = [0, z[0], z[1], z[2], 1];
      zs.forEach((el, i) => { el.style.left = bounds[i] * 100 + "%"; el.style.width = (bounds[i + 1] - bounds[i]) * 100 + "%"; });
      Q.querySelector(".qte-legend .l1").style.left = ((z[0] + z[1]) / 2) * 100 + "%";
      Q.querySelector(".qte-legend .l2").style.left = ((z[1] + z[2]) / 2) * 100 + "%";
      Q.querySelector(".qte-legend .l3").style.left = ((z[2] + 1) / 2) * 100 + "%";
      Q.querySelector(".qte-result").textContent = "";
      const mk = Q.querySelector(".mk");
      return new Promise((resolve) => {
        const t0 = performance.now(), dur = d.dur * 1000;
        const st = { kind: "seq", arrows, idx: 0, done: false };
        const finish = (res, label) => {
          if (st.done) return; st.done = true; active = null;
          const r = Q.querySelector(".qte-result"); r.textContent = label; r.className = "qte-result " + res;
          Q.classList.add("done");
          setTimeout(() => { if (!active) Q.hidden = true; }, 650);
          resolve(res);
        };
        st.press = (dir) => {
          if (st.done) return;
          if (dir !== arrows[st.idx]) { const el = Q.querySelector(`[data-i="${st.idx}"]`); el && el.classList.add("bad"); return finish("miss", "Wrong arrow"); }
          Q.querySelector(`[data-i="${st.idx}"]`).classList.add("ok");
          st.idx++;
          if (st.idx === arrows.length) {
            const u = (performance.now() - t0) / dur;
            if (u < z[0]) finish("miss", "Too early");
            else if (u < z[1]) finish("early", "Early");
            else if (u < z[2]) finish("perfect", "Perfect!");
            else finish("late", "Late");
          }
        };
        active = st;
        const tick = () => {
          if (st.done) return;
          const u = (performance.now() - t0) / dur;
          mk.style.left = Math.min(1, u) * 100 + "%";
          if (u >= 1) return finish("miss", "Too slow");
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
    }

    function choice(title, opts, ms, def) {
      CH.hidden = false;
      CH.querySelector(".qch-title").textContent = title;
      CH.querySelector(".qch-opts").innerHTML = opts.map((o) => `<button type="button" data-k="${o.k}" ${o.off ? "disabled" : ""}><b>${GLYPH[o.k]}</b>${o.label}${o.sub ? `<small>${o.sub}</small>` : ""}</button>`).join("");
      const bar = CH.querySelector(".qch-bar i");
      return new Promise((resolve) => {
        const t0 = performance.now(); let done = false;
        const st = { kind: "choice" };
        const finish = (k) => { if (done) return; done = true; active = null; CH.hidden = true; resolve(k); };
        st.press = (k) => { const o = opts.find((x) => x.k === k && !x.off); if (o) finish(k); };
        CH.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => st.press(b.dataset.k)));
        active = st;
        const tick = () => { if (done) return; const u = (performance.now() - t0) / ms; bar.style.transform = `scaleX(${Math.max(0, 1 - u)})`; if (u >= 1) return finish(def); requestAnimationFrame(tick); };
        requestAnimationFrame(tick);
      });
    }
    function press(dir) { if (active) active.press(dir); }

    /* ---------- match ---------- */
    let M = null, R = null, difficulty = "medium", josh = 0, running = false, token = 0, camMode = "chase";
    const addJosh = (v) => { josh = Math.max(0, Math.min(100, josh + v)); };

    function startMatch(opts) {
      difficulty = opts.difficulty || "medium";
      M = G.newMatch({ difficulty, raidsEach: 5 }); josh = 0; running = true; token++;
      C.sync({ A: [], B: [] });
      ui.board(M, josh);
      setTimeout(() => loop(token), 1200);
    }
    function stop() { running = false; token++; Q.hidden = true; CH.hidden = true; active = null; C.setSlow(false); }

    async function loop(tk) {
      while (running && tk === token && !M.over) {
        const team = M.raiding, n = G.nextRaider(M, team);
        const res = team === "A" ? await userRaid(n, tk) : await cpuRaid(n, tk);
        if (tk !== token) return;
        C.setSlow(false); C.setChant(false);
        if (res.tech) {
          const sum = G.technical(M, "A"); C.banner(sum.banner, sum.tone); ui.raidEnd(sum, M, josh);
        } else {
          const sum = G.applyEvent(M, Object.assign({ R: team, raider: n }, res));
          C.banner(sum.banner, sum.tone);
          C.emit("result", { team, tackled: sum.raiderOut, points: sum.pts[team], superTackle: /SUPER TACKLE/.test(sum.banner) });
          ui.raidEnd(sum, M, josh);
        }
        await sleep(1300);
        C.players.A.concat(C.players.B).forEach((p) => { p.locked = false; p.liftT = 0; p.slideT = 0; p.v && p.v.set(0, 0, 0); });
        C.setRaid(null); R = null;
        C.sync({ A: M.A.out, B: M.B.out });
        await seated();
        await sleep(500);
      }
      if (tk === token && M.over) { running = false; ui.finish(M); }
    }
    async function seated() {
      const t0 = C.simTime();
      while (C.simTime() - t0 < 15000) {
        const walking = ["A", "B"].some((t) => G.ALL.some((n) => (M[t].out.includes(n) ? Math.abs(gp(P(t, n)).x) < 8.6 : Math.abs(gp(P(t, n)).x) > 7.2)));
        if (!walking) return; await sleep(200);
      }
    }

    /* ---------- shared raid helpers ---------- */
    function setupRaid(team, n, user) {
      const s = team === "A" ? 1 : -1, D = G.other(team), raider = P(team, n);
      const raid = { raider, D, s, phase: "probe", rmode: "walk", chasers: null, lookAt: null, chain: null, contacts: new Set(), touched: new Set(), target: null, def: null, start: null, team };
      R = { team, s, D, raider, raid, user, touched: new Set(), bonus: false, out: null, counts: { hand: 0, toe: 0, scorpion: 0 }, breath0: null, dod: G.isDoOrDie(M, team), crossed: false };
      raider.locked = true;
      C.setRaid(raid); C.setFollow(raider, s); C.setAngle(camMode === "chase" ? "chase" : "broadcast"); C.setView("wide");
      C.emit("raid", { team });
      ui.raidStart(R, M, josh);
      return R;
    }
    const defenders = () => G.onCourt(M, R.D).map((n) => P(R.D, n));
    const untouched = () => defenders().filter((d) => !R.touched.has(d.n));
    function nearestTo(list, x, z) { return list.slice().sort((a, b) => Math.hypot(gp(a).x - x, gp(a).z - z) - Math.hypot(gp(b).x - x, gp(b).z - z))[0]; }
    function breath() { return R.breath0 == null ? 1 : Math.max(0, 1 - (C.simTime() - R.breath0) / BREATH_MS); }
    function registerTouch(d, label) {
      if (R.touched.has(d.n)) return false;
      R.touched.add(d.n); R.raid.touched.add(d); d.flash = 1; d.hit = 1;
      C.showMove(label, R.raider); ui.raidUpdate(R, josh, breath());
      return true;
    }
    async function cross() {
      const r = R.raider, s = R.s;
      R.raid.rmode = "walk";
      await go(r, -s * 0.5, gp(r).z * 0.3, 2.4);
      return r;
    }
    async function enter() {
      const r = R.raider, s = R.s;
      C.setChant(true, r); R.crossed = true; R.breath0 = C.simTime(); R.raid.start = C.simTime();
      R.raid.rmode = "raid";
      await go(r, s * 1.6, (rnd() - 0.5) * 1.6, 2.6);
      await go(r, s * 2.4, (rnd() - 0.5) * 2.4, 2.2);              // a feint
    }
    async function approach(d, reach) {
      const r = R.raider;
      R.raid.target = d; d.locked = true; d.mode = "defend"; d.look = { x: gp(r).x, z: gp(r).z }; R.raid.contacts.add(d);
      for (let i = 0; i < 3; i++) {
        const dx = gp(r).x - gp(d).x, dz = gp(r).z - gp(d).z, dd = Math.hypot(dx, dz) || 1;
        await go(r, gp(d).x + dx / dd * reach, gp(d).z + dz / dd * reach, 3.0, 2500);
        if (dist(r, d) <= reach + 0.15) break;
      }
      R.raid.lookAt = { x: gp(d).x, z: gp(d).z };
    }
    async function touchAnim(kind, d) {
      const r = R.raider, raid = R.raid;
      if (kind === "scorpion") {
        const dx = gp(r).x - gp(d).x, dz = gp(r).z - gp(d).z, dd = Math.hypot(dx, dz) || 1;
        raid.lookAt = { x: gp(r).x + dx / dd * 3, z: gp(r).z + dz / dd * 3 }; await sleep(280); raid.rmode = "scorpion"; await sleep(420);
      } else if (kind === "toe") { raid.rmode = "toe"; await sleep(360); }
      else { r.reach = 1; await sleep(220); }
      raid.rmode = "raid"; raid.lookAt = null;
    }
    // the diver's tackle; type depends on who he is and where the raider is
    function tackleType(d) { return Math.abs(gp(R.raider).z) > 2.6 && Math.abs(gp(d).z) < Math.abs(gp(R.raider).z) ? "dash" : ROLE(d.n); }
    async function windUp(d) {
      const r = R.raider; d.locked = true; d.mode = "defend"; R.raid.contacts.add(d);
      const dx = gp(d).x - gp(r).x, dz = gp(d).z - gp(r).z, dd = Math.hypot(dx, dz) || 1;
      C.moveTo(d, gp(r).x + dx / dd * 1.5, gp(r).z + dz / dd * 1.5, 3);
      d.look = { x: gp(r).x, z: gp(r).z };
    }
    async function tackled(d, type) {
      const r = R.raider, s = R.s, raid = R.raid;
      d.mode = POSE[type]; d.look = { x: gp(r).x, z: gp(r).z };
      C.showMove(TACKLE[type].toUpperCase(), d);
      await go(d, gp(r).x + s * 0.4, gp(r).z + (type === "dash" ? -Math.sign(gp(r).z) * 0.5 : 0), type === "dash" ? 7.5 : 6.5, 1200);
      r.v.set(0, 0, 0);
      if (type === "dash") { const zs = Math.sign(gp(r).z) || 1; r.v.set(0, 0, zs * 4.6); r.slideT = 2; r.slideK = 0.95; raid.rmode = "shoved"; d.mode = "stand"; C.moveTo(d, gp(d).x, zs * 3.6, 2); await sleep(1400); raid.rmode = "fallen"; }
      else if (type === "waist") { raid.rmode = "lifted"; r.liftT = 0.45; await sleep(800); r.liftT = 0; raid.rmode = "fallen"; }
      else raid.rmode = type === "ankle" || type === "block" ? "fallenFwd" : "fallen";
      C.moveTo(r, gp(r).x, gp(r).z, 0.3);
      const sup = defenders().filter((x) => x !== d).sort((a, b) => dist(a, r) - dist(b, r))[0];
      if (sup && type !== "dash") { sup.locked = true; sup.mode = "block"; sup.look = { x: gp(r).x, z: gp(r).z }; R.raid.contacts.add(sup); C.moveTo(sup, gp(r).x + s * 0.5, gp(r).z + 0.45, 5); }
      await sleep(1000);
    }
    async function special(move, d) {
      const r = R.raider, s = R.s, raid = R.raid;
      C.showMove(SPECIAL[move], r); C.slowmo(700);
      const hx = -s;                                                // homeward
      if (move === "dubki") {
        d.mode = "block"; raid.rmode = "dubki";
        await go(r, gp(d).x + hx * 0.9, gp(d).z + 0.2, 3, 1600);
      } else {
        d.mode = move === "lion" ? "dive" : "dthigh";
        C.moveTo(d, gp(r).x, gp(r).z, move === "lion" ? 5 : 2);
        raid.rmode = move === "lion" ? "air" : "vault";
        r.v.set(hx * (move === "lion" ? 4.2 : 3.4), 0, 0); r.target.set(gp(r).x + hx * 3, 0.1, gp(r).z); r.speed = 4;
        await C.jump(r, move === "lion" ? 0.85 : 0.72);
      }
      d.mode = "fallen"; raid.rmode = "raid";
    }
    async function sidestep(d) {
      const r = R.raider, s = R.s, raid = R.raid;
      const side = Math.sign(gp(r).z - gp(d).z) || (rnd() < 0.5 ? -1 : 1);
      d.mode = "dive"; C.moveTo(d, gp(r).x, gp(r).z, 6);
      C.showMove("SIDESTEP", r);
      await go(r, gp(r).x - s * 0.5, Math.max(-3.6, Math.min(3.6, gp(r).z + side * 1.2)), 5, 1200);
      d.mode = "fallen"; raid.rmode = "raid";
    }
    async function goHome() {
      const r = R.raider, s = R.s;
      R.raid.rmode = "sprint"; R.raid.phase = "out";
      await go(r, s * 0.6, gp(r).z * 0.6, 4.6, 4000);
      R.raid.rmode = "lunge"; await go(r, -s * 0.8, gp(r).z, 4.2, 2000);
      R.raid.rmode = "stand";
    }

    /* ---------- your raid ---------- */
    async function userRaid(n, tk) {
      setupRaid("A", n, true);
      const r = R.raider, s = R.s, d = DIFF[difficulty];
      await cross();
      ui.status("Start the chant before you cross: tap the arrow when the marker is in a coloured zone.");
      const c = await sequence("Start the chant!", 1);
      if (tk !== token) return {};
      if (c === "miss") return { tech: true };
      await enter();
      // bonus line, as a choice, when 6+ defenders are on the mat
      if (G.bonusAllowed(M, "A")) {
        const k = await choice("Bonus line?", [{ k: "up", label: "Go for touches" }, { k: "right", label: "Try the bonus", sub: "+1, revives nobody" }], 3000, "up");
        if (k === "right") {
          await go(r, s * (BONUS + 0.2), gp(r).z * 0.7, 3);
          const b = await dodgeOr("Bonus: stretch your foot over the line!", d.len);
          if (b === "out") return outcome();
          if (b !== "miss") { R.bonus = true; R.raid.rmode = "toe"; C.showMove("BONUS", r); addJosh(10); await sleep(380); R.raid.rmode = "raid"; ui.raidUpdate(R, josh, breath()); }
        }
      }
      // touches: choose after each one
      while (!R.out && breath() > 0) {
        const left = untouched();
        const can = { up: R.counts.hand < LIMITS.hand && left.length, right: R.counts.toe < LIMITS.toe && left.length, left: R.counts.scorpion < LIMITS.scorpion && josh >= 60 && left.length };
        const k = await choice(R.touched.size ? `${R.touched.size} touched. One more?` : "Choose your touch", [
          { k: "up", label: "Hand touch", sub: `${LIMITS.hand - R.counts.hand} left`, off: !can.up },
          { k: "right", label: "Toe touch", sub: `${LIMITS.toe - R.counts.toe} left · longer reach`, off: !can.right },
          { k: "left", label: "Scorpion kick", sub: R.counts.scorpion ? "used" : josh >= 60 ? "once per raid" : "needs 60 josh", off: !can.left },
          { k: "down", label: "Go home", sub: R.touched.size || R.bonus ? "bank your points" : "after the baulk line" }
        ], 3200, R.touched.size || R.bonus ? "down" : can.up ? "up" : "down");
        if (tk !== token) return {};
        if (breath() <= 0) break;
        if (k === "down") break;
        const kind = k === "up" ? "hand" : k === "right" ? "toe" : "scorpion";
        const tgt = nearestTo(untouched(), gp(r).x + s * 1.5, gp(r).z);
        if (!tgt) break;
        await approach(tgt, kind === "hand" ? 0.85 : 1.15);
        C.setSlow(true);
        const res = await sequence(`${kind === "hand" ? "Hand touch" : kind === "toe" ? "Toe touch" : "Scorpion kick"} on #${tgt.n}`, d.len + (kind === "toe" ? 1 : kind === "scorpion" ? 2 : 0));
        C.setSlow(false);
        R.counts[kind]++;
        if (kind === "scorpion") addJosh(-60);
        if (res !== "miss") {
          await touchAnim(kind, tgt);
          registerTouch(tgt, kind === "toe" ? "TOE TOUCH" : kind === "scorpion" ? "SCORPION KICK" : "HAND TOUCH");
          addJosh(res === "perfect" ? 20 : 10);
        } else { C.showMove("MISSED", r); }
        R.raid.target = null; tgt.locked = false;
        // a clean (Perfect) touch leaves him stunned; otherwise he dives at you at once
        if (res !== "perfect") { const dd = await dodge(tgt); if (dd === "out") return outcome(); }
        ui.raidUpdate(R, josh, breath());
      }
      if (breath() <= 0) { R.out = "breath"; return outcome(); }
      // empty so far: put a foot past the baulk line so the raid is valid
      if (!R.touched.size && !R.bonus && s * gp(r).x < BAULK + 0.1) { R.raid.rmode = "raid"; await go(r, s * (BAULK + 0.3), gp(r).z * 0.6, 3); }
      // on the way home the nearest defender comes for you
      const chaser = nearestTo(untouched().length ? untouched() : defenders(), gp(r).x - s * 1, gp(r).z);
      if (chaser && (R.touched.size || R.bonus || rnd() < 0.6)) { R.raid.rmode = "sprint"; await go(r, gp(r).x - s * 1.2, gp(r).z, 4, 1500); const dd = await dodge(chaser); if (dd === "out") return outcome(); }
      if (breath() <= 0) { R.out = "breath"; return outcome(); }
      await goHome();
      return outcome();
    }
    // a bonus attempt that fails means a defender dives at you
    async function dodgeOr(title, len) {
      C.setSlow(true); const res = await sequence(title, len); C.setSlow(false);
      if (res === "miss") { const d = nearestTo(defenders(), gp(R.raider).x, gp(R.raider).z); if (d) return dodge(d); }
      return res;
    }
    // you dodge a dive: Perfect = special + touch the diver · Early/Late = sidestep · miss = tackled
    async function dodge(d) {
      if (M.A.out.includes(R.raider.n)) return "out";
      const type = tackleType(d), move = COUNTER[type];
      await windUp(d);
      C.setSlow(true);
      C.showMove(`${TACKLE[type].toUpperCase()} COMING`, d);
      const res = await sequence(`${TACKLE[type]} coming! Dodge`, DIFF[difficulty].len);
      C.setSlow(false);
      if (res === "perfect") { await special(move, d); if (registerTouch(d, SPECIAL[move] + " · TOUCH")) addJosh(15); addJosh(10); return "special"; }
      if (res === "early" || res === "late") { await sidestep(d); addJosh(5); return "dodged"; }
      await tackled(d, type); R.out = type === "dash" ? "dash" : "tackle"; return "out";
    }
    function outcome() {
      if (R.out) return { touched: [], bonus: R.bonus, raiderOut: true, how: R.out };
      return { touched: [...R.touched], bonus: R.bonus, raiderOut: false };
    }

    /* ---------- the computer's raid: you time the tackles ---------- */
    async function cpuRaid(n, tk) {
      setupRaid("B", n, false);
      const r = R.raider, s = R.s;
      await cross(); await enter();
      if (tk !== token) return {};
      ui.status("The CPU raider is in. When he comes near, tap the arrows: last one in the green to tackle.");
      if (G.bonusAllowed(M, "B") && rnd() < 0.3) { await go(r, s * (BONUS + 0.2), gp(r).z * 0.7, 3); R.bonus = true; R.raid.rmode = "toe"; C.showMove("BONUS", r); await sleep(380); R.raid.rmode = "raid"; }
      const [lo, hi] = CPU_TOUCHES[difficulty];
      const want = Math.min(untouched().length, lo + Math.floor(rnd() * (hi - lo + 1)));
      for (let i = 0; i < want && !R.out; i++) {
        const tgt = nearestTo(untouched(), gp(r).x + s * 1.5, gp(r).z + (rnd() - 0.5) * 3);
        if (!tgt) break;
        const kind = R.counts.hand < LIMITS.hand ? (rnd() < 0.7 ? "hand" : "toe") : "toe";
        await approach(tgt, kind === "hand" ? 0.85 : 1.15);
        await touchAnim(kind, tgt); R.counts[kind]++;
        registerTouch(tgt, kind === "toe" ? "TOE TOUCH" : "HAND TOUCH");
        R.raid.target = null;
        const r2 = await tackleMoment(tgt);
        if (r2 === "done") return outcome();
        if (r2 === "home") break;
      }
      // on his way home: one more chance
      if (!R.out && !R.homeFree) {
        R.raid.rmode = "sprint"; await go(r, gp(r).x - s * 1.2, gp(r).z, 4, 1500);
        const d = nearestTo(untouched().length ? untouched() : defenders(), gp(r).x - s, gp(r).z);
        if (d) { const r2 = await tackleMoment(d, true); if (r2 === "done") return outcome(); }
      }
      if (!R.touched.size && !R.bonus && s * gp(r).x < BAULK + 0.1) await go(r, s * (BAULK + 0.3), gp(r).z * 0.6, 3);
      await goHome();
      return outcome();
    }
    // your tackle: Perfect = tackled · Early = he dodges and touches your diver · Late = he escapes · miss = escapes + touches your diver
    async function tackleMoment(touchedOne, last) {
      const r = R.raider;
      const diver = nearestTo(untouched().filter((x) => x !== touchedOne).length ? untouched().filter((x) => x !== touchedOne) : defenders(), gp(r).x, gp(r).z);
      if (!diver) return "home";
      const type = tackleType(diver), move = COUNTER[type];
      await windUp(diver);
      C.setSlow(true);
      const res = await sequence(`Tackle with #${diver.n} (${TACKLE[type].toLowerCase()})`, DIFF[difficulty].len);
      C.setSlow(false);
      if (res === "perfect") { await tackled(diver, type); R.out = type === "dash" ? "dash" : "tackle"; return "done"; }
      if (res === "early") { await special(move, diver); registerTouch(diver, SPECIAL[move] + " · TOUCH"); return last ? "home" : "continue"; }
      if (res === "late") { await sidestep(diver); R.homeFree = true; return "home"; }
      await sidestep(diver); registerTouch(diver, "TOUCH"); R.homeFree = true; return "home";
    }

    /* breath: the raider is out if it runs out in the opponent's half */
    C.onTick(() => { if (R && R.user && R.crossed) ui.raidTick(R, josh, breath()); });

    return {
      startMatch, stop, press,
      setCamera(mode) { camMode = mode; if (R) C.setAngle(mode === "chase" ? "chase" : "broadcast"); },
      get state() { return { M, R, josh, active: !!active }; }, LIMITS, DIFF
    };
  }
  window.KBSeq = { create, LIMITS, BREATH_MS };
})();
