/* Interactive widgets shared by both site versions. Plain JS, no dependencies. */
(function () {
  const KB = window.KB;
  const $ = (s, r = document) => r.querySelector(s);
  const h = (html) => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const sec = (id) => KB.sections.find((s) => s.id === id);

  const W = {};
  W.sec = sec;
  W.h = h;

  W.head = (s) => `<div class="sec-head"><span class="eyebrow"><span class="sec-num">${String(s.n).padStart(2, "0")}</span>&nbsp;·&nbsp;${esc(s.kicker)}</span><h2>${esc(s.title)}</h2></div>`;
  W.points = (s) => s.points ? `<ul class="points">${s.points.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>` : "";
  W.more = (s, label = "Read the full rules") => s.more ? `<details class="more"><summary>${label}</summary><div class="body">${s.more}</div></details>` : "";

  W.scoringTable = (s) => `<div class="tbl-wrap"><table class="tbl"><thead><tr>${s.table.head.map((x) => `<th>${x}</th>`).join("")}</tr></thead><tbody>${
    s.table.rows.map((r) => `<tr><td><b>${r[0]}</b></td><td class="mono">${r[1]}</td><td>${r[2]}</td><td><span class="tag ${r[3] === "Pro Kabaddi" ? "pkl" : ""}">${r[3]}</span></td></tr>`).join("")
  }</tbody></table></div>`;

  /* ---------------- Cant game: hold to chant ---------------- */
  W.cantGame = (root, hooks = {}) => {
    const half = 6.5, BREATH = 5.0, SPEED = 3.0, START = -2;
    const depths = { baulk: [4.05, "Touch at the baulk line"], bonus: [5.05, "Go for the bonus"], corner: [6.2, "Chase the corner"] };
    let depth = "bonus";
    const pct = (m) => ((m + half) / (2 * half)) * 100;
    root.innerHTML = `
      <div class="widget-title"><span>Try it: one breath raid</span><span>breath: ${BREATH.toFixed(1)} s</span></div>
      <div class="seg" role="group" aria-label="Raid depth">${Object.entries(depths).map(([k, v]) => `<button type="button" data-d="${k}" aria-pressed="${k === depth}">${v[1]}</button>`).join("")}</div>
      <div class="cant-track" aria-hidden="true">
        <div class="midl"></div>
        <div class="bl" style="left:${pct(3.75)}%"></div><div class="bl bonus" style="left:${pct(4.75)}%"></div>
        <div class="cant-raider" style="left:${pct(START)}%"></div>
      </div>
      <div class="raid-row mono muted" style="font-size:.7rem;justify-content:space-between"><span>Your half</span><span>Mid</span><span>Baulk · <span style="color:var(--gold)">Bonus</span></span></div>
      <div class="breath" aria-label="Breath remaining"><i></i></div>
      <div class="chant" aria-live="off"></div>
      <div class="raid-row"><button type="button" class="btn hold-btn" id="cantHold">Press &amp; hold to chant “Kabaddi”</button></div>
      <div class="verdict" aria-live="polite">Hold the button. Let go before you're back across the mid-line and you lose the cant.</div>`;
    const raider = $(".cant-raider", root), bar = $(".breath i", root), chant = $(".chant", root), verdict = $(".verdict", root), btn = $("#cantHold", root);
    root.querySelectorAll("[data-d]").forEach((b) => b.addEventListener("click", () => {
      depth = b.dataset.d; root.querySelectorAll("[data-d]").forEach((x) => x.setAttribute("aria-pressed", x === b));
    }));
    let raf = 0, t0 = 0, tl = 0, running = false, pos = START, dir = 1, bonus = false;
    const set = (m) => { pos = m; raider.style.left = pct(m) + "%"; hooks.onMove && hooks.onMove(m); };
    const end = (ok, msg) => {
      running = false; cancelAnimationFrame(raf); btn.classList.remove("active");
      verdict.className = "verdict " + (ok ? "ok" : "bad"); verdict.textContent = msg;
      hooks.onEnd && hooks.onEnd(ok);
      setTimeout(() => { if (!running) { set(START); bar.style.width = "100%"; bar.style.background = ""; } }, 1800);
    };
    const tick = (now) => {
      const t = (now - t0) / 1000, target = depths[depth][0];
      const left = Math.max(0, 1 - t / BREATH);
      bar.style.width = left * 100 + "%";
      bar.style.background = left < .25 ? "var(--bad)" : left < .5 ? "var(--saffron)" : "";
      chant.textContent = "KABADDI-".repeat(Math.floor(t * 2.6) + 1).slice(0, 80);
      const dt = Math.min(0.25, (now - tl) / 1000); tl = now;
      let m = pos + dir * SPEED * dt;
      if (dir > 0 && m >= target) { dir = -1; m = target; }
      if (m > 4.75 && !bonus) bonus = true;
      set(m);
      if (dir < 0 && m < 0) return end(true, `Safe! Back across the mid-line in ${t.toFixed(1)} s with the cant unbroken${bonus ? " · +1 bonus point (if 6+ defenders were on court)" : ""}.`);
      if (left <= 0) return end(false, "Out of breath in the opponent's half. Cant lost: the raider is OUT (Rule 37) and the defenders score 1.");
      raf = requestAnimationFrame(tick);
    };
    const start = (e) => {
      e.preventDefault(); if (running) return;
      running = true; dir = 1; bonus = false; set(START); t0 = tl = performance.now(); btn.classList.add("active");
      verdict.className = "verdict"; verdict.textContent = "Chanting… keep holding!";
      hooks.onStart && hooks.onStart(); raf = requestAnimationFrame(tick);
    };
    const stop = () => {
      if (!running) return;
      if (pos > 0) end(false, "You took a breath in the opponent's half. Loss of cant: the raider is OUT (Rule 37).");
      else end(true, "Back home. Raid complete.");
    };
    btn.addEventListener("pointerdown", start);
    ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => btn.addEventListener(ev, stop));
    btn.addEventListener("keydown", (e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) start(e); });
    btn.addEventListener("keyup", (e) => { if (e.key === " " || e.key === "Enter") stop(); });
  };

  /* ---------------- Scoreboard simulator ---------------- */
  W.scoreSim = (root, hooks = {}) => {
    const fresh = () => ({ A: { score: 0, out: [] }, B: { score: 0, out: [] }, raiding: "A", empty: { A: 0, B: 0 }, log: [] });
    let S = fresh(), touches = 1, bonus = false;
    const on = (t) => [1, 2, 3, 4, 5, 6, 7].filter((n) => !S[t].out.includes(n));
    const other = (t) => (t === "A" ? "B" : "A");
    root.innerHTML = `
      <div class="grp">
        <div class="grp-head"><span class="grp-label">Scoreboard</span><button type="button" class="ibtn" data-reset title="Reset match" aria-label="Reset match">↻</button></div>
        <div class="sb-box">
          <div class="sb">
            <div class="sb-team a"><span class="sb-name">Team A</span><span class="sb-score" data-s="A">0</span><div class="dots" data-d="A"></div></div>
            <div class="sb-mid" data-raid></div>
            <div class="sb-team b"><span class="sb-name">Team B</span><span class="sb-score" data-s="B">0</span><div class="dots" data-d="B"></div></div>
          </div>
          <div class="sb-queues"><span class="queue" data-q="A"></span><span class="queue" data-q="B"></span></div>
          <div class="flash" aria-live="polite"></div>
        </div>
      </div>
      <div class="grp raid-ctrl">
        <span class="grp-label">Next raid</span>
        <div class="rlist">
          <div class="rrow static"><b>Touches</b><span class="stepper"><button type="button" data-t="-1" aria-label="Fewer touches">−</button><output data-touch>1</output><button type="button" data-t="1" aria-label="More touches">+</button></span></div>
          <label class="rrow"><b>Crossed the bonus line</b><input type="checkbox" class="tog" id="simBonus"></label>
        </div>
        <span class="grp-label">How it ends</span>
        <div class="rlist">
          <button type="button" class="rrow" data-o="safe"><i class="play-ic"></i><b>Raider returns safely</b></button>
          <button type="button" class="rrow" data-o="tackle"><i class="play-ic"></i><b>Defenders tackle the raider</b></button>
        </div>
      </div>
      <div class="grp"><span class="grp-label">Raid log</span><div class="log" aria-live="polite"></div></div>`;
    const log = $(".log", root), flash = $(".flash", root), bonusBox = $("#simBonus", root);
    const say = (html) => { S.log.unshift(html); log.innerHTML = S.log.slice(0, 8).map((x) => `<div>${x}</div>`).join(""); };
    const revive = (t, n) => { const back = S[t].out.splice(0, Math.min(n, S[t].out.length)); return back; };
    const render = () => {
      for (const t of ["A", "B"]) {
        $(`[data-s="${t}"]`, root).textContent = S[t].score;
        $(`[data-d="${t}"]`, root).innerHTML = [1, 2, 3, 4, 5, 6, 7].map((n) => `<span class="dot ${S[t].out.includes(n) ? "out" : ""}">${n}</span>`).join("");
        $(`[data-q="${t}"]`, root).textContent = S[t].out.length ? "Block: " + S[t].out.map((n) => "P" + n).join(" → ") : "All 7 on court";
      }
      const R = S.raiding, D = other(R), dod = S.empty[R] >= 2;
      $("[data-raid]", root).innerHTML = `Team ${R}<br>raiding${dod ? `<br><b style="color:var(--bad)">DO-OR-DIE</b>` : ""}`;
      const maxT = Math.min(on(D).length, 7);
      if (touches > maxT) touches = maxT;
      $("[data-touch]", root).textContent = touches;
      const bonusOk = on(D).length >= 6;
      bonusBox.disabled = !bonusOk; if (!bonusOk) bonusBox.checked = false;
      bonusBox.parentElement.title = bonusOk ? "" : "Bonus line is only active with 6+ defenders on court";
      bonusBox.parentElement.classList.toggle("off", !bonusOk);
      hooks.onChange && hooks.onChange(S);
    };
    const lonaCheck = () => {
      for (const t of ["A", "B"]) if (on(t).length === 0) {
        const o = other(t); S[o].score += 2; S[t].out = [];
        flash.textContent = `ALL OUT! Team ${o} +2 · Team ${t} fully revived`;
        say(`<b>All-Out (Lona)</b>: all 7 of Team ${t} were out. Team ${o} gets 2 extra points and all 7 return.`);
      }
    };
    const raid = (outcome) => {
      const R = S.raiding, D = other(R), dod = S.empty[R] >= 2;
      const raider = on(R)[0]; const b = bonusBox.checked ? 1 : 0;
      flash.textContent = "";
      if (outcome === "tackle") {
        const superT = on(D).length <= 3, pts = superT ? 2 : 1;
        S[D].score += pts; S[R].out.push(raider); const back = revive(D, 1);
        S[R].score += b;
        say(`${superT ? "<b>Super Tackle!</b> Only " + on(D).length + " defenders on court, so 2 points" : "<b>Tackle</b>: 1 point"} to Team ${D}. Raider P${raider} out.${b ? " Bonus still counts: +1 Team " + R + "." : ""}${back.length ? ` P${back[0]} revived.` : ""}`);
        if (superT) flash.textContent = "Super Tackle";
        S.empty[R] = 0;
      } else {
        const pts = touches + b;
        if (pts === 0) {
          if (dod) {
            S[R].out.push(raider); S[D].score += 1; const back = revive(D, 1);
            say(`<b>Failed Do-or-Die</b>: P${raider} out, Team ${D} +1${back.length ? `, P${back[0]} revived` : ""}.`);
            S.empty[R] = 0;
          } else { S.empty[R]++; say(`<b>Empty raid</b> by Team ${R} (${S.empty[R]} in a row).${S.empty[R] === 2 ? " Next raid is Do-or-Die." : ""}`); }
        } else {
          S[R].score += pts;
          const hit = on(D).slice(0, touches); S[D].out.push(...hit);
          const back = revive(R, touches);
          say(`<b>Successful raid</b>: ${touches} touch${touches === 1 ? "" : "es"}${b ? " + 1 bonus" : ""} = ${pts} pt${pts > 1 ? "s" : ""} to Team ${R}.${hit.length ? ` Defenders ${hit.map((n) => "P" + n).join(", ")} out.` : ""}${back.length ? ` Revived: ${back.map((n) => "P" + n).join(", ")}.` : ""}${b && !touches ? " Bonus points do not revive." : ""}`);
          if (pts >= 3) flash.textContent = "Super Raid · " + pts + " points";
          S.empty[R] = 0;
        }
      }
      lonaCheck();
      S.raiding = D; bonusBox.checked = false; render();
      hooks.onRaid && hooks.onRaid(outcome, S);
    };
    root.querySelectorAll("[data-t]").forEach((b) => b.addEventListener("click", () => { touches = Math.max(0, touches + +b.dataset.t); render(); }));
    root.querySelectorAll("[data-o]").forEach((b) => b.addEventListener("click", () => raid(b.dataset.o)));
    $("[data-reset]", root).addEventListener("click", () => { S = fresh(); touches = 1; flash.textContent = ""; log.innerHTML = ""; render(); });
    say("Set how many defenders the raider touches, then pick how the raid ends. Teams alternate raids automatically.");
    render();
    return { get state() { return S; } };
  };

  /* ---------------- Revival demo (first out, first in) ---------------- */
  W.revivalDemo = (root, hooks = {}) => {
    const steps = [
      { court: [1, 2, 3, 4, 5, 6, 7], block: [], msg: "Team A starts with all seven players on court." },
      { court: [4, 5, 6, 7], block: [1, 2, 3], msg: "P1, P2 and P3 are put out, in that order. They wait in the sitting block." },
      { court: [1, 2, 4, 5, 6, 7], block: [3], msg: "Team A scores 2 touch points, so 2 players are revived: P1 and P2, the first two out. P3 stays out." },
      { court: [1, 2, 4, 5, 6, 7], block: [3], msg: "Team A then scores a bonus point. Bonus points revive nobody, so P3 still waits." },
      { court: [1, 2, 3, 4, 5, 6, 7], block: [], msg: "A successful tackle also revives one player. P3 is back." }
    ];
    let i = 0;
    root.innerHTML = `<div class="widget-title"><span>Revival, step by step</span><span class="mono" data-step></span></div>
      <div class="bench"><span class="lbl">Court</span><div class="row" data-court></div><span class="lbl">Sitting block</span><div class="row" data-block></div></div>
      <p data-msg style="min-height:3em"></p>
      <div class="raid-row"><button type="button" class="btn sm" data-prev>Back</button><button type="button" class="btn sm primary" data-next>Next step</button></div>`;
    let prevCourt = [];
    const draw = () => {
      const s = steps[i];
      $("[data-court]", root).innerHTML = s.court.map((n) => `<span class="chip ${prevCourt.includes(n) ? "" : "new"}">P${n}</span>`).join("");
      $("[data-block]", root).innerHTML = s.block.map((n) => `<span class="chip" style="opacity:.55">P${n}</span>`).join("") || `<span class="muted" style="font-size:.8rem">empty</span>`;
      $("[data-msg]", root).textContent = s.msg; $("[data-step]", root).textContent = `${i + 1} / ${steps.length}`;
      $("[data-prev]", root).disabled = i === 0; $("[data-next]", root).textContent = i === steps.length - 1 ? "Start over" : "Next step";
      prevCourt = s.court; hooks.onStep && hooks.onStep(s);
    };
    $("[data-next]", root).addEventListener("click", () => { i = (i + 1) % steps.length; if (i === 0) prevCourt = []; draw(); });
    $("[data-prev]", root).addEventListener("click", () => { i = Math.max(0, i - 1); draw(); });
    draw();
  };

  /* ---------------- All-Out demo ---------------- */
  W.allOutDemo = (root, hooks = {}) => {
    let out = 0, score = 0, busy = false;
    root.innerHTML = `<div class="widget-title"><span>Make an All-Out</span><span class="mono">Team A <b data-sc>0</b></span></div>
      <div class="bench"><span class="lbl">Team B court</span><div class="row" data-court></div><span class="lbl">Sitting block</span><div class="row" data-block></div></div>
      <div class="flash" aria-live="polite"></div>
      <div class="raid-row"><button type="button" class="btn primary" data-go>Put out the next defender</button></div>`;
    const draw = () => {
      $("[data-court]", root).innerHTML = Array.from({ length: 7 - out }, (_, k) => `<span class="chip b">P${out + k + 1}</span>`).join("") || `<span class="muted" style="font-size:.8rem">empty</span>`;
      $("[data-block]", root).innerHTML = Array.from({ length: out }, (_, k) => `<span class="chip b" style="opacity:.55">P${k + 1}</span>`).join("");
      $("[data-sc]", root).textContent = score; hooks.onChange && hooks.onChange(out);
    };
    $("[data-go]", root).addEventListener("click", () => {
      if (busy) return; out++; score++;
      const f = $(".flash", root); f.textContent = `+1 · ${7 - out} left`;
      if (out === 7) {
        busy = true; score += 2; f.textContent = "ALL OUT! +2 Lona points";
        draw();
        setTimeout(() => { out = 0; f.textContent = "All seven revived. The match continues."; busy = false; draw(); }, 1600);
        return;
      }
      draw();
    });
    draw();
  };

  /* ---------------- Fouls & referee cards ---------------- */
  W.fouls = (root, s) => {
    root.innerHTML = `<div class="foul-grid">${s.fouls.map(([n, d]) => `<button type="button" class="foul" aria-expanded="false"><b>${n}</b><span>${d}</span></button>`).join("")}</div>
      <div class="widget"><div class="widget-title"><span>Referee cards · Pro Kabaddi</span><span class="tag pkl">PKL</span></div>
      <div class="raid-row" style="gap:1.4rem;align-items:flex-end"><div class="ref-cards">${s.cards.map((c) => `<button type="button" class="rcard ${c.c}" aria-pressed="false" data-w="${esc(c.what)}">${c.name}</button>`).join("")}</div>
      <p data-card class="verdict" style="flex:1;min-width:160px">Pick a card to see what it means.</p></div></div>`;
    root.querySelectorAll(".foul").forEach((b) => b.addEventListener("click", () => b.setAttribute("aria-expanded", b.getAttribute("aria-expanded") !== "true")));
    root.querySelectorAll(".rcard").forEach((b) => b.addEventListener("click", () => {
      root.querySelectorAll(".rcard").forEach((x) => x.setAttribute("aria-pressed", x === b));
      $("[data-card]", root).innerHTML = `<b>${b.textContent}:</b> ${b.dataset.w}`;
    }));
  };

  /* ---------------- Achievements ---------------- */
  W.achievements = (root, s) => {
    const a = s.asian, cell = (v) => `<span class="medal ${v || "none"}" title="${v === "IND" ? "India gold" : v === "IRI" ? "Iran gold" : "No women's event"}">${v === "IND" ? "IND" : v === "IRI" ? "IRI" : ""}</span>`;
    root.innerHTML = `<div class="widget"><div class="widget-title"><span>Asian Games gold medallists</span><span><span class="medal IND" style="display:inline-grid;width:12px;height:12px;vertical-align:middle"></span> India &nbsp;<span class="medal IRI" style="display:inline-grid;width:12px;height:12px;vertical-align:middle"></span> Iran</span></div>
      <div class="tbl-wrap"><div class="medal-strip" style="min-width:420px">
        <span></span>${a.years.map((y) => `<span class="yr">${y}</span>`).join("")}
        <span class="rl">Men</span>${a.men.map(cell).join("")}
        <span class="rl">Women</span>${a.women.map(cell).join("")}
      </div></div>
      <p class="note">Seven men's golds in a row, 1990–2014. The women's event began in 2010.</p></div>
      <div class="finals">${s.finals.map((f) => `<div class="final"><small>${f.label}</small><span class="sc">${f.score}</span><b>${f.vs}</b><small>${f.date}</small></div>`).join("")}</div>`;
  };

  /* ---------------- IPL comparison ---------------- */
  W.ipl = (root, s) => {
    root.innerHTML = `<div class="vs-list">${s.factors.map(([t, c, k]) => `<div class="vs"><h4>${t}</h4><p class="c">${c}</p><p class="k">${k}</p></div>`).join("")}</div>`;
  };

  /* ---------------- Contributors timeline ---------------- */
  W.contributors = (root, s) => {
    const T = s.timeline, y0 = 1930, y1 = 2020, x = (y) => ((y - y0) / (y1 - y0)) * 100;
    root.innerHTML = `<div class="widget tl"><div class="widget-title"><span>Milestones, 1936 → 2014</span><span>tap a point</span></div>
      <div class="tl-bar">${T.map(([y], i) => `<button type="button" class="tl-pt" style="left:${x(y)}%" aria-label="${y}" data-i="${i}" aria-pressed="${i === 0}"></button>`).join("")}</div>
      <div class="tl-labels">${T.filter((_, i) => i % 2 === 0 || i === T.length - 1).map(([y]) => `<span style="left:${x(y)}%">${y}</span>`).join("")}</div>
      <div class="tl-out"><span class="y" data-y></span><span data-t></span></div></div>
      <div class="org-grid">${s.orgs.map(([n, y, d]) => `<div class="org"><b>${n}</b>${y ? `<span class="tag">${y}</span>` : ""}<span>${d}</span></div>`).join("")}</div>`;
    const show = (i) => { $("[data-y]", root).textContent = T[i][0]; $("[data-t]", root).textContent = T[i][1]; root.querySelectorAll(".tl-pt").forEach((b) => b.setAttribute("aria-pressed", +b.dataset.i === i)); };
    root.querySelectorAll(".tl-pt").forEach((b) => { b.addEventListener("click", () => show(+b.dataset.i)); b.addEventListener("mouseenter", () => show(+b.dataset.i)); });
    show(0);
  };

  /* ---------------- Women ---------------- */
  W.women = (root, s) => {
    root.innerHTML = `<div class="people">${s.people.map(([n, r, a]) => `<div class="person"><span class="av">${n.split(" ").map((w) => w[0]).filter((c) => /[A-Z]/.test(c)).slice(0, 2).join("")}</span><b>${n}</b><small>${r}</small>${a ? `<span class="tag">${a}</span>` : ""}</div>`).join("")}</div>
      <div class="widget"><div class="widget-title"><span>Indian women's team</span><span>major titles</span></div><div class="record">${s.record.map(([y, e, r]) => `<div><span class="mono">${y}</span><span>${e}</span><span class="pill ${r}">${r}</span></div>`).join("")}</div></div>`;
  };

  /* ---------------- Strategies ---------------- */
  W.strategies = (root, s) => {
    root.innerHTML = `<div class="widget"><div class="widget-title"><span>Build a growth plan</span><span data-c>0 / ${s.strategies.length}</span></div>
      <div class="meter"><i></i></div>
      <div class="strat">${s.strategies.map(([t, d], i) => `<label><input type="checkbox" id="strat${i}"><b>${t}</b><span>${d}</span></label>`).join("")}</div>
      <p class="note" data-done>Tick each strategy to see what it involves.</p></div>`;
    const upd = () => {
      const n = root.querySelectorAll(".strat input:checked").length;
      $(".meter i", root).style.width = (n / s.strategies.length) * 100 + "%";
      $("[data-c]", root).textContent = `${n} / ${s.strategies.length}`;
      $("[data-done]", root).textContent = n === s.strategies.length ? "That's the full plan from the report: heritage plus modern sports entertainment." : "Tick each strategy to see what it involves.";
    };
    root.querySelectorAll(".strat input").forEach((c) => c.addEventListener("change", upd));
  };

  /* ---------------- 2D court diagram ---------------- */
  W.courtSVG = (root, hooks = {}) => {
    let cat = "men";
    root.innerHTML = `<div class="widget-title"><span>Court diagram · tap any zone</span>
      <span class="seg" role="group" aria-label="Category">${Object.entries(KB.courts).map(([k, c]) => `<button type="button" data-c="${k}" aria-pressed="${k === cat}">${c.label}</button>`).join("")}</span></div>
      <div class="tbl-wrap" data-svg></div>
      <div class="verdict" data-info style="font-weight:400"><b>Tap a line or zone.</b></div>`;
    const draw = () => {
      const c = KB.courts[cat], half = c.L / 2, lob = (c.W - c.inner) / 2, S = 46, pad = 34;
      const blockGap = 2, bw = 1, totalL = c.L + 2 * (blockGap + bw);
      const Wpx = totalL * S + pad * 2, Hpx = c.W * S + pad * 2 + 30;
      const X = (m) => pad + (m + totalL / 2) * S, Y = (m) => pad + (m + c.W / 2) * S;
      const zone = (key, inner) => `<g class="z" data-z="${key}" tabindex="0" role="button" aria-label="${KB.zones[key][0]}">${inner}</g>`;
      const line = (x1, y1, x2, y2, col = "#fff", w = 3) => `<line x1="${X(x1)}" y1="${Y(y1)}" x2="${X(x2)}" y2="${Y(y2)}" stroke="${col}" stroke-width="${w}"/>`;
      const hit = (x1, y1, x2, y2) => `<line x1="${X(x1)}" y1="${Y(y1)}" x2="${X(x2)}" y2="${Y(y2)}" stroke="transparent" stroke-width="18"/>`;
      const dim = (x1, x2, y, txt) => `<g font-family="Barlow Semi Condensed, sans-serif" font-size="11" fill="var(--muted)"><line x1="${X(x1)}" y1="${Y(y)}" x2="${X(x2)}" y2="${Y(y)}" stroke="var(--muted)" stroke-width="1" marker-start="url(#ar)" marker-end="url(#ar)"/><text x="${(X(x1) + X(x2)) / 2}" y="${Y(y) - 5}" text-anchor="middle">${txt}</text></g>`;
      let svg = `<svg class="court-svg" viewBox="0 0 ${Wpx} ${Hpx}" style="min-width:560px" role="img" aria-label="Kabaddi court diagram">
        <defs><marker id="ar" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="var(--muted)"/></marker></defs>`;
      // halves
      svg += zone("half", `<rect x="${X(-half)}" y="${Y(-c.W / 2)}" width="${half * S}" height="${c.W * S}" fill="var(--mat)"/><rect x="${X(0)}" y="${Y(-c.W / 2)}" width="${half * S}" height="${c.W * S}" fill="var(--mat)"/>`);
      // lobbies
      svg += zone("lobby", `<rect x="${X(-half)}" y="${Y(-c.W / 2)}" width="${c.L * S}" height="${lob * S}" fill="var(--clay)" opacity=".55"/><rect x="${X(-half)}" y="${Y(c.inner / 2)}" width="${c.L * S}" height="${lob * S}" fill="var(--clay)" opacity=".55"/>`);
      // blocks
      svg += zone("block", [-1, 1].map((s) => `<rect x="${X(s * (half + blockGap) + (s < 0 ? -bw : 0))}" y="${Y(-c.inner / 2)}" width="${bw * S}" height="${c.inner * S}" fill="var(--surface-2)" stroke="var(--muted)" stroke-dasharray="4 3"/>`).join(""));
      // lines
      svg += zone("end", [-1, 1].map((s) => hit(s * half, -c.W / 2, s * half, c.W / 2) + line(s * half, -c.W / 2, s * half, c.W / 2)).join("") + line(-half, -c.W / 2, half, -c.W / 2) + line(-half, c.W / 2, half, c.W / 2) + line(-half, -c.inner / 2, half, -c.inner / 2, "#fff", 2) + line(-half, c.inner / 2, half, c.inner / 2, "#fff", 2));
      svg += zone("baulk", [-1, 1].map((s) => hit(s * c.baulk, -c.inner / 2, s * c.baulk, c.inner / 2) + line(s * c.baulk, -c.inner / 2, s * c.baulk, c.inner / 2)).join(""));
      const bo = c.baulk + c.bonus;
      svg += zone("bonus", [-1, 1].map((s) => hit(s * bo, -c.inner / 2, s * bo, c.inner / 2) + line(s * bo, -c.inner / 2, s * bo, c.inner / 2, "var(--gold)", 3)).join(""));
      svg += zone("mid", hit(0, -c.W / 2, 0, c.W / 2) + line(0, -c.W / 2, 0, c.W / 2, "var(--ink)", 4));
      // dims
      const dy = c.W / 2 + 0.45;
      svg += dim(0, c.baulk, dy, `${c.baulk.toFixed(2)} m`) + dim(c.baulk, bo, dy, `${c.bonus.toFixed(2)}`) + dim(bo, half, dy, `${c.end.toFixed(2)} m`);
      svg += `<text x="${X(-c.baulk / 2)}" y="${Y(0) + 7}" text-anchor="middle" font-family="Barlow Condensed, sans-serif" font-weight="800" font-size="22" fill="rgba(255,255,255,.75)">TEAM A</text><text x="${X(c.baulk / 2)}" y="${Y(0) + 7}" text-anchor="middle" font-family="Barlow Condensed, sans-serif" font-weight="800" font-size="22" fill="rgba(255,255,255,.75)">TEAM B</text>`;
      svg += `<text x="${X(0)}" y="${pad - 10}" text-anchor="middle" font-family="Barlow Semi Condensed, sans-serif" font-size="11" fill="var(--muted)">${c.L} m × ${c.W} m incl. 1 m lobbies</text></svg>`;
      $("[data-svg]", root).innerHTML = svg;
      root.querySelectorAll(".z").forEach((g) => {
        const show = () => { const [n, d] = KB.zones[g.dataset.z]; $("[data-info]", root).innerHTML = `<b>${n}.</b> ${d}`; hooks.onZone && hooks.onZone(g.dataset.z); };
        g.addEventListener("click", show); g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); show(); } });
      });
    };
    root.querySelectorAll("[data-c]").forEach((b) => b.addEventListener("click", () => { cat = b.dataset.c; root.querySelectorAll("[data-c]").forEach((x) => x.setAttribute("aria-pressed", x === b)); draw(); }));
    draw();
  };

  W.refs = () => `<ol class="refs">${KB.refs.map(([t, u]) => `<li>${u ? `<a href="${u}" target="_blank" rel="noopener">${t}</a>` : t}</li>`).join("")}</ol>`;

  window.KBW = W;
})();
