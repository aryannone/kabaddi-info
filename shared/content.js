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
      id: "achievements", n: 9, kicker: "India's international record", title: "Major Achievements",
      points: [
        "Men: 7 consecutive Asian Games golds, 1990–2014.",
        "Iran ended the streak in 2018. India won gold again in 2023 and 2026.",
        "Women's event added in 2010. India won gold in 2010, 2014, 2023 and 2026 (Iran in 2018).",
        "2026 Aichi-Nagoya finals (26 Sept): Men beat Iran 40–34, Women beat Iran 37–34.",
        "2025 Women's World Cup (Dhaka): India beat Chinese Taipei 35–28, unbeaten, 11 nations.",
        "Pro Kabaddi League launched 2014."
      ],
      asian: {
        years: [1990, 1994, 1998, 2002, 2006, 2010, 2014, 2018, 2023, 2026],
        men:   ["IND","IND","IND","IND","IND","IND","IND","IRI","IND","IND"],
        women: [null, null, null, null, null, "IND","IND","IRI","IND","IND"]
      },
      finals: [
        { label: "Men's final · Asian Games 2026", score: "40–34", vs: "India beat Iran", date: "26 Sept 2026" },
        { label: "Women's final · Asian Games 2026", score: "37–34", vs: "India beat Iran", date: "26 Sept 2026" },
        { label: "Women's Kabaddi World Cup 2025", score: "35–28", vs: "India beat Chinese Taipei", date: "Dhaka, Bangladesh" }
      ],
      more: `<p>The Pro Kabaddi League brought kabaddi to a wider TV and digital audience, gave talented players professional opportunities, attracted sponsors, broadcasters and investment, and contributed significantly to the sport's modern popularity in India.</p>
      <p>India's international achievements, the growth of women's kabaddi and the success of the PKL show that kabaddi is a competitive sport of national and international significance.</p>
      <p class="note">The 2023 Asian Games were the Hangzhou 2022 Games, held in 2023.</p>`
    },
    {
      id: "ipl", n: 10, kicker: "Analysis", title: "Why Isn't Kabaddi as Popular as the IPL?",
      factors: [
        ["Historical popularity", "Cricket spread widely during British rule.", "Kabaddi stayed tied to traditional and rural sporting culture."],
        ["Media & broadcasting", "Extensive TV, digital and social media coverage.", "Less consistent media exposure."],
        ["Corporate sponsorship", "Major brands, investors and partnerships.", "Needs more sponsorship and investment."],
        ["International reach", "Wide global audience and established competitions.", "Still expanding beyond Asia."],
        ["Infrastructure & training", "Many academies, stadiums and facilities.", "Needs more coaching and grassroots investment."],
        ["Entertainment & fans", "Sport + celebrity + franchise entertainment.", "Needs better presentation, marketing and engagement."]
      ],
      more: `<p>The gap comes mainly from cricket's historical head start, greater commercial investment, media coverage and international reach. The success of the PKL shows that kabaddi has strong potential to attract a larger audience.</p>`
    },
    {
      id: "contributors", n: 11, kicker: "Who built the game", title: "Key Contributors",
      orgs: [
        ["Kabaddi Federation of India", "1950", "Set a standard set of rules and organised the sport nationally."],
        ["Amateur Kabaddi Federation of India", "1973", "Built national competitions, improved the rules and developed national-level players."],
        ["Asian Kabaddi Federation", "", "Promoted kabaddi across Asia and supported international competitions."],
        ["International Kabaddi Federation", "", "Regulates and develops the sport internationally and supports international events."],
        ["Players & coaches", "", "Lifted India's international results, set professional standards and inspired young athletes."],
        ["Pro Kabaddi League", "2014", "Franchise competition that brought in sponsors, celebrities, TV audiences and careers."]
      ],
      timeline: [
        [1936, "International exposure at the Berlin Olympics"],
        [1938, "Introduced in the Indian Olympic Games at Calcutta"],
        [1950, "Kabaddi Federation of India established"],
        [1973, "Amateur Kabaddi Federation of India established"],
        [1980, "First Asian Kabaddi Championship"],
        [1990, "Kabaddi included in the Asian Games"],
        [2014, "Pro Kabaddi League launched"]
      ],
      more: `<p>Federations, athletes, coaches and professional organisers together turned kabaddi from a traditional village game into an organised, internationally recognised sport.</p>`
    },
    {
      id: "women", n: 12, kicker: "Breaking barriers", title: "Women in Kabaddi",
      points: [
        "Challenged the idea of kabaddi as a mostly male sport, and brought more girls into the game.",
        "Represented India in the Asian Games and international championships, and won medals.",
        "Women's Kabaddi Challenge (2016): Firebirds, Ice Divas and Storm Queens.",
        "Promoted confidence, leadership, teamwork and gender equality through sport."
      ],
      people: [
        ["Tejeswini Bai", "Indian international player", "Arjuna Award 2011"],
        ["Mamatha Poojary", "Former India captain", "Arjuna Award 2014"],
        ["Abhilasha Mhatre", "Key member of India's team", "Arjuna Award 2015"],
        ["Kavita Devi & Smita Kumari", "Role models for young girls", ""],
        ["Sunil Dabas", "Coach of India's women's team", "Dronacharya Award"]
      ],
      record: [
        [2012, "Women's Kabaddi World Cup", "Gold"],
        [2014, "Asian Games", "Gold"],
        [2018, "Asian Games", "Silver"],
        [2022, "Asian Games (Hangzhou, held 2023)", "Gold"],
        [2025, "Women's Kabaddi World Cup", "Gold"],
        [2026, "Asian Games", "Gold"]
      ],
      more: `<p>Women have become an essential part of kabaddi's development in India. Their achievements, leadership and determination have broken gender barriers and opened greater opportunities for future female athletes.</p>`
    },
    {
      id: "strategies", n: 13, kicker: "The road ahead", title: "Growing Kabaddi's Popularity",
      strategies: [
        ["Media & digital", "More matches on TV and digital platforms, highlights, player interviews and social media campaigns for younger fans."],
        ["Professional leagues", "Keep developing the PKL, with more opportunities for women and young players."],
        ["Sponsorship", "Attract companies, celebrities and investors to back teams, players and emerging athletes."],
        ["Grassroots", "School and college programmes, training academies, and local to national competitions."],
        ["Cultural heritage", "Celebrate its Indian identity at festivals and community events, along with its values of courage, teamwork and discipline."],
        ["International play", "International tournaments and friendlies, and more countries with national teams."],
        ["Fan experience", "Modern stadiums, lighting, commentary, player stats, merchandise and interactive fan activities."]
      ],
      more: `<p><b>The PKL as a model:</b> franchise teams, TV and digital broadcasting, corporate and celebrity involvement, high-quality presentation, and more recognition and careers for players.</p>
      <p>Kabaddi's future popularity depends on promotion, professional leagues, investment, grassroots development and international participation, combining cultural heritage with modern sports entertainment.</p>`
    }
  ],

  conclusion: {
    text: "Kabaddi is a key part of India's sporting heritage. Cricket dominates commercially, but the PKL, India's international results and the growth of women's kabaddi show the sport's potential. With better infrastructure, media, sponsorship and international support, kabaddi can become a major sport worldwide.",
    fact: "India has not officially declared any sport as its national game. Neither cricket nor kabaddi holds that status."
  },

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
    ["Pro Kabaddi: Understanding the Game of Kabaddi", "https://www.prokabaddi.com/features/understanding-the-game-of-kabaddi"],
    ["OCA: Men's Asian Games 2026 final", "https://oca.asia/news/8052-india-storm-back-to-beat-iran-and-defend-mens-kabaddi-gold.html"],
    ["Pro Kabaddi: Women's Asian Games 2026 final", "https://www.prokabaddi.com/news/india-women-beat-iran-37-34-kabaddi-gold-asian-games-2026"],
    ["News on AIR: Women's Kabaddi World Cup victory", "https://newsonair.gov.in/india-beat-chinese-taipei-35-28-to-win-their-second-consecutive-womens-kabaddi-world-cup/"],
    ["Pro Kabaddi: Women's Kabaddi World Cup 2025", "https://www.prokabaddi.com/news/india-womens-team-win-second-straight-kabaddi-world-cup-title"],
    ["Sports Beats India: Why isn't kabaddi the national sport?", "https://sportsbeatsindia.com/why-isnt-kabaddi-the-national-sport-of-india/"],
    ["Wikipedia: Kabaddi in India", "https://en.wikipedia.org/wiki/Kabaddi_in_India"],
    ["KreedOn: The emergence of women's kabaddi in India (2024)", "https://www.kreedon.com/womens-kabaddi-in-india"],
    ["Wikipedia: India women's national kabaddi team", "https://en.wikipedia.org/wiki/India_women%27s_national_kabaddi_team"],
    ["Titan Sports & Entertainment: The rising appeal of kabaddi", "https://www.titansportsent.com/post/the-rising-appeal-of-kabaddi-blending-strength-strategy-and-cultural-heritage"],
    ["Ghosh & Sen Sarma (2018): Promotional strategy of PKL", "https://www.academia.edu/122031782/Evaluating_the_promotional_strategy_of_PRO_KABADDI_LEAGUE_through_Response_Hierarchy_Model"]
  ]
};
