/* -----------------------------------------------------------
   Heat Map Explorer Collage  (p5.js, plain JS)
   Combines: Heat Map + Collage Machine + Path Plotting II
   Interactions:
   - Drag mouse to “record” a path (simulating GPS).
   - Heat map intensifies where you pass more often / slower.
   - Hover a hot cell to pop a mini-collage burst there.
   - Click to toggle Map Mode <-> Chart Mode (speed vs time).
   ----------------------------------------------------------- */

// --------------- CONFIG ---------------
const GRID_SIZE = 16;          // low-res heat grid cell size (px)
const BLUR_PASSES = 1;         // simple neighbor blur iterations (cheap “kernel”)
const HEAT_DECAY = 0.999;      // slow fade so map breathes over time
const HEAT_INCR = 2.0;         // base increment per sample (scaled by speed)
const MAX_POINTS = 6000;       // cap for recorded samples (avoid unbounded growth)
const UI_MARGIN = 16;

// --------------- STATE ---------------
let cols, rows;                // grid dimensions
let heat;                      // 2D heat array: rows x cols (float)
let points = [];               // recorded samples: {x,y,t,spd}
let lastSample = null;         // last point for speed calc
let showChart = false;         // false: Map Mode, true: Chart Mode
let fontRegular;

// --------------- p5 LIFECYCLE ---------------
function preload() {
  // Optional: a readable font
  // fontRegular = loadFont('assets/Inter-Regular.ttf');
}

function setup() {
  createCanvas(960, 600); // tweak as you like
  // textFont(fontRegular || 'sans-serif');
  pixelDensity(1);

  cols = Math.ceil(width / GRID_SIZE);
  rows = Math.ceil(height / GRID_SIZE);
  heat = new Array(rows);
  for (let r = 0; r < rows; r++) {
    heat[r] = new Array(cols).fill(0);
  }

  console.log("Setup complete.");
  console.log("Grid size: " + cols + "x" + rows);
  drawHUD();
}

function draw() {
  background(10);

  if (!showChart) {
    // --- MAP MODE ---
    decayHeat();
    blurHeat(BLUR_PASSES);
    renderHeat();        // draw the heat map
    renderPath();        // draw your path line on top
    
    drawHUD("Map Mode — drag to draw path • click to view chart");
  } else {
    // --- CHART MODE ---
    renderCharts();      // speed vs. time
    drawHUD("Chart Mode — click to return to map");
  }
}

// --------------- INPUT ----------------
function mouseDragged() {
  if (showChart) return;

  const x = mouseX;
  const y = mouseY;
  if (x < 0 || x >= width || y < 0 || y >= height) return;

  const t = millis();

  // Compute speed from last sample (pixels/sec). If none, assume small speed.
  let spd = 0.001;
  if (lastSample) {
    const dt = max(1, (t - lastSample.t)) / 1000.0; // seconds
    const dx = x - lastSample.x;
    const dy = y - lastSample.y;
    const dist = Math.sqrt(dx*dx + dy*dy);
    spd = dist / dt; // px per sec
  }

  // Record sample
  const p = { x, y, t, spd };
  points.push(p);
  if (points.length > MAX_POINTS) points.shift();
  lastSample = p;

  // Add heat to the corresponding cell; slower speed = more heat per step
  const ci = floor(x / GRID_SIZE);
  const rj = floor(y / GRID_SIZE);
  const speedFactor = map(constrain(spd, 0, 500), 0, 500, 1.6, 0.4); // slower → hotter
  heat[rj][ci] += HEAT_INCR * speedFactor;
}

function mouseReleased() {
  lastSample = null; // break speed chain between separate strokes
}

function mouseClicked() {
  // Toggle modes
  showChart = !showChart;
}

// --------------- HEAT MAP CORE ---------------
function decayHeat() {
  // Gentle global decay so map “breathes”
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      heat[r][c] *= HEAT_DECAY;
      if (heat[r][c] < 0.05) heat[r][c] = 0;
    }
  }
}

function blurHeat(passes) {
  // Cheap neighbor blur to soften the heat (not a true Gaussian, but fine).
  for (let k = 0; k < passes; k++) {
    const copy = heat.map(row => row.slice());
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        let sum = copy[r][c];
        let count = 1;
        // 4-neighborhood
        if (r > 0) { sum += copy[r-1][c]; count++; }
        if (r < rows-1) { sum += copy[r+1][c]; count++; }
        if (c > 0) { sum += copy[r][c-1]; count++; }
        if (c < cols-1) { sum += copy[r][c+1]; count++; }
        heat[r][c] = sum / count;
      }
    }
  }
}

function renderHeat() {
  noStroke();
  // Determine max for color scaling
  let maxVal = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (heat[r][c] > maxVal) maxVal = heat[r][c];
    }
  }
  
  // First pass: draw glow effects (larger, more transparent)
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const v = heat[r][c];
      if (v <= 0) continue;
      const t = constrain(v / (maxVal || 1), 0, 1);
      
      // Multiple glow layers for better effect
      const x = c * GRID_SIZE + GRID_SIZE * 0.5;
      const y = r * GRID_SIZE + GRID_SIZE * 0.5;
      
      // Outer glow
      if (t > 0.3) {
        const col = heatColor(t);
        const glowSize = GRID_SIZE * (1.5 + t * 2);
        const glowAlpha = t * 60;
        fill(col[0], col[1], col[2], glowAlpha * 0.3);
        ellipse(x, y, glowSize, glowSize);
      }
      
      // Medium glow
      if (t > 0.2) {
        const col = heatColor(t);
        const glowSize = GRID_SIZE * (1.2 + t);
        const glowAlpha = t * 80;
        fill(col[0], col[1], col[2], glowAlpha * 0.5);
        ellipse(x, y, glowSize, glowSize);
      }
    }
  }
  
  // Second pass: draw core heat rectangles
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const v = heat[r][c];
      if (v <= 0) continue;
      const t = constrain(v / (maxVal || 1), 0, 1);
      const col = heatColor(t);
      
      // Core heat with pulsing effect
      const pulseAlpha = 190 * t + 20 * sin(frameCount * 0.05 + c + r);
      fill(col[0], col[1], col[2], pulseAlpha);
      
      // Slightly rounded rectangles for softer look
      const x = c * GRID_SIZE;
      const y = r * GRID_SIZE;
      rect(x + 1, y + 1, GRID_SIZE - 2, GRID_SIZE - 2, 2);
      
      // Hottest spots get extra sparkle
      if (t > 0.7) {
        fill(255, 255, 200, 120 + 60 * sin(frameCount * 0.1 + c * r));
        const centerX = x + GRID_SIZE * 0.5;
        const centerY = y + GRID_SIZE * 0.5;
        ellipse(centerX, centerY, 4 + 2 * sin(frameCount * 0.08 + c + r), 4 + 2 * sin(frameCount * 0.08 + c + r));
      }
    }
  }
}

// Simple pleasant heat gradient (0..1) → [r,g,b]
function heatColor(t) {
  // Interpolate through 4 anchors (u pick colors you like)
  const stops = [
    [50, 30, 90],    // deep purple
    [170, 60, 200],  // magenta
    [255, 110, 60],  // orange
    [255, 230, 80],  // warm yellow
  ];
  const n = stops.length - 1;
  const f = t * n;
  const i = floor(f);
  const frac = f - i;
  const a = stops[constrain(i, 0, n)];
  const b = stops[constrain(i+1, 0, n)];
  return [
    lerp(a[0], b[0], frac),
    lerp(a[1], b[1], frac),
    lerp(a[2], b[2], frac),
  ];
}

function renderPath() {
  if (points.length < 2) return;
  
  // Draw path with fading effect and variable thickness
  noFill();
  
  // First pass: thicker shadow/glow
  strokeWeight(6);
  stroke(255, 255, 255, 40);
  beginShape();
  for (const p of points) vertex(p.x, p.y);
  endShape();
  
  // Second pass: medium line with speed-based thickness
  for (let i = 1; i < points.length; i++) {
    const p1 = points[i - 1];
    const p2 = points[i];
    
    // Calculate thickness based on speed (slower = thicker)
    const speed = p2.spd || 1;
    const thickness = map(constrain(speed, 0, 200), 0, 200, 4, 1);
    
    // Calculate age-based alpha (newer = more opaque)
    const ageRatio = i / points.length;
    const alpha = map(ageRatio, 0, 1, 80, 255);
    
    strokeWeight(thickness);
    stroke(255, 255, 255, alpha);
    line(p1.x, p1.y, p2.x, p2.y);
  }
  
  // Third pass: thin bright core line
  strokeWeight(1);
  stroke(255, 255, 255, 200);
  beginShape();
  for (const p of points) vertex(p.x, p.y);
  endShape();
  
  // Draw recent points as small glowing dots
  if (points.length > 0) {
    const recentCount = min(20, points.length);
    for (let i = points.length - recentCount; i < points.length; i++) {
      const p = points[i];
      const age = (points.length - 1 - i) / recentCount;
      const dotSize = 6 * (1 - age);
      const dotAlpha = 255 * (1 - age);
      
      noStroke();
      fill(255, 255, 255, dotAlpha);
      ellipse(p.x, p.y, dotSize, dotSize);
    }
  }
}

// --------------- CHARTS (Path Plotting II) ---------------
function renderCharts() {
  background(12);

  // Prepare arrays
  const speeds = points.map(p => p.spd || 0);
  const times  = points.map(p => (p.t - (points[0]?.t || 0)) / 1000); // seconds from start

  // Lay out a single chart area
  const gx = UI_MARGIN + 40, gy = UI_MARGIN + 40;
  const gw = width - UI_MARGIN * 2 - 80;
  const gh = height - UI_MARGIN * 2 - 80;

  // Chart background
  fill(20, 20, 30);
  stroke(80);
  strokeWeight(1);
  rect(gx - 5, gy - 5, gw + 10, gh + 10);

  // Grid lines
  stroke(40);
  strokeWeight(1);
  for (let i = 0; i <= 10; i++) {
    const x = map(i, 0, 10, gx, gx + gw);
    line(x, gy, x, gy + gh);
    const y = map(i, 0, 10, gy + gh, gy);
    line(gx, y, gx + gw, y);
  }

  // Axes
  stroke(180);
  strokeWeight(2);
  line(gx, gy + gh, gx + gw, gy + gh); // x-axis
  line(gx, gy, gx, gy + gh);           // y-axis

  // Labels
  noStroke();
  fill(220);
  textAlign(CENTER, CENTER);
  textSize(16);
  text("Speed over Time Analysis", gx + gw/2, gy - 20);
  
  textSize(12);
  textAlign(CENTER, TOP);
  text("Time (seconds)", gx + gw/2, gy + gh + 20);
  
  push();
  translate(gx - 25, gy + gh/2);
  rotate(-HALF_PI);
  textAlign(CENTER, CENTER);
  text("Speed (px/sec)", 0, 0);
  pop();

  if (speeds.length < 2) {
    fill(180);
    textAlign(CENTER, CENTER);
    textSize(14);
    text("Draw on the map first to generate data.", gx + gw/2, gy + gh/2);
    text("Drag your mouse around to record movement!", gx + gw/2, gy + gh/2 + 20);
    return;
  }

  // Determine ranges
  const tMin = 0;
  const tMax = max(1, times[times.length - 1]);
  const sMin = 0;
  const sMax = max(10, ...speeds); // minimum scale of 10

  // Draw axis labels
  fill(160);
  textAlign(RIGHT, CENTER);
  textSize(10);
  for (let i = 0; i <= 5; i++) {
    const val = map(i, 0, 5, sMin, sMax);
    const y = map(val, sMin, sMax, gy + gh, gy);
    text(int(val), gx - 8, y);
  }
  
  textAlign(CENTER, TOP);
  for (let i = 0; i <= 5; i++) {
    const val = map(i, 0, 5, tMin, tMax);
    const x = map(val, tMin, tMax, gx, gx + gw);
    text(val.toFixed(1), x, gy + gh + 8);
  }

  // Plot area fill
  fill(120, 200, 255, 30);
  noStroke();
  beginShape();
  vertex(gx, gy + gh);
  for (let i = 0; i < speeds.length; i++) {
    const tx = map(times[i], tMin, tMax, gx, gx + gw);
    const ty = map(speeds[i], sMin, sMax, gy + gh, gy);
    vertex(tx, ty);
  }
  vertex(gx + gw, gy + gh);
  endShape(CLOSE);

  // Plot line
  noFill();
  stroke(120, 200, 255);
  strokeWeight(3);
  beginShape();
  for (let i = 0; i < speeds.length; i++) {
    const tx = map(times[i], tMin, tMax, gx, gx + gw);
    const ty = map(speeds[i], sMin, sMax, gy + gh, gy);
    vertex(tx, ty);
  }
  endShape();

  // Plot markers and highlight peaks
  stroke(255);
  fill(255, 200);
  strokeWeight(1);
  
  for (let i = 0; i < speeds.length; i += max(1, floor(speeds.length / 100))) {
    const tx = map(times[i], tMin, tMax, gx, gx + gw);
    const ty = map(speeds[i], sMin, sMax, gy + gh, gy);
    
    circle(tx, ty, 4);
  }
}

// --------------- UI ---------------
function drawHUD(msg) {
  // Main instruction panel
  noStroke();
  fill(0, 0, 0, 180);
  rect(UI_MARGIN, height - 60, width - UI_MARGIN * 2, 45, 5);
  
  fill(255, 220);
  textAlign(LEFT, CENTER);
  textSize(12);
  const s = msg || "Click to toggle chart/map";
  text(s, UI_MARGIN + 10, height - 37);
  
  // Show controls
  textSize(10);
  fill(200);
}
