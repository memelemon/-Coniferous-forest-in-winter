const canvas = document.getElementById("scene");
const ctx = canvas.getContext("2d");

const SNOW = "#E8E0E0";
const FOREST = "#44583D";

let width = 0;
let height = 0;
let flakes = [];
let forestGrain = [];
let surfaceGrain = [];

function random(min, max) {
  return Math.random() * (max - min) + min;
}

function forestLine(x) {
  return height * (0.70 + 0.27 * (x / width));
}

function makeFlakes() {
  const amount = Math.max(70, Math.round((width * height) / 11000));

  flakes = Array.from({ length: amount }, () => ({
    x: random(0, width),
    y: random(0, height),
    radius: random(0.35, 1.65),
    speed: random(0.25, 1.15),
    drift: random(-0.22, 0.22),
    opacity: random(0.25, 0.8)
  }));
}

function makeGrain() {
  forestGrain = [];
  surfaceGrain = [];

  // Green grains rise above the forest edge and become denser below it.
  const amount = Math.round(width * 95);

  for (let i = 0; i < amount; i++) {
    const x = random(0, width);
    const y = forestLine(x) + random(-48, 48);
    const distance = y - forestLine(x);

    const density = Math.max(0.035, Math.min(1, (distance + 48) / 96));
    if (Math.random() > density) continue;

    const shade = Math.max(0, Math.min(1, (distance + 48) / 145));

    forestGrain.push({
      x,
      y,
      radius: random(0.25, 1.15),
      shade,
      opacity: random(0.12, 0.72)
    });
  }

  // Very fine, pale grains remain visible inside the forest surface.
  const textureAmount = Math.round((width * height) / 95);

  for (let i = 0; i < textureAmount; i++) {
    const x = random(0, width);
    const y = random(forestLine(x) + 22, height);

    surfaceGrain.push({
      x,
      y,
      radius: random(0.2, 0.85),
      opacity: random(0.025, 0.13)
    });
  }
}

function resize() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);

  width = window.innerWidth;
  height = window.innerHeight;

  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

  makeFlakes();
  makeGrain();
  drawBase();
}

function drawBase() {
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = SNOW;
  ctx.fillRect(0, 0, width, height);

  // The solid forest begins below the grain transition.
  ctx.beginPath();
  ctx.moveTo(0, forestLine(0) + 38);
  ctx.lineTo(width, forestLine(width) + 38);
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fillStyle = FOREST;
  ctx.fill();

  // The edge is made only from grains, never from blur or a gradient.
  for (const dot of forestGrain) {
    const red = Math.round(105 + (68 - 105) * dot.shade);
    const green = Math.round(115 + (88 - 115) * dot.shade);
    const blue = Math.round(101 + (61 - 101) * dot.shade);

    ctx.beginPath();
    ctx.arc(dot.x, dot.y, dot.radius, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${green}, ${red}, ${blue}, ${dot.opacity})`;
    ctx.fill();
  }

  // Subtle surface grain.
  for (const dot of surfaceGrain) {
    ctx.beginPath();
    ctx.arc(dot.x, dot.y, dot.radius, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(232, 224, 224, ${dot.opacity})`;
    ctx.fill();
  }
}

function drawSnow() {
  for (const flake of flakes) {
    flake.x += flake.drift;
    flake.y += flake.speed;

    if (flake.y > height + 3) {
      flake.y = -3;
      flake.x = random(0, width);
    }

    if (flake.x < -3) flake.x = width + 3;
    if (flake.x > width + 3) flake.x = -3;

    ctx.beginPath();
    ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 250, 250, ${flake.opacity})`;
    ctx.fill();
  }
}

function animate() {
  drawBase();
  drawSnow();
  requestAnimationFrame(animate);
}

window.addEventListener("resize", resize);
resize();
animate();
