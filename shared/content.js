/* Kabaddi site content — condensed from the three research documents:
   1) Verified Sports Research Brief (points 1–4)
   2) Research Contribution, points 5–9
   3) Development Report 2026 (points 10–13)                                  */
window.KB = {
  hero: {
    eyebrow: "A 4,000-year-old contact sport, explained by playing it",
    title: "Kabaddi",
    deva: "कबड्डी",
    lede: "One breath. One raider. Seven defenders. No ball, no bat and no pads. Explore the court, run a raid and keep score as you scroll.",
    stats: [
      { v: "7", l: "players on court per side" },
      { v: "13 × 10 m", l: "senior men's court, incl. lobbies" },
      { v: "30 s", l: "raid clock" },
      { v: "40 min", l: "two halves of 20" }
    ]
  },

  sections: [
    {
      id: "what", n: 1, kicker: "Origins", title: "What is Kabaddi?",
      points: [
        "A full-contact team sport from ancient India with over 4,000 years of documented history.",
        "Squads of 12: 7 on court, up to 5 substitutes on the bench.",
        "40 minutes: two 20-minute halves with a 5-minute break. Teams switch sides at halftime.",
        "Two 30-second time-outs per team, per half.",
        "Demonstration sport at the 1936 Berlin Olympics. Asian Games medal sport since 1990 (Beijing)."
      ],
      more: `<p>Kabaddi combines agility, breath control, wrestling-style grappling and split-second team coordination. It is played without balls, bats or protective equipment.</p>
      <p>It was shown at the 1936 Berlin Olympic Games, then as a demonstration event at the 1951 and 1982 Asian Games, before becoming a permanent medal discipline at the 1990 Beijing Asian Games (International Olympic Committee, 2022).</p>
      <p>Modern elite competitions such as the Asian Games, the Kabaddi World Cup and the Pro Kabaddi League are played indoors on interlocking synthetic foam mats instead of the traditional outdoor earth surface.</p>`
    },
    {
      id: "roles", n: 2, kicker: "Gameplay", title: "Raiders vs. Defenders",
      points: [
        "Teams take turns sending one Raider into the opponent's half.",
        "The Raider tags defenders and must return across the mid-line within 30 seconds.",
        "The 7 Defenders (called Antis in IKF rules) try to stop the Raider getting back.",
        "If the Raider tags nobody, they must still cross the Baulk Line for a valid empty raid."
      ],
      more: `<p><b>The Raider (offense).</b> They cross the mid-line, touch one or more defenders with any part of the body, clothing or shoes, and return safely within the 30-second raid clock. Each defender tagged earns 1 point and goes out to the sitting block. For every point scored, the raiding team revives one of its own players, in the order they were put out (IKF, 2017).</p>
      <p><b>Baulk Line requirement.</b> A raider who touches nobody must still put at least one foot on the ground beyond the opponent's Baulk Line, with no part of the body touching the ground between the mid-line and the Baulk Line. Otherwise the raider is declared out.</p>
      <p><b>The Defenders (defense).</b> They work in coordinated chains, typically two-player corners and covers, using ankle holds, thigh holds, waist tackles and blocks. Holding the raider until the cant breaks or the 30 seconds run out earns 1 point and 1 revival.</p>`
    },
    {
      id: "court", n: 3, kicker: "The field of play", title: "Court Layout & Dimensions",
      points: [
        "A flat rectangle split into two identical halves by the Mid-Line.",
        "Senior men: 13 m × 10 m including two 1 m lobbies.",
        "Mid-line → Baulk 3.75 m · Baulk → Bonus 1 m · Bonus → End 1.75 m.",
        "Lobbies are out of bounds until contact is made, then they become live.",
        "Markings are 3–5 cm wide and count as part of the field of play."
      ],
      more: `<p>Specifications follow the IKF and AKFI Version 2.1.0 regulations (AKFI, 2017).</p>
      <p><b>Lobbies:</b> stepping into a lobby before any touch eliminates that player. Once a touch or struggle happens, the lobbies become active areas that both the raider and the defenders may use.</p>
      <p><b>Baulk and Bonus lines</b> run only across the inner court (8 m for men, 6 m for women) and do not extend into the lobbies.</p>
      <p><b>Sitting block:</b> 8 m × 1 m (men), placed at least 2 m behind the end line. Players who are out wait here.</p>`
    },
    {
      id: "cant", n: 4, kicker: "The golden rule", title: "One Breath: The Cant",
      points: [
        "The raider must chant “Kabaddi” continuously without inhaling while in the opponent's half.",
        "Rule 32: the chant must start before crossing the mid-line, or the defending team gets 1 technical point.",
        "Rule 37: pause, gasp or stammer in the opponent's half and the raider is OUT.",
        "Rule 35: the next team must start its raid within 5 seconds or concede 1 technical point."
      ],
      more: `<p>IKF Rule 7 and Rule 11 define a cant as “the repeated, without break, at a stretch and clear aloud sounding of the approved word ‘KABADDI’ within the course of one single respiration” (IKF, 2017).</p>
      <p>The chant lets referees hear that the raider has not taken a breath since crossing the mid-line. It must be clear and loud enough for the referee and umpire to hear. Mumbled, slurred or unapproved words invalidate the cant.</p>
      <p>The cant must last until the raider is back in their own half and touching the ground across the mid-line, with no part of the body still in contact with the opponent's ground.</p>`
    },
    {
      id: "scoring", n: 5, kicker: "Point system", title: "How Points Are Scored",
      points: [
        "Touch point: 1 per defender put out (raider must return safely).",
        "Bonus point: 1 for crossing the Bonus Line, active only with 6 or more defenders on court. No revival.",
        "Tackle point: 1 for the defending team when it stops the raider.",
        "Super Tackle (PKL): 2 points when 3 or fewer defenders make the tackle.",
        "Super Raid (PKL): a raid worth 3 or more points.",
        "Do-or-Die (PKL): the third raid after two empty raids in a row must score."
      ],
      table: {
        head: ["Type", "Value", "Earned by", "Scope"],
        rows: [
          ["Touch point", "1 per defender", "Raider", "General"],
          ["Bonus point", "1", "Raider", "General"],
          ["Tackle point", "1", "Defending team", "General"],
          ["Super Tackle", "2 instead of 1", "Defending team", "Pro Kabaddi"],
          ["Super Raid", "3+ in one raid", "Raider", "Pro Kabaddi"],
          ["Do-or-Die Raid", "must score 1+", "Raiding / defending team", "Pro Kabaddi"],
          ["All-Out (Lona)", "+2 extra", "Opposing team", "General"]
        ]
      },
      more: `<p>A failed Do-or-Die raid means the raider is out, and the defending team receives 1 point and revives one player. A Super Tackle earns 2 points but revives only one player.</p>
      <p>Super Tackle, Super Raid and Do-or-Die Raid are explained according to Pro Kabaddi rules.</p>`
    },
    {
      id: "revival", n: 6, kicker: "Coming back", title: "The Revival System",
      points: [
        "First out, first in: players return in the order they were eliminated.",
        "One revival for each opponent put out in a successful raid.",
        "A successful tackle revives one player for the defending team.",
        "Bonus points never revive anyone.",
        "A Super Tackle gives 2 points but still only one revival."
      ],
      more: `<p><b>Example:</b> Team A has three players out (P1, P2, P3) and then scores two touch points. P1 and P2 return to the court. P3 stays in the sitting block.</p>`
    },
    {
      id: "allout", n: 7, kicker: "Lona", title: "The All-Out Rule",
      points: [
        "An All-Out (Lona) happens when all seven players of a team are eliminated.",
        "The opposing team gets 2 extra All-Out points.",
        "All seven eliminated players are revived and return to the court.",
        "The match continues, often with a big swing in momentum."
      ],
      more: `<p><b>Example:</b> If Team A eliminates all seven players of Team B, Team A receives the points for eliminating those players, plus 2 additional All-Out points.</p>`
    },
    {
      id: "fouls", n: 8, kicker: "Fair play and safety", title: "Common Violations & Fouls",
      fouls: [
        ["Holding clothes or hair", "Unfairly holding an opponent by their clothes or hair."],
        ["Dangerous tackling", "Using violent or dangerous methods to stop an opponent."],
        ["Stifling the cant", "Deliberately preventing or muffling the raider's chant."],
        ["Illegal scissoring", "Using prohibited leg movements during a tackle."],
        ["Boundary violations", "Stepping outside the playing area in violation of the rules."],
        ["Improper raids", "Starting a raid incorrectly or not following the set procedure."],
        ["Unsporting behaviour", "Abusive language, violent conduct or repeatedly ignoring officials' instructions."]
      ],
      cards: [
        { c: "green", name: "Green Card", what: "Warning." },
        { c: "yellow", name: "Yellow Card", what: "Temporary suspension." },
        { c: "red", name: "Red Card", what: "Disqualification or removal from the match." }
      ],
      more: `<p>Referee cards are as used in Pro Kabaddi. The exact disciplinary consequences can vary with each competition's rulebook.</p>`
    },
    {
      id: "moves", n: 9, kicker: "Watch it in slow motion", title: "Moves, Cards & Fouls",
      points: [
        "Pick any raid move, tackle, card or foul and it is acted out on the court.",
        "It plays at match speed, slows down at the key moment, then replays that moment at half speed.",
        "Fouls end with the referee's whistle, his signal and the penalty; cards show what happens to the player."
      ],
      more: `<p>Penalties shown follow the general kabaddi rules (AKFI/IKF). Cards are as used in Pro Kabaddi: green is a warning, yellow a two-minute suspension and red removal from the match. The exact consequences can vary with each competition's rulebook.</p>`
    }
  ],



  /* Court geometry in metres, from the AKFI/IKF v2.1.0 table */
  courts: {
    men:    { label: "Men & Junior Boys",   L: 13, W: 10, inner: 8, baulk: 3.75, bonus: 1, end: 1.75 },
    women:  { label: "Women & Junior Girls", L: 12, W: 8,  inner: 6, baulk: 3.00, bonus: 1, end: 2.00 },
    sub:    { label: "Sub-Junior",           L: 11, W: 8,  inner: 6, baulk: 3.00, bonus: 1, end: 1.50 }
  },

  /* What each part of the court means: used by the 3D and 2D courts */
  zones: {
    mid:    ["Mid-Line", "Splits the court into two identical halves. The raider must be chanting before any part of the body crosses it."],
    baulk:  ["Baulk Line", "3.75 m from the mid-line (men). On an empty raid the raider must put a foot beyond it, or is out."],
    bonus:  ["Bonus Line", "1 m beyond the baulk line. Crossing it earns 1 bonus point when 6 or more defenders are on court. No revival."],
    end:    ["End Line", "The back boundary of each half: 1.75 m behind the bonus line for men."],
    lobby:  ["Lobby", "1 m strip along each side. Out of bounds until a touch or struggle happens, then live for both sides."],
    block:  ["Sitting Block", "8 m × 1 m, at least 2 m behind the end line. Eliminated players wait here in order: first out, first in."],
    half:   ["Court Half", "6.5 m × 10 m for men. Seven defenders guard it against one raider."]
  },

  refs: [
    ["IKF: Rules & Regulations of Kabaddi (v2.1.0)", ""],
    ["AKFI: Rules & Regulations of All Forms of Kabaddi (v2.1.0, 2017)", "https://www.indiankabaddi.org/"],
    ["IOC: Kabaddi rules, history & Asian Games regulations (2022)", ""],
    ["Pro Kabaddi: Understanding the Game of Kabaddi", "https://www.prokabaddi.com/features/understanding-the-game-of-kabaddi"]
  ]
};
