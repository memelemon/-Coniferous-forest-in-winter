const artwork = document.getElementById("artwork");
const art = artwork.getContext("2d");
const snow = document.getElementById("snow");
const snowCtx = snow.getContext("2d");

const SNOW = "#E8E0E0";
const FOREST = "#44583D";

let width = 0;
let height = 0;
let flakes = [];
let grain = [];

function random(min, max) {
  return Math.random() * (max - min) + min;
}

function forestLine(x) {
  return height * (0.70 + 0.27 * (x / width));
}

function resizeCanvas(canvas, context, ratio) {
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
}

function makeFlakes() {
  const amount = Math.max(55, Math.round((width * height) / 18000));

  flakes = Array.from({ length: amount }, () => ({
    x: random(0, width),
    y: random(0, height),
    radius: random(0.35, 1.4),
    speed: random(0.25, 0.9),
    drift: random(-0.18, 0.18),
    opacity: random(0.25, 0.75)
  }));
}

function makeGrain() {
  grain = [];

  // A single field of small grains. Their density, not a blur,
  // makes the forest edge gradually appear.
  const amount = Math.min(28000, Math.round(width * height * 0.018));

  for (let i = 0; i < amount; i++) {
    const x = random(0, width);
    const line = forestLine(x);
    const y = line + random(-105, 105);
    const distance = y - line;

    // Smooth change in density, with no separate translucent strip.
    const density = 1 / (1 + Math.exp(-distance / 24));
    if (Math.random() > density) continue;

    const pale = Math.max(0, Math.min(1, (distance + 105) / 210));
    const variation = random(-5, 5);

    grain.push({
      x,
      y,
      radius: random(0.35, 1.05),
      r: Math.round(68 + pale * 17 + variation),
      g: Math.round(88 + pale * 16 + variation),
      b: Math.round(61 + pale * 16 + variation),
      alpha: random(0.22, 0.62)
    });
  }
}

function drawArtwork() {
  art.clearRect(0, 0, width, height);
  art.fillStyle = SNOW;
  art.fillRect(0, 0, width, height);

  // The solid colour starts well inside the dense part of the grain field.
  art.beginPath();
  art.moveTo(0, forestLine(0) + 108);
  art.lineTo(width, forestLine(width) + 108);
  art.lineTo(width, height);
  art.lineTo(0, height);
  art.closePath();
  art.fillStyle = FOREST;
  art.fill();

  for (const dot of grain) {
    art.beginPath();
    art.arc(dot.x, dot.y, dot.radius, 0, Math.PI * 2);
    art.fillStyle = `rgba(${dot.r}, ${dot.g}, ${dot.b}, ${dot.alpha})`;
    art.fill();
  }
}

function drawSnow() {
  snowCtx.clearRect(0, 0, width, height);

  for (const flake of flakes) {
    flake.x += flake.drift;
    flake.y += flake.speed;

    if (flake.y > height + 3) {
      flake.y = -3;
      flake.x = random(0, width);
    }
    if (flake.x < -3) flake.x = width + 3;
    if (flake.x > width + 3) flake.x = -3;

    snowCtx.beginPath();
    snowCtx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
    snowCtx.fillStyle = `rgba(255, 250, 250, ${flake.opacity})`;
    snowCtx.fill();
  }

  requestAnimationFrame(drawSnow);
}

function resize() {
  width = window.innerWidth;
  height = window.innerHeight;
  const ratio = Math.min(window.devicePixelRatio || 1, 1.5);

  resizeCanvas(artwork, art, ratio);
  resizeCanvas(snow, snowCtx, ratio);

  makeGrain();
  makeFlakes();
  drawArtwork();
}

window.addEventListener("resize", resize);
resize();
requestAnimationFrame(drawSnow);
