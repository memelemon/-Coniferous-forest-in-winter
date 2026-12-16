const canvas = document.getElementById("scene");
const ctx = canvas.getContext("2d");

const SNOW = "#E8E0E0";
const FOREST = "#44583D";

let width = 0;
let height = 0;
let flakes = [];
let grain = [];
let edgeGrain = [];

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
  grain = [];
  edgeGrain = [];
  const amount = Math.round((width * height) / 900);

  for (let i = 0; i < amount; i++) {
    const x = random(0, width);
    const y = random(forestLine(x) - 35, height);

    grain.push({
      x,
      y,
      radius: random(0.25, 1.1),
      opacity: random(0.025, 0.17)
    });
  }

  for (let i = 0; i < width * 0.42; i++) {
    const x = random(0, width);
    edgeGrain.push({
      x,
      y: forestLine(x) + random(-13, 17),
      radius: random(0.3, 1.1),
      opacity: random(0.08, 0.42)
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

  // The forest is one simple diagonal shape.
  ctx.beginPath();
  ctx.moveTo(0, forestLine(0));
  ctx.lineTo(width, forestLine(width));
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fillStyle = FOREST;
  ctx.fill();

  // Soft airbrushed snow along the edge.
  const steps = 80;
  for (let i = 0; i < steps; i++) {
    const x = (i / (steps - 1)) * width;
    const y = forestLine(x);
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, 34);
    gradient.addColorStop(0, "rgba(232, 224, 224, 0.42)");
    gradient.addColorStop(0.38, "rgba(232, 224, 224, 0.18)");
    gradient.addColorStop(1, "rgba(232, 224, 224, 0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(x - 35, y - 35, 70, 70);
  }

  // Fine grain keeps the surface close to the original image.
  for (const dot of grain) {
    ctx.beginPath();
    ctx.arc(dot.x, dot.y, dot.radius, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(232, 224, 224, ${dot.opacity})`;
    ctx.fill();
  }

  // Fixed snow grains soften the diagonal boundary without flickering.
  for (const dot of edgeGrain) {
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
