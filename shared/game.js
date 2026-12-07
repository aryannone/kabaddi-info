/* Kabaddi match engine for the Play page: Pro Kabaddi rules, tactical choices and a computer opponent.
   Pure logic (no DOM, no 3D), so it can be tested by simulating thousands of matches.
   The player is team "A" ("You"); the computer is team "B".

   Base odds follow PKL team stats (roughly 40–49% of raids successful, 30–38% empty, the rest tackled);
   every tactical choice shifts them. */
(function (root) {
  const ALL = [1, 2, 3, 4, 5, 6, 7];
  const other = (t) => (t === "A" ? "B" : "A");
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pick = (arr, rnd) => arr[Math.floor(rnd() * arr.length)];

  // Raider strengths by shirt number
  const TRAIT = { 1: "touch", 2: "escape", 3: "lungs", 4: "touch", 5: "escape", 6: "lungs", 7: "touch" };
  const TRAIT_LABEL = { touch: "Quick hands: more touches land", escape: "Escape artist: harder to tackle", lungs: "Big lungs: safest on do-or-die" };

  // Which escape beats which tackle
  const COUNTER = { ankle: "lion", thigh: "frog", block: "dubki", dash: "dubki", waist: "sprint" };

  // Zones are seen from the raider: left corner = defenders 1-2-3 side, right corner = 5-6-7 side
  const ZONE_ORDER = { left: [1, 2, 3, 4, 5, 6, 7], centre: [4, 3, 5, 2, 6, 1, 7], right: [7, 6, 5, 4, 3, 2, 1] };

  const OPTIONS = {
    zone: [["left", "Left corner"], ["centre", "Centre"], ["right", "Right corner"]],
    attack: [["hand", "Hand touch"], ["toe", "Toe touch"], ["scorpion", "Scorpion kick"]],
    aim: [["safe", "Safe: 1 touch"], ["bonus", "Bonus line"], ["greedy", "Greedy: 2–3 touches"]],
    escape: [["sprint", "Sprint"], ["dubki", "Dubki"], ["lion", "Lion jump"], ["frog", "Frog jump"]],
    formation: [["standard", "Standard"], ["aggressive", "Step up"], ["deep", "Sit deep"]],
    guard: [["left", "Left corner"], ["centre", "Centre"], ["right", "Right corner"]],
    tackle: [["ankle", "Ankle hold"], ["thigh", "Thigh hold"], ["waist", "Waist hold"], ["block", "Block"], ["dash", "Dash"]],
    risk: [["wait", "Wait for a mistake"], ["early", "Attack early"]]
  };

  function newMatch(opts = {}) {
    return {
      A: { score: 0, out: [] }, B: { score: 0, out: [] },
      raiding: "A", empty: { A: 0, B: 0 }, raids: 0,
      clock: 0, length: opts.length || 300, half: 1, halftimeDone: false, over: false,
      difficulty: opts.difficulty || "medium",
      lastRaid: {}, memory: { zone: { left: 0, centre: 0, right: 0 }, guard: { left: 0, centre: 0, right: 0 }, tackle: {}, escape: {} },
      stats: { A: { raidPts: 0, tacklePts: 0, raids: 0, success: 0, allOut: 0, best: null }, B: { raidPts: 0, tacklePts: 0, raids: 0, success: 0, allOut: 0, best: null } },
      log: []
    };
  }
  const onCourt = (M, t) => ALL.filter((n) => !M[t].out.includes(n));
  const isDoOrDie = (M, t) => M.empty[t] >= 2;
  const bonusAllowed = (M, t) => onCourt(M, other(t)).length >= 6;   // t = raiding team

  // Next raider suggestion: whoever on court raided least recently
  function nextRaider(M, t) {
    return onCourt(M, t).slice().sort((a, b) => (M.lastRaid[t + a] || 0) - (M.lastRaid[t + b] || 0))[0];
  }

  /* ---------------- computer decisions ---------------- */
  const most = (obj, keys) => keys.slice().sort((a, b) => (obj[b] || 0) - (obj[a] || 0))[0];
  const least = (obj, keys) => keys.slice().sort((a, b) => (obj[a] || 0) - (obj[b] || 0))[0];
  function cpuRaidPlan(M, rnd) {
    const t = "B", d = M.difficulty, lead = M.B.score - M.A.score, dod = isDoOrDie(M, t), bOk = bonusAllowed(M, t);
    const zones = ["left", "centre", "right"];
    let plan = { raider: nextRaider(M, t), zone: pick(zones, rnd), attack: pick(["hand", "toe", "scorpion"], rnd), aim: pick(bOk ? ["safe", "bonus", "greedy"] : ["safe", "greedy"], rnd), escape: pick(["sprint", "dubki", "lion", "frog"], rnd) };
    if (d === "easy") return plan;
    // medium and hard: play the match situation
    if (dod) plan.aim = bOk ? "bonus" : "safe";
    else if (lead >= 4) plan.aim = bOk && rnd() < 0.5 ? "bonus" : "safe";
    else if (lead <= -4) plan.aim = "greedy";
    else plan.aim = bOk && rnd() < 0.35 ? "bonus" : rnd() < 0.25 ? "greedy" : "safe";
    plan.attack = rnd() < 0.15 ? "scorpion" : rnd() < 0.5 ? "toe" : "hand";
    // pick the raider whose strength fits the plan
    const want = dod ? "lungs" : plan.aim === "greedy" ? "touch" : null;
    const fit = onCourt(M, t).filter((n) => TRAIT[n] === want);
    if (want && fit.length) plan.raider = fit[0];
    if (d === "hard") {
      // attack where you guard least, and pick the escape that beats your favourite tackle
      plan.zone = least(M.memory.guard, zones);
      const favT = most(M.memory.tackle, Object.keys(COUNTER));
      if (M.memory.tackle[favT]) plan.escape = COUNTER[favT];
    }
    return plan;
  }
  function cpuDefencePlan(M, rnd) {
    const t = "B", d = M.difficulty, n = onCourt(M, t).length;
    const zones = ["left", "centre", "right"];
    let plan = { formation: pick(["standard", "aggressive", "deep"], rnd), guard: pick(zones, rnd), tackle: pick(["ankle", "thigh", "waist", "block", "dash"], rnd), risk: pick(["wait", "early"], rnd) };
    if (d === "easy") return plan;
    plan.formation = n <= 3 ? "deep" : M.A.score - M.B.score >= 4 ? "aggressive" : "standard";
    plan.risk = n <= 3 ? "early" : n >= 6 && rnd() < 0.3 ? "early" : "wait";   // a super tackle is worth the gamble with few defenders
    if (d === "hard") {
      plan.guard = most(M.memory.zone, zones);
      const favE = most(M.memory.escape, ["sprint", "dubki", "lion", "frog"]);
      const safe = Object.keys(COUNTER).filter((k) => COUNTER[k] !== favE);   // a tackle your favourite escape does not beat
      plan.tackle = pick(safe, rnd);
    }
    return plan;
  }

  /* ---------------- resolve one raid ---------------- */
  // raid: { raider, zone, attack, aim, escape }  defence: { formation, guard, tackle, risk }
  function resolve(M, raid, def, rnd = Math.random) {
    const R = M.raiding, D = other(R), onD = onCourt(M, D), nD = onD.length, dod = isDoOrDie(M, R);
    const trait = TRAIT[raid.raider];
    let aim = raid.aim;
    if (aim === "bonus" && nD < 6) aim = "safe";                       // the bonus line is only live with 6+ defenders

    // chance the raider is caught
    let pT = 0.27 * (0.72 + 0.04 * nD);
    pT += { safe: -0.05, bonus: 0.0, greedy: 0.2 }[aim];          // going deep for several touches is how raiders get caught
    pT += raid.attack === "scorpion" ? 0.06 : raid.attack === "toe" ? 0.01 : 0;
    pT += raid.zone === def.guard ? 0.10 : -0.03;
    pT += { standard: 0, aggressive: 0.05, deep: -0.03 }[def.formation];
    pT += def.risk === "early" ? 0.05 : 0;
    pT *= COUNTER[def.tackle] === raid.escape ? 0.62 : 1.08;           // the right escape slips the tackle
    if (trait === "escape") pT *= 0.85;
    if (dod) pT += trait === "lungs" ? -0.02 : 0.04;
    // difficulty: the computer side plays a little better (or worse)
    const diff = { easy: -1, medium: 0, hard: 1 }[M.difficulty];
    pT += (R === "B" ? -0.05 : 0.05) * diff;
    pT = clamp(pT, 0.06, 0.75);

    // chance he comes back with nothing
    let pE = { safe: 0.46, bonus: 0.4, greedy: 0.34 }[aim];
    pE += { standard: 0, aggressive: -0.05, deep: 0.08 }[def.formation];
    pE += raid.attack === "scorpion" ? -0.06 : raid.attack === "toe" ? -0.02 : 0;
    pE += (R === "B" ? -0.03 : 0.03) * diff;
    if (trait === "touch") pE -= 0.08;
    pE = clamp(pE, 0.05, 0.7);

    const r = rnd();
    let kind;
    if (r < pT) kind = "tackle";
    else kind = rnd() < pE ? "empty" : "score";
    if (dod && kind === "empty") kind = "dodfail";

    let touches = 0, bonus = false;
    if (kind === "score") {
      if (aim === "safe") touches = rnd() < 0.88 ? 1 : 2;
      else if (aim === "greedy") { const q = rnd(); touches = q < 0.3 ? 1 : q < 0.8 ? 2 : q < 0.97 ? 3 : 4; }
      else { bonus = true; touches = rnd() < 0.3 ? 1 : 0; }
      if (raid.escape === "frog" && touches === 0) touches = 1;          // vaulting over a defender means a hand on his back: a touch
      touches = Math.min(touches, nD);
    } else if (kind === "tackle" && aim === "bonus" && rnd() < 0.4) bonus = true;   // over the bonus line before being caught: it still counts
    // touched defenders: the ones nearest the chosen zone
    const victims = ZONE_ORDER[raid.zone].filter((n) => onD.includes(n)).slice(0, touches);
    return { R, D, raider: raid.raider, kind, touches, bonus, victims, dod, nD, raid: Object.assign({}, raid, { aim }), def };
  }

  // apply the outcome: points, outs, revivals (first out, first in), all-out; returns a summary for the UI
  function apply(M, o, raidSeconds) {
    const { R, D } = o, revive = (t, k) => M[t].out.splice(0, Math.min(k, M[t].out.length));
    let pts = { [R]: 0, [D]: 0 }, revived = [], note, banner, tone = "clay", superT = false;
    const name = (t) => (t === "A" ? "You" : "CPU");
    M.lastRaid[R + o.raider] = M.raids + 1;
    M.stats[R].raids++;
    if (o.kind === "tackle") {
      superT = o.nD <= 3;
      const tp = superT ? 2 : 1;
      M[D].score += tp; pts[D] += tp; M.stats[D].tacklePts += tp;
      M[R].out.push(o.raider); revived = revive(D, 1).map((n) => D + n);
      if (o.bonus) { M[R].score += 1; pts[R] += 1; M.stats[R].raidPts += 1; }
      note = `${superT ? "Super Tackle" : "Tackled"}: ${name(D)} +${tp}${o.bonus ? ` · bonus +1 ${name(R)}` : ""}`;
      banner = superT ? `SUPER TACKLE · +2 ${name(D).toUpperCase()}` : `TACKLE · +1 ${name(D).toUpperCase()}`; tone = "indigo";
      M.empty[R] = 0;
    } else if (o.kind === "dodfail") {
      M[D].score += 1; pts[D] += 1; M.stats[D].tacklePts += 1;
      M[R].out.push(o.raider); revived = revive(D, 1).map((n) => D + n);
      note = `Do-or-die failed: raider out, ${name(D)} +1`; banner = `DO OR DIE FAILED · +1 ${name(D).toUpperCase()}`; tone = "indigo";
      M.empty[R] = 0;
    } else if (o.kind === "score") {
      const p = o.touches + (o.bonus ? 1 : 0);
      M[R].score += p; pts[R] += p; M.stats[R].raidPts += p; M.stats[R].success++;
      M[D].out.push(...o.victims); revived = revive(R, o.touches).map((n) => R + n);   // bonus points revive nobody
      const what = [o.touches ? `${o.touches} touch${o.touches > 1 ? "es" : ""}` : "", o.bonus ? "bonus" : ""].filter(Boolean).join(" + ");
      note = `${what}: ${name(R)} +${p}${p >= 3 ? " · Super Raid" : ""}`;
      banner = p >= 3 ? `SUPER RAID · +${p} ${name(R).toUpperCase()}` : `+${p} POINT${p > 1 ? "S" : ""} · ${name(R).toUpperCase()}`;
      tone = p >= 3 ? "gold" : "clay";
      const best = M.stats[R].best;
      if (!best || p > best.pts) M.stats[R].best = { pts: p, desc: what };
      M.empty[R] = 0;
    } else {
      M.empty[R]++;
      note = `Empty raid${M.empty[R] === 2 ? ` · next ${name(R)} raid is do-or-die` : ""}`;
      banner = "EMPTY RAID"; tone = "dark";
    }
    let allOut = null;
    for (const t of ["A", "B"]) if (onCourt(M, t).length === 0) {
      const w = other(t); M[w].score += 2; pts[w] += 2; M.stats[w].allOut++; M[t].out = [];
      allOut = w; note += ` · ALL OUT +2 ${name(w)}`; banner = `ALL OUT · +2 ${name(w).toUpperCase()}`; tone = "gold";
    }
    if (revived.length) note += ` · revived ${revived.map((x) => (x[0] === "A" ? "You" : "CPU") + " #" + x.slice(1)).join(", ")}`;
    // remember habits (the hard computer reads them)
    if (R === "A") { M.memory.zone[o.raid.zone]++; M.memory.escape[o.raid.escape] = (M.memory.escape[o.raid.escape] || 0) + 1; }
    else { M.memory.guard[o.def.guard]++; M.memory.tackle[o.def.tackle] = (M.memory.tackle[o.def.tackle] || 0) + 1; }
    M.raids++;
    M.clock = Math.min(M.length, M.clock + (raidSeconds || 0));
    const entry = { n: M.raids, team: R, raider: o.raider, kind: o.kind, note, pts };
    M.log.unshift(entry);
    M.raiding = D;
    if (!M.halftimeDone && M.clock >= M.length / 2) { M.half = 2; M.halftimeDone = true; entry.halftime = true; }
    if (M.clock >= M.length) M.over = true;          // the raid in progress at the buzzer is completed, then full time
    return { note, banner, tone, pts, allOut, revived, superTackle: superT, entry };
  }

  // How long a raid takes in match time (seconds): touches and tackles take longer than an empty raid
  function raidDuration(o, rnd = Math.random) {
    const base = { empty: 13, dodfail: 14, score: 16, tackle: 15 }[o.kind];
    return Math.round(clamp(base + (o.touches || 0) * 2 + (rnd() - 0.5) * 6, 8, 30));
  }

  root.KBGame = { ALL, TRAIT, TRAIT_LABEL, COUNTER, OPTIONS, newMatch, onCourt, other, isDoOrDie, bonusAllowed, nextRaider, cpuRaidPlan, cpuDefencePlan, resolve, apply, raidDuration };
})(typeof window !== "undefined" ? window : globalThis);
