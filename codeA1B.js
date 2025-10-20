let cols = 14;
let rows = 3;
let spacing = 50;
let margin = 50;
let startY = margin + 50;
let leftColor, rightColor;
let button;

function setup() {
  let canvasWidth = cols * spacing + margin * 2;
  let canvasHeight = rows * spacing + startY + margin * 2;
  createCanvas(canvasWidth, canvasHeight);
  textAlign(CENTER, CENTER);
  textSize(12);
  noLoop(); 

  // Initial soft colors
  leftColor = color(random(150, 255), random(150, 255), random(150, 255));
  rightColor = color(random(150, 255), random(150, 255), random(150, 255));

  // Create button
  button = createButton('Randomize Gradient');
  button.position(margin, canvasHeight + 10);
  button.mousePressed(randomizeColors);

  redraw(); 
}

function drawStringArt(x, y, size, rotationAngle) {
  push();
  translate(x, y);
  rotate(rotationAngle);
  stroke(0);
  noFill();

  let steps = 8; // eight lines
  for (let i = 0; i <= steps; i++) {
    let t = i / steps;
    let x1 = 0;          // start from left vertical edge
    let y1 = t * size;   // move down
    let x2 = t * size;   // move right from top edge
    let y2 = size;
    line(x1, y1, x2, y2);
  }

  pop();
}

function draw() {
    //draw calendar
    drawCalendar(); 

    //draw the mini triangles
    drawMiniCalendarTriangles();
  
    // Draw string art in all four corners
    drawStringArt(margin, margin - 40, 40, HALF_PI); // top-left
    drawStringArt(width, margin, 40, PI); // top-right
    drawStringArt(margin - 40, height - 1.8 *margin, 40, TWO_PI); // bottom-left
    drawStringArt(width - 40, height - margin, 40, -HALF_PI); // bottom-right
}

function drawMiniCalendarTriangles() {
  let daysInMonth = 31;
  let today = 14; // highlight this day
  let todayCol = (today - 1) % cols; // column index of today
  let triangleBaseY = startY - 10; // position just above the first row of squares

  for (let day = 1; day <= daysInMonth; day++) {
    let col = (day - 1) % cols; // column position in grid
    let px = margin + col * spacing + spacing / 2; // center x of triangle

    if (day === today) {
      // Highlighted upside-down triangle
      fill(242, 188, 87);
      triangle(px - 5, triangleBaseY - 8, px + 5, triangleBaseY - 8, px, triangleBaseY + 5);
    } else if (col !== todayCol) {
      // Normal upright small triangle only if not in same column as highlighted day
      fill(0);
      triangle(px - 3, triangleBaseY + 3, px + 3, triangleBaseY + 3, px, triangleBaseY - 8);
    }
  }
}


function drawCalendar() {
  background(255);
  let day = 1;
  let today = 14; //date of code submission :)
  let daysInMonth = 31;

  // Header
  fill(0);
  textSize(16);
  text("August 2025", width / 2, margin);

  // Grid
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (day > daysInMonth) break;
      let px = margin + x * spacing;
      let py = startY + y * spacing;
      drawDayCell(px, py, spacing, day === today, day, x);
      day++;
    }
  }
}

function drawDayCell(x, y, size, isToday, label, colIndex) {
  let lerpedColor = lerpColor(leftColor, rightColor, colIndex / (cols - 1));

  if (isToday) {
    fill(242, 188, 87);
    rect(x, y, size, size);
    fill(255);
  } else {
    if (random(1) < 0.1) {
      fill(255);
      ellipse(x + size / 2, y + size / 2, size * 0.8);
    } else {
      fill(lerpedColor);
      rect(x, y, size, size);
    }
    fill(0);
  }

  text(label, x + size / 2, y + size / 2);
}

function randomizeColors() {
  leftColor = color(random(150, 255), random(150, 255), random(150, 255));
  rightColor = color(random(150, 255), random(150, 255), random(150, 255));
  redraw(); 
}
