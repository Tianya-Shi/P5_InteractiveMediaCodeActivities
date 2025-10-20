// === p5.js + p5.sound minimal CYOA with hover doors + clickable dice ===

let state = "hall";        // current room id
let rooms = {};            // room graph
let diceValue = null;      // last dice result (1..6)
let score = 0;             // optional score from dice effects
let diceRolled = false;    // has dice been rolled in this room?

// Layout constants (room drawing + dice panel)
const ROOM_BOUNDS = { x: 60, y: 80, w: 680, h: 300 };  // "room" rectangle
const DOOR_SIZE   = { w: 120, h: 200 };                // door rectangle size
const DICE_PANEL  = { x: 640, y: 10, w: 130, h: 60 };  // clickable dice panel

// Sounds
let sDoor, sGood, sBad;

function preload() {
  soundFormats('mp3');
  sDoor = loadSound('assets/door.mp3', () => {}, () => {});
  sGood = loadSound('assets/good.mp3', () => {}, () => {});
  sBad  = loadSound('assets/bad.mp3',  () => {}, () => {});
}

function setup() {
  createCanvas(800, 520);
  textFont('sans-serif');
  setupRooms();
  diceRolled = false;
}

function draw() {
  background(18);

  // 1) Title & description
  const r = rooms[state];
  fill(255);
  textAlign(LEFT, TOP);
  textSize(26);
  text(r.title, 24, 20);

  textSize(14);
  textLeading(20);
  fill(220);
  text(r.desc, 24, 56, 560, 60);

  // 2) Draw a simple "room": walls, floor, doors
  drawRoomFrame();
  const doorRects = layoutDoors(r.options); // compute door rectangles
  drawDoors(r, doorRects);                  // draw with hover effect

  // 3) Dice panel (clickable) - not shown in ending rooms
  const endingRooms = ["hide", "alarm", "escape"];
  if (!endingRooms.includes(state)) {
    drawDicePanel();
  }

  // 4) HUD: show last dice + score
  fill(220);
  textSize(14);
  if (diceValue !== null) {
    text(`Dice: ${diceValue}`, 24, height - 28);
  }
  text(`Score: ${score}`, 120, height - 28);
}

function mouseReleased() {
  // Dice panel only active in non-ending rooms
  const endingRooms = ["hide", "alarm", "escape"];
  if (!endingRooms.includes(state) && !diceRolled && pointInRect(mouseX, mouseY, DICE_PANEL)) {
    rollDiceOnce();
    return;
  }

  // In ending rooms, doors are always clickable (no dice gating)
  const r = rooms[state];
  const doorRects = layoutDoors(r.options);
  // Rooftop special logic for escape door
  if (state === "roof") {
    for (let i = 0; i < doorRects.length; i++) {
      const dr = doorRects[i];
      const isEscape = r.options[i].next === "escape";
      if (pointInRect(mouseX, mouseY, dr)) {
        if (isEscape && score < 1) {
          // Not enough score, can't escape
          return;
        }
        if (sDoor && sDoor.isLoaded()) sDoor.play();
        state = r.options[i].next;
        diceRolled = false;
        diceValue = null;
        return;
      }
    }
    return;
  }

  // Reset score if clicking a door labeled 'Restart' or 'Play Again'
  for (let i = 0; i < doorRects.length; i++) {
    const dr = doorRects[i];
    const label = r.options[i].label ? r.options[i].label.toLowerCase() : "";
    if (pointInRect(mouseX, mouseY, dr) && (label.includes('restart') || label.includes('play again'))) {
      score = 0;
    }
  }

  // Else: clicking a door -> change state (only if dice has been rolled)
  if (!endingRooms.includes(state) && !diceRolled) return;
  for (let i = 0; i < doorRects.length; i++) {
    const dr = doorRects[i];
    if (pointInRect(mouseX, mouseY, dr)) {
      if (sDoor && sDoor.isLoaded()) sDoor.play();
      state = r.options[i].next;
      // Reset dice state for new room
      diceRolled = false;
      diceValue = null;
      return;
    }
  }
}

// ---------- Narrative graph (YOU edit text + options here) ------------
function setupRooms() {
  rooms["hall"] = {
    title: "Hallway",
    desc:  "A dim corridor. Two doors wait quietly.",
    options: [
      { label: "To Library", next: "library" },
      { label: "To Lab",     next: "lab" }
    ]
  };

  rooms["library"] = {
    title: "Library",
    desc:  "Dust and whispers of paper. A note glints under lamp light.",
    options: [
      { label: "Read the Note", next: "note" },
      { label: "Back to Hall",   next: "hall" }
    ]
  };

  rooms["lab"] = {
    title: "Lab",
    desc:  "Cold steel and a blinking ERR panel. A vent hums.",
    options: [
      { label: "Inspect Panel",  next: "panel" },
      { label: "Enter Vent",     next: "vent"  }
    ]
  };

  rooms["note"] = {
    title: "The Note",
    desc:  "‘6 & the wind will guide you.’ Footsteps approach.",
    options: [
      { label: "Hide",       next: "hide" },
      { label: "Back Hall",  next: "hall" }
    ]
  };

  rooms["panel"] = {
    title: "Panel",
    desc:  "Sparks. Six-digit prompt awaits.",
    options: [
      { label: "Press Random", next: "alarm" },
      { label: "Retreat",      next: "lab"   }
    ]
  };

  rooms["vent"] = {
    title: "Vent",
    desc:  "Cramped and metallic.",
    options: [
      { label: "Keep Crawling", next: "roof" },
      { label: "Return",        next: "lab"  }
    ]
  };

  // Endings
  rooms["hide"] = {
    title: "Safe… For Now",
    desc:  "Silence returns. Your breath steadies.",
    options: [{ label: "Restart", next: "hall" }]
  };

  rooms["alarm"] = {
    title: "Alarm!",
    desc:  "Sirens. Doors lock down.",
    options: [{ label: "Restart", next: "hall" }]
  };

  rooms["roof"] = {
    title: "Rooftop",
    desc:  "Night wind tastes like freedom.",
    options: [
      { label: "Escape",  next: "escape" },
      { label: "Return",  next: "vent"   }
    ]
  };

  rooms["escape"] = {
    title: "Escape",
    desc:  "You vanish into the city—freedom.",
    options: [{ label: "Play Again", next: "hall" }]
  };
}

// ------------------ Visual helpers (room & doors) ---------------------
function drawRoomFrame() {
  // Wall (light grey)
  noStroke();
  fill(200);
  rect(ROOM_BOUNDS.x, ROOM_BOUNDS.y, ROOM_BOUNDS.w, ROOM_BOUNDS.h);
  // Floor (darker grey)
  fill(120);
  rect(ROOM_BOUNDS.x, ROOM_BOUNDS.y + ROOM_BOUNDS.h - 80, ROOM_BOUNDS.w, 80);
}

function layoutDoors(options) {
  // Place doors evenly along the bottom wall inside the room bounds.
  const m = 28; // margin from side walls
  const gap = (ROOM_BOUNDS.w - 2 * m - options.length * DOOR_SIZE.w) / max(1, options.length - 1);
  const y  = ROOM_BOUNDS.y + ROOM_BOUNDS.h - DOOR_SIZE.h - 12; // slightly above floor
  const rects = [];
  for (let i = 0; i < options.length; i++) {
    const x = ROOM_BOUNDS.x + m + i * (DOOR_SIZE.w + gap);
    rects.push({ x, y, w: DOOR_SIZE.w, h: DOOR_SIZE.h });
  }
  return rects;
}

function drawDoors(room, rects) {
  textAlign(CENTER, CENTER);
  textSize(13);
  let showMsg = false;
  let msgX = width / 2, msgY = height / 2;
  const endingRooms = ["hide", "alarm", "escape"];
  for (let i = 0; i < rects.length; i++) {
    const rct = rects[i];
    const hovering = pointInRect(mouseX, mouseY, rct);
    // Rooftop escape logic
    if (state === "roof" && room.options[i].next === "escape") {
      if (score < 1) {
        // Escape door is greyed and unclickable
        noStroke();
        if (hovering) {
          fill(120);
          showMsg = true;
          msgX = rct.x + rct.w / 2;
          msgY = rct.y + rct.h / 2;
        } else {
          fill(180);
        }
        rect(rct.x, rct.y, rct.w, rct.h, 6);
        fill(80);
        const handleX = rct.x + rct.w - 18;
        const handleY = rct.y + rct.h / 2;
        ellipse(handleX, handleY, 10, 10);
        fill(180);
        text(room.options[i].label, rct.x + rct.w / 2, rct.y + rct.h + 16);
        continue;
      }
      // else, clickable as normal below
    }
    // Ending rooms: always clickable, normal style
    if (endingRooms.includes(state)) {
      noStroke();
      if (hovering) fill(255, 214, 70);
      else          fill(230);
      rect(rct.x, rct.y, rct.w, rct.h, 6);
      fill(40);
      const handleX = rct.x + rct.w - 18;
      const handleY = rct.y + rct.h / 2;
      ellipse(handleX, handleY, 10, 10);
      fill(220);
      text(room.options[i].label, rct.x + rct.w / 2, rct.y + rct.h + 16);
      continue;
    }
    // If dice not rolled, doors are greyed and unclickable, hover is grey
    if (!diceRolled) {
      noStroke();
      if (hovering) {
        fill(120); // darker grey for hover
        showMsg = true;
        msgX = rct.x + rct.w / 2;
        msgY = rct.y + rct.h / 2;
      } else {
        fill(180);
      }
      rect(rct.x, rct.y, rct.w, rct.h, 6);
      // door handle
      fill(80);
      const handleX = rct.x + rct.w - 18;
      const handleY = rct.y + rct.h / 2;
      ellipse(handleX, handleY, 10, 10);
      // label under door
      fill(180);
      text(room.options[i].label, rct.x + rct.w / 2, rct.y + rct.h + 16);
    } else {
      // Normal clickable doors
      noStroke();
      if (hovering) fill(255, 214, 70);
      else          fill(230);
      rect(rct.x, rct.y, rct.w, rct.h, 6);
      // door handle
      fill(40);
      const handleX = rct.x + rct.w - 18;
      const handleY = rct.y + rct.h / 2;
      ellipse(handleX, handleY, 10, 10);
      // label under door
      fill(220);
      text(room.options[i].label, rct.x + rct.w / 2, rct.y + rct.h + 16);
    }
  }
  // Show message if hovering and dice not rolled
  if (showMsg && !diceRolled && state !== "roof") {
    fill(255, 240, 80);
    textAlign(CENTER, CENTER);
    textSize(22);
    text('roll the dice of destiny to proceed', width/2, height/2);
  }
  // Show message if hovering escape door on roof and not enough score
  if (showMsg && state === "roof" && score < 1) {
    fill(255, 80, 80);
    textAlign(CENTER, CENTER);
    textSize(22);
    text("come back when you rolled a '6'", width/2, height/2);
  }
  // (Optional) press feedback: darken while mouse is pressed on a hovered door
  if (mouseIsPressed && (diceRolled || endingRooms.includes(state) || state === "roof")) {
    for (const r of rects) {
      if (pointInRect(mouseX, mouseY, r)) {
        noFill(); stroke(0); strokeWeight(3);
        rect(r.x, r.y, r.w, r.h, 6); // active outline
      }
    }
  }
}

// ----------------------- Dice panel & logic ---------------------------
function drawDicePanel() {
  // panel background
  noStroke();
  let hovering = pointInRect(mouseX, mouseY, DICE_PANEL);
  fill(!diceRolled && hovering ? 56 : 38);
  rect(DICE_PANEL.x, DICE_PANEL.y, DICE_PANEL.w, DICE_PANEL.h, 8);

  // label
  fill(diceRolled ? 120 : 220);
  textAlign(LEFT, CENTER);
  textSize(12);
  text(diceRolled ? "Dice used" : "Click to Roll", DICE_PANEL.x + 10, DICE_PANEL.y + DICE_PANEL.h / 2);

  // small die drawing at right side of panel
  const dieX = DICE_PANEL.x + DICE_PANEL.w - 46;
  const dieY = DICE_PANEL.y + 10;
  drawDie(diceValue ?? 1, dieX, dieY, 36);
}

function rollDiceOnce() {
  if (diceRolled) return;
  diceValue = floor(random(1, 7)); // 1..6 uniformly
  diceRolled = true;
  if (diceValue === 1) {
    score = max(0, score - 1);
    if (sBad && sBad.isLoaded()) sBad.play();
  } else if (diceValue === 6) {
    score += 1;
    if (sGood && sGood.isLoaded()) sGood.play();
  }
  // 2-5: no effect
}

// draw a single six-sided die with pips
function drawDie(val, x, y, size) {
  // body
  noStroke();
  fill(250);
  rect(x, y, size, size, 6);
  // pips
  fill(30);
  const c = size / 6;
  const points = {
    "1": [[3, 3]],
    "2": [[1, 1], [5, 5]],
    "3": [[1, 1], [3, 3], [5, 5]],
    "4": [[1, 1], [1, 5], [5, 1], [5, 5]],
    "5": [[1, 1], [1, 5], [3, 3], [5, 1], [5, 5]],
    "6": [[1, 1], [1, 3], [1, 5], [5, 1], [5, 3], [5, 5]]
  }[String(val)];
  for (const [px, py] of points) {
    ellipse(x + px * c, y + py * c, c * 0.9, c * 0.9);
  }
}

// ---------------------------- Utils ----------------------------------
function pointInRect(px, py, r) {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}
