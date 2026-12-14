/* =========================================================
   Bansuri Sadhana — course content.
   Notation: S R G M P D N are shuddha.
   Lowercase r g d n are komal. M^ is tivra Ma.
   A dot before a note (.N) is the lower octave; an apostrophe after (S') the upper.
   ========================================================= */
"use strict";

/* ---------------- the twelve swaras ---------------- */

const SWARAS = [
  { token: "S",  name: "Sa",   full: "Shadja",          dev: "षड्ज",     western: "tonic (Do)",       type: "shuddha", desc: "The home note. Every raga is measured against it, and the flute's key is its Sa." },
  { token: "r",  name: "re",   full: "Komal Rishabh",    dev: "कोमल ऋषभ",  western: "minor 2nd",        type: "komal",   desc: "A flat Re, a semitone above Sa. It lends gravity and pathos." },
  { token: "R",  name: "Re",   full: "Shuddha Rishabh",  dev: "शुद्ध ऋषभ", western: "major 2nd",        type: "shuddha", desc: "The second degree of the natural scale." },
  { token: "g",  name: "ga",   full: "Komal Gandhar",    dev: "कोमल गंधार", western: "minor 3rd",        type: "komal",   desc: "A flat Ga. Central to Kafi-thaat ragas such as Bhimpalasi and Bageshree." },
  { token: "G",  name: "Ga",   full: "Shuddha Gandhar",  dev: "शुद्ध गंधार", western: "major 3rd",        type: "shuddha", desc: "The third degree. Often the vadi in evening ragas like Yaman and Bhoopali." },
  { token: "M",  name: "Ma",   full: "Shuddha Madhyam",  dev: "शुद्ध मध्यम", western: "perfect 4th",      type: "shuddha", desc: "The fourth degree, played with the first hole half-covered." },
  { token: "M^", name: "Ma'",  full: "Tivra Madhyam",    dev: "तीव्र मध्यम", western: "augmented 4th",    type: "tivra",   desc: "The raised fourth. It gives Kalyan-thaat ragas their shimmering quality." },
  { token: "P",  name: "Pa",   full: "Pancham",          dev: "पंचम",      western: "perfect 5th",      type: "shuddha", desc: "The fifth degree and the lowest note of a six-hole bansuri (all holes closed)." },
  { token: "d",  name: "dha",  full: "Komal Dhaivat",    dev: "कोमल धैवत",  western: "minor 6th",        type: "komal",   desc: "A flat Dha. With komal Re it defines the Bhairav sound." },
  { token: "D",  name: "Dha",  full: "Shuddha Dhaivat",  dev: "शुद्ध धैवत", western: "major 6th",        type: "shuddha", desc: "The sixth degree." },
  { token: "n",  name: "ni",   full: "Komal Nishad",     dev: "कोमल निषाद", western: "minor 7th",        type: "komal",   desc: "A flat Ni, common in Kafi and Asavari thaat ragas." },
  { token: "N",  name: "Ni",   full: "Shuddha Nishad",   dev: "शुद्ध निषाद", western: "major 7th",        type: "shuddha", desc: "The seventh degree, one step below the octave Sa." },
];

/* ---------------- ten thaats ---------------- */

const THAATS = [
  { name: "Bilawal", notes: "S R G M P D N",  quality: "The natural major scale. The home of Bhoopali, Hamsadhwani, Desh and Durga's family." },
  { name: "Khamaj",  notes: "S R G M P D n",  quality: "Natural scale with komal Ni. Romantic and semi-classical; Desh and Khamaj live here." },
  { name: "Kafi",    notes: "S R g M P D n",  quality: "Komal Ga and Ni. Earthy and playful; Kafi, Bhimpalasi and Bageshree." },
  { name: "Asavari", notes: "S R g M P d n",  quality: "Komal Ga, Dha and Ni. The sober Asavari family, including Darbari Kanada." },
  { name: "Bhairavi", notes: "S r g M P d n", quality: "All the komal notes. Bhairavi, the raga of farewell and devotion." },
  { name: "Bhairav", notes: "S r G M P d N",  quality: "Komal Re and Dha. The solemn dawn raga, Bhairav." },
  { name: "Kalyan",  notes: "S R G M^ P D N", quality: "Tivra Ma. The evening Kalyan family: Yaman and Bhoopali." },
  { name: "Marwa",   notes: "S r G M^ P D N", quality: "Komal Re with tivra Ma. Twilight ragas such as Marwa." },
  { name: "Poorvi",  notes: "S r G M^ P d N", quality: "Komal Re and Dha with tivra Ma. The grand sunset ragas, Poorvi and Puriya Dhanashri." },
  { name: "Todi",    notes: "S r g M^ P d N", quality: "Komal Re, Ga, Dha and tivra Ma. Todi, the profound morning raga." },
];

/* ---------------- fingering chart (six holes, hole 1 nearest the blowing hole) ----------------
   holes: [1 closed, 0 open, 0.5 half] */

const FINGERINGS = [
  { token: "S",  name: "Sa",         hint: "Top three holes closed",                 holes: [1, 1, 1, 0, 0, 0] },
  { token: "r",  name: "komal Re",   hint: "Sa, then half-cover hole 3",              holes: [1, 1, 0.5, 0, 0, 0] },
  { token: "R",  name: "Re",         hint: "Top two holes closed",                    holes: [1, 1, 0, 0, 0, 0] },
  { token: "g",  name: "komal Ga",   hint: "Re, then half-cover hole 2",              holes: [1, 0.5, 0, 0, 0, 0] },
  { token: "G",  name: "Ga",         hint: "Top hole closed",                         holes: [1, 0, 0, 0, 0, 0] },
  { token: "M",  name: "Ma (shuddh)", hint: "Half-cover hole 1",                       holes: [0.5, 0, 0, 0, 0, 0] },
  { token: "M^", name: "Tivra Ma",   hint: "All holes open",                          holes: [0, 0, 0, 0, 0, 0] },
  { token: "P",  name: "Pa (low)",   hint: "All six holes closed — the lowest note",  holes: [1, 1, 1, 1, 1, 1] },
  { token: "d",  name: "komal Dha",  hint: "Pa, then half-cover hole 6",              holes: [1, 1, 1, 1, 1, 0.5] },
  { token: "D",  name: "Dha",        hint: "Five holes closed",                       holes: [1, 1, 1, 1, 1, 0] },
  { token: "n",  name: "komal Ni",   hint: "Dha, then half-cover hole 5",             holes: [1, 1, 1, 1, 0.5, 0] },
  { token: "N",  name: "Ni",         hint: "Four holes closed",                       holes: [1, 1, 1, 1, 0, 0] },
  { token: "P",  name: "Pa (alternate)", hint: "Hole 1 open, holes 2–6 closed",          holes: [0, 1, 1, 1, 1, 1], alt: true },
];

/* ---------------- alankars ---------------- */

const ALANKARS = [
  { name: "Sapaat", desc: "Straight up and down the scale. The first and most important pattern.", phrase: "S R G M P D N S' S' N D P M G R S", tempo: 0.34 },
  { name: "Pairs (dwi-swara)", desc: "Each note twice, climbing. Builds evenness between neighbouring fingers.", phrase: "S S R R G G M M P P D D N N S' S'", tempo: 0.34 },
  { name: "Triplets (tri-swara)", desc: "Three-note groups. Keep the breath continuous and the fingers light.", phrase: "S R G R G M G M P M P D P D N D N S'", tempo: 0.32 },
  { name: "Quads (chatu-swara)", desc: "Four-note groups with a moving start. A classic palta for finger independence.", phrase: "S R G M R G M P G M P D M P D N P D N S'", tempo: 0.3 },
  { name: "Skips (1-3-2-4)", desc: "Wider intervals train your ear as much as your fingers.", phrase: "S G R M G P M D P N D S'", tempo: 0.32 },
  { name: "Zigzag", desc: "Up three, down two. Keep the tone steady through the turns.", phrase: "S R G R S R G M G R G M P M G M P D P M P D N D S'", tempo: 0.3 },
  { name: "Sa–Pa axis", desc: "Alternate the tonic and fifth. Excellent for tuning and breath stability.", phrase: "S P S P S P S P", tempo: 0.45 },
  { name: "Bhairavi scale", desc: "The all-komal scale. Slow half-holes, no rushing.", phrase: "S r g M P d n S' S' n d P M g r S", tempo: 0.45 },
  { name: "Kalyan scale", desc: "Tivra Ma practice in the Yaman scale.", phrase: ".N R G M^ D N S' S' N D P M^ G R S", tempo: 0.4 },
  { name: "Tan pattern", desc: "A fast zigzag for later practice. Only when the slow version is clean.", phrase: "S R G M P D N S' N S' D N P D P M P M G M G R G R S", tempo: 0.17 },
];

/* ---------------- ragas ---------------- */

const RAGAS = [
  {
    id: "yaman", name: "Yaman", dev: "यमन", thaat: "Kalyan", level: "beginner",
    time: "Evening · first prahar (6–9 pm)", mood: "Serene, devotional, expansive",
    aroha: ".N R G M^ D N S'", avaroha: "S' N D P M^ G R S",
    pakad: ".N R G R S | P M^ G R S", vadi: "G", samvadi: "N",
    about: "The classic first raga of Hindustani music and the gateway to the Kalyan family. Its one altered note, tivra Ma, gives it an open, luminous quality. Yaman is often begun from Ni in the lower octave, and its phrases tend to glide rather than jump.",
    tip: "Enter tivra Ma by meend from Ga, and always return through Ga or Re. Never hammer it as a plain note.",
    alap: ".N:2 R:1.5 G:2 ~M^:2 G:1 R:1 S:2.5 P:1.5 ~M^:2 G:1 R:1 S:3",
  },
  {
    id: "bhoopali", name: "Bhoopali", dev: "भूपाली", thaat: "Kalyan (audav)", level: "beginner",
    time: "Evening · first prahar (6–9 pm)", mood: "Peaceful, devotional, tender",
    aroha: "S R G P D S'", avaroha: "S' D P G R S",
    pakad: "G R S .D S | R G P G | D P G R S", vadi: "G", samvadi: "D",
    about: "A pentatonic raga that omits Ma and Ni entirely. Because every note is shuddha, it is wonderfully forgiving for beginners, yet its spare five-note frame gives master players nowhere to hide. Bhoopali is often heard as a devotional evening raga and is known as Mohanam in Carnatic music.",
    tip: "In descent, touch the lower Dha before Sa. It is what makes Bhoopali sound like Bhoopali and not a simple major-pentatonic scale.",
    alap: "S:2 R G ~P:2 G R S:2 .D:1.5 S R G:2 ~P:1 G R:1 S:3",
  },
  {
    id: "durga", name: "Durga", dev: "दुर्गा", thaat: "Bilawal (audav)", level: "beginner",
    time: "Night · second prahar (9 pm–12 am)", mood: "Auspicious, heroic, serene",
    aroha: "S R M P D S'", avaroha: "S' D P M R S",
    pakad: "D M R, P D S', D P M R, .D S", vadi: "M", samvadi: "S",
    about: "A pentatonic raga omitting Ga and Ni, drawn from Bilawal thaat. Its wide intervals give it a noble, open character. Durga is a favourite early raga because the fingering is simple while the phrasing still teaches raga grammar.",
    tip: "Give Re a gentle touch in descent — the phrase D P M R S is the raga's heart.",
    alap: "S:2 R:1.5 M:1.5 ~P:2 D:1.5 S':2 D:1.5 P:1 M:1.5 R:1.5 S:3",
  },
  {
    id: "hamsadhwani", name: "Hamsadhwani", dev: "हंसध्वनि", thaat: "Bilawal (audav)", level: "beginner",
    time: "Any time · often opens a concert", mood: "Joyful, bright, auspicious",
    aroha: "S R G P N S'", avaroha: "S' N P G R S",
    pakad: "S R G, P N P G R S", vadi: "G", samvadi: "N", contested: true,
    about: "A bright pentatonic raga of Carnatic origin, now loved across India. It omits Ma and Dha, and its swan-like (hamsa) glide gives it an auspicious, celebratory feel. It is often used to open a concert or a puja.",
    tip: "Lean on Pa and Ni in the upper register; keep the descent back to Sa smooth and even.",
    alap: "S:2 R G:2 ~P:1.5 G:1 R:1 S:2 P:2 N:1.5 ~P:1 G R S:3",
  },
  {
    id: "bhairav", name: "Bhairav", dev: "भैरव", thaat: "Bhairav", level: "intermediate",
    time: "Dawn · first prahar of the day (4–7 am)", mood: "Solemn, meditative, ancient",
    aroha: "S r G M P d N S'", avaroha: "S' N d P M G r S",
    pakad: "G M d d P | G M r r S", vadi: "d", samvadi: "r",
    about: "One of the oldest and most revered ragas, associated with Shiva and the first light of morning. Komal Re and komal Dha are both taken with andolan (a slow oscillation), which gives Bhairav its gravity. Approach it only after your komal notes are steady.",
    tip: "Do not play komal Re and Dha as plain flat notes. Slide into them from above, let them waver, and settle.",
    alap: "S:3 r:1.5 ~G:2 M:1.5 ~d:2 d:1 P:2 G:1.5 M:1.5 ~r:2 r:1 S:3",
  },
  {
    id: "kafi", name: "Kafi", dev: "काफ़ी", thaat: "Kafi", level: "intermediate",
    time: "Late evening (9 pm–12 am) · spring", mood: "Playful, romantic, earthy",
    aroha: "S R g M P D n S'", avaroha: "S' n D P M g R S",
    pakad: "R P, M g R S, .n S", vadi: "P", samvadi: "S", contested: true,
    about: "The parent raga of Kafi thaat and the sound of Holi, thumri and folk song. Komal Ga and komal Ni give it a warm, human quality. In light-classical music Kafi often borrows shuddha Ni in ascent, which is part of its charm.",
    tip: "The turn M g R S is the raga's signature. Practice it slowly until the komal Ga speaks clearly.",
    alap: "S:2 R:1.5 g:1.5 M:2 ~P:2 M:1 g:1.5 R:1 S:2 .n:1.5 S:2.5",
  },
  {
    id: "bhimpalasi", name: "Bhimpalasi", dev: "भीमपलासी", thaat: "Kafi", level: "intermediate",
    time: "Afternoon · third prahar (3–6 pm)", mood: "Yearning, intimate, wistful",
    aroha: ".n S g M P n S'", avaroha: "S' n D P M g R S",
    pakad: ".n S g M | P M g R S", vadi: "M", samvadi: "S",
    about: "A late-afternoon raga of longing, with a pentatonic ascent and a full descent. Re and Dha appear only coming down, which creates its characteristic pull. Bhimpalasi is a favourite of vocalists and flautists alike.",
    tip: "Do not rush the descent P M g R S. Let Ma linger, then fall to komal Ga.",
    alap: ".n:2 S:1.5 ~g:2 M:2.5 P:1.5 ~M:1.5 g:1.5 R:1.5 S:3",
  },
  {
    id: "desh", name: "Desh", dev: "देश", thaat: "Khamaj", level: "intermediate",
    time: "Night · second prahar (9 pm–12 am) · monsoon", mood: "Lyrical, patriotic, monsoon-bright",
    aroha: "S R M P N S'", avaroha: "S' n D P M G R S",
    pakad: "R M P N S' | R' n D P | M G R S", vadi: "R", samvadi: "P",
    about: "A beloved Khamaj-thaat raga with shuddha Ni in ascent and komal Ni in descent. Desh is the sound of the monsoon, of patriotic songs, and of many a film melody. Its ascent skips Ga and Dha, while the descent uses every note.",
    tip: "The contrast between N going up and n coming down is the raga's whole personality. Hear it, then imitate it.",
    alap: "S:2 R:1.5 M:1.5 ~P:2 N:1.5 S':2 n:1.5 D:1 P:1.5 M:1.5 G:1 R:1 S:3",
  },
  {
    id: "malkauns", name: "Malkauns", dev: "मलकौंस", thaat: "Bhairavi (audav)", level: "intermediate",
    time: "Midnight · third prahar (12–3 am)", mood: "Mysterious, meditative, majestic",
    aroha: "S g M d n S'", avaroha: "S' n d M g S",
    pakad: "g M d M | g M g S", vadi: "M", samvadi: "S",
    about: "An ancient pentatonic raga omitting Re and Pa, built from komal Ga, Dha and Ni. Despite its minor-mode sound it is considered a raga of great power and is often sung in a slow, deep register. It rewards long, patient notes and heavy gamak.",
    tip: "Stay low. Malkauns is most itself in the mandra and madhya registers, with slow oscillations on Dha and Ni.",
    alap: "S:2.5 g:2 ~M:2 d:1.5 M:1 g:1.5 M:1 g:1 S':2 n:1.5 d:1 ~M:1.5 g:1 S:3",
  },
  {
    id: "khamaj", name: "Khamaj", dev: "खमाज", thaat: "Khamaj", level: "intermediate",
    time: "Night · second prahar (9 pm–12 am)", mood: "Romantic, charming, semi-classical",
    aroha: "S G M P D N S'", avaroha: "S' n D P M G R S",
    pakad: "G M P D M G | R S | S' n D P M G R S", vadi: "G", samvadi: "N",
    about: "The parent of Khamaj thaat and a staple of thumri, dadra and bhajan. Shuddha Ni going up, komal Ni coming down: that single contrast gives Khamaj its flirtatious, conversational charm. In classical khayal it is a substantial raga; in light music it is everywhere.",
    tip: "Play the descent n D P M G R S as one liquid phrase. Khamaj should sound like speech, not a scale.",
    alap: "S:2 G:1.5 M:2 P:1.5 D:1.5 M:1.5 G:1.5 R:1 S:2.5 S':1.5 n:1.5 D:1 P:1.5 M:1.5 G:1 R:1 S:3",
  },
  {
    id: "bageshree", name: "Bageshree", dev: "बागेश्री", thaat: "Kafi", level: "intermediate",
    time: "Late night · fourth prahar (12–3 am)", mood: "Romantic, introspective, late-night",
    aroha: "S g M D n S'", avaroha: "S' n D M P D g M g R S",
    pakad: "D n S M | g R S", vadi: "M", samvadi: "S",
    about: "A deeply romantic late-night raga of Kafi thaat, with komal Ga and Ni. Pa is avoided in ascent but appears in descent, creating a characteristic turn around Ma. Bageshree is prized for its tender, introspective mood.",
    tip: "The phrase D n S M, landing on Ma, is the door into the raga. Practice it with a gentle slide from n to S.",
    alap: "S:2.5 g:1.5 M:1.5 D:1.5 n:1.5 S':2 M:2 g:1.5 R:1.5 S:3",
  },
  {
    id: "bhairavi", name: "Bhairavi", dev: "भैरवी", thaat: "Bhairavi", level: "advanced",
    time: "Morning · but traditionally the closing raga", mood: "Compassionate, devotional, farewell",
    aroha: "S r g M P d n S'", avaroha: "S' n d P M g r S",
    pakad: "M P d P | M g r S", vadi: "M", samvadi: "S",
    about: "The queen of ragas and the traditional last item of a concert, whatever the hour. Every note except Sa and Pa can be komal, and the raga is endlessly expressive: khayal, thumri, bhajan and film music all borrow its voice. It is often associated with devotion and farewell.",
    tip: "Do not decorate every note at once. Let the komal notes breathe and keep the descent M g r S spacious.",
    alap: "S:2.5 r:1.5 g:1.5 ~M:2 P:1.5 d:1.5 P:1 M:1.5 g:1.5 r:1 S:3",
  },
  {
    id: "todi", name: "Todi", dev: "तोड़ी", thaat: "Todi", level: "advanced",
    time: "Late morning · second prahar (9 am–12 pm)", mood: "Profound, austere, searching",
    aroha: "S r g M^ P d N S'", avaroha: "S' N d P M^ g r S",
    pakad: "r g r S | M^ d P | M^ g r g r S", vadi: "d", samvadi: "g",
    about: "Miyan ki Todi is one of the most demanding ragas in the tradition. Komal Re, komal Ga, tivra Ma and komal Dha combine into a deeply introspective morning mood. The komal Re is often taken very low (ati-komal) and with andolan.",
    tip: "Treat each komal note as a living thing with a slide and a waver. Todi played straight sounds wrong.",
    alap: "S:3 r:1.5 ~g:1.5 r:1 S:2 M^:2 ~d:1.5 P:1.5 M^:1.5 g:1.5 r:1 S:3",
  },
  {
    id: "darbari", name: "Darbari Kanada", dev: "दरबारी कान्हड़ा", thaat: "Asavari", level: "advanced",
    time: "Midnight · third prahar (12–3 am)", mood: "Regal, grave, majestic",
    aroha: "S R g M P d n S'", avaroha: "S' d n P M P g M R S",
    pakad: "R g R S | d n P | M P g M R S", vadi: "R", samvadi: "P",
    about: "The raga of the royal court, attributed by tradition to Tansen. Its komal Ga and Dha are sung with slow andolan, and much of its life is in the lower octave. Darbari is slow, heavy and majestic; it asks for patience more than speed.",
    tip: "Ga must lean toward Ma, and Dha toward Ni. Approach each from its neighbour, never as a bare flat note.",
    alap: "S:2.5 R:1.5 ~g:2 R:1 g:1 R:1 S:2.5 d:1.5 n:1.5 P:2 M:1.5 ~g:1.5 M:1 R:1 S:3",
  },
];

/* ---------------- techniques ---------------- */

const TECHNIQUES = [
  {
    id: "long-tone", name: "Long Tone", dev: "दीर्घ स्वर", translation: "Sustaining a single note",
    category: "Foundation", level: "Foundation",
    summary: "The root of everything: one clean, steady note, held with a supported breath. Tone is built here, not in fast passages.",
    how: [
      "Sit tall, take a low breath into the belly, and place the flute in its sweet spot.",
      "Play Sa at a comfortable volume. Keep the airstream even; imagine the note as a flat, still line.",
      "Hold until the breath is about three-quarters spent, then stop cleanly. Do not squeeze out the last air.",
      "Repeat on each note of the scale. Notice which notes are weak or airy, and give them more time.",
    ],
    used: "Every raga, every player. Hariprasad Chaurasia's tone is built on decades of this.",
    mistake: "Blowing harder as the breath runs low. Keep the pressure steady and let the note end while it is still beautiful.",
    demos: [
      { label: "A steady Sa, held", phrase: "S:6", tempo: 0.55, drone: true },
      { label: "Sa into low Pa, full breath", phrase: "S:4 P:6", tempo: 0.5, drone: true },
    ],
  },
  {
    id: "sargam", name: "Sargam & Palta", dev: "सरगम · पलटा", translation: "Note patterns",
    category: "Foundation", level: "Foundation",
    summary: "Alankars (also called paltas) are repeating note patterns that train the ear, the fingers and the breath at once. The sargam page has a full set.",
    how: [
      "Start slowly enough that every note is clean and perfectly sealed.",
      "Play a pattern up and down without stopping the breath between notes.",
      "Use a tanpura or metronome to keep yourself honest.",
      "When it is clean three times in a row, increase the speed slightly.",
    ],
    used: "Daily riyaz, warm-ups, and the raw material of tans and paltas in performance.",
    mistake: "Rushing. A sloppy fast pattern teaches your hands to be sloppy.",
    demos: [
      { label: "Straight sargam (sapaat)", phrase: "S R G M P D N S' S' N D P M G R S", tempo: 0.3 },
      { label: "Zigzag palta", phrase: "S R G R S R G M G R G M P M G M P D P M P D N D S'", tempo: 0.28 },
    ],
  },
  {
    id: "octave", name: "Octave Control", dev: "सप्तक", translation: "Register and overblowing",
    category: "Foundation", level: "Foundation",
    summary: "The same fingering gives different octaves when you change the speed and focus of the air. This is how the bansuri covers two and a half to three octaves.",
    how: [
      "Play a comfortable middle-octave note with a relaxed embouchure.",
      "Without changing your fingers, tighten the lip opening slightly and aim the air a little more across the hole.",
      "Think of speeding up the air rather than blowing more of it. The octave should click into place.",
      "Come back down by relaxing the lips and lowering the airstream.",
    ],
    used: "All ragas; the upper register is where alap climaxes.",
    mistake: "Pushing with the chest and getting louder instead of faster. Use the lips and diaphragm like a garden hose nozzle.",
    demos: [
      { label: "Same fingering, three Ss", phrase: "S:1.5 S':1.5 S'':1.5", tempo: 0.5 },
      { label: "Pa across registers", phrase: "P:1.5 P':1.5 P'':1.5", tempo: 0.5 },
    ],
  },
  {
    id: "half-hole", name: "Half-Hole", dev: "अर्ध स्वर", translation: "Komal and tivra notes",
    category: "Fingerwork", level: "Core",
    summary: "Flat and sharp notes are made by partially uncovering a hole. You can lift the finger a little or roll it aside; choose one approach and be consistent.",
    how: [
      "Use the fleshy pad of the finger, not the tip.",
      "For komal notes, uncover half of the first open hole below the note (see the fingering chart).",
      "Listen against a tanpura. A true komal note is not just 'a bit flat'.",
      "Practice the slide into and out of the half-hole slowly; in real music it rarely arrives bare.",
    ],
    used: "Bhairav, Darbari, Todi, Bhairavi, Bhimpalasi and nearly every raga beyond the major scale.",
    mistake: "Covering too much or too little and calling it komal. Check with a tuner while you learn.",
    demos: [
      { label: "Re → komal Re → Re", phrase: "R:1.5 ~r:1.5 R:1.5", tempo: 0.5, drone: true },
      { label: "Ma → tivra Ma → Ma", phrase: "M:1.5 ~M^:1.5 M:1.5", tempo: 0.5, drone: true },
    ],
  },
  {
    id: "meend", name: "Meend", dev: "मींद", translation: "Glide",
    category: "Ornament", level: "Core",
    summary: "A continuous glide from one note to another, without a break in the sound. On the bansuri the finger slides or lifts gradually; the breath keeps the tone alive through the whole journey.",
    how: [
      "Play the first note cleanly and hold it.",
      "Begin sliding the finger toward the target hole at the moment you want the glide to start.",
      "Keep the airstream slightly stronger through the slide; a meend that fades sounds like a mistake.",
      "Land exactly on the target pitch, not near it. Practice against a drone.",
    ],
    used: "Yaman, Darbari, Bhairav, Bhimpalasi. Meend is arguably the soul of Hindustani flute.",
    mistake: "Sliding too fast. A meend should pass through the microtones audibly, like a voice.",
    demos: [
      { label: "Ni → Sa, slow", phrase: "N:1.5 ~S':2.5", tempo: 0.5, drone: true },
      { label: "Ga → tivra Ma → Ga", phrase: "G:1.5 ~M^:2 ~G:1.5", tempo: 0.5, drone: true },
      { label: "Sa → Re → Ga, one breath", phrase: "S:1.2 ~R:1.2 ~G:2", tempo: 0.55, drone: true },
    ],
  },
  {
    id: "kan", name: "Kan", dev: "कण", translation: "Grace note",
    category: "Ornament", level: "Core",
    summary: "A fleeting touch of a neighbouring note before the main note, so short that it sounds like a flicker rather than a note. Kan swar is what makes a melody sound Indian.",
    how: [
      "Keep the main note in your ear; the kan is decoration, not a destination.",
      "Tap or lift the finger for a fraction of a second, then land on the main note.",
      "Use the kan from the note below or above depending on the raga.",
      "Start very slowly, then make it shorter and lighter until it is a flicker.",
    ],
    used: "Almost everywhere; especially in the alap and bandish of every raga.",
    mistake: "Making the kan too long and too loud. It should be a glimpse.",
    demos: [
      { label: "Kan on Sa (from Ni)", phrase: "S:1.2 .N:0.12 S:2", tempo: 0.55, drone: true },
      { label: "Kan on Ga (from Re)", phrase: "G:1.2 R:0.12 G:2", tempo: 0.55, drone: true },
      { label: "Kan inside a phrase", phrase: "G:1 R:0.12 G:1 M:0.12 G:1 R:1 S:2", tempo: 0.5, drone: true },
    ],
  },
  {
    id: "murki", name: "Murki", dev: "मुर्की", translation: "Little cluster",
    category: "Ornament", level: "Core",
    summary: "A small cluster of two or three notes played quickly around a main note. Softer and rounder than a khatka, it is like a miniature melodic flourish.",
    how: [
      "Choose a target note and two neighbours that belong to the raga.",
      "Play the cluster lightly and land on the target.",
      "Keep the cluster even; do not accent the first note.",
      "Try it in a slow raga first, then in a faster composition.",
    ],
    used: "Thumri, dhun, bhajan and the lighter sides of khayal.",
    mistake: "Making every murki the same. Vary the notes to fit the raga.",
    demos: [
      { label: "Murki around Sa", phrase: "R:0.18 S:0.18 .N:0.18 S:1.8", tempo: 0.5, drone: true },
      { label: "Murki around Dha", phrase: "D:0.18 n:0.18 D:0.18 P:0.18 D:2", tempo: 0.5, drone: true },
    ],
  },
  {
    id: "khatka", name: "Khatka", dev: "खटका", translation: "Sharp cluster",
    category: "Ornament", level: "Advanced",
    summary: "Like a murki but faster, harder and more percussive. A khatka is a quick, forceful cluster that decorates a landing note.",
    how: [
      "Start from a murki you know well, then speed it up and add a crisp attack.",
      "Let the cluster snap; the main note should sound like a landing.",
      "Use it sparingly in serious ragas, more freely in thumri and dhun.",
    ],
    used: "Light classical, folk, film and bhajan styles; occasionally in khayal.",
    mistake: "Using khatka in grave ragas like Darbari, where it sounds frivolous.",
    demos: [
      { label: "Khatka on Re", phrase: "R:0.12 S:0.12 .N:0.12 S:0.12 R:2", tempo: 0.5, drone: true },
      { label: "Khatka on Dha", phrase: "D:0.12 n:0.12 D:0.12 P:0.12 D:2", tempo: 0.5, drone: true },
    ],
  },
  {
    id: "gamak", name: "Gamak", dev: "गमक", translation: "Weighted oscillation",
    category: "Ornament", level: "Advanced",
    summary: "A forceful, weighted oscillation that begins from a neighbouring note and curves into the target. Gamak is heavier and more rhythmic than a simple vibrato.",
    how: [
      "Start slightly above the target note and dig into it with the finger.",
      "Move the finger up and down over the hole, not away from it, so the sound stays connected.",
      "Use the breath to give each turn weight. Think of a drum's vibration.",
      "Practice one note at a time against a drone before using it in a phrase.",
    ],
    used: "Malkauns, Darbari, Todi, Bhairav and all ragas that value depth over speed.",
    mistake: "Turning it into a fast trill. Gamak is broad and weighty, not a flutter.",
    demos: [
      { label: "Gamak on Ga", phrase: "G:2 ~R:0.14 ~G:0.14 ~R:0.14 ~G:0.14 ~R:0.14 ~G:1.2", tempo: 0.5, drone: true },
      { label: "Gamak on Ni", phrase: "N:2 ~D:0.14 ~N:0.14 ~D:0.14 ~N:0.14 ~D:0.14 ~N:1.2", tempo: 0.5, drone: true },
    ],
  },
  {
    id: "andolan", name: "Andolan", dev: "आंदोलन", translation: "Slow swing",
    category: "Ornament", level: "Advanced",
    summary: "A slow, gentle oscillation that touches the periphery of the neighbouring note. It is the characteristic treatment of komal notes in grave ragas.",
    how: [
      "Play the target komal note, then slowly ease toward the note above.",
      "Do not arrive at the upper note; just touch its edge and return.",
      "Keep the breath steady. Andolan is a swing, not a sob.",
      "Practice with a drone and a metronome so the oscillation has a pulse.",
    ],
    used: "Bhairav, Darbari, Todi, Bhairavi. Listen to any old recording of Bhairav for the model.",
    mistake: "Making it too fast or too wide. Andolan is narrow and patient.",
    demos: [
      { label: "Andolan on komal Re (Bhairav)", phrase: "r:1 ~R:0.55 ~r:0.55 ~R:0.55 ~r:1.5", tempo: 0.5, drone: true },
      { label: "Andolan on komal Dha (Darbari)", phrase: "d:1 ~n:0.6 ~d:0.6 ~n:0.6 ~d:1.6", tempo: 0.55, drone: true },
    ],
  },
  {
    id: "kampan", name: "Kampan", dev: "कंपन", translation: "Vibrato",
    category: "Breath", level: "Core",
    summary: "A controlled shimmer in the pitch, produced by the diaphragm or throat. Used gently, it warms a long note; used constantly, it becomes a tic.",
    how: [
      "Hold a steady note and pulse the abdomen very slightly, as if laughing softly.",
      "Keep the pulses even and narrow at first.",
      "Practice at different depths: a whisper of vibrato, then a wider one.",
      "In Hindustani music, save it for long notes; in lighter styles it can be used more freely.",
    ],
    used: "Sustained notes in alap, especially in lighter and devotional styles.",
    mistake: "Vibrato on every single note. It should be a colour, not a default.",
    demos: [
      { label: "Long Sa with gentle vibrato", phrase: "S:6", tempo: 0.55, drone: true },
      { label: "Vibrato through a descending phrase", phrase: "S':1 ~N:1 ~D:1 ~P:2", tempo: 0.55, drone: true },
    ],
  },
  {
    id: "tan", name: "Tan", dev: "तान", translation: "Fast melodic run",
    category: "Fingerwork", level: "Advanced",
    summary: "A rapid, rhythmic melodic run. Tans can be straight (sapaat), zigzag (palta), or ornamented with gamak. They are the fireworks of a khayal or instrumental performance.",
    how: [
      "Only start tans when your slow sargam is perfectly clean.",
      "Begin with a two-note group at a moderate speed, then extend.",
      "Keep the breath steady and the fingers close to the holes.",
      "End the tan on a strong note, usually Sam or a vadi note.",
    ],
    used: "Khayal and instrumental performances after the bandish is established.",
    mistake: "Muddy fingerwork and uneven notes. Speed is a by-product of accuracy.",
    demos: [
      { label: "Sapaat tan (straight)", phrase: "S R G M P D N S'", tempo: 0.16 },
      { label: "Palta tan (zigzag)", phrase: "S G R M G P M D P N D S'", tempo: 0.16 },
    ],
  },
  {
    id: "zamzama", name: "Zamzama", dev: "ज़मज़मा", translation: "Chained clusters",
    category: "Ornament", level: "Advanced",
    summary: "A chain of khatkas woven into a longer ornamented run. It sounds almost like texture rather than a melody: sharp gamaks strung end to end.",
    how: [
      "Master a single khatka first.",
      "Join two khatkas without breaking the breath.",
      "Slow the whole chain down until every landing note is clear, then speed it up.",
      "Use it as a flourish, not as the main substance of a raga.",
    ],
    used: "Thumri, tappa, folk-derived styles and occasional khayal flourishes.",
    mistake: "Losing the underlying raga in a cloud of notes. Keep the important notes anchored.",
    demos: [
      { label: "Short zamzama", phrase: "S:0.12 R:0.12 S:0.12 .N:0.12 S:0.12 R:0.12 G:0.12 R:0.12 S:0.12 .N:0.12 S:2", tempo: 0.45, drone: true },
      { label: "Longer chain", phrase: "G:0.12 M:0.12 G:0.12 R:0.12 G:0.12 M:0.12 P:0.12 M:0.12 G:0.12 R:0.12 G:0.12 M:0.12 G:0.12 R:0.12 S:2.5", tempo: 0.4, drone: true },
    ],
  },
  {
    id: "tonguing", name: "Tonguing", dev: "जीभ", translation: "Articulation",
    category: "Breath", level: "Core",
    summary: "Using the tongue to articulate notes: ta, da, tu-ku, ta-ka. Hindustani flute uses it for rhythmic accents, staccato passages and jhala-like energy.",
    how: [
      "Whisper 'ta' into the flute as you blow: the tongue touches just behind the top teeth.",
      "Try 'da' for a softer attack and 'tu-ku' for double tonguing.",
      "Keep the air pressure steady behind the tongue; articulation should not stop the tone.",
      "Practice on a single note, then on a scale.",
    ],
    used: "Rhythmic compositions, jhala sections, folk and light classical music.",
    mistake: "Stopping the air completely between notes. The tongue shapes the note; the breath drives it.",
    demos: [
      { label: "Ta-ta-ta on Sa", phrase: "S:0.6! S:0.6! S:0.6! S:0.6!", tempo: 0.6 },
      { label: "Double tongue (tu-ku)", phrase: "S:0.3! S:0.3! S:0.3! S:0.3! S:0.3! S:0.3! S:0.3! S:0.3!", tempo: 0.5 },
      { label: "Ta-ka-ta across a phrase", phrase: "S:0.4! R:0.4! G:0.4! M:0.4!", tempo: 0.55 },
    ],
  },
  {
    id: "dynamics", name: "Volume Control", dev: "बल", translation: "Crescendo & diminuendo",
    category: "Breath", level: "Core",
    summary: "Shaping a note by swelling and easing the air. On the bansuri the dynamics are intimate; they work best as subtle shading rather than dramatic contrast.",
    how: [
      "Begin a note softly with a slow, narrow airstream.",
      "Increase the air gradually and let the pitch stay stable. This is harder than it sounds.",
      "Reverse it: let the note die away without losing its centre.",
      "Practice over a drone so you can hear any pitch drift.",
    ],
    used: "All alap; especially in slow ragas such as Darbari and Bhairav.",
    mistake: "Pitch rising as you get louder. Listen to the drone and keep the column stable.",
    demos: [
      { label: "Swell on Sa", phrase: "S:5", tempo: 0.6, drone: true, swell: true },
      { label: "Swell on Ga, then fall to Sa", phrase: "G:4 S:4", tempo: 0.6, drone: true, swell: true },
    ],
  },
  {
    id: "circular-breathing", name: "Circular Breathing", dev: "चक्र श्वास", translation: "Continuous breath",
    category: "Breath", level: "Advanced",
    summary: "A technique for keeping the airstream continuous while inhaling through the nose. It is useful for long alap and for accompanying yourself on the tanpura, though it is not required for classical bansuri.",
    how: [
      "Fill your cheeks with air while playing a steady note.",
      "Push the cheek air out as you sniff in through the nose.",
      "Refill the lungs behind the cheek air, then return to normal breathing.",
      "Practice with a straw and a glass of water first: keep the bubbles steady while you sniff.",
      "Never force it. Dizziness means stop and rest.",
    ],
    used: "Long sustained passages, fusion and contemporary styles. Most classical bansuri playing simply uses well-planned breaths.",
    mistake: "Trying it before your normal breath support is solid. It is a party trick without a good tone.",
    demos: [],
  },
  {
    id: "alaap", name: "Alaap", dev: "आलाप", translation: "Free exposition",
    category: "Form", level: "Core",
    summary: "The unmeasured, slow introduction of a raga, without tabla. It reveals the raga note by note, beginning low and expanding upward. The classic structure: Sa → lower register → middle → upper.",
    how: [
      "Start on Sa or a nearby note in the lower register.",
      "Introduce the raga's characteristic phrases slowly, with meend and kan.",
      "Do not rush to the upper octave. Let each phrase settle.",
      "Keep the breath long and the tempo free.",
    ],
    used: "The opening of every classical performance; the heart of bansuri playing.",
    mistake: "Playing a scale instead of a raga. An alap should be made of phrases, not note-by-note climbs.",
    demos: [
      { label: "Yaman: opening alap", phrase: ".N:2 R:1.5 G:2 ~M^:2 G:1 R:1 S:3", tempo: 0.55, drone: true },
      { label: "Bhoopali: opening alap", phrase: "S:2 R G ~P:1.5 G R S:2 D:1.5 S R G:2 G R S:3", tempo: 0.5, drone: true },
    ],
  },
  {
    id: "bandish", name: "Bandish", dev: "बंदिश", translation: "Composition",
    category: "Form", level: "Core",
    summary: "A fixed composition in a raga and tala, usually with two sections: the sthayi (lower register, the anchor) and the antara (upper register). Bandish is the frame in which improvisation happens.",
    how: [
      "Learn the melody of the sthayi until it is automatic.",
      "Count the matras out loud while you play, keeping Sam as home.",
      "Add the antara only when the sthayi is stable.",
      "Then improvise around it: alap, tans, and back to the composition.",
    ],
    used: "Khayal, instrumental gat, bhajan and thumri.",
    mistake: "Losing the tala while chasing the melody. The theka is the floor you stand on.",
    demos: [
      { label: "Yaman: sthayi phrase", phrase: ".N:1 R:1 G:1.5 M^:1 G:1 R:1 S:3", tempo: 0.5, drone: true },
      { label: "Yaman: antara phrase", phrase: "D:1 N:1 S':2 N:1 D:1 P:2", tempo: 0.5, drone: true },
    ],
  },
];

/* ---------------- talas ---------------- */

const TALAS = [
  {
    id: "teentaal", name: "Teentaal", dev: "तीनताल", other: "Tintal · Trital",
    beats: 16, vibhags: [4, 4, 4, 4], tali: [1, 5, 13], khali: [9],
    bols: ["Dha", "Dhin", "Dhin", "Dha", "Dha", "Dhin", "Dhin", "Dha", "Dha", "Tin", "Tin", "Ta", "Ta", "Dhin", "Dhin", "Dha"],
    note: "The most common tala in Hindustani music: four equal vibhags of four. Sam is beat 1; the khali (empty) section begins on beat 9. Most instrumental bandishes you learn will be in Teentaal.",
    used: "Khayal, instrumental gat, bhajan, kathak",
  },
  {
    id: "ektaal", name: "Ektaal", dev: "एकताल", other: "Ektal",
    beats: 12, vibhags: [2, 2, 2, 2, 2, 2], tali: [1, 5, 9, 11], khali: [3, 7],
    bols: ["Dhin", "Dhin", "Dhage", "Tirakita", "Tu", "Na", "Kat", "Ta", "Dhage", "Tirakita", "Dhi", "Na"],
    note: "A twelve-beat cycle of six two-beat vibhags, with khali at beats 3 and 7. It is the classic tala for slow khayal and is also used in light classical music.",
    used: "Vilambit khayal, light classical",
  },
  {
    id: "jhaptaal", name: "Jhaptaal", dev: "झपताल", other: "Jhaptal",
    beats: 10, vibhags: [2, 3, 2, 3], tali: [1, 3, 8], khali: [6],
    bols: ["Dhi", "Na", "Dhi", "Dhi", "Na", "Ti", "Na", "Dhi", "Dhi", "Na"],
    note: "A ten-beat cycle divided 2–3–2–3. The asymmetric feel makes it a wonderful next tala after Teentaal, and it is widely used for khayal and instrumental compositions.",
    used: "Khayal, instrumental gat",
  },
  {
    id: "rupak", name: "Rupak", dev: "रूपक", other: "Roopak",
    beats: 7, vibhags: [3, 2, 2], tali: [4, 6], khali: [1],
    bols: ["Tin", "Tin", "Na", "Dhin", "Na", "Dhin", "Na"],
    note: "Seven beats in 3–2–2. Unusually, Sam is the khali section: the first beat has an 'empty' sound, and the tabla player must make it clearly audible.",
    used: "Khayal, instrumental, light classical",
  },
  {
    id: "dadra", name: "Dadra", dev: "दादरा", other: "Dādrā",
    beats: 6, vibhags: [3, 3], tali: [1], khali: [4],
    bols: ["Dha", "Dhin", "Na", "Dha", "Tin", "Na"],
    note: "Six beats in two groups of three. Simple and endlessly useful: thumri, dadra, bhajan, folk song and film music all use it.",
    used: "Thumri, bhajan, folk, film",
  },
  {
    id: "keherwa", name: "Keherwa", dev: "कहरवा", other: "Kaharva",
    beats: 8, vibhags: [4, 4], tali: [1], khali: [5],
    bols: ["Dha", "Ge", "Na", "Ti", "Na", "Ka", "Dhi", "Na"],
    note: "Eight beats in two groups of four. It is the everyday tala of bhajans, folk songs, qawwali and film music, with countless regional variants.",
    used: "Folk, bhajan, qawwali, film",
  },
];

/* ---------------- compositions ----------------
   Each score cell is one matra: a note, "S R" for two notes in the matra,
   "-" to hold, or "·" to rest. */

const COMPOSITIONS = [
  {
    id: "yaman-sargam-geet", title: "Sargam Geet in Yaman", dev: "यमन",
    raga: "Yaman", talaId: "teentaal", bpm: 72, level: "beginner",
    about: "An original course composition that walks the Yaman scale in a singable shape. It uses only the raga's own notes: N R G M^ P D, with Sa as home.",
    lines: [
      { label: "Sthayi", score: [".N", "R", "G", "M^", "G", "R", "S", "-", "P", "M^", "G", "R", "S", "-", ".N", "R"] },
      { label: "Antara", score: ["G", "M^", "D", "N", "S'", "-", "N", "D", "P", "M^", "G", "R", "G", "R", "S", "-"] },
    ],
  },
  {
    id: "bhoopali-bandish", title: "Bandish in Bhoopali", dev: "भूपाली",
    raga: "Bhoopali", talaId: "teentaal", bpm: 76, level: "beginner",
    about: "An original composition in Teentaal. Bhoopali has only five notes (S R G P D), so this is a good first bandish: fewer fingerings, more attention to tala.",
    lines: [
      { label: "Sthayi", score: ["G", "G", "R", "G", "P", "-", "G", "R", "S", "R", "G", "P", "G", "R", "S", "-"] },
      { label: "Antara", score: ["P", "D", "S'", "-", "D", "P", "G", "R", "G", "P", "D", "P", "G", "R", "S", "-"] },
    ],
  },
  {
    id: "kafi-bhajan", title: "Bhajan in Kafi", dev: "काफ़ी",
    raga: "Kafi", talaId: "keherwa", bpm: 84, level: "beginner",
    about: "A devotional melody in Kafi using Keherwa (8 beats). Komal Ga and komal Ni give it the warm, earthy colour of a bhajan.",
    lines: [
      { label: "Line 1", score: ["S", "R", "g", "M", "P", "-", "M", "g"] },
      { label: "Line 2", score: ["R", "-", "S", "-", "n", "S", "R", "g"] },
      { label: "Line 3", score: ["g", "M", "P", "D", "n", "S'", "n", "D"] },
      { label: "Line 4", score: ["P", "M", "g", "R", "S", "-", "-", "-"] },
    ],
  },
  {
    id: "bhairavi-thumri", title: "Thumri-ang in Bhairavi", dev: "भैरवी",
    raga: "Bhairavi", talaId: "dadra", bpm: 92, level: "intermediate",
    about: "A light-classical melody in Dadra (6 beats). Bhairavi's komal notes are played with slides; take it slowly and let the half-holes speak.",
    lines: [
      { label: "Line 1", score: ["g", "M", "P", "d", "P", "M"] },
      { label: "Line 2", score: ["g", "r", "S", "r", "g", "r"] },
      { label: "Line 3", score: ["M", "P", "d", "n", "S'", "n"] },
      { label: "Line 4", score: ["d", "P", "M", "g", "r", "S"] },
    ],
  },
  {
    id: "ode-to-joy", title: "Ode to Joy", dev: "आनंद धुन",
    raga: "Bilawal (major scale)", talaId: "keherwa", bpm: 84, level: "beginner",
    about: "Beethoven's familiar melody in the natural major scale (Bilawal thaat), used as a reading exercise in Keherwa. Play one line per breath, then try it with the tabla.",
    lines: [
      { label: "Line 1", score: ["G", "G", "M", "P", "P", "M", "G", "R"] },
      { label: "Line 2", score: ["S", "S", "R", "G", "G", "R", "R", "-"] },
      { label: "Line 3", score: ["G", "G", "M", "P", "P", "M", "G", "R"] },
      { label: "Line 4", score: ["S", "S", "R", "G", "R", "S", "S", "-"] },
    ],
  },
];

/* ---------------- glossary ---------------- */

const GLOSSARY = [
  { term: "Aroha / Arohana", dev: "आरोह", def: "The ascending scale of a raga, including any skipped notes or zigzags." },
  { term: "Avaroha / Avarohana", dev: "अवरोह", def: "The descending scale of a raga." },
  { term: "Alaap", dev: "आलाप", def: "The slow, unmeasured exposition of a raga before the tala begins." },
  { term: "Alankar / Palta", dev: "अलंकार / पलटा", def: "A repeating note pattern used for practice; the building blocks of speed and accuracy." },
  { term: "Andolan", dev: "आंदोलन", def: "A slow oscillation that touches the neighbouring note, especially on komal notes." },
  { term: "Antara", dev: "अंतरा", def: "The second section of a bandish, exploring the upper register." },
  { term: "Bandish", dev: "बंदिश", def: "A fixed composition in a raga and tala, with sthayi and antara sections." },
  { term: "Barhat", dev: "बढ़त", def: "The gradual expansion of a raga from the lower register upward." },
  { term: "Bol", dev: "बोल", def: "A syllable or phrase; used for tabla drum patterns and song lyrics." },
  { term: "Chalan", dev: "चलन", def: "The characteristic movement or gait of a raga." },
  { term: "Drut", dev: "द्रुत", def: "Fast tempo." },
  { term: "Gamak", dev: "गमक", def: "A forceful, weighted oscillation of pitch." },
  { term: "Gayaki", dev: "गायकी", def: "The 'singing style' of instrumental playing; imitating the human voice." },
  { term: "Gharana", dev: "घराना", def: "A school or lineage of musicians with a shared style." },
  { term: "Kan", dev: "कण", def: "A very brief grace note touching a neighbouring pitch." },
  { term: "Khatka", dev: "खटका", def: "A fast, forceful cluster of notes decorating a main note." },
  { term: "Khali", dev: "खाली", def: "The 'empty' beat of a tala, marked by a wave of the hand; opposite of tali." },
  { term: "Komal", dev: "कोमल", def: "A flattened note: komal Re, Ga, Dha and Ni." },
  { term: "Laya", dev: "लय", def: "Tempo: vilambit (slow), madhya (medium), drut (fast)." },
  { term: "Mandra", dev: "मंद्र", def: "The lower octave." },
  { term: "Matra", dev: "मात्रा", def: "A beat of a tala." },
  { term: "Madhya", dev: "मध्य", def: "The middle octave." },
  { term: "Meend", dev: "मींद", def: "A continuous glide between notes." },
  { term: "Murki", dev: "मुर्की", def: "A small, quick cluster of notes around a main note." },
  { term: "Nyas", dev: "न्यास", def: "A resting note on which a phrase settles." },
  { term: "Pakad", dev: "पकड़", def: "The signature phrase that identifies a raga." },
  { term: "Prahar", dev: "प्रहर", def: "A three-hour period of the day; ragas are traditionally assigned to prahars." },
  { term: "Raga", dev: "राग", def: "A melodic framework with its own notes, phrases, mood and rules of movement." },
  { term: "Rasa", dev: "रस", def: "The emotional flavour a raga evokes, such as shanta (peace) or karuna (pathos)." },
  { term: "Riyaz", dev: "रियाज़", def: "Daily disciplined practice." },
  { term: "Sam", dev: "सम", def: "Beat one of a tala, the point of resolution and return." },
  { term: "Samvadi", dev: "संवादी", def: "The second most important note of a raga, after the vadi." },
  { term: "Saptak", dev: "सप्तक", def: "An octave; the seven-note register." },
  { term: "Sargam", dev: "सरगम", def: "The solfège syllables Sa Re Ga Ma Pa Dha Ni." },
  { term: "Shruti", dev: "श्रुति", def: "A microtone; the traditional system speaks of 22 shrutis in the octave." },
  { term: "Shuddha", dev: "शुद्ध", def: "A natural or 'pure' note." },
  { term: "Sthayi", dev: "स्थायी", def: "The first section of a bandish, in the lower and middle register." },
  { term: "Swara", dev: "स्वर", def: "A musical note." },
  { term: "Tala", dev: "ताल", def: "A rhythmic cycle." },
  { term: "Tan", dev: "तान", def: "A fast melodic run." },
  { term: "Tanpura", dev: "तानपुरा", def: "The drone instrument that anchors the tonic and fifth." },
  { term: "Tar", dev: "तार", def: "The upper octave." },
  { term: "Thaat", dev: "ठाट", def: "A parent scale of seven notes; there are ten in the Bhatkhande system." },
  { term: "Theka", dev: "ठेका", def: "The standard drum pattern of a tala." },
  { term: "Tihai", dev: "तिहाई", def: "A phrase repeated three times, ending on Sam." },
  { term: "Tivra", dev: "तीव्र", def: "Raised; especially tivra Ma." },
  { term: "Vadi", dev: "वादी", def: "The most important note (king) of a raga." },
  { term: "Vakra", dev: "वक्र", def: "Zigzag or indirect movement in a raga's scale." },
  { term: "Vibhag", dev: "विभाग", def: "A section of a tala." },
  { term: "Vilambit", dev: "विलंबित", def: "Slow tempo." },
  { term: "Zamzama", dev: "ज़मज़मा", def: "A chain of fast ornamental clusters." },
];

/* =========================================================
   Extended raga library
   ========================================================= */

RAGAS.push(
  {
    id: "bilawal", name: "Bilawal", dev: "बिलावल", thaat: "Bilawal", level: "beginner",
    time: "Morning · second prahar (9 am–12 pm)", mood: "Bright, pure, cheerful",
    aroha: "S R G M P D S'", avaroha: "S' N D P M G R S",
    pakad: "G R G P, M G M R, S", vadi: "D", samvadi: "G",
    about: "Bilawal thaat is the natural major scale, and this raga is its named voice. It is a morning raga: bright and open, but not merely a scale. Its ascent often skips Ni, while the descent uses the full set.",
    tip: "The phrase G R G P and the M G M R turn are what make it a raga rather than a major scale.",
    alap: "S:2 R G:2 ~P:1.5 D:1.5 P:1 M:1.5 G:1 R:1 S:2.5 S':1.5 N:1.5 D:1 ~P:1.5 M:1 G R S:3",
  },
  {
    id: "pahadi", name: "Pahadi", dev: "पहाड़ी", thaat: "Bilawal (folk)", level: "beginner",
    time: "Any time", mood: "Folk-sweet, breezy, mountain air",
    aroha: "S R G P D S'", avaroha: "S' D P G R S",
    pakad: ".D .P .D S, R G, P G R S", vadi: "P", samvadi: "S", contested: true,
    about: "A folk-flavoured Himalayan raga, more a dhun than a strict classical framework. It outlines the major pentatonic with gentle touches of komal Ga and Ni, and it is the sound behind countless film songs and bhajans.",
    tip: "Keep it light; the komal touches are ornaments, not the main scale.",
    alap: "S:2 R G:2 ~P:2 G:1 R:1 S:2 .D:1 .P:1 .D:1 S:3",
  },
  {
    id: "shivranjani", name: "Shivranjani", dev: "शिवरंजनी", thaat: "Kafi (audav)", level: "beginner",
    time: "Any time · often late night", mood: "Yearning, tender, melancholic",
    aroha: "S R g P D S'", avaroha: "S' D P g R S",
    pakad: "S R g P, D P g R, S", vadi: "P", samvadi: "S",
    about: "A five-note raga (omitting Ma and Ni) with komal Ga: the natural minor pentatonic. Simple to finger and emotionally direct, it is a favourite in light music and film.",
    tip: "Let komal Ga sing; it carries the whole mood.",
    alap: "S:2 R:1.5 ~g:2 P:2 ~D:1.5 P:1 g:1.5 R:1.5 S:3",
  },
  {
    id: "abhogi", name: "Abhogi", dev: "अभोगी", thaat: "Kafi (audav)", level: "beginner",
    time: "Night · second prahar (9 pm–12 am)", mood: "Serene, devotional, calm",
    aroha: "S R g M D S'", avaroha: "S' D M g R S",
    pakad: "D S R g M, R S", vadi: "S", samvadi: "M",
    about: "A pentatonic raga of Kafi thaat omitting Pa and Ni, shared by the Hindustani and Carnatic traditions. Calm and devotional, it is a good study in making a few notes feel complete.",
    tip: "Make Sa and Ma the resting points; the ascent g M D S' is the spine.",
    alap: "S:2 R:1.5 g:1.5 ~M:2 D:1.5 S':2 D:1.5 M:1 g:1.5 R:1.5 S:3",
  },
  {
    id: "tilang", name: "Tilang", dev: "तिलंग", thaat: "Khamaj (audav)", level: "beginner",
    time: "Night · second prahar (9 pm–12 am)", mood: "Sweet, tender, devotional",
    aroha: "S G M P N S'", avaroha: "S' n P M G S",
    pakad: ".N S G M, N S', S' n P, G M G S", vadi: "G", samvadi: "N",
    about: "A pentatonic Khamaj-thaat raga (omitting Re and Dha) with shuddha Ni in ascent and komal Ni in descent. Sweet and tender, it appears in bhajan and light classical music.",
    tip: "The descent S' n P is the signature; keep it smooth.",
    alap: "S:2 G:1.5 M:2 ~P:1.5 N:1.5 S':2 n:1.5 P:1 M:1.5 G:1 S:3",
  },
  {
    id: "bihag", name: "Bihag", dev: "बिहाग", thaat: "Bilawal", level: "intermediate",
    time: "Night · second prahar (9 pm–12 am)", mood: "Romantic, regal, expansive",
    aroha: ".N S G M P N S'", avaroha: "S' N D P M G R S",
    pakad: ".N S G M P, G M G, R S", vadi: "G", samvadi: "N",
    about: "One of the most beloved night ragas, drawing from Bilawal thaat with occasional touches of tivra Ma in descent. Ga and Ni carry its weight, and the G M G turn is its fingerprint.",
    tip: "Use tivra Ma only as a passing touch in descent, if at all, and never in ascent.",
    alap: ".N:2 S:1.5 G:2 M:1.5 ~P:2 G:1 M:1 G:1 R:1 S:2 S':1.5 N:1.5 D:1 P:1.5 M:1 G:1 R:1 S:3",
  },
  {
    id: "kedar", name: "Kedar", dev: "केदार", thaat: "Kalyan", level: "intermediate",
    time: "Night · second prahar (9 pm–12 am)", mood: "Devotional, ornate, serene",
    aroha: "S M M^ P D P N S'", avaroha: "S' N D P M^ P M R S",
    pakad: "S M, M P, D P M, P M R S", vadi: "S", samvadi: "M",
    about: "A Kalyan-family raga that uses both Ma and tivra Ma. Its oscillation around Ma and Pa gives it an ornate, devotional character, traditionally associated with Shiva and the night.",
    tip: "The alternation M–M^–P is the heart of Kedar; keep it deliberate.",
    alap: "S:2 M:1.5 ~M^:1.5 P:2 D:1.5 P:1 M:1.5 P:1 M:1 R:1 S:2 S':1.5 N:1.5 D:1 P:1.5 M^:1 P:1 M:1 R:1 S:3",
  },
  {
    id: "marwa", name: "Marwa", dev: "मारवा", thaat: "Marwa", level: "intermediate",
    time: "Sunset · sandhi prakash (6–8 pm)", mood: "Mystical, tense, contemplative",
    aroha: ".N r G M^ D N S'", avaroha: "S' N D M^ G r S",
    pakad: "D M^ G r, G M^ G r S", vadi: "D", samvadi: "r",
    about: "A twilight raga that omits Pa and pairs komal Re with tivra Ma. The missing Pa creates a distinctive tension, and Marwa is often grouped with the sandhi prakash ragas of dusk.",
    tip: "Do not sneak in Pa. The tension is the point.",
    alap: ".N:2 r:1.5 ~G:2 M^:1.5 ~D:2 M^:1 G:1 r:1.5 S:3",
  },
  {
    id: "puriya-dhanashri", name: "Puriya Dhanashri", dev: "पूरिया धनश्री", thaat: "Poorvi", level: "intermediate",
    time: "Evening · sunset (6–9 pm)", mood: "Serious, weighty, devotional",
    aroha: ".N r G M^ P d P N S'", avaroha: "S' N d P M^ G M^ r G r S",
    pakad: ".N r G M^ P, d P, M^ G M^ r G r S", vadi: "P", samvadi: "r",
    about: "A grand Poorvi-thaat raga that begins on Ni and has a heavy, devotional character. Komal Re and Dha with tivra Ma create its dark shimmer.",
    tip: "Approach Ga and Dha with curves, not straight notes; the raga lives in the slide.",
    alap: ".N:2 r:1.5 ~G:2 M^:2 ~P:1.5 d:1 P:1 M^:1.5 ~G:1 M^:1 r:1 G:1 r:1 S:3",
  },
  {
    id: "jaunpuri", name: "Jaunpuri", dev: "जौनपुरी", thaat: "Asavari", level: "intermediate",
    time: "Late morning (9 am–12 pm)", mood: "Introspective, tender melancholy",
    aroha: "S R M P d n S'", avaroha: "S' n d P M g R S",
    pakad: "M P d M P, M g R M, g R S", vadi: "d", samvadi: "g",
    about: "A morning raga of Asavari thaat with komal Ga, Dha and Ni. Its ascent skips Ga and Ni while its descent is full, giving it a plaintive, introspective colour.",
    tip: "The turn M g R S must be slow and vocal; do not rush the komal Ga.",
    alap: "S:2 R:1.5 M:1.5 ~P:2 d:1.5 M:1 P:1 M:1.5 ~g:1.5 R:1 M:1 g:1 R:1 S:3",
  },
  {
    id: "asavari", name: "Asavari", dev: "आसावरी", thaat: "Asavari", level: "intermediate",
    time: "Late morning (9 am–12 pm)", mood: "Sober, austere, devotional",
    aroha: "S R M P d S'", avaroha: "S' n d P M g R S",
    pakad: "R M P, n d P, d M P, g R S", vadi: "d", samvadi: "g",
    about: "The parent raga of Asavari thaat, with komal Ga, Dha and Ni. Its ascent avoids Ga and Ni, and its serious morning mood has made it a classical staple.",
    tip: "Keep Pa strong and let n d P descend like a sigh.",
    alap: "S:2 R:1.5 M:1.5 ~P:2 d:1.5 n:1 d:1 P:1.5 M:1.5 ~g:1.5 R:1 S:3",
  },
  {
    id: "brindavani-sarang", name: "Brindavani Sarang", dev: "बृंदावनी सारंग", thaat: "Kafi", level: "intermediate",
    time: "Midday (12–3 pm)", mood: "Refreshing, breezy, devotional",
    aroha: "S R M P N S'", avaroha: "S' n P M R S",
    pakad: ".N S R, M R, P M R S", vadi: "R", samvadi: "P", contested: true,
    about: "A midday raga with a pentatonic ascent and komal Ni in descent. It evokes a breezy Vrindavan noon and is a fine study in the Sarang family.",
    tip: "Keep Re prominent; it is the raga's centre.",
    alap: "S:2 R:1.5 ~M:1.5 R:1 S:2 P:1.5 ~M:1 R:1.5 S:2 S':1.5 n:1.5 P:1 M:1.5 R:1 S:3",
  },
  {
    id: "tilak-kamod", name: "Tilak Kamod", dev: "तिलक कामोद", thaat: "Khamaj", level: "intermediate",
    time: "Night (9 pm–12 am)", mood: "Charming, romantic, semi-classical",
    aroha: "S R G S R M P D M P S'", avaroha: "S' P D M G S R G S .N",
    pakad: ".P .N S R G, S, R P M G, S .N", vadi: "R", samvadi: "P",
    about: "A lyrical Khamaj-thaat raga that mixes shuddha and komal Ni. Its zigzag movement and Ma–Pa turns give it a charming, semi-classical personality.",
    tip: "The phrase S R G S is the raga's fingerprint.",
    alap: ".P:1.5 .N:1.5 S:2 R:1.5 ~G:1.5 S:1.5 R:1.5 M:1.5 ~P:2 M:1 G:1 R:1 S:2.5 .N:1.5 S:3",
  },
  {
    id: "jog", name: "Jog", dev: "जोग", thaat: "Kafi", level: "intermediate",
    time: "Late night (9 pm–12 am)", mood: "Hypnotic, meditative, yogic",
    aroha: "S G M P n S'", avaroha: "S' n P M G M g S",
    pakad: "G M P n P, P n P M G M g S", vadi: "M", samvadi: "S",
    about: "A hypnotic night raga using both shuddha and komal Ga, with komal Ni. It omits Re and Dha, and its S–G–M–P core has made it a favourite of bansuri players.",
    tip: "The slide g–G–M is the heart of Jog; practise it slowly before using it.",
    alap: "S:2 G:1.5 M:2 P:1.5 ~n:1.5 P:1 M:1.5 G:1 ~g:1.5 S:2.5 S':1.5 n:1.5 P:1 M:1.5 ~g:1 S:3",
  },
  {
    id: "chandrakauns", name: "Chandrakauns", dev: "चंद्रकौंस", thaat: "Bhairavi (audav)", level: "intermediate",
    time: "Midnight (12–3 am)", mood: "Mysterious, deep, meditative",
    aroha: ".N S g M d N S'", avaroha: "S' N d M g M g S",
    pakad: "g M N d M g M g .N S", vadi: "M", samvadi: "S",
    about: "A pentatonic night raga (omitting Re and Pa) with komal Ga, Dha and Ni. Despite its minor colour it is considered auspicious, and it is often played late at night.",
    tip: "Emphasise the M–d oscillation and keep the lower Ni in the ascent.",
    alap: ".N:1.5 S:2 g:1.5 ~M:2 d:1.5 M:1 g:1.5 M:1 g:1 S:2.5 S':1.5 N:1.5 d:1 ~M:1.5 g:1 S:3",
  },
  {
    id: "madhuvanti", name: "Madhuvanti", dev: "मधुवंती", thaat: "Todi", level: "intermediate",
    time: "Late afternoon (4–7 pm)", mood: "Sweet, yearning, sophisticated",
    aroha: ".N S g M^ P N S'", avaroha: "S' N D P M^ g R S",
    pakad: ".N S g M^ P, M^ g R S", vadi: "P", samvadi: "S",
    about: "A modern-classical favourite with Todi's notes but a lighter, sweeter character. Komal Ga, tivra Ma and the turn M^ g R S give it its yearning quality.",
    tip: "The phrase M^ g R S is the raga in miniature.",
    alap: ".N:2 S:1.5 g:1.5 ~M^:2 P:1.5 ~N:1.5 S':2 N:1.5 D:1 P:1.5 M^:1.5 ~g:1.5 R:1 S:3",
  },
  {
    id: "patdeep", name: "Patdeep", dev: "पटदीप", thaat: "Kafi", level: "intermediate",
    time: "Afternoon (1–4 pm)", mood: "Tender, wistful, devotional",
    aroha: "S g M P N S'", avaroha: "S' N D P M g R S",
    pakad: "D P, g, M P N S'", vadi: "P", samvadi: "S",
    about: "A late-afternoon raga with komal Ga and Ni and a Ni that is often sung slightly sharp. It shares notes with Bhimpalasi but has a sweeter, more devotional gait.",
    tip: "The turn D P g M identifies it; keep Ga soft.",
    alap: "S:2 g:1.5 M:1.5 ~P:2 N:1.5 S':2 N:1.5 D:1 P:1 M:1.5 ~g:1.5 R:1 S:3",
  },
  {
    id: "ahir-bhairav", name: "Ahir Bhairav", dev: "अहीर भैरव", thaat: "Bhairav", level: "intermediate",
    time: "Morning (6–9 am)", mood: "Fresh, contemplative, devotional",
    aroha: "S r G M P D n S'", avaroha: "S' n D P M G r S",
    pakad: "G M r S, .D .N r S", vadi: "M", samvadi: "S",
    about: "A morning raga that blends Bhairav's komal Re with Kafi's komal Ni. It feels both ancient and fresh, and it is a favourite for slow bansuri alap.",
    tip: "The phrase G M r S is the door; keep the andolan on Re gentle.",
    alap: "S:2.5 r:1.5 ~G:2 M:1.5 ~P:1.5 M:1 G:1 ~r:2 S:2 .D:1.5 .n:1.5 r:1 S:3",
  },
  {
    id: "rageshri", name: "Rageshri", dev: "रागेश्री", thaat: "Khamaj", level: "intermediate",
    time: "Night (9 pm–12 am)", mood: "Romantic, tender, longing",
    aroha: "S G M D N S'", avaroha: "S' n D M G R S",
    pakad: "G M D N S', n D M, G M R S", vadi: "M", samvadi: "S",
    about: "A night raga of Khamaj thaat with both Ni forms. Its ascent omits Re and Pa, creating a floating quality; it is often heard in thumri and light classical music.",
    tip: "Do not rush to Pa; the raga often avoids it. Let M and D carry the phrase.",
    alap: "S:2 G:1.5 M:2 ~D:1.5 N:1.5 S':2 n:1.5 D:1 M:1.5 G:1 R:1 S:3",
  },
  {
    id: "miyan-ki-malhar", name: "Miyan ki Malhar", dev: "मियाँ की मल्हार", thaat: "Kafi", level: "advanced",
    time: "Monsoon · night (9 pm–12 am)", mood: "Rain-soaked, solemn, majestic",
    aroha: "S R P M P n D N S'", avaroha: "S' n D n M P g M R S",
    pakad: "R M R S | .n .P | M P n D N S | P g M R S", vadi: "M", samvadi: "S",
    about: "A monsoon raga attributed to Tansen, mixing Kafi's komal Ga and Ni with both Ni forms and a distinctive Re–Pa leap. It is one of the great rain ragas.",
    tip: "The leap R→P is the signature; then fold back into M.",
    alap: "S:2 R:1.5 ~P:2 M:1.5 P:1 n:1.5 D:1 N:1.5 S':2 n:1 D:1 P:1.5 M:1 ~g:1.5 M:1 R:1 S:3",
  },
  {
    id: "bahar", name: "Bahar", dev: "बहार", thaat: "Kafi", level: "advanced",
    time: "Spring · night (9 pm–12 am)", mood: "Exuberant, floral, romantic",
    aroha: ".n S g M P g M n D N S'", avaroha: "S' n D n P M P g M R S",
    pakad: "M P g M D N S'", vadi: "M", samvadi: "S",
    about: "A spring raga of the Kafi family with both Ni forms. Its zigzag ascent and energetic ornaments evoke blossoming and birdsong, and it is often paired with Basant.",
    tip: "The turn g M P g M is what makes it bloom; keep it light.",
    alap: ".n:1.5 S:2 g:1.5 M:2 P:1.5 ~g:1 M:1.5 n:1.5 D:1.5 N:1.5 S':2 n:1.5 D:1 P:1.5 M:1 ~g:1.5 M:1 R:1 S:3",
  },
  {
    id: "sohni", name: "Sohni", dev: "सोहनी", thaat: "Marwa", level: "advanced",
    time: "Dawn (4–7 am)", mood: "Luminous, austere, otherworldly",
    aroha: "S G M^ D N S'", avaroha: "S' r S N D M G r S",
    pakad: "N D, G M^ D N S' r S", vadi: "D", samvadi: "G",
    about: "A rare dawn raga of Marwa thaat with tivra Ma and shuddha Re in ascent but komal Re in descent. Its luminous, slightly austere mood makes it a favourite of advanced players.",
    tip: "The descent M G r S must be exact; the r is komal and low.",
    alap: "S:2 G:1.5 M^:2 ~D:1.5 N:1.5 S':2 r:1 S:1.5 G:1.5 M^:1.5 G:1 r:1 S:3",
  },
  {
    id: "lalit", name: "Lalit", dev: "ललित", thaat: "Marwa", level: "advanced",
    time: "Dawn (4–7 am)", mood: "Prayerful, bittersweet, still",
    aroha: ".N r G M M^ M G, M^ D S'", avaroha: "S' N D, M^ D M^ M G, R S",
    pakad: ".N R G M, D M^, M G, M^ G R S", vadi: "M", samvadi: "S",
    about: "A dawn raga using both Ma and tivra Ma, komal Re and a shadow of Dha. It has a prayerful, bittersweet character, associated with first light.",
    tip: "The M–M^ alternation must be smooth and slow; it is the raga's breath.",
    alap: ".N:2 r:1.5 ~G:2 M:1.5 M^:1.5 M:1 G:1 ~M^:1.5 D:1 M^:1 G:1 r:1 S:3",
  },
  {
    id: "basant", name: "Basant", dev: "बसंत", thaat: "Poorvi", level: "advanced",
    time: "Spring · early morning (4–7 am)", mood: "Festive, radiant, springlike",
    aroha: "S G M^ d r S'", avaroha: "S' N d P M G M d M G r S",
    pakad: "M^ d r S', r' N d P, M G M G", vadi: "S", samvadi: "P",
    about: "A spring raga of Poorvi thaat with tivra Ma, komal Dha and both Re forms. It announces spring and the Holi season, bright and auspicious.",
    tip: "Shuddha Re appears mainly in ascent; komal Re in descent. Hear the difference.",
    alap: "S:2 G:1.5 ~M^:1.5 d:1.5 r':1.5 S':2 N:1.5 d:1 P:1.5 M:1 G:1.5 ~M:1 d:1 M:1 G:1 r:1 S:3",
  },
  {
    id: "shri", name: "Shri", dev: "श्री", thaat: "Poorvi", level: "advanced",
    time: "Sunset (6–9 pm)", mood: "Majestic, devotional, profound",
    aroha: "S r r S r M^ P N S'", avaroha: "S' N d P M^ P d M^ G r P r G r S",
    pakad: "S r r S, r M^ P, d M^ G r G r S", vadi: "r", samvadi: "P",
    about: "One of the oldest and most revered evening ragas, of Poorvi thaat. Its repeated komal Re, tivra Ma and Dha–Ma turns give it a majestic, prayerful depth, and it is traditionally performed at sunset.",
    tip: "Do not hurry the repeated r r; it is a deliberate utterance.",
    alap: "S:2 r:1 r:1.5 ~M^:2 ~P:2 M^:1.5 G:1 ~r:2 P:1.5 r:1 G:1 r:1 S:3",
  },
  {
    id: "kausi-kanada", name: "Kausi Kanada", dev: "कौसी कान्हड़ा", thaat: "Asavari", level: "advanced",
    time: "Late night (12–3 am)", mood: "Grave, wistful, regal",
    aroha: "S R g M P D n S'", avaroha: "S' n D P M g R S",
    pakad: "g M R S, .D .n S R, M P g M R S", vadi: "M", samvadi: "S",
    about: "A Kanada-family raga of Asavari thaat with komal Ga, Dha and Ni. Its g M R S turn and grave late-night mood make it a demanding raga to shape.",
    tip: "Approach g from M, never bare; the family signature is g M R S.",
    alap: "S:2 R:1.5 ~g:1.5 M:2 ~P:1.5 g:1 M:1 ~R:1.5 S:2 .D:1.5 .n:1.5 S:1.5 M:1.5 ~P:1 g:1 M:1 R:1 S:3",
  },
  {
    id: "bilaskhani-todi", name: "Bilaskhani Todi", dev: "बिलासखानी तोड़ी", thaat: "Bhairavi", level: "advanced",
    time: "Morning (9 am–12 pm)", mood: "Plaintive, intimate, searching",
    aroha: "S r g M g P d n d S'", avaroha: "S' n d P M g r g r S",
    pakad: ".d S r g, M g, r g, r S", vadi: "d", samvadi: "g",
    about: "A morning raga attributed to Bilas Khan, son of Tansen. It uses the Bhairavi set of notes but phrases them like Todi, producing a plaintive, intimate character.",
    tip: "The descent r n d P is unusual; practise it slowly.",
    alap: "S:2.5 r:1.5 ~g:2 M:1.5 g:1 ~r:1.5 S:2 P:1.5 d:1 n:1 d:1 P:1.5 M:1.5 g:1 r:1 S:3",
  },
  {
    id: "multani", name: "Multani", dev: "मुल्तानी", thaat: "Todi", level: "advanced",
    time: "Afternoon (1–4 pm)", mood: "Ascetic, intense, contemplative",
    aroha: ".N S g M^ P N S'", avaroha: "S' N d P M^ g r S",
    pakad: ".N S g M^ P, M^ g r S", vadi: "P", samvadi: "S",
    about: "An afternoon raga of Todi thaat with komal Re, Ga and Dha and tivra Ma. Intense and ascetic, it has a strong Pa and is related to Todi but distinct in mood and movement.",
    tip: "The phrase g M^ P is where Multani differs from Todi; give Pa weight.",
    alap: ".N:2 S:1.5 g:1.5 ~M^:1.5 P:2 M^:1.5 g:1 ~r:1.5 S:2 S':1.5 d:1.5 P:1 M^:1.5 g:1 r:1 S:3",
  }
);

/* =========================================================
   Extended fluency patterns (alankars)
   ========================================================= */

ALANKARS.push(
  { name: "Five-note groups", desc: "Five-note groups, each starting one step higher. Keep the last note of each group clean before the next begins.", phrase: "S R G M P R G M P D G M P D N M P D N S'", tempo: 0.3 },
  { name: "Descending quads", desc: "Four-note groups descending, the mirror of pattern 4.", phrase: "S' N D P N D P M D P M G P M G R M G R S", tempo: 0.3 },
  { name: "1-2-3-1", desc: "Three up, then drop back to the first note. A classic palta for coordination.", phrase: "S R G S R G M R G M P G M P D M P D N P D N S'", tempo: 0.29 },
  { name: "1-2-3-2-1", desc: "A five-note wave. Keep the middle note of each group long enough to hear it.", phrase: "S R G R S R G M G R G M P M G M P D P M P D N D P D N S' N D", tempo: 0.3 },
  { name: "Thirds", desc: "Every other note. Trains wide intervals and an even tone across the register break.", phrase: "S G R M G P M D P N D S'", tempo: 0.36 },
  { name: "Fourths", desc: "Fourths up. Notice how the half-hole Ma changes the colour of each pair.", phrase: "S M R P G D M N P S'", tempo: 0.36 },
  { name: "Fifths", desc: "Fifths, the backbone of the tanpura. Excellent tuning practice.", phrase: "S P R D G N M S'", tempo: 0.36 },
  { name: "Bhairav scale", desc: "Komal Re and Dha. Slow down; the second degree is a half-hole.", phrase: "S r G M P d N S' S' N d P M G r S", tempo: 0.44 },
  { name: "Marwa scale", desc: "No Pa, komal Re, tivra Ma. A useful ear-training scale.", phrase: "S r G M^ D N S' S' N D M^ G r S", tempo: 0.44 },
  { name: "Todi scale", desc: "Four altered notes at once. The most demanding scale in the set.", phrase: "S r g M^ P d N S' S' N d P M^ g r S", tempo: 0.44 },
  { name: "Three octaves", desc: "A full-range exercise. Do not force the top; narrow the lips and support.", phrase: "S R G M P D N S' R' G' M' P' D' N' S'' S'' N' D' P' M' G' R' S' N D P M G R S", tempo: 0.24 },
  { name: "Bhoopali vakra", desc: "A zigzag confined to five notes, in the manner of Bhoopali. Make the turns musical, not mechanical.", phrase: "S R G R P G D P S' D P G R S R G P D P G R S", tempo: 0.3 }
);

/* =========================================================
   Advanced technique set
   ========================================================= */

TECHNIQUES.push(
  {
    id: "jod", name: "Jod", dev: "जोड़", translation: "Rhythmic unfolding",
    category: "Form", level: "Advanced",
    summary: "The section after alap: still without tabla, but now with a pulse. In bansuri playing, jod often uses tongued patterns and wider leaps to build energy.",
    how: [
      "Finish a short alap and choose a simple pulse, around 60–80 beats per minute.",
      "Play the raga's core phrases in that pulse, adding a light tongue ('da' or 'ta') to mark the beat.",
      "Build from long notes to two notes per beat, then four.",
      "Stay in the raga. Speed is not the goal; momentum is.",
    ],
    used: "The alap–jod–jhala arc of a classical bansuri performance.",
    mistake: "Treating jod as a fast alap. It needs a clear, repeating pulse.",
    demos: [
      { label: "Jod pattern on Sa–Ga", phrase: "S:0.4 R:0.4 G:0.4 R:0.4 S:0.4 R:0.4 G:0.4 M:0.4 G:0.4 R:0.4 G:0.4 M:0.4 P:0.4 M:0.4 G:0.4 R:0.4 S:1", tempo: 0.55, drone: true },
      { label: "Tongued jod in Pa", phrase: "P:0.35! D:0.35! P:0.35! D:0.35! P:0.35! D:0.35! N:0.35! D:0.35! P:1", tempo: 0.55, drone: true },
    ],
  },
  {
    id: "jhala", name: "Jhala", dev: "झाला", translation: "Percussive close",
    category: "Form", level: "Advanced",
    summary: "The fast, rhythmic close of the alap section, full of tongued energy. Jhala is where the flute becomes percussive.",
    how: [
      "Begin from a settled jod pulse.",
      "Keep the airstream constant and use a light 'ta-ka' tongue.",
      "Repeat a small cell (Sa–Pa is the classic) and gradually increase speed.",
      "End with a tihai or a long note on Sam if the tabla is present.",
    ],
    used: "The climax of instrumental alaps and the closing section of many gat performances.",
    mistake: "Losing tone quality in the excitement. The note must still ring.",
    demos: [
      { label: "Jhala on Sa–Pa", phrase: "S:0.16! P:0.16! S:0.16! P:0.16! S:0.16! P:0.16! S:0.16! P:0.16! S:0.16! P:0.16! S:0.16! P:0.16! S:0.16! P:0.16! S:0.16! P:0.16!", tempo: 0.6 },
      { label: "Jhala run up the scale", phrase: "S:0.16! R:0.16! G:0.16! R:0.16! S:0.16! R:0.16! G:0.16! M:0.16! G:0.16! R:0.16! G:0.16! M:0.16! P:0.16! M:0.16! G:0.16! R:0.16! S:0.2!", tempo: 0.6 },
    ],
  },
  {
    id: "tihai", name: "Tihai", dev: "तिहाई", translation: "Thrice-repeated cadence",
    category: "Form", level: "Advanced",
    summary: "A phrase repeated three times so that its final note lands exactly on Sam. Tihai is the classic cadence of Indian music: it turns a mathematical trick into a moment of arrival.",
    how: [
      "Choose a short phrase you can play evenly.",
      "Play it three times without a gap, at the same tempo each time.",
      "Count the total length and adjust so the last note falls on beat 1 of the cycle.",
      "Practise with the tabla or a metronome; without the beat it is just repetition.",
    ],
    used: "Ending alap, tans, bandish and dance pieces.",
    mistake: "Rushing the third repetition. Keep all three identical.",
    demos: [
      { label: "Three times to Sam (Sa)", phrase: "G:0.3 R:0.3 S:0.3 G:0.3 R:0.3 S:0.3 G:0.3 R:0.3 S:1.5", tempo: 0.6 },
      { label: "Tihai in the upper register", phrase: "P:0.25 M:0.25 G:0.25 P:0.25 M:0.25 G:0.25 P:0.25 M:0.25 G:2", tempo: 0.6 },
    ],
  },
  {
    id: "layakari", name: "Layakari", dev: "लयकारी", translation: "Rhythmic play",
    category: "Form", level: "Advanced",
    summary: "Rhythmic play: the same melodic material at different speeds against the cycle. Barabar (1×), dugun (2×), tigun (3×) and chaugun (4×) are the classic proportions.",
    how: [
      "Master the phrase at barabar (one note per beat).",
      "Play it at dugun (two notes per beat), keeping the phrase's shape.",
      "Try tigun (three) and chaugun (four) only when the earlier speeds are clean.",
      "Always return to Sam.",
    ],
    used: "Khayal and instrumental improvisation; the backbone of tala play.",
    mistake: "Speeding up the whole phrase instead of fitting it into fewer beats.",
    demos: [
      { label: "Barabar (1×)", phrase: "S:0.5 R:0.5 G:0.5 M:0.5 P:0.5 D:0.5 N:0.5 S':0.5", tempo: 0.5 },
      { label: "Dugun (2×)", phrase: "S:0.25 R:0.25 G:0.25 M:0.25 P:0.25 D:0.25 N:0.25 S':0.25 S':0.25 N:0.25 D:0.25 P:0.25 M:0.25 G:0.25 R:0.25 S:0.25", tempo: 0.5 },
    ],
  },
  {
    id: "sargam-tan", name: "Sargam Tan", dev: "सरगम तान", translation: "Spelled-out run",
    category: "Fingerwork", level: "Advanced",
    summary: "A fast melodic run that spells out sargam patterns. It is the showpiece of khayal and instrumental playing, and it demands a clean, light tongue and even fingers.",
    how: [
      "Take a four-note pattern and play it slowly and evenly.",
      "Extend it across the octave, then reverse it.",
      "Increase speed only when every note is clear and in tune.",
      "End the tan on a strong note, ideally Sam.",
    ],
    used: "After the bandish is established, in drut khayal and gat.",
    mistake: "Muddy fingers and uneven rhythm. Speed hides nothing.",
    demos: [
      { label: "Straight sargam tan", phrase: "S R G M P D N S' N D P M G R S", tempo: 0.16 },
      { label: "Zigzag sargam tan", phrase: "S G R M G P M D P N D S'", tempo: 0.16 },
    ],
  },
  {
    id: "gamak-tan", name: "Gamak Tan", dev: "गमक तान", translation: "Ornamented run",
    category: "Fingerwork", level: "Advanced",
    summary: "A tan in which each note carries a gamak curve. It is heavier and more ornamented than a plain sargam tan, and much harder to keep even.",
    how: [
      "First play the phrase plainly, in perfect rhythm.",
      "Add a small oscillating finger movement to each note, starting from the note above.",
      "Keep the rhythm identical; the ornament must not change the beat.",
      "Slow down immediately if the notes blur.",
    ],
    used: "Advanced khayal and instrumental improvisation, especially in serious ragas.",
    mistake: "Letting the gamak swallow the rhythm. The tala must still be obvious.",
    demos: [
      { label: "Gamak tan, lower tetrachord", phrase: "S:0.3 ~R:0.2 ~G:0.2 ~R:0.2 ~G:0.2 ~M:0.2 ~G:0.2 ~R:0.2 ~S:1", tempo: 0.5 },
      { label: "Gamak tan, upper tetrachord", phrase: "P:0.3 ~D:0.2 ~N:0.2 ~D:0.2 ~N:0.2 ~S':0.2 ~N:0.2 ~D:0.2 ~P:1", tempo: 0.5 },
    ],
  }
);

/* =========================================================
   More talas
   ========================================================= */

TALAS.push(
  {
    id: "deepchandi", name: "Deepchandi", dev: "दीपचंदी", other: "Dipchandi",
    beats: 14, vibhags: [3, 4, 3, 4], tali: [1, 4, 11], khali: [8],
    bols: ["Dha", "Dhin", "-", "Dha", "Dha", "Tin", "-", "Ta", "Tin", "-", "Dha", "Dha", "Dhin", "-"],
    note: "A lilting fourteen-beat cycle of thumri and light classical music. Its rests are part of the groove: count them fully and keep the pulse alive through them.",
    used: "Thumri, dadra, bhajan, light classical",
  },
  {
    id: "dhamar", name: "Dhamar", dev: "धमार", other: "Dhamaar",
    beats: 14, vibhags: [5, 2, 3, 4], tali: [1, 6, 11], khali: [8],
    bols: ["Ka", "Dhe", "Te", "Dhe", "Te", "Dha", "-", "Ga", "Te", "Te", "Te", "Te", "Ta", "-"],
    note: "The fourteen-beat cycle of the dhamar and hori genres, sung especially at Holi. Its 5–2–3–4 division is unmistakable once you have heard it.",
    used: "Dhamar, hori, dhrupad tradition",
  },
  {
    id: "chautal", name: "Chautal", dev: "चौताल", other: "Chartaal",
    beats: 12, vibhags: [2, 2, 2, 2, 2, 2], tali: [1, 5, 9, 11], khali: [3, 7],
    bols: ["Dha", "Dha", "Din", "Ta", "Kit", "Dha", "Din", "Ta", "Tita", "Kata", "Gadi", "Gana"],
    note: "A twelve-beat dhrupad cycle played on the pakhawaj, with a two-beat division that gives it a stately, open feel. The closing 'gadi gana' is a classic cadence.",
    used: "Dhrupad, pakhawaj",
  },
  {
    id: "jhumra", name: "Jhumra", dev: "झूमरा", other: "Jhoomra",
    beats: 14, vibhags: [3, 4, 3, 4], tali: [1, 4, 11], khali: [8],
    bols: ["Dhin", "Dha", "Tirakita", "Dhin", "Dhin", "Dhage", "Tirakita", "Tin", "Ta", "Tirakita", "Dhin", "Dhin", "Dhage", "Tirakita"],
    note: "A slow, ornamented fourteen-beat cycle for vilambit khayal. The dense Tirakita figures are what give it its rolling, heavy gait.",
    used: "Vilambit khayal",
  }
);

/* =========================================================
   More compositions
   ========================================================= */

COMPOSITIONS.push(
  {
    id: "desh-dhun", title: "Monsoon Dhun in Desh", dev: "देश",
    raga: "Desh", talaId: "keherwa", bpm: 80, level: "intermediate",
    about: "An original light-classical dhun in Desh. It uses shuddha Ni on the way up and komal Ni on the way down, the signature contrast of the raga.",
    lines: [
      { label: "Line 1", score: ["R", "M", "P", "N", "S'", "-", "n", "D"] },
      { label: "Line 2", score: ["P", "-", "M", "G", "R", "G", "R", "S"] },
      { label: "Line 3", score: ["S", "R", "M", "P", "N", "-", "S'", "-"] },
      { label: "Line 4", score: ["n", "D", "P", "M", "G", "R", "S", "-"] },
    ],
  },
  {
    id: "malkauns-bandish", title: "Bandish in Malkauns", dev: "मलकौंस",
    raga: "Malkauns", talaId: "teentaal", bpm: 64, level: "intermediate",
    about: "An original slow bandish in Malkauns. Stay low, give the komal Dha and Ni a gentle waver, and let the long notes ring.",
    lines: [
      { label: "Sthayi", score: ["S", "g", "M", "d", "n", "S'", "-", "n", "d", "M", "g", "M", "g", "S", "-", "-"] },
      { label: "Antara", score: ["S'", "n", "d", "M", "g", "M", "d", "n", "S'", "-", "n", "d", "M", "g", "S", "-"] },
    ],
  },
  {
    id: "yaman-gat", title: "Gat in Yaman", dev: "यमन",
    raga: "Yaman", talaId: "teentaal", bpm: 84, level: "intermediate",
    about: "An instrumental-style gat in Teentaal. The second line climbs to the upper Sa and Re, so keep the airstream fast but light.",
    lines: [
      { label: "Sthayi", score: [".N", "R", "G", "M^", "D", "N", "S'", "-", "N", "D", "P", "M^", "G", "R", "S", "-"] },
      { label: "Antara", score: ["G", "M^", "D", "N", "S'", "R'", "S'", "N", "D", "P", "M^", "G", "R", "G", "R", "S"] },
    ],
  },
  {
    id: "yaman-tarana", title: "Tarana-style piece in Yaman", dev: "यमन",
    raga: "Yaman", talaId: "teentaal", bpm: 96, level: "advanced",
    about: "A fast, rhythmic piece in the spirit of a tarana. Tarana is a vocal form, so on the flute it becomes a tongue-and-finger study: keep the notes even and the rhythm crisp.",
    lines: [
      { label: "Line 1", score: [".N", "R", "G", "M^", "G", "M^", "D", "N", "S'", "-", "N", "D", "P", "M^", "G", "R"] },
      { label: "Line 2", score: ["S", "R", "G", "M^", "D", "N", "S'", "R'", "S'", "N", "D", "P", "M^", "G", "R", "S"] },
    ],
  }
);

/* =========================================================
   Confusable ragas
   ========================================================= */

const CONFUSABLE_RAGAS = [
  { a: "bhairav", b: "ahir-bhairav", title: "Bhairav ↔ Ahir Bhairav", listen: "Both begin around komal Re. Bhairav keeps komal Dha and a grave andolan; Ahir Bhairav swaps in komal Ni and a lighter, more devotional gait." },
  { a: "bhimpalasi", b: "patdeep", title: "Bhimpalasi ↔ Patdeep", listen: "Same Kafi notes. Bhimpalasi leans on Ma and a full descent; Patdeep turns on D P g M and keeps Ga soft." },
  { a: "malkauns", b: "chandrakauns", title: "Malkauns ↔ Chandrakauns", listen: "Both are pentatonic and dark. Malkauns omits Re and Pa with komal Dha and Ni; Chandrakauns keeps shuddha Ni and feels more angular." },
  { a: "todi", b: "multani", title: "Todi ↔ Multani", listen: "Both are Todi thaat. Multani gives Pa much more weight around g M^ P; Todi is denser, lower on Re, and more microtonal." },
  { a: "darbari", b: "kausi-kanada", title: "Darbari ↔ Kausi Kanada", listen: "Both use the Kanada turn g M R S. Darbari lives low with slow andolan on Ga and Dha; Kausi is more compact and more openly melodic." },
  { a: "desh", b: "khamaj", title: "Desh ↔ Khamaj", listen: "Both are Khamaj thaat with komal Ni descending. Desh skips Ga and Dha ascending and touches the upper Sa quickly; Khamaj is fuller and more conversational." },
  { a: "kafi", b: "bageshree", title: "Kafi ↔ Bageshree", listen: "Both use komal Ga and Ni. Kafi stays earthy around Pa; Bageshree avoids Pa ascending and turns through M D n S." },
  { a: "bhairavi", b: "bilaskhani-todi", title: "Bhairavi ↔ Bilaskhani Todi", listen: "Both use the Bhairavi note set. Bilaskhani Todi phrases like Todi with a strong komal Ga; Bhairavi is broader, more devotional and less fixed in shape." },
];

/* =========================================================
   Full multi-part performances
   ========================================================= */

const talaSection = (name, score, talaId, bpm) => {
  const t = TALAS.find((x) => x.id === talaId);
  return { name, score, bpm, talaBols: t.bols, khali: t.khali, tali: t.tali, vibhags: t.vibhags };
};

const RAGA_PERFORMANCES = [
  {
    raga: "Yaman", form: "Khayal", tala: "Teentaal", title: "Khayal in Yaman",
    about: "A complete khayal-shaped performance: alap in three registers, jod, jhala, then a bandish with tabla, followed by vistaar, tans and a tihai.",
    sections: [
      { name: "Alap · mandra", phrase: ".N:3 R:2 G:2 ~M^:3 G:1 R:2 S:4 P:2 M^:2 ~G:2 R:2 S:5", tempo: 0.62 },
      { name: "Alap · madhya", phrase: ".N:2 R:1.5 G:2 ~M^:2 G:1 R:1 S:2.5 P:1.5 ~M^:2 G:1 R:1 S:3", tempo: 0.58 },
      { name: "Jod", phrase: "S:0.5 R:0.5 G:0.5 R:0.5 S:0.5 R:0.5 G:0.5 M^:0.5 G:0.5 R:0.5 G:0.5 M^:0.5 P:0.5 M^:0.5 G:0.5 R:0.5 S:1", tempo: 0.55 },
      { name: "Jhala", phrase: "S:0.3! P:0.3! S:0.3! P:0.3! S:0.3! P:0.3! S:0.3! P:0.3! S:0.3! P:0.3! S:0.3! P:0.3! S:0.3! P:0.3! S:0.3! P:0.3!", tempo: 0.62 },
      talaSection("Bandish · sthayi", [".N", "R", "G", "M^", "G", "R", "S", "-", "P", "M^", "G", "R", "S", "-", ".N", "R"], "teentaal", 66),
      talaSection("Bandish · antara", ["G", "M^", "D", "N", "S'", "-", "N", "D", "P", "M^", "G", "R", "G", "R", "S", "-"], "teentaal", 66),
      talaSection("Vistaar", [".N", "R", "G", "-", "M^", "G", "R", "S", "-", "P", "M^", "G", "-", "R", "S", "-"], "teentaal", 66),
      talaSection("Tans", ["S R G M", "P D N S'", "N D P M^", "G R S", "S R G M", "P D N S'", "N D P M^", "G R", "M^ G R S", "N D P M^", "G R S", "R G M^ P", "M^ G R S", "N D P", "M^ G R S", "·"], "teentaal", 66),
      talaSection("Tihai", ["-", "-", "-", "G", "R", "S", "-", "-", "G", "R", "S", "-", "-", "G", "R", "S"], "teentaal", 66),
    ],
  },
  {
    raga: "Bhairav", form: "Dhrupad", tala: "Chautal", title: "Dhrupad-style in Bhairav",
    about: "A dhrupad-shaped set: a long nom-tom-flavoured alap with andolan on komal Re and Dha, jod, jhala, then a composed piece in Chautal and a cadence.",
    sections: [
      { name: "Alap · nom-tom", phrase: "S:3 r:2 ~G:2 M:2 ~d:2 P:2 M:1 G:1 r:2 S:4", tempo: 0.62 },
      { name: "Alap · vistaar", phrase: "S:3 r:1.5 ~G:2 M:1.5 ~d:2 d:1 P:2 G:1.5 M:1.5 ~r:2 r:1 S:3", tempo: 0.58 },
      { name: "Jod", phrase: "S:0.5 r:0.5 G:0.5 r:0.5 S:0.5 r:0.5 G:0.5 M:0.5 G:0.5 r:0.5 G:0.5 M:0.5 P:0.5 M:0.5 G:0.5 r:0.5 S:1", tempo: 0.55 },
      { name: "Jhala", phrase: "S:0.3! P:0.3! S:0.3! P:0.3! S:0.3! P:0.3! S:0.3! P:0.3! S:0.3! P:0.3! S:0.3! P:0.3! S:0.3! P:0.3! S:0.3! P:0.3!", tempo: 0.62 },
      talaSection("Dhrupad · sthayi", ["S", "r", "G", "M", "P", "-", "d", "P", "M", "G", "r", "S"], "chautal", 58),
      talaSection("Dhrupad · antara", ["G", "M", "P", "d", "-", "P", "M", "G", "r", "S", "-", "-"], "chautal", 58),
      talaSection("Tihai", ["-", "G", "r", "S", "-", "G", "r", "S", "-", "G", "r", "S"], "chautal", 58),
    ],
  },
];

// Build a khayal-shaped set from a raga's own alap, pakad, scale and a bandish.
const khayalPerf = (ragaId, sthayi, antara, opts = {}) => {
  const r = RAGAS.find((x) => x.id === ragaId);
  const notes = r.aroha.split(/\s+/).filter((t) => t && t !== "|");
  const upper = notes[notes.length - 1] === "S'" ? notes.slice(0, -1) : notes;
  const cad = [...upper.slice(-2), "S"];
  const bpm = opts.bpm || 64;
  const jodSeq = [...notes, ...notes.slice().reverse()];
  const jod = jodSeq.map((t, i) => `${t}:${(0.8 - 0.3 * (i / Math.max(1, jodSeq.length - 1))).toFixed(2)}`).join(" ");
  const jhala = [...notes, ...notes.slice().reverse()].map((t) => `${t}:0.35!`).join(" ");
  return {
    raga: r.name, form: "Khayal", tala: "Teentaal", title: `Khayal in ${r.name}`,
    about: opts.about || `A khayal-shaped set in ${r.name}: alap, pakad, jod, jhala, a bandish with tabla, and a cadence.`,
    sections: [
      { name: "Alap · mandra", phrase: r.alap, tempo: opts.alapTempo || 0.62 },
      { name: "Alap · pakad", phrase: r.pakad, tempo: 0.55 },
      { name: "Jod", phrase: jod, tempo: 0.55, repeat: 2 },
      { name: "Jhala", phrase: jhala, tempo: 0.55, repeat: 2 },
      talaSection("Bandish · sthayi", sthayi, "teentaal", bpm),
      talaSection("Bandish · antara", antara, "teentaal", bpm),
      talaSection("Tihai", ["-", "-", "-", ...cad, "-", "-", ...cad, "-", "-", ...cad], "teentaal", bpm),
    ],
  };
};

RAGA_PERFORMANCES.push(
  khayalPerf("malkauns",
    ["S", "g", "M", "d", "n", "S'", "-", "n", "d", "M", "g", "M", "g", "S", "-", "-"],
    ["S'", "n", "d", "M", "g", "M", "d", "n", "S'", "-", "n", "d", "M", "g", "S", "-"],
    { bpm: 58, alapTempo: 0.68 }),
  khayalPerf("bhoopali",
    ["G", "G", "R", "G", "P", "-", "G", "R", "S", "R", "G", "P", "G", "R", "S", "-"],
    ["P", "D", "S'", "-", "D", "P", "G", "R", "G", "P", "D", "P", "G", "R", "S", "-"],
    { bpm: 72 }),
  khayalPerf("darbari",
    ["S", "R", "g", "M", "P", "-", "g", "M", "R", "S", "-", "d", "n", "P", "-", "-"],
    ["M", "P", "d", "n", "S'", "-", "n", "d", "P", "M", "g", "M", "R", "S", "-", "-"],
    { bpm: 52, alapTempo: 0.72 }),
  khayalPerf("bhimpalasi",
    [".n", "S", "g", "M", "P", "-", "M", "g", "R", "S", "-", "n", "S", "g", "M", "-"],
    ["P", "n", "S'", "-", "n", "D", "P", "M", "g", "R", "g", "M", "g", "R", "S", "-"],
    { bpm: 62 }),
  khayalPerf("todi",
    ["S", "r", "g", "M^", "P", "-", "M^", "g", "r", "S", "-", "d", "N", "S'", "-", "-"],
    ["P", "d", "N", "S'", "-", "N", "d", "P", "M^", "g", "r", "g", "r", "S", "-", "-"],
    { bpm: 56, alapTempo: 0.7 }),
  khayalPerf("khamaj",
    ["G", "M", "P", "D", "M", "G", "R", "S", "-", "n", "D", "P", "M", "G", "R", "S"],
    ["P", "D", "N", "S'", "-", "n", "D", "P", "M", "G", "M", "G", "R", "S", "-", "-"],
    { bpm: 68 })
);

// A bhajan-style setting of the Hare Krishna mahamantra.
RAGA_PERFORMANCES.push({
  raga: "Khamaj", form: "Bhajan", tala: "Keherwa", title: "Hare Krishna Mahamantra",
  about: "The popular Krishna mahamantra set as a bhajan in Khamaj, with the mantra melody in Keherwa and a short alap invocation.",
  sections: [
    { name: "Invocation · alap", phrase: "S:2 G:1.5 M:2 ~P:2 M:1 G:1.5 R:1 S:2 S':1.5 n:1.5 D:1 P:1.5 M:1 G:1 R:1 S:3", tempo: 0.6 },
    talaSection("Hare Krishna · Hare Rama", ["G", "M", "P", "M", "G", "R", "S", "-", "G", "M", "P", "M", "G", "R", "S", "-"], "keherwa", 72),
    talaSection("Krishna Krishna · Rama Rama", ["P", "D", "N", "D", "P", "M", "G", "-", "P", "D", "N", "S'", "n", "D", "P", "-"], "keherwa", 72),
    talaSection("Hare Hare · closing", ["S'", "n", "D", "P", "M", "G", "R", "S", "-", "-", "-", "-", "-", "-", "-", "-"], "keherwa", 66),
  ],
});

// An original Krishna-flute dhun in Hamsadhwani.
RAGA_PERFORMANCES.push({
  raga: "Hamsadhwani", form: "Dhun", tala: "Keherwa", title: "Hamsadhwani Dhun",
  about: "An original devotional dhun in Hamsadhwani – the raga named in the Krrish flute theme – with a short alap and a Keherwa melody.",
  sections: [
    { name: "Alap · invocation", phrase: "S:2 R G:2 ~P:2 G:1 R:1 S:2.5 S':1.5 N:1.5 P:1 G:1.5 R:1 S:3", tempo: 0.6 },
    talaSection("Dhun · line 1", ["S", "R", "G", "P", "G", "R", "S", "-", "G", "P", "N", "S'", "N", "P", "G", "-"], "keherwa", 80),
    talaSection("Dhun · line 2", ["P", "N", "S'", "N", "P", "G", "R", "-", "G", "R", "S", "-", "-", "-", "-", "-"], "keherwa", 80),
    talaSection("Dhun · closing", ["S'", "N", "P", "G", "R", "S", "-", "-", "-", "-", "-", "-", "-", "-", "-", "-"], "keherwa", 72),
  ],
});

/* =========================================================
   More compositions (Jhaptaal & Rupak)
   ========================================================= */

COMPOSITIONS.push(
  {
    id: "bhairav-jhaptaal", title: "Bandish in Bhairav", dev: "भैरव",
    raga: "Bhairav", talaId: "jhaptaal", bpm: 60, level: "advanced",
    about: "An original slow bandish in Jhaptaal. Keep komal Re and Dha soft, with a gentle slide into each.",
    lines: [
      { label: "Sthayi", score: ["S", "r", "G", "M", "P", "-", "d", "P", "M", "G"] },
      { label: "Antara", score: ["M", "r", "S", "-", "r", "G", "M", "G", "r", "S"] },
    ],
  },
  {
    id: "hamsadhwani-rupak", title: "Gat in Hamsadhwani", dev: "हंसध्वनि",
    raga: "Hamsadhwani", talaId: "rupak", bpm: 84, level: "intermediate",
    about: "An original gat in Rupak (7 beats). Rupak's first beat is khali, so let the phrase breathe there rather than thumping it.",
    lines: [
      { label: "Sthayi", score: ["S", "R", "G", "P", "G", "R", "S"] },
      { label: "Antara", score: ["G", "P", "N", "S'", "N", "P", "G"] },
      { label: "Closing", score: ["P", "G", "R", "S", "-", "-", "-"] },
    ],
  }
);

/* =========================================================
   Advanced repertoire (longer forms)
   ========================================================= */

COMPOSITIONS.push(
  {
    id: "bhairav-khayal", title: "Khayal in Bhairav", dev: "भैरव",
    raga: "Bhairav", talaId: "teentaal", bpm: 58, level: "advanced",
    about: "A four-part khayal in Bhairav: sthayi, antara, sanchari and abhog, each a full Teentaal cycle. The komal Re and Dha should waver, never sit flat.",
    lines: [
      { label: "Sthayi", score: ["S", "r", "G", "M", "P", "d", "P", "M", "G", "r", "S", "-", "r", "G", "M", "r"] },
      { label: "Antara", score: ["G", "M", "P", "d", "N", "S'", "-", "N", "d", "P", "M", "G", "r", "G", "r", "S"] },
      { label: "Sanchari", score: ["P", "d", "N", "S'", "r'", "S'", "N", "d", "P", "M", "G", "M", "r", "S", "-", "-"] },
      { label: "Abhog", score: ["G", "M", "P", "G", "M", "r", "S", "-", "r", "G", "M", "P", "d", "P", "r", "S"] },
    ],
  },
  {
    id: "malkauns-dhrupad", title: "Dhrupad in Malkauns", dev: "मलकौंस",
    raga: "Malkauns", talaId: "chautal", bpm: 52, level: "advanced",
    about: "A dhrupad-style set in Malkauns in Chautal: four 12-beat sections with a grave, slow gait. Let the deep notes ring.",
    lines: [
      { label: "Sthayi", score: ["S", "g", "M", "d", "n", "S'", "-", "n", "d", "M", "g", "S"] },
      { label: "Antara", score: ["S'", "n", "d", "M", "g", "M", "d", "n", "S'", "-", "n", "S'"] },
      { label: "Sanchari", score: ["g", "M", "d", "n", "S'", "n", "d", "M", "g", "M", "g", "S"] },
      { label: "Abhog", score: ["M", "d", "n", "S'", "n", "d", "M", "g", "M", "g", "S", "-"] },
    ],
  },
  {
    id: "darbari-gat", title: "Gat in Darbari Kanada", dev: "दरबारी कान्हड़ा",
    raga: "Darbari Kanada", talaId: "ektaal", bpm: 50, level: "advanced",
    about: "A slow instrumental gat in Ektaal, dwelling on the Kanada turn g M R S, with a vistaar line and tans.",
    lines: [
      { label: "Sthayi", score: ["S", "R", "g", "M", "P", "d", "n", "P", "M", "g", "R", "S"] },
      { label: "Antara", score: ["M", "P", "d", "n", "S'", "n", "d", "P", "M", "g", "R", "S"] },
      { label: "Vistaar", score: ["S", "-", "R", "g", "-", "M", "P", "-", "d", "n", "S'", "-"] },
      { label: "Tans", score: ["S R g M", "P d n S'", "n d P M", "g M R S", "g M P d", "n S' n d", "P M g R", "S g M P", "d n S' n", "d P M g", "R S", "·"] },
    ],
  },
  {
    id: "hamsadhwani-tarana", title: "Tarana in Hamsadhwani", dev: "हंसध्वनि",
    raga: "Hamsadhwani", talaId: "teentaal", bpm: 104, level: "advanced",
    about: "A fast tarana-style piece. On the flute the tarana syllables become tongued rhythms: keep every note even and light.",
    lines: [
      { label: "Sthayi", score: ["S", "R", "G", "P", "N", "S'", "-", "N", "P", "G", "R", "S", "-", "-", "-", "-"] },
      { label: "Antara", score: ["G", "P", "N", "S'", "R'", "S'", "N", "P", "G", "R", "G", "P", "N", "P", "G", "S"] },
    ],
  },
  {
    id: "khamaj-thumri", title: "Thumri in Khamaj", dev: "खमाज",
    raga: "Khamaj", talaId: "deepchandi", bpm: 72, level: "advanced",
    about: "A lyrical thumri-ang piece in Deepchandi, mixing shuddha Ni in ascent with komal Ni in descent.",
    lines: [
      { label: "Sthayi", score: ["G", "M", "P", "-", "D", "n", "D", "P", "M", "G", "R", "S", "-", "-"] },
      { label: "Antara", score: ["P", "D", "N", "S'", "-", "n", "D", "P", "M", "G", "M", "G", "R", "S"] },
      { label: "Abhog", score: ["M", "G", "R", "S", "-", "n", "D", "P", "-", "M", "G", "R", "S", "-"] },
    ],
  }
);
