function setup() {
  createCanvas(800, 400);
}

//add variable
var circlediameter = 100;
var column1X = 100;
var column1Y = 125;
var circleSpacing = 150;


function draw() {

    background(255);

    //draw the circles
    fill(150);
    stroke(0);
    strokeWeight(2);
    circle(column1X, column1Y, circlediameter);
    circle(column1X + circleSpacing, column1Y, circlediameter);
    circle(column1X + circleSpacing, column1Y + circleSpacing, circlediameter);
    circle(column1X, column1Y + circleSpacing, circlediameter);

    //draw the rectangle
   // rect(500, 150, 300, 100);

    if (mouseX> 500 && mouseX < 800 && mouseY > 150 && mouseY < 250) {
    //if the mouse is over the rectangle, change the color
        fill(200, 100, 100); // light red

    } else {
        //if the mouse is not over the rectangle, fill it with gray
        fill(150);
    }

    //draw the rectangle
    rect(500, 150, 300, 100);
}



// for(i= 0; i < 4; i++){
//   //increase the diameter
//   circlediameter += 10;
// }

