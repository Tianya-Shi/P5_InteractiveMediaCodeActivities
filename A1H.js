/* -----------------------------------------------------------
   Tri-Fusion Word Theater (p5.js)
   Combines: Rhyming Couplets + Knock-Knock + “Dammit, Jim”
   Interactions:
     - Type a seed word → click [Compose]
     - Press SPACE or click canvas → reshuffle variations
     - Toggle buttons to show/hide panels
   Visual:
     - Animated speech bubbles + couplet card
     - Color accents  fill(255);
  textSize(14);
  text(""Dammit, Jim" Dramatic Aside", x + 16, y + 26);
  textSize(16);
  text(generated.jim, x + 16, y + 52);e with rhyme strength
   Notes:
     - Uses a lightweight rhyme heuristic (vowel-tail match).
     - All data is local (offline). Swap lists as desired.
----------------------------------------------------------- */

let seedInput, composeBtn, shuffleBtn;
let showJokeToggle, showCoupletToggle, showJimToggle;

let occupations = [
  "artist","astronaut","actor","archaeologist",
  "baker","bard","barista","biologist","blacksmith",
  "coder","composer","carpenter","chef","chemist",
  "dancer","designer","doctor","driver",
  "engineer","electrician",
  "farmer","filmmaker","fisher",
  "gamer","gardener","geologist",
  "hacker","historian",
  "illustrator","inventor",
  "juggler","journalist",
  "knitter","king",
  "librarian","lyricist",
  "magician","mathematician","mechanic","miner","musician",
  "nurse","novelist",
  "operator",
  "painter","pilot","poet","programmer","psychologist",
  "queen",
  "researcher","roboticist",
  "sailor","scientist","sculptor","singer","smith","surgeon",
  "teacher","tailor","technologist",
  "violinist","vintner",
  "welder","writer"
];

// Small seed fallback list so it’s fun even with empty input
let seedFallbacks = ["starlight","coffee","galaxy","rhythm","python","tango","glitter","thunder"];

let generated = {
  seed: "",
  rhymeMate: "",
  joke: { lines: [] },
  couplet: "",
  jim: ""
};

let animT = 0; // animation time

function setup() {
  createCanvas(900, 600);

  // Add CSS styling for white checkbox labels
  let style = createElement('style');
  style.html(`
    input[type="checkbox"] + span {
      color: white !important;
    }
  `);

  // --- UI: Seed input & compose ---
  seedInput = createInput("");
  seedInput.attribute("placeholder","Type a seed word");
  seedInput.position(20, 20).size(220);

  composeBtn = createButton("Generate");
  composeBtn.position(250, 20);
  composeBtn.mousePressed(() => composeFromSeed(seedInput.value()));

  shuffleBtn = createButton("Shuffle Variations (Space Bar)");
  shuffleBtn.position(340, 20);
  shuffleBtn.mousePressed(shuffleVariations);

  // --- Toggles for panels ---
  showJokeToggle = createCheckbox("Show Knock-Knock", true);
  showJokeToggle.position(20, 55);
  showCoupletToggle = createCheckbox("Show Couplet", true);
  showCoupletToggle.position(170, 55);
  showJimToggle = createCheckbox("Show “Dammit, Jim”", true);
  showJimToggle.position(290, 55);

  // First composition with a random seed
  composeFromSeed("");
}

function draw() {
  background(18, 20, 26);

  // subtle animated grid backdrop
  drawBackdrop();

  // Panels
  let y = 100;
  if (showJokeToggle.checked()) {
    y = drawKnockKnockPanel(20, y);
    y += 10;
  }
  if (showCoupletToggle.checked()) {
    y = drawCoupletPanel(20, y);
    y += 10;
  }
  if (showJimToggle.checked()) {
    y = drawJimPanel(20, y);
  }
}

function keyPressed() {
  if (key === ' ') {
    shuffleVariations();
  }
}

/* ===========================================================
   Composition Orchestration
=========================================================== */

function composeFromSeed(raw) {
  // 1) Normalize seed
  let seed = (raw || "").trim().toLowerCase();
  if (!seed) seed = random(seedFallbacks);
  generated.seed = seed;

  // 2) Find a rhyme mate (heuristic)
  let rhymeMate = findRhymeMate(seed);
  generated.rhymeMate = rhymeMate;

  // 3) Build Knock-Knock joke using seed & rhymeMate
  generated.joke.lines = buildKnockKnock(seed, rhymeMate);

  // 4) Build rhyming couplet that references the joke
  generated.couplet = buildCouplet(seed, rhymeMate);

  // 5) Build “Dammit, Jim” using occupations + context words from the joke
  generated.jim = buildDammitJim(seed, rhymeMate);
}

function shuffleVariations() {
  // re-roll the joke phrasing, couplet template, and “Jim” roles
  generated.joke.lines = buildKnockKnock(generated.seed, generated.rhymeMate);
  generated.couplet = buildCouplet(generated.seed, generated.rhymeMate);
  generated.jim = buildDammitJim(generated.seed, generated.rhymeMate);
}

/* ===========================================================
   Knock-Knock Construction
   Template:
     Knock, knock.
     Who’s there?
     <Seed>.
     <Seed> who?
     <Punchline using rhymeMate>!
=========================================================== */

function buildKnockKnock(seed, rhymeMate) {
  const openers = [
    "Knock, knock.",
    "Knock, knock?",
    "Knock… knock…",
    "KNOCK-KNOCK!"
  ];
  const whoThere = [
    "Who’s there?",
    "Who is there?",
    "Who dares disturb my debugging?"
  ];
  const seedWho = [
    `${capitalize(seed)} who?`,
    `${capitalize(seed)} whooo?`,
    `Umm… ${capitalize(seed)} who?`
  ];

  // Punchlines: attempt silly rhyme/near-rhyme with rhymeMate
  const punches = [
    `${capitalize(seed)} ${rhymeMate}? ${capitalize(rhymeMate)} at the door — let the rhythm through!`,
    `${capitalize(seed)} ${rhymeMate}? Open up, it’s ${capitalize(rhymeMate)} time!`,
    `${capitalize(seed)} ${rhymeMate}? Say it twice and the rhyme comes true.`,
    `${capitalize(seed)} ${rhymeMate}? Sounds like ${rhymeMate}-o’clock!`
  ];

  return [
    random(openers),
    random(whoThere),
    capitalize(seed) + ".",
    random(seedWho),
    random(punches)
  ];
}

/* ===========================================================
   Rhyming Couplet
   We try to end both lines with rhymeMate or a near rhyme.
   Simple templates keep it readable & grade-safe.
=========================================================== */
function buildCouplet(seed, rhymeMate) {
  const A = [
    `You whispered “${seed}” beneath code’s midnight hue,`,
    `A tap at the console—was it ${seed} breaking through?`,
    `Between logs and lint, I traced ${seed}’s clue,`
  ];
  const B = [
    `the door sang back softly: it rhymed with ${rhymeMate} too.`,
    `and fate knocked twice, echoing ${rhymeMate}—true.`,
    `’til punchlines arrived, humming ${rhymeMate} anew.`
  ];
  return random(A) + "\n" + random(B);
}

/* ===========================================================
   “Dammit, Jim” Line
   Template: Dammit, Jim, I’m an X, not a Y!
   We try to pick X/Y with vowel article “an” vs “a”.
   We also reference seed/rhyme to make it feel linked.
=========================================================== */
function buildDammitJim(seed, rhymeMate) {
  let x = random(occupations);
  let y = random(occupations.filter(o => o !== x));

  const xArt = needsAn(x) ? "an" : "a";
  const yArt = needsAn(y) ? "an" : "a";

  const tails = [
    `My brief is ${seed}, not ${rhymeMate}!`,
    `I rhyme with ${rhymeMate}, not ${seed}!`,
    `Can’t you hear the ${rhymeMate} in my soul?`
  ];

  return `Dammit, Jim, I’m ${xArt} ${x}, not ${yArt} ${y}! ${random(tails)}`;
}

/* ===========================================================
   Rhyme Heuristic (lightweight)
   - We define a "vowel tail": from the last vowel to the end.
   - Two words are “near rhymes” if their vowel tails match
     or share the same last 2–3 letters.
   - We then pick or synthesize a rhymeMate based on seed.
=========================================================== */
function findRhymeMate(seed) {
  // 1) Try to find an occupation that near-rhymes with seed
  let candidates = occupations.concat(seedFallbacks);
  let scored = candidates.map(w => {
    return { w, s: rhymeScore(seed, w) };
  });
  scored.sort((a,b) => b.s - a.s);

  // pick top good one that isn’t the exact seed
  for (let i = 0; i < scored.length; i++) {
    if (scored[i].w !== seed && scored[i].s > 0) return scored[i].w;
  }

  // 2) If nothing scored > 0, fabricate by swapping last syllable-ish
  let tail = vowelTail(seed);
  if (tail.length >= 2) {
    let prefix = seed.slice(0, max(1, seed.length - tail.length));
    // crude mutation
    return prefix + mutateTail(tail);
  }

  // 3) Absolute fallback
  return random(seedFallbacks.filter(w => w !== seed));
}

function rhymeScore(a, b) {
  a = (a||"").toLowerCase();
  b = (b||"").toLowerCase();
  if (a === b) return 0;

  const ta = vowelTail(a);
  const tb = vowelTail(b);
  let score = 0;

  // tail match
  if (ta && tb && ta === tb) score += 3;

  // last 3 or 2 letters match
  if (a.slice(-3) === b.slice(-3)) score += 2;
  else if (a.slice(-2) === b.slice(-2)) score += 1;

  // shared ending consonant
  if (/[bcdfghjklmnpqrstvwxyz]$/.test(a) && a.slice(-1) === b.slice(-1)) score += 1;

  return score;
}

function vowelTail(w) {
  const vowels = "aeiouy";
  for (let i = w.length - 1; i >= 0; i--) {
    if (vowels.includes(w[i])) {
      return w.slice(i); // from last vowel to end
    }
  }
  return w.slice(-2); // tiny fallback
}

function mutateTail(t) {
  // tiny set of playful swaps for variety
  const swaps = {
    "ight":"ite","ime":"yme","ing":"ink","eau":"o","eon":"eum","oon":"une",
    "ake":"ache","are":"air","ove":"oaf","end":"ent","ore":"aur","ow":"ough"
  };
  for (let k in swaps) {
    if (t.endsWith(k)) return t.replace(k, swaps[k]);
  }
  // otherwise, minor shuffle: swap last two letters
  if (t.length >= 2) return t.slice(0,-2) + t.slice(-1) + t.slice(-2,-1);
  return t;
}

function needsAn(word) {
  // “an” before vowel sound (simple: first letter vowel)
  return /^[aeiou]/i.test(word);
}

function capitalize(w) {
  return w.charAt(0).toUpperCase() + w.slice(1);
}

//Drawing Panels

function drawKnockKnockPanel(x, y) {
  let w = width - 40;
  let h = 180;

  push();
  // Color hue shifts with rhyme strength between seed & rhymeMate
  let s = constrain(rhymeScore(generated.seed, generated.rhymeMate), 0, 5);
  let base = map(s, 0, 5, 160, 300); // bluish → purple
  let pulsate = 10 * sin(animT * 2.0);
  fill(base + pulsate, 60, 90, 150); // not HSB, but we’ll fake a tint in RGB
  stroke(255, 180);
  strokeWeight(2);
  drawRoundedRect(x, y, w, h, 16);

  // Speech bubble layout
  fill(255);
  noStroke();
  textSize(14);
  let lines = generated.joke.lines;
  let yy = y + 28;

  // title
  text("Knock-Knock Theater", x + 16, yy);
  yy += 20;

  for (let i = 0; i < lines.length; i++) {
    drawBubble(lines[i], x + 20 + (i%2)*420, yy + i*22, (i%2===0));
  }
  pop();

  return y + h;
}

function drawCoupletPanel(x, y) {
  let w = width - 40;
  let h = 140;

  push();
  stroke(255, 180);
  strokeWeight(2);
  fill(35, 60, 84, 200);
  drawRoundedRect(x, y, w, h, 16);
  noStroke();     
  // Card
  let cx = x + 16, cy = y + 26;
  fill(255);
  textSize(14);
  text("Rhyming Couplet", cx, cy);

  textSize(16);
  let lyric = generated.couplet.split("\n");
  cy += 26;
  text(lyric[0], cx, cy);
  cy += 24;
  text(lyric[1], cx, cy);

  // Seed & rhyme tag
  cy += 20;
  fill(200);
  textSize(12);
  pop();
  return y + h;
}

function drawJimPanel(x, y) {
  let w = width - 40;
  let h = 110;

  push();
  stroke(255, 180);
  strokeWeight(2);
  fill(52, 30, 70, 220);
  drawRoundedRect(x, y, w, h, 16);
  noStroke();     
  fill(255);
  textSize(14);
  text("“Dammit, Jim” Dramatic Aside", x + 16, y + 26);
  //textStyle(NORMAL);
  textSize(16);
  text(generated.jim, x + 16, y + 52);

  pop();
  return y + h;
}

//Helpers: visuals

function drawBackdrop() {
  push();
  stroke(255, 18);
  for (let i = 0; i < width; i += 20) {
    line(i + 10 * sin(animT + i * 0.01), 80, i, height);
  }
  pop();
}

function drawRoundedRect(x, y, w, h, r) {
  beginShape();
  vertex(x+r, y);
  vertex(x+w-r, y);
  bezierVertex(x+w, y, x+w, y, x+w, y+r);
  vertex(x+w, y+h-r);
  bezierVertex(x+w, y+h, x+w, y+h, x+w-r, y+h);
  vertex(x+r, y+h);
  bezierVertex(x, y+h, x, y+h, x, y+h-r);
  vertex(x, y+r);
  bezierVertex(x, y, x, y, x+r, y);
  endShape(CLOSE);
}

function drawBubble(t, x, y, left) {
  // simple left/right bubble offset
  let pad = 8;
  textSize(14);
  let tw = textWidth(t) + pad*2;
  let th = 22;
  push();
  noStroke();
  fill(left ? 240 : 210, left ? 240 : 230, left ? 255 : 240, 230);
  rect(x, y-16, tw, th, 8);
  fill(20);
  text(t, x + pad, y);
  pop();
}
