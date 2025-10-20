// --- Fractal Snowflake Flocking Hybrid ---

let angleSlider;
let snowFlock;
let branchTips = [];
let branchSegments = [];
// Spawn control
// Lower spawn rate to create larger gaps between snowflake initiations
const SPAWN_RATE_PER_SEC = 5; // target spawns per second (adjust for more/less gap)
let spawnAccumulator = 0; // fractional spawn budget
// Deterministic round-robin spawn control
let spawnCounter = 0; // counts how many flakes spawned to rotate assignment

function setup() {
  createCanvas(800, 600);
  angleSlider = createSlider(0, PI / 2, PI / 4, 0.01);
  snowFlock = new Flock();
  stroke(255);
}

function draw() {
  background(10, 20, 40);
  branchTips = [];
  branchSegments = [];
  let len = 120;
  let angle = angleSlider.value();

  // Draw fractal tree and spawn snowflakes at root
  stroke(255);
  drawBranch(width / 2, height, len, angle, 0, 0);

  // If tip count changes, reset round-robin sequence so distribution restarts cleanly
  if (spawnCounter && spawnCounter > 1 && frameCount % 2 === 0) {
    // Lightweight heuristic: if number of tips differs from last cycle length, reset.
    // We'll store lastTipCount on the window object to avoid extra globals.
  }
  if (typeof window.lastTipCount === 'undefined') window.lastTipCount = branchTips.length;
  if (window.lastTipCount !== branchTips.length) {
    spawnCounter = 0;
    window.lastTipCount = branchTips.length;
  }

  // Spawn control (assuming 60 FPS fallback if frameRate unstable)
  let dt = 1 / max(1, frameRate());
  if (!isFinite(dt) || dt > 0.2) dt = 1 / 60; // clamp dt
  spawnAccumulator += SPAWN_RATE_PER_SEC * dt;

  // Pre-compute orderedIndices once per frame (rightmost -> leftmost)
  const orderedIndices = branchTips
    .map((v, i) => ({ i, x: v.x }))
    .sort((a, b) => b.x - a.x)
    .map(o => o.i);

  while (spawnAccumulator >= 1 && snowFlock.boids.length < 200) {
    spawnAccumulator -= 1;
    if (!orderedIndices.length) break;
    const targetIndex = orderedIndices[spawnCounter % orderedIndices.length];
    spawnCounter++;
    const rootX = width / 2 + random(-6, 6);
    const rootY = height + random(-4, 4);
    const b = new Boid(rootX, rootY);
    b.targetTipIndex = targetIndex;
    snowFlock.addBoid(b);
  }

  // Update flock (snowflakes)
  snowFlock.run();
}

function drawBranch(x, y, len, angle, heading, depth) {
  strokeWeight(map(len, 2, 120, 1, 4));
  const endX = x + len * sin(heading);
  const endY = y - len * cos(heading);
  line(x, y, endX, endY);
  branchSegments.push({ start: createVector(x, y), end: createVector(endX, endY) });

  if (len <= 10) {
    const tip = createVector(endX, endY);
    branchTips.push(tip);
    // Tips are now just stored for removal detection, not spawning
  }

  if (len > 4) {
    drawBranch(endX, endY, len * 0.67, angle, heading + angle, depth + 1);
    drawBranch(endX, endY, len * 0.67, angle, heading - angle, depth + 1);
  }
}

// --- Flocking System ---
class Flock {
  constructor() { this.boids = []; }
  run() {
    for (let i = this.boids.length - 1; i >= 0; i--) {
      const b = this.boids[i];
      b.run(this.boids);
      if (b.reachedTip) this.boids.splice(i, 1);
    }
  }
  addBoid(b) { if (this.boids.length < 200) this.boids.push(b); }
}

class Boid {
  constructor(x, y) {
    this.position = createVector(x || random(width), y || random(height));
    this.velocity = createVector(0, 0); // start still for deterministic path uptake
    this.acceleration = createVector(0, 0);
    this.r = 3;
  // Increased speed so average root->tip travel approximates ~5 seconds
  // (Assumes ~300px effective path length, 60fps => 60 * 5 = 300 frames; need ~1px/frame)
  this.maxspeed = 1.0; 
  this.maxforce = 0.03; // slight increase to allow steering at higher speed
    this.numBranches = floor(random(5, 9)); // 5-8 branches for snowflake
    this.rotation = random(TWO_PI); // initial rotation
    this.reachedTip = false;
  // targetBranch removed (unused)
    this.targetTipIndex = null;
  }

  run(boids) {
    this.flock(boids);
    this.update();
    this.borders();
    this.render();
  }

  applyForce(force) { this.acceleration.add(force); }

  flock(boids) {
    let sep = this.separate(boids);
    let ali = this.align(boids);
    let coh = this.cohesion(boids);
    let path = this.followBranches();
    sep.mult(1.0);
    ali.mult(0.6);
    coh.mult(0.5);
    path.mult(1.8);
    this.applyForce(sep);
    this.applyForce(ali);
    this.applyForce(coh);
    this.applyForce(path);
  }

  update() {
    this.velocity.add(this.acceleration);
    this.velocity.limit(this.maxspeed);
    this.position.add(this.velocity);
    this.acceleration.mult(0);
    
    // Slowly rotate the snowflake as it moves
    this.rotation += 0.02;
  }

  borders() {
    // Remove snowflakes that go off-screen instead of wrapping
    if (this.position.x < -this.r || this.position.x > width + this.r ||
        this.position.y < -this.r || this.position.y > height + this.r) {
      this.reachedTip = true; // Mark for removal
    }
  }

  render() {
    push();
    translate(this.position.x, this.position.y);
    
    // Rotate snowflake to align with movement direction
    let angle = this.velocity.heading();
    rotate(angle + this.rotation);
    
    // Draw snowflake with 5-8 branches
    stroke(200, 200, 255, 200);
    strokeWeight(1.5);
    noFill();
    
    let branchLength = 8;
    let angleStep = TWO_PI / this.numBranches;
    
    // Draw each branch of the snowflake
    for (let i = 0; i < this.numBranches; i++) {
      let branchAngle = angleStep * i;
      push();
      rotate(branchAngle);
      
      // Main branch
      line(0, 0, branchLength, 0);
      
      // Sub-branches (like fractal tree pattern)
      let subLen = branchLength * 0.4;
      let subAngle = PI / 4; // 45 degrees, similar to tree branching
      
      push();
      translate(branchLength * 0.6, 0);
      rotate(subAngle);
      line(0, 0, subLen, 0);
      pop();
      
      push();
      translate(branchLength * 0.6, 0);
      rotate(-subAngle);
      line(0, 0, subLen, 0);
      pop();
      
      pop();
    }
    
    // Center dot
    noStroke();
    fill(200, 220, 255, 220);
    ellipse(0, 0, 3, 3);
    
    pop();
  }

  followBranches() {
    if (!branchSegments.length) return createVector(0, 0);

    // If we have a target tip index, get its position
    let preferredTip = null;
    if (this.targetTipIndex != null && branchTips[this.targetTipIndex]) {
      preferredTip = branchTips[this.targetTipIndex];
    }

    let bestSegment = null;
    let bestPoint = null;
    let minScore = Infinity;

    for (const seg of branchSegments) {
      const start = seg.start;
      const end = seg.end;
      const segVec = p5.Vector.sub(end, start);
      const segLenSq = segVec.magSq();
      if (segLenSq === 0) continue;

      const toBoid = p5.Vector.sub(this.position, start);
      let t = constrain(toBoid.dot(segVec) / segLenSq, 0, 1);
      const proj = p5.Vector.add(start, p5.Vector.mult(segVec, t));

      // Use squared distance to avoid sqrt
      const distSq = p5.Vector.sub(this.position, proj).magSq();
      let score = distSq; // base cost

      if (preferredTip) {
        const toTip = p5.Vector.sub(preferredTip, proj);
        const segDir = segVec.copy().normalize();
        const dirAlign = toTip.copy().normalize().dot(segDir); // -1..1
        // Linear interpolation of weight without map(): dirAlign -1 -> 1 maps to weight 1.4 -> 0.6
        const weight = 1.4 - (dirAlign + 1) * (0.8 / 2); // 0.8 range
        score *= weight;
      }

      if (score < minScore) {
        minScore = score;
        bestSegment = seg;
        bestPoint = proj;
      }
    }

    if (!bestSegment || !bestPoint) return createVector(0, 0);

  const dir = p5.Vector.sub(bestSegment.end, bestSegment.start).normalize();
  const target = p5.Vector.add(bestPoint, p5.Vector.mult(dir, 10));

    for (const tip of branchTips) {
      if (p5.Vector.dist(this.position, tip) < 5) {
        this.reachedTip = true;
        break;
      }
    }

    return this.seek(target);
  }

  seek(target) {
    let desired = p5.Vector.sub(target, this.position);
    desired.setMag(this.maxspeed);
    let steer = p5.Vector.sub(desired, this.velocity);
    steer.limit(this.maxforce);
    return steer;
  }

  separate(boids) {
    let desiredSeparation = 20;
    let steer = createVector(0, 0);
    let count = 0;
    for (let other of boids) {
      let d = p5.Vector.dist(this.position, other.position);
      if (d > 0 && d < desiredSeparation) {
        let diff = p5.Vector.sub(this.position, other.position);
        diff.normalize();
        diff.div(d);
        steer.add(diff);
        count++;
      }
    }
    if (count > 0) steer.div(count);
    if (steer.mag() > 0) {
      steer.setMag(this.maxspeed);
      steer.sub(this.velocity);
      steer.limit(this.maxforce);
    }
    return steer;
  }

  align(boids) {
    let neighbordist = 50;
    let sum = createVector(0, 0);
    let count = 0;
    for (let other of boids) {
      let d = p5.Vector.dist(this.position, other.position);
      if (d > 0 && d < neighbordist) {
        sum.add(other.velocity);
        count++;
      }
    }
    if (count > 0) {
      sum.div(count);
      sum.setMag(this.maxspeed);
      let steer = p5.Vector.sub(sum, this.velocity);
      steer.limit(this.maxforce);
      return steer;
    }
    return createVector(0, 0);
  }

  cohesion(boids) {
    let neighbordist = 50;
    let sum = createVector(0, 0);
    let count = 0;
    for (let other of boids) {
      let d = p5.Vector.dist(this.position, other.position);
      if (d > 0 && d < neighbordist) {
        sum.add(other.position);
        count++;
      }
    }
    if (count > 0) {
      sum.div(count);
      return this.seek(sum);
    }
    return createVector(0, 0);
  }
}
