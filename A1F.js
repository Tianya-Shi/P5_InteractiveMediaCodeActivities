// Geometric Shape Evolution - Stars with Area & Compactness Metrics
// Concept: Evolving star shapes that adapt based on computed metrics

let stars = [];
let draggedStar = null;
let zoomLevel = 1.0;
let panX = 0, panY = 0;
let showMetrics = true;

function setup() {
  createCanvas(800, 600);
  colorMode(HSB, 360, 100, 100, 100);
  
  // Create initial stars
  for (let i = 0; i < 3; i++) {
    stars.push(createStar(random(200, 600), random(150, 450)));
  }
}

function draw() {
  background(240, 15, 95);
  
  // Apply zoom and pan transformations
  push();
  translate(width/2 + panX, height/2 + panY);
  scale(zoomLevel);
  translate(-width/2, -height/2);
  
  // Update and draw all stars
  for (let i = stars.length - 1; i >= 0; i--) {
    updateStar(stars[i]);
    drawStar(stars[i]);
    
    // Remove stars that are too small or have too many points
    if (stars[i].outerRadius < 5 || stars[i].points > 20) {
      stars.splice(i, 1);
    }
  }
  
  pop();
  
  // Draw UI (not affected by zoom/pan)
  drawUI();
}

function createStar(x, y) {
  return {
    x: x,
    y: y,
    points: floor(random(3, 8)),
    outerRadius: random(20, 40),
    innerRadius: random(10, 20),
    rotation: 0,
    rotSpeed: random(-0.02, 0.02),
    noiseOffset: random(1000),
    age: 0,
    area: 0,
    perimeter: 0,
    compactness: 0,
    evolutionTimer: 0,
    color: random(360)
  };
}

function updateStar(star) {
  star.age++;
  star.rotation += star.rotSpeed;
  star.evolutionTimer++;
  
  // Compute area and perimeter for metrics
  computeStarMetrics(star);
  
  // Evolution based on compactness
  if (star.evolutionTimer > 120) { // Every 2 seconds at 60fps
    star.evolutionTimer = 0;
    
    // If too compact, sprout new points
    if (star.compactness > 0.8 && star.points < 12) {
      star.points++;
      star.innerRadius *= 0.9; // Make inner radius smaller
    }
    
    // If not compact enough, grow outer radius
    if (star.compactness < 0.3) {
      star.outerRadius *= 1.1;
    }
    
    // Area-based growth
    if (star.area < 500) {
      star.outerRadius += 1;
    } else if (star.area > 2000) {
      star.outerRadius *= 0.95;
    }
    
    // Random mutations
    if (random() < 0.1) {
      star.innerRadius += random(-2, 2);
      star.innerRadius = constrain(star.innerRadius, 5, star.outerRadius * 0.8);
    }
  }
  
  // Organic size variation with noise
  let sizeNoise = noise(star.noiseOffset + frameCount * 0.01);
  star.outerRadius += sin(frameCount * 0.05 + star.noiseOffset) * 0.5;
  star.innerRadius += cos(frameCount * 0.03 + star.noiseOffset) * 0.3;
  
  // Keep valid ratios
  star.innerRadius = constrain(star.innerRadius, 3, star.outerRadius * 0.9);
  star.outerRadius = constrain(star.outerRadius, 8, 80);
}

function computeStarMetrics(star) {
  // Calculate approximate area using polygon approximation
  let vertices = getStarVertices(star);
  star.area = calculatePolygonArea(vertices);
  star.perimeter = calculatePolygonPerimeter(vertices);
  
  // Compactness = 4π * Area / Perimeter²
  // Higher values = more compact (circle = 1.0)
  star.compactness = (4 * PI * star.area) / (star.perimeter * star.perimeter);
  star.compactness = constrain(star.compactness, 0, 1);
}

function getStarVertices(star) {
  let vertices = [];
  for (let i = 0; i < star.points * 2; i++) {
    let angle = (TWO_PI / (star.points * 2)) * i + star.rotation;
    let radius = (i % 2 === 0) ? star.outerRadius : star.innerRadius;
    vertices.push({
      x: star.x + cos(angle) * radius,
      y: star.y + sin(angle) * radius
    });
  }
  return vertices;
}

function calculatePolygonArea(vertices) {
  let area = 0;
  let n = vertices.length;
  for (let i = 0; i < n; i++) {
    let j = (i + 1) % n;
    area += vertices[i].x * vertices[j].y;
    area -= vertices[j].x * vertices[i].y;
  }
  return abs(area) / 2;
}

function calculatePolygonPerimeter(vertices) {
  let perimeter = 0;
  let n = vertices.length;
  for (let i = 0; i < n; i++) {
    let j = (i + 1) % n;
    perimeter += dist(vertices[i].x, vertices[i].y, vertices[j].x, vertices[j].y);
  }
  return perimeter;
}

function drawStar(star) {
  push();
  translate(star.x, star.y);
  rotate(star.rotation);
  
  // Color based on compactness and area
  let hue = (star.color + star.compactness * 60 + star.area * 0.1) % 360;
  let sat = 60 + star.points * 4;
  let bright = 70 + star.compactness * 20;
  
  fill(hue, sat, bright, 80);
  stroke(hue, sat + 20, bright - 10);
  strokeWeight(1 + star.compactness * 2);
  
  // Draw star shape
  beginShape();
  for (let i = 0; i < star.points * 2; i++) {
    let angle = (TWO_PI / (star.points * 2)) * i;
    let radius = (i % 2 === 0) ? star.outerRadius : star.innerRadius;
    vertex(cos(angle) * radius, sin(angle) * radius);
  }
  endShape(CLOSE);
  
  // Draw center dot with size based on compactness
  fill(hue, 100, 90);
  noStroke();
  let centerSize = 3 + star.compactness * 5;
  ellipse(0, 0, centerSize, centerSize);
  
  pop();
  
  // Draw metrics if enabled
  if (showMetrics) {
    drawStarMetrics(star);
  }
}

function drawStarMetrics(star) {
  push();
  translate(star.x, star.y + star.outerRadius + 15);
  
  fill(0, 0, 0, 70);
  rect(-35, -8, 70, 24, 3);
  
  fill(0, 0, 100);
  textAlign(CENTER, CENTER);
  textSize(8);
  text(`A:${int(star.area)}`, -15, -2);
  text(`C:${star.compactness.toFixed(2)}`, 15, -2);
  text(`P:${star.points}`, 0, 6);
  
  pop();
}

function drawUI() {
  // Background panel
  fill(0, 0, 0, 60);
  rect(10, 10, 220, 120, 5);
  
  fill(0, 0, 100);
  textAlign(LEFT, TOP);
  textSize(12);
  text("🌟 Geometric Shape Evolution", 20, 25);
  
  textSize(10);
  text("Click: Spawn new star", 20, 45);
  text("Drag: Move stars", 20, 60);
  text("Scroll: Zoom in/out", 20, 75);
  text("M: Toggle metrics", 20, 90);
  text("C: Clear all", 20, 105);
  
  // Stats
  text(`Stars: ${stars.length}`, 140, 45);
  text(`Zoom: ${zoomLevel.toFixed(1)}x`, 140, 60);
  text(`Metrics: ${showMetrics ? 'ON' : 'OFF'}`, 140, 75);
}

function mousePressed() {
  // Convert mouse position to world coordinates
  let worldX = (mouseX - width/2 - panX) / zoomLevel + width/2;
  let worldY = (mouseY - height/2 - panY) / zoomLevel + height/2;
  
  // Check if clicking on existing star
  draggedStar = null;
  for (let star of stars) {
    let d = dist(worldX, worldY, star.x, star.y);
    if (d < star.outerRadius) {
      draggedStar = star;
      return;
    }
  }
  
  // Create new star if not clicking on existing one
  if (!draggedStar) {
    stars.push(createStar(worldX, worldY));
  }
}

function mouseDragged() {
  if (draggedStar) {
    // Move dragged star
    let worldX = (mouseX - width/2 - panX) / zoomLevel + width/2;
    let worldY = (mouseY - height/2 - panY) / zoomLevel + height/2;
    draggedStar.x = worldX;
    draggedStar.y = worldY;
  } else {
    // Pan the view
    panX += mouseX - pmouseX;
    panY += mouseY - pmouseY;
  }
}

function mouseReleased() {
  draggedStar = null;
}

function mouseWheel(event) {
  // Zoom functionality
  let zoomFactor = event.delta > 0 ? 0.9 : 1.1;
  zoomLevel *= zoomFactor;
  zoomLevel = constrain(zoomLevel, 0.3, 3.0);
  return false; // Prevent page scrolling
}

function keyPressed() {
  if (key === 'c' || key === 'C') {
    stars = [];
  } else if (key === 'm' || key === 'M') {
    showMetrics = !showMetrics;
  } else if (key === 'r' || key === 'R') {
    // Reset view
    zoomLevel = 1.0;
    panX = 0;
    panY = 0;
  }
}