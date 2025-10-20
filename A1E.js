/* ---------------- Calligraphy Typing + Fuse + Eye Rings (Centered) -------------
   Fixes:
   - Reliable fuse countdown & flame, clean remaining time text
   - Text input via keyTyped() (printables), keyPressed() handles BACKSPACE/ENTER
   - Eyes open in timed rings (OPEN1/2/3 respected)
   - Eye tracking targets mouseX, mouseY (not caret)
---------------------------------------------------------------------------------*/

// -------------------- CONFIG --------------------
const DURATION = 30000;        // 30 seconds per line
const OPEN1 = 10000, OPEN2 = 20000, OPEN3 = 30000;
const CELL = 22;               // fixed cell size
const COLS = 28;               // characters per row
const MAX_ROWS = 4;            // visual rows
const MODAL_SHAKE_MS = 1000;   // eye vibration time after end
let useBlinkingCaret = true;

// Public-domain lines
const LINES = [
  "Love is not love which alters when it alteration finds, or bends with the remover to remove.",
  "The world is too much with us; late and soon, getting and spending, we lay waste our powers.",
  "Because I could not stop for Death, he kindly stopped for me; the carriage held but just ourselves.",
  "Shall I compare thee to a summer's day? Thou art more lovely and more temperate; rough winds do shake the darling buds of May.",
  "Once upon a midnight dreary, while I pondered, weak and weary, over many a quaint and curious volume of forgotten lore."
];

// -------------------- STATE --------------------
let idx = 0;           // which sentence
let typed = "";        // confirmed typed text (only correct chars land here)
let startTime = 0;
let isOver = false, isWin = false, endTime = 0;
let eyes = [];

// sentence box geometry cache (recomputed in draw)
let boxGeom = null;

// -------------------- EYE CLASS --------------------
class Eye {
  constructor(cx, cy, radius, angle, openAt) {
    this.cx = cx; this.cy = cy; this.r = radius; this.a = angle;
    this.openAt = openAt;
    this.open = 0; // 0..1
  }
  update(now) {
    // Open when the round time has reached this ring's threshold
    this.open = (now - startTime >= this.openAt) ? 1 : 0;
  }
  draw(targetX, targetY, shakeAmt) {
    let x = this.cx + Math.cos(this.a) * this.r;
    let y = this.cy + Math.sin(this.a) * this.r;

    if (shakeAmt > 0) {
      x += (noise(frameCount + this.a) - 0.5) * shakeAmt;
      y += (noise(frameCount + this.a + 777) - 0.5) * shakeAmt;
    }

    // eyeball
    push();
    translate(x, y);
    noStroke();
    const eyeball = 24;
    fill(245);
    // vertical squash when closed
    ellipse(0, 0, eyeball, eyeball * (0.1 + 0.9 * this.open));

    // pupil toward target, clamped
    const dx = targetX - x, dy = targetY - y;
    let v = createVector(dx, dy);
    const maxOffset = eyeball * 0.25;
    if (v.mag() > 0) v.setMag(min(maxOffset, v.mag()));
    fill(20);
    ellipse(v.x * this.open * 0.9, v.y * this.open * 0.9, 8, 8);

    noFill(); stroke(60, 90); strokeWeight(1);
    ellipse(0, 0, eyeball, eyeball);
    pop();
  }
}

// -------------------- P5 LIFECYCLE --------------------
function setup() {
  createCanvas(940, 620);
  textAlign(LEFT, TOP);
  textSize(16);
  restartRound(true);
}

function restartRound(resetTyped) {
  if (resetTyped) typed = "";
  startTime = millis();               // set start time first
  isOver = false; isWin = false; endTime = 0;
  buildEyes();                        // build around the centered box
}

function buildEyes() {
  eyes = [];
  const g = computeBoxGeom(); // centered
  const cx = g.cx, cy = g.cy;

  // place rings OUTSIDE the box: start beyond half-diagonal + padding
  const halfW = g.w / 2, halfH = g.h / 2;
  const base = Math.hypot(halfW, halfH) + 28; // safe padding from corners
  const ringR = [base, base + 50, base + 100];
  const counts = [8, 12, 16];
  const opens = [OPEN1, OPEN2, OPEN3];

  for (let r = 0; r < 3; r++) {
    for (let i = 0; i < counts[r]; i++) {
      let ang = (TWO_PI * i) / counts[r];
      eyes.push(new Eye(cx, cy, ringR[r], ang, opens[r]));
    }
  }
}

function draw() {
  background(250);

  // keep geometry up to date (in case canvas ever changes)
  boxGeom = computeBoxGeom();

  drawSentenceArea();

  // eyes target: follow the mouse, not the caret
  const targetX = mouseX;
  const targetY = mouseY;

  // eyes
  const now = millis();
  const elapsed = constrain(now - startTime, 0, DURATION);
  let shake = 0;
  if (isOver && now - endTime < MODAL_SHAKE_MS) {
    shake = map(now - endTime, 0, MODAL_SHAKE_MS, 4, 0);
  }
  for (let e of eyes) { e.update(now); e.draw(targetX, targetY, shake); }

  // fuse
  drawFuse(elapsed);

  // end states
  if (!isOver && !isWin) {
    if (elapsed >= DURATION) { isOver = true; endTime = now; }
    else if (typed.length >= currentLine().length) { isWin = true; endTime = now; }
  }

  if (isOver || isWin) drawModal();
}

// -------------------- LAYOUT / GEOMETRY --------------------
function computeBoxGeom() {
  const w = COLS * CELL;
  const h = MAX_ROWS * CELL;
  const cx = width / 2;
  const cy = height / 2;         // exercise area centered vertically
  const left = cx - w / 2;
  const top  = cy - h / 2;
  return { left, top, w, h, cx, cy };
}

function currentLine() { return LINES[idx % LINES.length]; }
function indexToCell(i) { return { r: floor(i / COLS), c: i % COLS }; }

function caretScreenPos() {
  const s = currentLine();
  const i = min(typed.length, max(0, s.length - 1));
  const pos = indexToCell(i);
  const x = boxGeom.left + pos.c * CELL;
  const y = boxGeom.top  + pos.r * CELL;
  return { x, y, w: CELL, h: CELL };
}

// -------------------- DRAW: SENTENCE AREA --------------------
function drawSentenceArea() {
  const g = boxGeom;

  // grid
  push();
  translate(g.left, g.top);
  noFill(); stroke(220);
  for (let r = 0; r < MAX_ROWS; r++) {
    for (let c = 0; c < COLS; c++) rect(c * CELL, r * CELL, CELL, CELL);
  }
  pop();

  // label
  noStroke(); fill(40);
  textStyle(BOLD);
  textAlign(CENTER, TOP);
  text("Copy this line before the fuse burns out:", g.cx, g.top - 28);
  textStyle(NORMAL);
  textAlign(LEFT, TOP);

  // characters
  const s = currentLine();
  for (let i = 0; i < s.length; i++) {
    const pos = indexToCell(i);
    const x = g.left + pos.c * CELL + 4;
    const y = g.top  + pos.r * CELL + 2;
    noStroke();
    fill(150, 150, 150, 150); text(s[i], x, y); // base grey
    if (i < typed.length) { fill(10); text(s[i], x, y); } // confirmed black
  }

  // caret (dashed) — still shows progress box, but eyes follow mouse
  const caret = caretScreenPos();
  stroke(40); noFill();
  drawDashedRect(caret.x, caret.y, caret.w, caret.h, 4, useBlinkingCaret);
}

function drawDashedRect(x, y, w, h, step, blink) {
  if (blink && (frameCount % 50 >= 30)) return;
  for (let i = 0; i < w; i += step * 2) line(x + i, y, x + i + step, y);
  for (let i = 0; i < w; i += step * 2) line(x + i, y + h, x + i + step, y + h);
  for (let i = 0; i < h; i += step * 2) line(x, y + i, x, y + i + step);
  for (let i = 0; i < h; i += step * 2) line(x + w, y + i, x + w, y + i + step);
}

// -------------------- FUSE --------------------
function drawFuse(elapsed) {
  const L = width * 0.6;
  const x0 = width * 0.2, y = height * 0.82;
  const pct = constrain(elapsed / DURATION, 0, 1);

  stroke(180); strokeWeight(6); line(x0, y, x0 + L, y);         // base
  stroke(60);  strokeWeight(6); line(x0, y, x0 + L * pct, y);   // burned

  // flame
  const fx = x0 + L * pct;
  noStroke(); fill(255, 180, 0); ellipse(fx, y, 20, 16);
  fill(255, 120, 0); ellipse(fx - 3, y - 2, 12, 10);

  // time (clean numeric, no nf(string))
  noStroke(); fill(40);
  const remain = max(0, DURATION - elapsed);
  text((remain / 1000).toFixed(1) + " s", fx + 12, y - 18);
}

// -------------------- INPUT (STRICT MATCH) --------------------
// Printable characters arrive here reliably.
function keyTyped() {
  if (isOver || isWin) return false;

  const s = currentLine();
  const expected = s[typed.length];

  // Only accept if exactly matches expected next char.
  if (typeof key === "string" && key.length === 1 && key === expected) {
    typed += key;
  }
  // prevent browser shortcuts/scroll
  return false;
}

// Control keys like BACKSPACE / ENTER handled here.
function keyPressed() {
  if (isOver || isWin) return false;

  const s = currentLine();

  if (keyCode === BACKSPACE) {
    if (typed.length > 0) typed = typed.slice(0, typed.length - 1);
    return false;
  }

  // Treat ENTER/RETURN as space ONLY if the sentence expects a space next
  if ((keyCode === ENTER || keyCode === RETURN) && s[typed.length] === " ") {
    typed += " ";
    return false;
  }

  return false;
}

function keyPressed() {
  if (isOver || isWin) return;
  if (keyCode === BACKSPACE) {
    if (typed.length > 0) typed = typed.slice(0, typed.length - 1);
    return false;
  }
  // Optionally handle ENTER/RETURN as space if needed
}

function keyTyped() {
  if (isOver || isWin) return;
  const s = currentLine();
  let ch = key;
  // ENTER/RETURN treated as space, if the sentence expects a space next
  if (keyCode === ENTER || keyCode === RETURN) ch = " ";
  const expected = s[typed.length];
  if (typeof ch === "string" && ch.length === 1 && ch === expected) {
    typed += ch;
    if (typed.length >= s.length) {
      isWin = true;
      endTime = millis();
    }
  }
  // else: ignore silently (no change on screen)
}

function buttonRect1() { let w=150,h=40,x=width/2-170,y=height/2+60; return {x,y,w,h}; }
function buttonRect2() { let w=170,h=40,x=width/2+20, y=height/2+60; return {x,y,w,h}; }
function drawButton(r, label) {
  stroke(30); fill(245); rect(r.x, r.y, r.w, r.h, 10);
  noStroke(); fill(20); textAlign(CENTER, CENTER);
  text(label, r.x + r.w/2, r.y + r.h/2);
}

// -------------------- UTIL --------------------
function min(a,b){return (a<b)?a:b;}
