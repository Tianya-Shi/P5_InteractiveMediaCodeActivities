let paintingDrawn = false;
let logoColor;
let logoX, logoY;
let clearLogobutton;

function setup() {
  //set the canvas size
  createCanvas(294, 465);

  //Create clear button
  clearLogobutton = createButton('Clear Logo');
  clearLogobutton.position(300, 10);
  clearLogobutton.mousePressed(clearLogo); 
}


function draw() {
  if (mouseX > 0 && mouseX < width && mouseY > 0 && mouseY < height) {
    //check if the mouse is over the canvas

    fill(255, 0, 0); // semi-transparent red
    //call the second canvas to draw
    new p5(sketch1);
  }

  if (!paintingDrawn) {
    //draw the painting
    drawPainting();
    paintingDrawn = true;

  }

  if (logoColor) {
    drawLogo(logoX, logoY, logoColor);
  }
}
  
function sketch1(p){
  p.setup = function() {
    p.createCanvas(1000, 465);
  }

  p.draw = function() {
    p.background(255);
    p.fill(125);
    p.textSize(16);
    p.strokeWeight(1);
    p.text('Click on the painting to leave a logo', 20, 20);
  }
}

function mousePressed() {
  //check color
  let clickedColor = get(mouseX, mouseY);

  //check if the clicked color is black
  if (red(clickedColor) === 0 && green(clickedColor) === 0 && blue(clickedColor) === 0) {
    logoColor = color(255);
  } else {
    let coloroptions = [color(0), color(255, 0, 0), color(255, 255, 0), color(0, 0, 255)];
    logoColor = random(coloroptions);
  }

  logoX = mouseX;
  logoY = mouseY;
  redraw();
}

function drawPainting(){
  //background color fill white
  background(255);
  //draw all the rectangles here
  stroke(0);
  strokeWeight(6);

  //fill yellow
  fill(255, 255, 0);
  rect(-6, -6, 26, 96);
  rect(20, -6, 40, 96);
  //fill white
  fill(255);
  rect(60, -6, 60, 96);
  rect(120, -6, 120, 96);
  rect(240, -6, 40, 96);
  rect(280, -6, 20, 96);

  //second row
  rect(-6, 90, 26, 80);
  rect(20, 90, 40, 80);
  rect(60, 90, 60, 80);
  rect(120, 90, 120, 80);
  rect(240, 90, 40, 80);
  rect(280, 90, 20, 80);

  //third row
  rect(-6, 170, 26, 80);
  rect(20, 170, 40, 80);
  rect(60, 170, 60, 80);
  rect(120, 170, 120, 80);
  rect(240, 170, 40, 80);
  rect(280, 170, 20, 80);
  
  //fourth row
  //fill yellow
  fill(255, 255, 0);
  rect(-6, 250, 26, 80);
  //fill white
  fill(255);
  rect(20, 250, 40, 80);
  //fill red
  fill(255,0,0);
  rect(60, 250, 60, 80);
  //fill white
  fill(255);
  rect(120, 250, 120, 80);
  rect(240, 250, 40, 30);
  fill(0,0,0);
  //black rect in the 5th column, needs fill
  rect(240,280, 40,20);
  fill(255,255,255);
  rect(240,300, 40,30);
  //fill blue
  fill(100, 110, 255);
  rect(280, 250, 20, 80);

  //fifth row
  //fill white
  fill(255);
  rect(-6, 330, 26, 141);
  rect(20, 330, 40, 30);
  rect(20, 360, 40, 30);
  //fill yellow
  fill(255, 255, 0);
  rect(20, 390, 40, 40);
  //fill white
  fill(255);
  rect(60, 330, 60, 30);
  rect(60, 360, 60, 40);
  rect(120, 330, 120, 110);
  //no stroke
  strokeWeight(0);
  rect(243, 333, 40, 15);
  //fill red
  fill(255, 0, 0);
  rect(243, 348, 40, 20);
//fill white 
  fill(255);
  rect(243, 368, 40, 30);
  //fill black 
  fill(0);
  rect(243, 398, 40, 17.5);
  strokeWeight(6);
  //fill white 
  fill(255);
  rect(240, 416.5, 40, 23.5);
  rect(280, 330, 20, 141);

  //sixth row
  //fill yellow
  fill(255, 255, 0);
  rect(20, 430, 40, 41);
  //fill white
  fill(255);
  rect(60, 400, 60, 75);
  strokeWeight(0);
  //fill blue
  fill(100, 110, 255);
  rect(123, 443, 15, 31);
  //fill white
  fill(255);
  rect(137, 443, 35, 31);
  //fill red
  fill(255, 0, 0);
  rect(173, 443, 15, 31);
  //fill white
  fill(255);
  rect(188, 443, 20, 31);
  //fill black
  fill(0);
  rect(203, 443, 10, 31);
  //fill white
  fill(255);
  rect(213, 443, 35, 31);

  strokeWeight(6);
  //fill yellow
  fill(255, 255, 0);
  rect(240, 440, 40, 31);
}

function drawLogo(x, y, fillColor) {
  //draw the logo at position x, y with the specified fill color
  strokeWeight(1.5);
  fill(fillColor);
  //Draw 'T' shape
  rect(x, y, 20, 5);
  rect(x+7.5, y+5, 5, 20);
  circle(x+2.5, y+10, 3, 3);
  circle(x+17.5, y+10, 3, 3);
  //Draw 'S' shape
  arc(x + 40, y+5, 20, 15, PI-HALF_PI, TWO_PI);
  arc(x + 40, y+20, 20, 15, PI+HALF_PI, PI);

}

function clearLogo() {
  //clear the logo
  logoColor = null;
  logoX = null;
  logoY = null;
  paintingDrawn = false;
  redraw();
}

