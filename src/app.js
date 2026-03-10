//** @authors: Gonçalo Mourão; Gustavo Sousa */

import {
  buildProgramFromSources,
  loadShadersFromURLS,
  setupWebGL,
} from "../libs/utils.js";
import { vec2, flatten, vec4 } from "../libs/MV.js";

/** @type {WebGL2RenderingContext} */
var gl;
var canvas;
var vao;
var vaoScreen;
var aspect;
const defaulSegments = 5;
var numSegs = defaulSegments;
var size = Math.random() * 20 + 20;
var moves = true;
const defaultAnimationSpeed = 0.3;
var animationSpeed = defaultAnimationSpeed;
// Base movement speed vector with a small random offset for natural-looking motion
var speed = vec2(Math.random() * 0.1 - 0.05, Math.random() * 0.1 - 0.05);
// Additional random offset blended into each control point's speed for variation
var speedOffset = vec2(Math.random() * 0.1 - 0.05, Math.random() * 0.1 - 0.05);
var showPoints = true;
var showLines = true;
var isPressing = false;
var isMoving = false;

var randColor = vec4(Math.random(), Math.random(), Math.random(), 1.0);

var draw_program;
var screen_program;
var controlPoints = [];    // Control points for the curve currently being drawn
var drawnLines = [];       // Saved control point arrays for each completed curve
var drawnSizes = [];       // Point size for each completed curve
var currentSpeeds = [];    // Per-point velocity vectors for the curve being drawn
var drawnSpeeds = [];      // Per-point velocity vectors for each completed curve
var drawnColors = [];      // Color for each completed curve
var drawnFade = [];        // Fade factor for each completed curve
var drawnEquations = [];   // Equation type index for each completed curve

// Index array used as input to the vertex shader (one entry per renderable vertex)
const points = [];
const equations = ["B-spline", "Catmull-Rom", "Bézier"];
// Minimum offset to avoid control points sitting exactly on the boundary
const limitOffset = 0.01;

var currentEquation = 0;
var equation = "B-spline";
var isBezier = false;

var fadeVar = Math.random() * 15 + 5;
var pointForm = 0;

// Flags for special visual modes
var isCreeper = 0;
var alpha = 1.0;
var isPacMan = 0;

const music = document.getElementById("minecraftMusic");
music.volume = 1;

const finishCurveMusic = document.getElementById("anvil");
finishCurveMusic.volume = 1;

// Boundaries of the movement area
var upperLimit = 1.0;
var lowerLimit = -1.0;
var rightLimit = 1.0;
var leftLimit = -1.0;
var screenLimits = [
  vec2(leftLimit, upperLimit),
  vec2(leftLimit, lowerLimit),
  vec2(rightLimit, lowerLimit),
  vec2(rightLimit, upperLimit),
];

const command1 = "Limpar curvas existentes: c";
const command2 = "Aumentar/diminuir nº de segmentos: +/-";
const command3 = "Aumentar/diminuir velocidade: >/<";
const command4 = "Parar/resumir animação das curvas: espaço";
const command5 = "Mostrar/esconder os pontos: p";
const command6 = "Mostrar/esconder as linhas: l";
const command7 = "Terminar linha atual: z";
const command8 = "Mudar render dos pontos: b";
const command9 = "Creeper mode: f";
const command10 = "Aumentar/diminuir área de movimento: 🠊 🠉 / 🠈 🠋";
const command11 = "Voltar aos default settings: d";
const command12 = "Apagar a última curva desenhada: e";
const command13 = "Recomeçar o desenho de uma nova curva: r";
const command14 = "Pacman mode: m";

/**
 * Resize event handler
 *
 * @param {*} target - The window that has resized
 */
function resize(target) {
  // Aquire the new window dimensions
  const width = target.innerWidth;
  const height = target.innerHeight;

  // Set canvas size to occupy the entire window
  canvas.width = width;
  canvas.height = height;

  // Set the WebGL viewport to fill the canvas completely
  gl.viewport(0, 0, width, height);
}

function setup(shaders) {
  canvas = document.getElementById("gl-canvas");
  gl = setupWebGL(canvas, { alpha: true });

  // Create a program to render the points and curves
  draw_program = buildProgramFromSources(
    gl,
    shaders["shader.vert"],
    shaders["shader.frag"]
  );

  // Create a program to render the screen limits
  screen_program = buildProgramFromSources(
    gl,
    shaders["shaderScreen.vert"],
    shaders["shaderScreen.frag"]
  );

  // Create WebGL programs

  for (let i = 0; i < 60000; i++) {
    points.push(i);
  }

  // Enable Alpha blending
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

  // Handle resize events
  window.addEventListener("resize", (event) => {
    resize(event.target);
  });

  // Creates a vec2 with the position of the mouse
  function get_pos_from_mouse_event(canvas, event) {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / canvas.width) * 2 - 1;
    const y = -(((event.clientY - rect.top) / canvas.height) * 2 - 1);

    return vec2(x, y);
  }

  // Handles the button to change the equation
  document.getElementById("changeButton").addEventListener("click", (event) => {
    currentEquation = ++currentEquation % equations.length;
    equation = equations[currentEquation];
    if (currentEquation == 2) {
      isBezier = true;
    } else {
      isBezier = false;
    }
  });

  // Handles the button to clear the current control points
  document.getElementById("clearCurrent").addEventListener("click", (event) => {
    controlPoints = [];
    currentSpeeds = [];
  });

  // Handles the button to diminish the speed
  document.getElementById("minusSpeed").addEventListener("click", (event) => {
    if (animationSpeed > 0.0) {
      if (animationSpeed - 0.01 <= 0) {
        animationSpeed = 0.0;
      } else {
        animationSpeed -= 0.01;
      }
    }
  });

  // Handles the button to increase the speed
  document.getElementById("plusSpeed").addEventListener("click", (event) => {
    if (animationSpeed < 5.0) {
      if (animationSpeed + 0.01 >= 5.0) {
        animationSpeed = 5.0;
      } else {
        animationSpeed += 0.01;
      }
    }
  });

  // Handles the button to diminish the number of segments
  document.getElementById("minusSegs").addEventListener("click", (event) => {
    if (numSegs > 1) {
      numSegs--;
    }
  });

  // Handles the button to increase the number of segments
  document.getElementById("plusSegs").addEventListener("click", (event) => {
    if (numSegs < 50) {
      numSegs++;
    }
  });

  // Handle mouse down events
  window.addEventListener("mousedown", (event) => {
    isPressing = true;
  });

  // Handle mouse move events
  window.addEventListener("mousemove", (event) => {
    if (isPressing && event.target.nodeName !== "BUTTON") {
      isMoving = true;
      if (controlPoints.length > 0) {
        let tmp = get_pos_from_mouse_event(canvas, event);
        let difX = Math.abs(
          tmp[0] - controlPoints[controlPoints.length - 1][0]
        );
        let difY = Math.abs(
          tmp[1] - controlPoints[controlPoints.length - 1][1]
        );
        const offset = 0.15;
        if (Math.sqrt(difX * difX + difY * difY) > offset) {
          controlPoints.push(get_pos_from_mouse_event(canvas, event));
          currentSpeeds.push(
            vec2(
              0.7 * speed[0] + 0.3 * speedOffset[0],
              0.7 * speed[1] + 0.3 * speedOffset[1]
            )
          );
          speedOffset = vec2(
            Math.random() * 0.1 - 0.05,
            Math.random() * 0.1 - 0.05
          );
        }
      } else {
        controlPoints.push(get_pos_from_mouse_event(canvas, event));
        currentSpeeds.push(
          vec2(
            0.7 * speed[0] + 0.3 * speedOffset[0],
            0.7 * speed[1] + 0.3 * speedOffset[1]
          )
        );
        speedOffset = vec2(
          Math.random() * 0.1 - 0.05,
          Math.random() * 0.1 - 0.05
        );
      }
    }
  });

  // Handle mouse up events
  window.addEventListener("mouseup", (event) => {
    if (event.target.nodeName !== "BUTTON") {
      controlPoints.push(get_pos_from_mouse_event(canvas, event));
      currentSpeeds.push(
        vec2(
          0.7 * speed[0] + 0.3 * speedOffset[0],
          0.7 * speed[1] + 0.3 * speedOffset[1]
        )
      );
      speedOffset = vec2(
        Math.random() * 0.1 - 0.05,
        Math.random() * 0.1 - 0.05
      );
      if (isPressing && isMoving) {
        saveCurve();
      }
    }
    isPressing = false;
    isMoving = false;
  });

  // handles all the keybinds for the program
  window.addEventListener("keydown", (event) => {
    switch (event.key) {
      case "z":
        saveCurve();
        break;
      case "c":
        controlPoints = [];
        drawnLines = [];
        drawnColors = [];
        drawnSizes = [];
        drawnSpeeds = [];
        drawnEquations = [];
        break;
      case "+":
        if (numSegs < 50) {
          numSegs++;
        }
        break;
      case "-":
        if (numSegs > 1) {
          numSegs--;
        }
        break;
      case " ":
        moves = !moves;
        break;
      case "<":
        if (animationSpeed > 0.0) {
          if (animationSpeed - 0.1 <= 0) animationSpeed = 0;
          else {
            animationSpeed -= 0.1;
          }
        }
        break;
      case ">":
        if (animationSpeed < 5.0) {
          if (animationSpeed + 0.1 >= 5.0) animationSpeed = 5.0;
          else {
            animationSpeed += 0.1;
          }
        }
        break;
      case "p":
        showPoints = !showPoints;
        break;
      case "l":
        showLines = !showLines;
        break;
      case "ArrowRight":
        if (rightLimit + limitOffset <= 1) {
          rightLimit += limitOffset;
          leftLimit -= limitOffset;
        } else {
          rightLimit = 1.0;
          leftLimit = -1.0;
        }
        updateScreenLimits();
        break;
      case "ArrowUp":
        if (upperLimit + limitOffset <= 1) {
          upperLimit += limitOffset;
          lowerLimit -= limitOffset;
        } else {
          upperLimit = 1.0;
          lowerLimit = -1.0;
        }
        updateScreenLimits();
        break;
      case "ArrowLeft":
        if (canChangeLimit(0)) {
          if (rightLimit - limitOffset >= 0.5) {
            rightLimit -= limitOffset;
            leftLimit += limitOffset;
          } else {
            rightLimit = 0.5;
            leftLimit = -0.5;
          }
        }
        updateScreenLimits();
        break;
      case "ArrowDown":
        if (canChangeLimit(1)) {
          if (upperLimit - limitOffset >= 0.5) {
            upperLimit -= limitOffset;
            lowerLimit += limitOffset;
          } else {
            upperLimit = 0.5;
            lowerLimit = -0.5;
          }
        }
        updateScreenLimits();
        break;
      case "b":
        pointForm = ++pointForm % 2;
        break;
      case "f":
        if (isPacMan == 1) {
          isPacMan = 0;
        }
        isCreeper = ++isCreeper % 2;
        alpha = ++alpha % 2.0;
        gl.clearColor(0.0, 0.0, 0.0, alpha);
        if (alpha == 1.0) {
          document.getElementById("gl-canvas").style.backgroundImage = "none";
          music.pause();
        } else {
          document.getElementById("gl-canvas").style.backgroundImage =
            "url('imgs/Minecraft-Logo.jpg')";
          music.play();
        }
        document.getElementById("gl-canvas").style.backgroundSize = "cover";
        document.getElementById("gl-canvas").style.backgroundRepeat =
          "no-repeat";
        document.getElementById("gl-canvas").style.backgroundPosition =
          "center";
        break;
      case "d":
        numSegs = defaulSegments;
        animationSpeed = defaultAnimationSpeed;
        showPoints = true;
        showLines = true;
        defaultScreenLimits();
        break;
      case "e":
        drawnLines = drawnLines.slice(0, -1);
        drawnColors = drawnColors.slice(0, -1);
        drawnSizes = drawnSizes.slice(0, -1);
        drawnSpeeds = drawnSpeeds.slice(0, -1);
        drawnEquations = drawnEquations.slice(0, -1);
        break;
      case "r":
        controlPoints = [];
        break;
      case "m":
        if (isCreeper == 1) {
          isCreeper = 0;
        }
        isPacMan = ++isPacMan % 2;
        if (alpha == 0.0) {
          alpha = 1.0;
          document.getElementById("gl-canvas").style.backgroundImage = "none";
          gl.clearColor(0.0, 0.0, 0.0, alpha);
          music.pause();
        }
    }
  });

  // Function to check if the control points are within the screen limits
  function canChangeLimit(num) {
    for (let i = 0; i < drawnLines.length; i++) {
      for (let j = 0; j < drawnLines[i].length; j++) {
        let controlPoint = drawnLines[i][j];
        if (num == 0) {
          if (
            controlPoint[0] >= rightLimit - limitOffset ||
            controlPoint[0] <= leftLimit + limitOffset
          ) {
            return false;
          }
        } else {
          if (
            controlPoint[1] >= upperLimit - limitOffset ||
            controlPoint[1] <= lowerLimit + limitOffset
          ) {
            return false;
          }
        }
      }
    }
    return true;
  }

  resize(window);

  // creates a buffer to store the index of the points to draw
  vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const cBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, cBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Uint32Array(points), gl.STATIC_DRAW);
  const index = gl.getAttribLocation(draw_program, "index");
  gl.vertexAttribIPointer(index, 1, gl.UNSIGNED_INT, false, 0, 0);
  gl.enableVertexAttribArray(index);
  gl.bindVertexArray(null);

  // creates a buffer to store the border info
  vaoScreen = gl.createVertexArray();
  gl.bindVertexArray(vaoScreen);
  const screenBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, screenBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Uint32Array([0, 1, 2, 3]), gl.STATIC_DRAW);
  const screenIndex = gl.getAttribLocation(screen_program, "index");
  gl.vertexAttribIPointer(screenIndex, 1, gl.UNSIGNED_INT, false, 0, 0);
  gl.enableVertexAttribArray(screenIndex);
  gl.bindVertexArray(null);

  gl.clearColor(0.0, 0.0, 0.0, alpha);

  // Enable Alpha blending
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

  window.requestAnimationFrame(animate);
}

function updateScreenLimits() {
  screenLimits = [
    vec2(leftLimit, upperLimit),
    vec2(leftLimit, lowerLimit),
    vec2(rightLimit, lowerLimit),
    vec2(rightLimit, upperLimit),
  ];
}

function defaultScreenLimits() {
  upperLimit = 1.0;
  lowerLimit = -1.0;
  rightLimit = 1.0;
  leftLimit = -1.0;
  updateScreenLimits();
}

// saves the current curve to the list of drawn curves
// and resets all variables to start a new curve
function saveCurve() {
  if (controlPoints.length >= 4) {
    finishCurveMusic.play();
    drawnLines.push(controlPoints);
    drawnSizes.push(size);
    drawnSpeeds.push(currentSpeeds);
    drawnColors.push(randColor);
    drawnEquations.push(currentEquation);
    drawnFade.push(fadeVar);
    controlPoints = [];
    currentSpeeds = [];
    speed = vec2(Math.random() * 0.1 - 0.05, Math.random() * 0.1 - 0.05);
    speedOffset = vec2(Math.random() * 0.1 - 0.05, Math.random() * 0.1 - 0.05);
    size = Math.random() * 20 + 20;
    randColor = vec4(Math.random(), Math.random(), Math.random(), 1.0);
    fadeVar = Math.random() * 15 + 5;
    defaultScreenLimits();
  }
}

let last_time;

function animate(timestamp) {
  window.requestAnimationFrame(animate);

  if (last_time === undefined) {
    last_time = timestamp;
  }
  // Elapsed time (in miliseconds) since last time here
  const elapsed = timestamp - last_time;

  // Prints all the command infos in the html list
  document.getElementById("command1").innerHTML = command1;
  document.getElementById("command2").innerHTML = command2;
  document.getElementById("command3").innerHTML = command3;
  document.getElementById("command4").innerHTML = command4;
  document.getElementById("command5").innerHTML = command5;
  document.getElementById("command6").innerHTML = command6;
  document.getElementById("command7").innerHTML = command7;
  document.getElementById("command8").innerHTML = command8;
  document.getElementById("command9").innerHTML = command9;
  document.getElementById("command10").innerHTML = command10;
  document.getElementById("command11").innerHTML = command11;
  document.getElementById("command12").innerHTML = command12;
  document.getElementById("command13").innerHTML = command13;
  document.getElementById("command14").innerHTML = command14;

  // Prints all the data infos in the html list
  document.getElementById("data1").innerHTML = "Segments: " + numSegs;
  document.getElementById("data2").innerHTML =
    "Number of control points: " + controlPoints.length;
  document.getElementById("data3").innerHTML =
    "Speed: " + animationSpeed.toFixed(3);
  document.getElementById("data4").innerHTML = "Equation: " + equation;

  document.getElementById("minusSpeed").innerHTML = "<";
  document.getElementById("plusSpeed").innerHTML = ">";

  gl.clear(gl.COLOR_BUFFER_BIT);

  // desenhar os limites do ecrã onde as curvas podem andar
  gl.useProgram(screen_program);
  gl.bindVertexArray(vaoScreen);

  let u_screenVertices = gl.getUniformLocation(
    screen_program,
    "u_screenVertices"
  );
  gl.uniform2fv(u_screenVertices, flatten(screenLimits));

  gl.drawArrays(gl.LINE_LOOP, 0, screenLimits.length);

  gl.bindVertexArray(null);
  gl.useProgram(null);

  // desenhar as curvas
  gl.useProgram(draw_program);
  gl.bindVertexArray(vao);

  // Gets all the uniform locations and passes some of the constant ones
  let u_segs = gl.getUniformLocation(draw_program, "u_segs");
  gl.uniform1ui(u_segs, numSegs);

  let u_size = gl.getUniformLocation(draw_program, "u_size");
  let u_vecColor = gl.getUniformLocation(draw_program, "u_vecColor");
  let u_controlPoints = gl.getUniformLocation(draw_program, "u_controlPoints");
  let u_currentEquation = gl.getUniformLocation(
    draw_program,
    "u_currentEquation"
  );
  let u_fadeVar = gl.getUniformLocation(draw_program, "u_fadeVar");
  let u_pointForm = gl.getUniformLocation(draw_program, "u_pointForm");
  gl.uniform1i(u_pointForm, pointForm);

  let u_isCreeper = gl.getUniformLocation(draw_program, "u_isCreeper");
  gl.uniform1i(u_isCreeper, isCreeper);

  let u_isPacMan = gl.getUniformLocation(draw_program, "u_isPacMan");
  gl.uniform1i(u_isPacMan, isPacMan);

  // processes all the drawn lines and their movement
  if (drawnLines.length > 0) {
    if (moves) {
      let velX;
      let velY;
      for (let i = 0; i < drawnLines.length; i++) {
        let current = drawnLines[i];
        let currentSpeed = drawnSpeeds[i];
        for (let j = 0; j < current.length; j++) {
          velX = currentSpeed[j][0];
          velY = currentSpeed[j][1];
          if (
            current[j][0] + velX > rightLimit ||
            current[j][0] + velX < leftLimit
          ) {
            velX *= -1;
          }
          if (
            current[j][1] + velY > upperLimit ||
            current[j][1] + velY < lowerLimit
          ) {
            velY *= -1;
          }
          drawnSpeeds[i][j][0] = velX;
          drawnSpeeds[i][j][1] = velY;
          current[j][0] += animationSpeed * velX * elapsed;
          current[j][1] += animationSpeed * velY * elapsed;
        }
      }
    }

    for (let i = 0; i < drawnLines.length; i++) {
      gl.uniform2fv(u_controlPoints, flatten(drawnLines[i]));
      gl.uniform1f(u_size, drawnSizes[i]);
      gl.uniform4fv(u_vecColor, drawnColors[i]);
      gl.uniform1ui(u_currentEquation, drawnEquations[i]);
      gl.uniform1f(u_fadeVar, drawnFade[i]);
      let vertexCount;
      if (drawnEquations[i] == 2) {
        vertexCount = numSegs * Math.floor((drawnLines[i].length - 1) / 3);
      } else {
        vertexCount = numSegs * (drawnLines[i].length - 3) + 1;
      }
      if (showLines) {
        gl.drawArrays(gl.LINE_STRIP, 0, vertexCount);
      }
      if (showPoints) {
        gl.drawArrays(gl.POINTS, 0, vertexCount);
      }
    }
  }

  // processes the current line being drawn
  if (controlPoints.length >= 4) {
    gl.uniform2fv(u_controlPoints, flatten(controlPoints));
    gl.uniform1f(u_size, size);
    gl.uniform4fv(u_vecColor, randColor);
    gl.uniform1ui(u_currentEquation, currentEquation);
    gl.uniform1f(u_fadeVar, fadeVar);
    let vertexCount;
    if (isBezier) {
      vertexCount = numSegs * Math.floor((controlPoints.length - 1) / 3);
    } else {
      vertexCount = numSegs * (controlPoints.length - 3) + 1;
    }
    if (showLines) {
      gl.drawArrays(gl.LINE_STRIP, 0, vertexCount);
    }
    if (showPoints) {
      gl.drawArrays(gl.POINTS, 0, vertexCount);
    }
  }

  gl.bindVertexArray(null);
  gl.useProgram(null);

  last_time = timestamp;
}

loadShadersFromURLS([
  "shader.vert",
  "shader.frag",
  "shaderScreen.vert",
  "shaderScreen.frag",
]).then((shaders) => setup(shaders));
