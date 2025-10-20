//Code A1D
//Exercise pick: Calligraphic polyline + Sorting rectangles

//rect array
let rects = [];
// mouse trail (calligraphic polyline)
const TRAIL_MAX = 100;
let trail = [];
// stroke thickness
const MIN_W = 1.5;
const MAX_W = 20;
//buttons
let btnReverse, btnL2R, btnR2L, btnAreaAsc, btnAreaDesc, btnClear;

//Setup canvas + rectangles + buttons
function setup() {
  createCanvas(720, 480);

  // Initial rectangles
  const grid = [
    { x: 130,  y: 120 },  { x: 210, y: 110 }, {x: 250, y: 150},
    { x: 420, y: 130 },  { x: 480, y: 150 }, {x: 540, y: 110},
    { x: 150,  y: 320 }, { x: 210, y: 290 }, {x: 180, y: 250},
    { x: 420, y: 280 }, { x: 490, y: 290 }, {x: 400, y: 380}, {x: 380, y: 320}
  ];

  for (const g of grid) {
    rects.push({
      x: g.x,
      y: g.y,
      w: random(60, 100),
      h: random(40, 80),
      c: randomPastel()
    });
  }

  //Buttons
  btnReverse = makeButton("Reverse", 20, 20, () => { rects.reverse(); });
  btnL2R = makeButton("Left → Right", 115, 20, () => {
    rects.sort((a,b) => a.x - b.x || a.y - b.y);
  });
  btnR2L = makeButton("Right → Left", 245, 20, () => {
    rects.sort((a,b) => b.x - a.x || a.y - b.y);
  });
  btnAreaAsc = makeButton("Area ↑", 375, 20, () => {
    rects.sort((a,b) => (a.w*a.h) - (b.w*b.h) || a.x - b.x);
  });
  btnAreaDesc = makeButton("Area ↓", 455, 20, () => {
    rects.sort((a,b) => (b.w*b.h) - (a.w*a.h) || a.x - b.x);
  });
  btnClear = makeButton("Clear Ink", 535, 20, () => { trail.length = 0; });
}

//Draw them out
function draw() {
  background(250);

  // draw rectangles
  for (const r of rects) {
    noStroke();
    fill(r.c);
    rect(r.x, r.y, r.w, r.h, 6);
  }

  // draw line
  updateTrail();
  drawTrail();
}

//Calligraphic polyline
function updateTrail() {
  if (mouseIsPressed) {
    trail.push({ x: mouseX, y: mouseY });
    if (trail.length > TRAIL_MAX) trail.shift();
  }
}

function drawTrail() {
  if (trail.length < 2) return;
  const cStart = rects[0].c;
  const cEnd = rects[rects.length-1].c;

  //find current max distance among segments
  let maxD = 0;
  for (let i = 1; i < trail.length; i++) {
    const a = trail[i-1], b = trail[i];
    maxD = max(maxD, dist(a.x, a.y, b.x, b.y));
  }
  if (maxD < 1) maxD = 1;

  strokeJoin(ROUND);
  strokeCap(ROUND);

  for (let i = 1; i < trail.length; i++) {
    const p0 = trail[i - 1];
    const p1 = trail[i];
    const d = dist(p0.x, p0.y, p1.x, p1.y);

    //Map using the current session max distance
    let w = map(d, 0, maxD, MAX_W, MIN_W);
    w = constrain(w, MIN_W, MAX_W);

    const t = i / (trail.length - 1);
    stroke(lerpColor(cStart, cEnd, t));
    strokeWeight(w);
    line(p0.x, p0.y, p1.x, p1.y);
  }
}

//area of rectangles
function area(r) { return r.w * r.h; }

//light pastel color
function randomPastel() {
  let r = random(180, 255);
  let g = random(180, 255);
  let b = random(180, 255);
  return color(r, g, b);
}

function makeButton(label, x, y, onClick) {
  const b = createButton(label);
  b.position(x, y);
  b.mousePressed(() => { onClick(); });
  b.style("padding", "6px 10px");
  b.style("border-radius", "8px");
  b.style("border", "1px solid #ddd");
  b.style("background", "#fff");
  b.style("cursor", "pointer");
  b.style("font-family", "system-ui, sans-serif");
  return b;
}


