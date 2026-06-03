const Engine = Matter.Engine;
const Render = Matter.Render;
const Bodies = Matter.Bodies;
const Composite = Matter.Composite;
const Body = Matter.Body;
const Constraint = Matter.Constraint;


const CANVAS_WIDTH = 1400;
const CANVAS_HEIGHT = 600;
const WORLD_SCALE = 10; // one pixel on screen = 10 pixels in the 'world'.


var engine = Engine.create();
engine.gravity.y = 10; // sets gravity.
engine.positionIterations = 10;
engine.velocityIterations = 10; // Everything is done at more iterations of simulation to prevent tunneling.
engine.constraintIterations = 10;

var render = Render.create({
  element: document.getElementById('canvas'),
  engine: engine,
  options: {
    width: CANVAS_WIDTH,
    height: CANVAS_HEIGHT,
    wireframes: false,
    background: '#ffffff',
    hasBounds: true
  },
});


const canvas = render.canvas;

// Global variables for the game.
let allLines = []; // stores all lines drawn.
let lineID = 0; // variable that records the id that should be given to the next line.
let currentTool = 'line'; // tracks what tool is being used.
let points = []; // tracks all the points created to draw the polygon.
let linePoints = []; // tracks all the points created to draw a free line.
let isLoopMode = false;
let poweredBalls = []; // stores all powered balls.
let keys = {}; // tracks real-time pressed keys to enable continuous movement control.
let activeCarts = []; // stores all active carts.
let draggedLine = null;
let lastMousePos = null;

// Global variables for challenge mode.
let isChallengeMode = false;
let currentLevel = null; // the current selected level.
let challengeBall = null; // the special ball for the challenge.
let challengeObstacles = []; // stores obstacles for the current level.
let isGameWon = false;

// All buttons variables.
const circleButton = document.getElementById('circleButton');
const lineButton = document.getElementById('lineButton');
const customButton = document.getElementById('customButton');
const deleteButton = document.getElementById('deleteButton');
const drawButton = document.getElementById('drawButton');
const cartButton = document.getElementById('cartButton');
const loopButton = document.getElementById('loopButton');
const moveButton = document.getElementById("moveButton");
const challengeModeButton = document.getElementById('challengeModeButton');
const spawnBallButton = document.getElementById('spawnBallButton');
const resetChallengeButton = document.getElementById('resetChallengeButton');
const levelSelect = document.getElementById('levelSelect');
const gravityInput = document.getElementById('gravityInput');
const clearAllButton = document.getElementById('clearAllButton');

// Circle modal elements.
const circleModal = document.getElementById('circleModal');
const closeCircleModal = document.getElementById('closeCircleModal');
const createCircleFinal = document.getElementById('createCircleFinal');
const circleRadiusInput = document.getElementById('circleRadius');
const circleMassInput = document.getElementById('circleMass');
const circleFrictionInput = document.getElementById('circleFriction');
const circleFrictionStaticInput = document.getElementById('circleFrictionStatic');
const circleFrictionAirInput = document.getElementById('circleFrictionAir');
const circlePoweredInput = document.getElementById('circlePowered');

// Line modal elements.
const lineModal = document.getElementById('lineModal');
const closeLineModal = document.getElementById('closeLineModal');
const createLineFinal = document.getElementById('createLineFinal');
const lineFrictionInput = document.getElementById('lineFriction');

let pendingCirclePos = null;
let pendingLinePoints = null;

const defaultLevels = [ // data for each challenge level.
  {
    id: 1,
    name: "Simple Drop",
    start: { x: 1000, y: 1000 },
    end: { x: 4000, y: 4000 },
    successRadius: 60, // the buffer around the markers. The ball doesn't have to reach the circle itself. It just has to be in range.
    obstacles: [
      { x: 2500, y: 2000, width: 1000, height: 200 }
    ]
  },
  {
    id: 2,
    name: "The Jump",
    start: { x: 1000, y: 2000 },
    end: { x: 7000, y: 2000 },
    successRadius: 60,
    obstacles: [
      { x: 4000, y: 2500, width: 400, height: 800 }
    ]
  },
  {
    id: 3,
    name: "Life",
    start: { x: 1000, y: 2000 },
    end: { x: 1000, y: 5000 },
    successRadius: 60,
    obstacles: [
      { x: 1000, y: 2500, width: 800, height: 100},
      { x: 1000, y: 3000, width: 1500, height: 200}
    ]
  },
  {
    id: 4,
    name: "Hello",
    start: { x: 800, y: 3000 },
    end: { x: 200, y: 1000 },
    successRadius: 60,
    obstacles: [
      { x: 500, y: 2000, width: 1500, height: 100 }
    ]
  },
  {
    id: 5,
    name: "test",
    start: { x: 500, y: 500 },
    end: { x: 5000, y: 5000 },
    successRadius: 100,
    obstacles: [
      { x: 1500, y: 1500, width: 200, height: 2000 },
      { x: 3000, y: 3500, width: 2000, height: 200 },
      { x: 2500, y: 2500, width: 500, height: 500 },
      { x: 4000, y: 1000, width: 300, height: 1500 }
    ]
  }
];

let levels = defaultLevels;

function toWorld(value) { // quick helper function to help change the scale.
  return value * WORLD_SCALE;
}

function distanceNearestLine(point, a, b) { // helper function to find the closest distance from the clicked point to segment ab.
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d2 = dx * dx + dy * dy;

  if (d2 === 0) return Math.hypot(point.x - a.x, point.y - a.y);

  const t = Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / d2)); // shows where the closest point is on the segment.

  const closest = {
    x: a.x + t * dx,
    y: a.y + t * dy,
  };

  return Math.hypot(point.x - closest.x, point.y - closest.y); // just using the formula to find the closest line.
  // https://en.wikipedia.org/wiki/Distance_from_a_point_to_a_line
}

// Collision Logic
// Loop collision logic
// Explanation:
// Whenever two objects touch, the system first identifies which one is dynamic and which one is static (the line segment). Every dynamic object, like the wheel of a cart, has a touchedLines map. TouchedLines map has lineID as ID and value as the index of the last segment of this specific line that the object has touched.
// If the segment is part of a line that has loop mode activated, the system calculates the index difference btween the current segment being touched and the segment the object was on just a moment ago.
// If the difference is larger than a threshold, the system assumes the object is passing a junction and should not collide with the track by making that segment-dynamic object pair.isActive = false.
// The code accounts for cases where the start and the end of a line overlaps, resulting in a very large index difference yet requiring collision at the same time.
// The code does this by checking if the gap is too large.
function checkLoopCollision(bodyA, bodyB) {
  // Identify which one is the dynamic object and which is the track segment
  let dynamic = null;
  let segment = null;
  if (bodyA.isStatic && bodyB.touchedLines !== undefined) {
    segment = bodyA;
    dynamic = bodyB;
  } else if (bodyB.isStatic && bodyA.touchedLines !== undefined) {
    segment = bodyB;
    dynamic = bodyA;
  }

  if (!dynamic || !segment || segment.lineID === undefined) return true;

  const INDEX_THRESHOLD = 20; // larger threshold = user needs to draw bigger loops.

  if (segment.isLoop) {
    // If we have a record of the last touched segment on this line
    if (dynamic.touchedLines.has(segment.lineID)) {
      const lastIndex = dynamic.touchedLines.get(segment.lineID);
      const indexDiff = Math.abs(segment.segmentIndex - lastIndex);
      const line = allLines.find(l => l.ID === segment.lineID);
      const totalSegments = line.segments.length;
      // Check if the difference is significant enough and prevent wrap-around case by checking if indexDiff is too big like > (totalSegments - INDEX_THRESHOLD).
      if (indexDiff > INDEX_THRESHOLD && (totalSegments === 0 || indexDiff < (totalSegments - INDEX_THRESHOLD))) {
        return false; // Disable collision
      }
    }
  }

  // If first time on this line, track the change. Add to the touchedLines map and update other relevant values.
  if (!dynamic.touchedLines.has(segment.lineID) || 
      Math.abs(segment.segmentIndex - dynamic.touchedLines.get(segment.lineID)) <= INDEX_THRESHOLD || 
      !segment.isLoop) {
    dynamic.touchedLines.set(segment.lineID, segment.segmentIndex);
    dynamic.lastLineID = segment.lineID;
    dynamic.lastSegmentIndex = segment.segmentIndex;
  }
  return true;
}

// Check loop collision everytime when a collision has started.
Matter.Events.on(engine, 'collisionStart', (event) => {
  event.pairs.forEach((pair) => {
    if (!checkLoopCollision(pair.bodyA, pair.bodyB)) { // If they shouldn't collide, set the pair.isActive to false, telling the engine not to let them collide.
      pair.isActive = false;
    }
  });
});

// Check loop collision everytime when a collision is happening. Same logic as above.
Matter.Events.on(engine, 'collisionActive', (event) => {
  event.pairs.forEach((pair) => {
    if (!checkLoopCollision(pair.bodyA, pair.bodyB)) {
      pair.isActive = false;
    }
  });
});

// Force application (Movement Controls). Do this everytime before the engine actually updates the simulation.
Matter.Events.on(engine, 'beforeUpdate', () => {
  const forceMagnitude = 0.01;

  const applyForceToBody = (body) => {
    let direction = null;

    if (keys['ArrowRight'] || keys['ArrowLeft']) { // if left arrow or right arrow key is pressed, determine the direction of movement first (i.e. direction going from point to point n+1 or point n to point n-1 depending on which key is pressed).
      if (body.lastLineID !== null && body.lastSegmentIndex !== null) {
        const line = allLines.find(l => l.ID === body.lastLineID);
        if (line && line.points.length > 1) {
          const idx = body.lastSegmentIndex;
          let p1, p2;

          if (keys['ArrowRight']) {
            p1 = line.points[idx];
            p2 = line.points[idx + 1];
          } else {
            p1 = line.points[idx + 1];
            p2 = line.points[idx];
          }

          const dx = p2.x - p1.x;
          const dy = p2.y - p1.y; // The changes can be positive or negative.
          const len = Math.sqrt(dx * dx + dy * dy);
          if (len > 0) {
            direction = { x: dx / len, y: dy / len }; // The direction is basically the slope from the current segment to the next segment.
          }
        }
      }

      if (direction) { // Apply force along the direction.
        Body.applyForce(body, body.position, {
          x: direction.x * forceMagnitude * body.mass,
          y: direction.y * forceMagnitude * body.mass
        });
      } else { // If no direction e,g, airborne or on a non-line static object like a custom shape, then the force is applied along the velocity of the object.
        const vel = body.velocity;
        const speed = Math.sqrt(vel.x * vel.x + vel.y * vel.y);
        const sign = keys['ArrowRight'] ? 1 : -1;

        if (speed > 0) {
          const unitVel = { x: vel.x / speed, y: vel.y / speed };
          Body.applyForce(body, body.position, {
            x: unitVel.x * forceMagnitude * body.mass * sign, // when airborne, the force is proportional to the mass and speed.
            y: unitVel.y * forceMagnitude * body.mass * sign
          });
        } else { // if for some reason the ball is suspended in the air, give it some force to get it unstuck.
          Body.applyForce(body, body.position, {
            x: sign * forceMagnitude * body.mass,
            y: 0
          });
        }
      }
    }
  };

  poweredBalls.forEach(applyForceToBody); // Apply force to every single powered ball in the world.
  if (challengeBall) {
    applyForceToBody(challengeBall);
  }
});

// If a tool is selected, that button is made active and marked in CSS code.
function updateToolButtons() {
  const buttons = [
    { id: 'circleButton', tool: 'circle' },
    { id: 'lineButton', tool: 'line' },
    { id: 'customButton', tool: 'custom' },
    { id: 'deleteButton', tool: 'delete' },
    { id: 'moveButton', tool: 'move' },
    { id: 'cartButton', tool: 'cart' }
  ];

  buttons.forEach(btnInfo => {
    const btn = document.getElementById(btnInfo.id);
    if (btn) {
      if (currentTool === btnInfo.tool) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    }
  });
}

updateToolButtons();

// Listeners for buttons.
circleButton.addEventListener('click', () => { currentTool = 'circle'; updateToolButtons(); });
lineButton.addEventListener('click', () => { currentTool = 'line'; updateToolButtons(); });
customButton.addEventListener('click', () => { currentTool = 'custom'; updateToolButtons(); });
deleteButton.addEventListener('click', () => { currentTool = 'delete'; updateToolButtons(); });
moveButton.addEventListener('click', () => { currentTool = 'move'; updateToolButtons(); });
cartButton.addEventListener('click', () => { currentTool = "cart"; updateToolButtons(); });

loopButton.addEventListener('click', () => {
  isLoopMode = !isLoopMode;
  loopButton.innerText = `Loop Mode: ${isLoopMode ? 'ON' : 'OFF'}`;
  loopButton.classList.toggle('active', isLoopMode);
});

gravityInput.addEventListener('input', () => {
  const gVal = gravityInput.value;
  engine.gravity.y = (gVal !== "" && !isNaN(gVal)) ? parseFloat(gVal) : 0;
});

clearAllButton.addEventListener('click', () => {
  if (confirm("Are you sure you want to clear everything?")) {
    Composite.clear(engine.world,false);

    allLines = [];
    poweredBalls = [];
    activeCarts = [];
    challengeBall = null;
    challengeObstacles = [];
    points = [];
    linePoints = [];

    lineID = 0;

    isGameWon = false;

    console.log("All elements cleared.");
  }
});

// Closing all modal windows.
closeCircleModal.onclick = function() { circleModal.style.display = 'none'; pendingCirclePos = null; };
closeLineModal.onclick = function() { lineModal.style.display = 'none'; pendingLinePoints = null; };

window.onclick = function(event) {
  if (event.target === circleModal) { circleModal.style.display = 'none'; pendingCirclePos = null; }
  if (event.target === lineModal) { lineModal.style.display = 'none'; pendingLinePoints = null; }
};

// Line Creation
// While drawing, the points are all recorded, and the line is created by creating tiny rectangles between each pair of points.
createLineFinal.onclick = function() {
  if (pendingLinePoints && pendingLinePoints.length >= 2) {
    const frictionVal = lineFrictionInput.value;
    const friction = (frictionVal !== "" && !isNaN(frictionVal)) ? parseFloat(frictionVal) : 0.1; // Makes sure that the friction value is valid.
    const lineGroup = {
      ID: lineID++,
      segments: [],
      points: [...pendingLinePoints],
    }; // Creates a group that saves the ID, all the segments and points recorded while drawing.

    for (let i = 0; i < pendingLinePoints.length - 1; i++) {
      const p1 = pendingLinePoints[i], p2 = pendingLinePoints[i + 1];
      const dx = p1.x - p2.x, dy = p1.y - p2.y;
      const length = Math.hypot(dx, dy);
      const angle = Math.atan2(dy, dx);

      const segment = Bodies.rectangle( // creating a rectangle between two points.
        (p1.x + p2.x) / 2,
        (p1.y + p2.y) / 2,
        length,
        120,
        {
          friction: friction,
          frictionStatic: friction,
          isStatic: true, // Making it static and not let it fall.
          angle: angle,
          render: { fillStyle: 'green' },
        },
      ); // Creates the individual rectanglar segment connecting the points.

      // Segment is all given some parameters needed for later calculations.
      segment.lineID = lineGroup.ID; // records which line this segment belongs to.
      segment.segmentIndex = i; // records which index the segment is at on the line.
      segment.isLoop = isLoopMode; // records whether it is created in the loop mode.

      Composite.add(engine.world, segment);
      lineGroup.segments.push(segment); // store into one lineGroup.
    }
    if (lineGroup.segments.length > 0) allLines.push(lineGroup); // store it into the group that stores all line groups.
  }
  lineModal.style.display = 'none'; // close the window for line creation.
  pendingLinePoints = null; // initialization
};

// Circle creation
createCircleFinal.onclick = function() {
  if (pendingCirclePos) { // Process all inputs.
    const radiusVal = circleRadiusInput.value;
    const radius = (radiusVal !== "" && !isNaN(radiusVal) && parseFloat(radiusVal) > 0) ? parseFloat(radiusVal) : 60;
    const massVal = circleMassInput.value;
    const mass = (massVal !== "" && !isNaN(massVal)) ? parseFloat(massVal) : 1;
    const frictionVal = circleFrictionInput.value;
    const friction = (frictionVal !== "" && !isNaN(frictionVal)) ? parseFloat(frictionVal) : 0.1;
    const frictionStaticVal = circleFrictionStaticInput.value;
    const frictionStatic = (frictionStaticVal !== "" && !isNaN(frictionStaticVal)) ? parseFloat(frictionStaticVal) : 0.5;
    const frictionAirVal = circleFrictionAirInput.value;
    const frictionAir = (frictionAirVal !== "" && !isNaN(frictionAirVal)) ? parseFloat(frictionAirVal) : 0.01;
    const isPowered = circlePoweredInput.checked; // checks if the ball is powered.

    const circle = Bodies.circle(pendingCirclePos.x, pendingCirclePos.y, radius, {
      isStatic: false,
      mass: mass,
      friction: friction,
      frictionStatic: frictionStatic,
      frictionAir: frictionAir,
      render: { fillStyle: isPowered ? 'purple' : 'yellow' },
      label: isPowered ? "poweredBall" : "circle",
    });
    // standard parameters for a dynamic object in this game.
    circle.touchedLines = new Map(); //Every dynamic object, like the wheel of a cart, has a touchedLines map. TouchedLines map has lineID as ID and value as the index of the last segment of this specific line that the object has touched.
    circle.lastLineID = null; // the line that it was just on.
    circle.lastSegmentIndex = null; // the last segment index of the line it was just on.
    if (isPowered) poweredBalls.push(circle);

    Composite.add(engine.world, circle);
  }
  circleModal.style.display = 'none';
  pendingCirclePos = null;
};

// Polygon creation
drawButton.addEventListener('click', () => {
  if (points.length < 3) return;
  let centerX = 0, centerY = 0;
  for (const point of points) { centerX += point.x; centerY += point.y; }
  centerX /= points.length; centerY /= points.length; // Matter.js requires center coordinates and all other points stored as positions relative to this center.

  const vertices = points.map((point) => ({
    x: point.x - centerX,
    y: point.y - centerY,
  }));

  const polygon = Bodies.fromVertices(centerX, centerY, [vertices], {
    isStatic: true,
    render: { fillStyle: '#3b82f6' },
  });

  Composite.add(engine.world, polygon);
  points = [];
});

// Event listeners for the canvas
canvas.addEventListener('mousedown', (e) => { // under different modes, do different things.
  const rect = canvas.getBoundingClientRect();
  const realMousePoint = {
    x: toWorld(e.clientX - rect.left),
    y: toWorld(e.clientY - rect.top),
  }; // the mouse point in "real" world coordinates.

  if (currentTool === 'move') { // find the closest line and mark it as the line being dragged.
    const moveRadius = 300;
    let closestLine = null, closestDistance = Infinity;
    for (const line of allLines) {
      for (let i = 0; i < line.points.length - 1; i++) {
        const distance = distanceNearestLine(realMousePoint, line.points[i], line.points[i + 1]);
        if (distance < closestDistance) {
          closestDistance = distance;
          closestLine = line;
        }
      }
    }
    if (closestLine && closestDistance <= moveRadius) {
      draggedLine = closestLine;
      lastMousePos = realMousePoint;
    }
  }

  if (currentTool === 'delete') { // Delete the closest line.
    deleteLine(realMousePoint);
    return;
  }
  
  if (currentTool === 'cart') { // Create the cart.
    const cart = createCart(realMousePoint.x, realMousePoint.y);
    activeCarts.push(cart);
    Composite.add(engine.world, [cart.base, cart.leftWheel, cart.rightWheel, cart.leftAxle, cart.rightAxle]);
  }

  if (currentTool === 'circle') { // Create the modal window for circle creation.
    pendingCirclePos = { x: realMousePoint.x, y: realMousePoint.y };
    circleModal.style.display = 'block';
  }
  if (currentTool === 'line') { // Record the start point
    linePoints = [{ x: realMousePoint.x, y: realMousePoint.y }];
  }
  if (currentTool === 'custom') { // Record the point.
    points.push(realMousePoint);
  }
});

canvas.addEventListener('mousemove', (e) => { // under different modes do different things.
  const rect = canvas.getBoundingClientRect();
  const realMousePoint = {
    x: toWorld(e.clientX - rect.left),
    y: toWorld(e.clientY - rect.top),
  };

  if (currentTool === 'move' && draggedLine && lastMousePos) { // if a line is selected.
    const dx = realMousePoint.x - lastMousePos.x;
    const dy = realMousePoint.y - lastMousePos.y;
    draggedLine.points.forEach(p => { p.x += dx; p.y += dy; }); // shift all points on that line.
    draggedLine.segments.forEach(segment => {
      Body.setPosition(segment, { x: segment.position.x + dx, y: segment.position.y + dy }); // then adjust the segments accordingly.
    });
    lastMousePos = realMousePoint;
  }

  if (currentTool === 'line' && linePoints.length > 0) {
    const lastPoint = linePoints[linePoints.length - 1];
    const dist = Math.hypot(realMousePoint.x - lastPoint.x, realMousePoint.y - lastPoint.y);
    const MIN_DISTANCE = 50; // Record point only if it's at least 50 units away to reduce frequency and jaggedness of the line created.
    if (dist > MIN_DISTANCE) {
      linePoints.push({ x: realMousePoint.x, y: realMousePoint.y });
    }
  }
});

canvas.addEventListener('mouseup', (e) => {
  draggedLine = null;
  lastMousePos = null;
  if (currentTool === 'line') { // adding the final point, validating that the line has at least two points, pulling up the window for friction selection.
    if (linePoints.length > 0) {
      const rect = canvas.getBoundingClientRect();
      const realMousePoint = {
        x: toWorld(e.clientX - rect.left),
        y: toWorld(e.clientY - rect.top),
      };
      const lastPoint = linePoints[linePoints.length - 1];
      const dist = Math.hypot(realMousePoint.x - lastPoint.x, realMousePoint.y - lastPoint.y);
      if (dist > 1) { // Avoid adding the exact same point
        linePoints.push(realMousePoint);
      }
    }
    if (linePoints.length < 2) { linePoints = []; return; }
    pendingLinePoints = linePoints;
    linePoints = [];
    lineModal.style.display = 'block'; // Pull up the modal window after drawing the line so that the user can choose the friction.
  }
});

window.addEventListener('keydown', (e) => { keys[e.code] = true; });
window.addEventListener('keyup', (e) => { keys[e.code] = false; }); // record if the key is pressed or released.

// Delete the line that is the closest to the mouse.
function deleteLine(point) {
  const deleteRadius = 100;
  let closestLine = null, closestDistance = Infinity;
  for (const line of allLines) {
    for (let i = 0; i < line.points.length-1; i++) {
      const distance = distanceNearestLine(point, line.points[i], line.points[i + 1]);
      if (distance < closestDistance) { closestDistance = distance; closestLine = line; }
    }
  }
  if (closestLine && closestDistance <= deleteRadius) {
    for (const segment of closestLine.segments) { Composite.remove(engine.world, segment); }
    allLines = allLines.filter((line) => line.ID !== closestLine.ID);
  }
}

// Challenge Mode
// Create all the obstacles for this level.
function spawnObstacles(level) {
  // Clear existing obstacles first
  // then add them.
  challengeObstacles.forEach(obs => Composite.remove(engine.world, obs));
  challengeObstacles = [];

  if (level && level.obstacles) {
    level.obstacles.forEach(obsData => {
      const obstacle = Bodies.rectangle(obsData.x, obsData.y, obsData.width, obsData.height, {
        isStatic: true,
        render: { fillStyle: 'black' },
        label: 'obstacle'
      });
      challengeObstacles.push(obstacle);
      Composite.add(engine.world, obstacle);
    });
  }
}

// Add options to the level selection dropdown menu.
function initLevelSelect() {
  levelSelect.innerHTML = '';
  levels.forEach((level, index) => {
    const option = document.createElement('option');
    option.value = index;
    option.text = level.name;
    levelSelect.add(option);
  });
  if (levelSelect.options.length > 0 && levelSelect.selectedIndex < 0) levelSelect.selectedIndex = 0;
}

function updateChallengeUI() {
  const display = isChallengeMode ? 'inline-block' : 'none';
  spawnBallButton.style.display = display;
  resetChallengeButton.style.display = display;
  levelSelect.style.display = display;
  challengeModeButton.innerText = `Challenge Mode: ${isChallengeMode ? 'ON' : 'OFF'}`;
  challengeModeButton.classList.toggle('active', isChallengeMode);
}

challengeModeButton.addEventListener('click', () => {
  // if the challenge button is pressed on
  // update the UI, select the initial level, add obstacles, remove all dynamic object.
  // if the challenge button is pressed off
  // remove all obstacles and the challenge ball.
  isChallengeMode = !isChallengeMode;
  isGameWon = false;
  updateChallengeUI();
  if (isChallengeMode) {
    initLevelSelect();
    if (!currentLevel && levels.length > 0) currentLevel = levels[0];
    spawnObstacles(currentLevel);
    Render.lookAt(render, { min: { x: 0, y: 0 }, max: { x: toWorld(canvas.width), y: toWorld(canvas.height) } });
    Composite.allBodies(engine.world).forEach(body => { if (!body.isStatic) Composite.remove(engine.world, body); });
  } else {
    if (challengeBall) { Composite.remove(engine.world, challengeBall); challengeBall = null; }
    challengeObstacles.forEach(obs => Composite.remove(engine.world, obs));
    challengeObstacles = [];
  }
});

levelSelect.addEventListener('change', () => {
  // spawn the new level.
  const index = parseInt(levelSelect.value);
  currentLevel = levels[index];
  isGameWon = false;
  spawnObstacles(currentLevel);
  if (challengeBall) { Composite.remove(engine.world, challengeBall); challengeBall = null; }
});

// Create a ball at the green marker.
spawnBallButton.addEventListener('click', () => {
  if (challengeBall) Composite.remove(engine.world, challengeBall);
  isGameWon = false;
  challengeBall = Bodies.circle(currentLevel.start.x, currentLevel.start.y, 100, {
    density: 0.04, friction: 0.01, frictionAir: 0.005, restitution: 0.5,
    render: { fillStyle: 'red' }
  });
  challengeBall.touchedLines = new Map();
  challengeBall.lastLineID = null;
  challengeBall.lastSegmentIndex = null;
  challengeBall.hasTouchedStart = false;
  challengeBall.previousPosition = { x: challengeBall.position.x, y: challengeBall.position.y };
  Composite.add(engine.world, challengeBall);
});

resetChallengeButton.addEventListener('click', () => {
  isGameWon = false;
  // Remove all bodies except challenge obstacles
  const allBodies = Composite.allBodies(engine.world);
  allBodies.forEach(body => {
    if (!challengeObstacles.includes(body)) {
      Composite.remove(engine.world, body);
    }
  });

  // Also remove constraints (like cart axles)
  const allConstraints = Composite.allConstraints(engine.world);
  allConstraints.forEach(constraint => {
    Composite.remove(engine.world, constraint);
  });

  allLines = [];
  points = [];
  linePoints = [];
  challengeBall = null;
  activeCarts = [];
  poweredBalls = [];
});

// Draw the Challenge Mode interface onto the screen after rendering.
Matter.Events.on(render, 'afterRender', () => {
  if (isChallengeMode && currentLevel) {
    const context = render.context;
    const canvas = render.canvas;
    context.save();
    context.setTransform(1, 0, 0, 1, 0, 0);

    const toScreen = (worldPos) => { // This time we need to convert world coordinates to screen.
      const scaleX = canvas.width / (render.bounds.max.x - render.bounds.min.x);
      const scaleY = canvas.height / (render.bounds.max.y - render.bounds.min.y);
      return { x: (worldPos.x - render.bounds.min.x) * scaleX, y: (worldPos.y - render.bounds.min.y) * scaleY, scale: (scaleX + scaleY) / 2 };
    };

    const startPos = toScreen(currentLevel.start);
    const endPos = toScreen(currentLevel.end);
    const screenRadius = (currentLevel.successRadius) * startPos.scale;

    const startTouched = Composite.allBodies(engine.world).some(b => !b.isStatic && b.hasTouchedStart); // check if any dynamic body has already touched the start marker.
    context.beginPath(); context.arc(startPos.x, startPos.y, screenRadius, 0, 2 * Math.PI); // draw the circle.
    context.fillStyle = startTouched ? 'rgba(0, 255, 0, 0.7)' : 'rgba(0, 255, 0, 0.3)'; // sets the color of the start marker depending on whether it has been touched.
    context.fill(); context.strokeStyle = 'green'; context.lineWidth = 2; context.stroke();

    context.fillStyle = 'black'; context.font = 'bold 16px Arial'; context.textAlign = 'center'; context.textBaseline = 'bottom';
    context.fillText('START', startPos.x, startPos.y - screenRadius - 5);
    
    context.beginPath(); context.arc(endPos.x, endPos.y, screenRadius, 0, 2 * Math.PI); // same setup, but for the end marker.
    context.fillStyle = 'rgba(0, 0, 255, 0.3)';
    context.fill(); context.strokeStyle = 'blue'; context.stroke();

    context.fillStyle = 'black'; context.font = 'bold 16px Arial'; context.textBaseline = 'bottom';
    context.fillText('GOAL', endPos.x, endPos.y - screenRadius - 5);

    context.fillStyle = 'rgba(0, 0, 0, 0.8)'; context.fillRect(0, 0, 400, 40);
    context.fillStyle = '#00FF00'; context.font = 'bold 20px Arial'; context.textAlign = 'left'; context.textBaseline = 'middle';
    context.fillText(`CHALLENGE: ${currentLevel.name}`, 15, 20);

    if (isGameWon) {
      context.fillStyle = 'rgba(0, 0, 0, 0.5)'; context.fillRect(0, 0, canvas.width, canvas.height); // add an overlay over the whole canvas to inform the suer.
      context.fillStyle = '#4CAF50'; context.font = 'bold 80px Arial'; context.textAlign = 'center'; context.textBaseline = 'middle';
      context.strokeStyle = 'white'; context.lineWidth = 4;
      context.strokeText('YOU WIN!', canvas.width / 2, canvas.height / 2);
      context.fillText('YOU WIN!', canvas.width / 2, canvas.height / 2);
      context.font = 'bold 30px Arial'; context.fillStyle = 'white';
      context.fillText('Challenge Completed!', canvas.width / 2, canvas.height / 2 + 70);
    }
    context.restore();
  }
});

// Run after every update to check if an object has successfully reached the start and goal markers.
Matter.Events.on(engine, 'afterUpdate', () => {
  if (isChallengeMode && currentLevel) {
    const markerRadius = currentLevel.successRadius;
    Composite.allBodies(engine.world).forEach(body => {
      if (body.isStatic) return;
      if (body.hasTouchedStart === undefined) body.hasTouchedStart = false;
      if (body.isWon === undefined) body.isWon = false;
      if (!body.previousPosition) body.previousPosition = { x: body.position.x, y: body.position.y };

      const bP1 = body.previousPosition, bP2 = body.position;
      // sometimes the object would move too fast to be detected. So, draw a line between two positions and check the distance between that line and the point to reduce the possibility of missing a success.
      if (!body.hasTouchedStart) {
        if (distanceNearestLine(currentLevel.start, bP1, bP2) < markerRadius) { body.hasTouchedStart = true; body.render.fillStyle = '#00FF00'; }
      }
      if (body.hasTouchedStart && !body.isWon) {
        if (distanceNearestLine(currentLevel.end, bP1, bP2) < markerRadius) { body.isWon = true; isGameWon = true; }
      }
      body.previousPosition = { x: bP2.x, y: bP2.y };
    });
  }
});

// Create the cart.
function createCart(x, y) {
  // Cart composite: Matter.Bodies + Matter.Constraint

  const cartGroup = Body.nextGroup(true); // this group prevents the wheels and the base colliding with one another.
  const wheelRadius = 100, wheelOffsetY = 130, wheelOffsetX = 150;

  const cartBase = Bodies.rectangle(x, y, 500, 200, {
    collisionFilter: { group: cartGroup },
    density: 0.2, friction: 0.6, frictionAir: 0.0, render: { fillStyle: 'pink' },
  });

  cartBase.touchedLines = new Map(); // Create a map documenting line segments touched for every single component of the cart.
  cartBase.lastLineID = null; cartBase.lastSegmentIndex = null;

  const leftWheel = Bodies.circle(x - wheelOffsetX, y + wheelOffsetY, wheelRadius, {
    collisionFilter: { group: cartGroup },
    density: 0.02, friction: 0, frictionAir: 0.0, render: { fillStyle: 'orange' },
  });
  leftWheel.touchedLines = new Map();
  leftWheel.lastLineID = null; leftWheel.lastSegmentIndex = null;

  const rightWheel = Bodies.circle(x + wheelOffsetY, y + wheelOffsetY, wheelRadius, {
    collisionFilter: { group: cartGroup },
    density: 0.02, friction: 0.3, frictionAir: 0.1, render: { fillStyle: 'blue' },
  });
  rightWheel.touchedLines = new Map();
  rightWheel.lastLineID = null; rightWheel.lastSegmentIndex = null;

  // Create constraints between the wheels and the base, adding dampening and suspension.
  const leftAxle = Constraint.create({
    bodyA: cartBase, pointA: { x: -wheelOffsetX, y: wheelOffsetY },
    bodyB: leftWheel, pointB: { x: 0, y: 0 }, // points A and B are all created relative to bodies A and B.
    stiffness: 0.1, damping: 0.5, length: 0, render: { visible: true },
  });
  // damping is only obvious when stiffness is low. Stiffness is basically k in F=-kx and damping is damping.

  const rightAxle = Constraint.create({
    bodyA: cartBase, pointA: { x: wheelOffsetX, y: wheelOffsetY },
    bodyB: rightWheel, pointB: { x: 0, y: 0 },
    stiffness: 0.1, damping: 0.5, length: 0, render: { visible: true },
  });

  return { base: cartBase, leftWheel, rightWheel, leftAxle, rightAxle };
}


// The renderer should look at the world rather than the screen dimensions.
Render.lookAt(render, {
  min: { x: 0, y: 0 },
  max: { x: toWorld(canvas.width), y: toWorld(canvas.height) },
});

// subSteps of engine update to make update even quicker, reducing possibility of object flying through the line.
const subSteps = 3;
const fps = 60;
const delta = (1000 / fps) / subSteps; // time interval for each interval.


(function update() {
  for (let i = 0; i < subSteps; i++) {
    Engine.update(engine, delta);
  }
  requestAnimationFrame(update);
})(0);
//https://github.com/liabru/matter-js/issues/5

Render.run(render);