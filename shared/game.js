/* Kabaddi match rules for the Play page (action raids). Pure logic, no DOM or 3D, so it can be tested on its own.
   The player is team "A" ("You"); the computer is team "B". Each side gets 5 raids; a tie goes to a Golden Raid each.

   A raid result (built by the action game from what actually happened on the court):
     { R, raider, touched: [defender numbers], bonus, raiderOut, how, tacklers: [numbers] }
   how: "tackle" | "dash" | "cant" (breath let go in the opponent's half) | "breath" | "clock" | "lobby" | "bounds" | "baulk" | "dod"
*/
(function (root) {
  const ALL = [1, 2, 3, 4, 5, 6, 7];
  const other = (t) => (t === "A" ? "B" : "A");
  const onCourt = (M, t) => ALL.filter((n) => !M[t].out.includes(n));
  const isDoOrDie = (M, t) => M.empty[t] >= 2;
  const bonusAllowed = (M, raidingTeam) => onCourt(M, other(raidingTeam)).length >= 6;
  const name = (t) => (t === "A" ? "You" : "CPU");

  function newMatch(opts = {}) {
    return {
      A: { score: 0, out: [] }, B: { score: 0, out: [] },
      raiding: "A", empty: { A: 0, B: 0 }, done: { A: 0, B: 0 }, raidsEach: opts.raidsEach || 5, golden: false, over: false,
      difficulty: opts.difficulty || "medium", lastRaid: {}, n: 0,
      stats: { A: { raidPts: 0, tacklePts: 0, allOut: 0, touches: 0, bonus: 0, specials: 0, best: 0, success: 0 }, B: { raidPts: 0, tacklePts: 0, allOut: 0, touches: 0, bonus: 0, specials: 0, best: 0, success: 0 } },
      log: []
    };
  }
  // next raider: whoever on court raided least recently
  const nextRaider = (M, t) => onCourt(M, t).slice().sort((a, b) => (M.lastRaid[t + a] || 0) - (M.lastRaid[t + b] || 0))[0];

  const HOW = { tackle: "tackled", dash: "dashed out of the field", cant: "lost the cant (took a breath)", breath: "ran out of breath", clock: "out of time (30 s)", lobby: "stepped into the lobby before contact", bounds: "went out of bounds", baulk: "came back without crossing the baulk line", dod: "failed the do-or-die" };

  // a technical point: the raider crossed the mid-line without chanting. The defence gets 1 and the raid is taken again.
  function technical(M, R) {
    const D = other(R); M[D].score += 1;
    const entry = { n: M.n, team: R, raider: "–", note: `Technical point: no chant before crossing · ${name(D)} +1 · raid again` };
    M.log.unshift(entry);
    return { note: entry.note, banner: `TECHNICAL POINT · +1 ${name(D).toUpperCase()}`, tone: "dark", entry };
  }

  function applyEvent(M, ev) {
    const R = ev.R, D = other(R), dod = isDoOrDie(M, R), nD = onCourt(M, D).length;
    const revive = (t, k) => M[t].out.splice(0, Math.min(k, M[t].out.length));
    const touched = [...new Set(ev.touched || [])].filter((n) => !M[D].out.includes(n));
    let note, banner, tone = "clay", revived = [], pts = { A: 0, B: 0 };
    M.lastRaid[R + ev.raider] = ++M.n;
    let raiderOut = !!ev.raiderOut;
    if (!raiderOut && !touched.length && !ev.bonus && dod) { raiderOut = true; ev = Object.assign({}, ev, { how: "dod" }); }
    if (raiderOut) {
      const superT = (ev.how === "tackle" || ev.how === "dash") && nD <= 3;
      const tp = superT ? 2 : 1;
      M[D].score += tp; pts[D] += tp;
      if (ev.how === "tackle" || ev.how === "dash") M.stats[D].tacklePts += tp;
      M[R].out.push(ev.raider); revived = revive(D, 1).map((n) => D + n);
      if (ev.bonus) { M[R].score += 1; pts[R] += 1; M.stats[R].raidPts += 1; M.stats[R].bonus++; }
      note = `${name(R)} #${ev.raider} ${HOW[ev.how] || "out"} · ${name(D)} +${tp}${superT ? " (Super Tackle)" : ""}${ev.bonus ? ` · bonus +1 ${name(R)}` : ""}`;
      banner = superT ? `SUPER TACKLE · +2 ${name(D).toUpperCase()}` : ev.how === "tackle" || ev.how === "dash" ? `TACKLE · +1 ${name(D).toUpperCase()}` : `OUT · +1 ${name(D).toUpperCase()}`;
      tone = "indigo"; M.empty[R] = 0;
    } else {
      const p = touched.length + (ev.bonus ? 1 : 0);
      if (p > 0) {
        M[R].score += p; pts[R] += p; M.stats[R].raidPts += p; M.stats[R].touches += touched.length; M.stats[R].success++;
        if (ev.bonus) M.stats[R].bonus++;
        M.stats[R].best = Math.max(M.stats[R].best, p);
        M[D].out.push(...touched); revived = revive(R, touched.length).map((n) => R + n);   // bonus points revive nobody
        const what = [touched.length ? `${touched.length} touch${touched.length > 1 ? "es" : ""}` : "", ev.bonus ? "bonus" : ""].filter(Boolean).join(" + ");
        note = `${name(R)} #${ev.raider}: ${what}${ev.stretch ? " (stretched to the line)" : ""} · ${name(R)} +${p}${p >= 3 ? " · Super Raid" : ""}`;
        banner = p >= 3 ? `SUPER RAID · +${p} ${name(R).toUpperCase()}` : `+${p} POINT${p > 1 ? "S" : ""} · ${name(R).toUpperCase()}`;
        tone = p >= 3 ? "gold" : "clay"; M.empty[R] = 0;
      } else {
        M.empty[R]++;
        note = `${name(R)} #${ev.raider}: empty raid${M.empty[R] === 2 ? ` · next ${name(R)} raid is do-or-die` : ""}`;
        banner = "EMPTY RAID"; tone = "dark";
      }
    }
    for (const t of ["A", "B"]) if (onCourt(M, t).length === 0) {
      const w = other(t); M[w].score += 2; pts[w] += 2; M.stats[w].allOut++; M[t].out = [];
      note += ` · ALL OUT +2 ${name(w)}`; banner = `ALL OUT · +2 ${name(w).toUpperCase()}`; tone = "gold";
    }
    if (revived.length) note += ` · revived ${revived.map((x) => name(x[0]) + " #" + x.slice(1)).join(", ")}`;
    M.done[R]++;
    M.raiding = D;
    if (M.done.A >= M.raidsEach && M.done.B >= M.raidsEach) {
      if (M.A.score === M.B.score && !M.golden) { M.golden = true; M.raidsEach += 1; note += " · tie: Golden Raid for each side"; }
      else M.over = true;
    }
    const entry = { n: M.n, team: R, raider: ev.raider, note, pts, raiderOut };
    M.log.unshift(entry);
    return { note, banner, tone, pts, revived, entry, raiderOut };
  }

  root.KBGame = { ALL, other, onCourt, isDoOrDie, bonusAllowed, nextRaider, newMatch, applyEvent, technical };
})(typeof window !== "undefined" ? window : globalThis);
