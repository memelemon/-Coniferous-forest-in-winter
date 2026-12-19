const artwork = document.getElementById("artwork");
const art = artwork.getContext("2d", { alpha: false });
const snow = document.getElementById("snow");
const snowCtx = snow.getContext("2d");

const SKY = [232, 226, 224];          // #e8e2e0
const FOREST_DARK = [74, 88, 62];     // #4a583e
const FOREST_LIGHT = [107, 119, 96];  // #6b7760

let width = 0;
let height = 0;
let dpr = 1;
let flakes = [];
let lastFrame = 0;

let wind = 0;
let targetWind = 0;
let fallSpeed = 1;
let targetFallSpeed = 1;
let pointerActive = false;

const random = (min, max) => Math.random() * (max - min) + min;
const clamp = (v, min = 0, max = 1) => Math.max(min, Math.min(max, v));
const mix = (a, b, t) => a + (b - a) * t;
const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

function forestLine(x) {
  return height * (0.70 + 0.30 * (x / width));
}

function resizeCanvas(canvas, context) {
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  canvas.style.width = width + "px";
  canvas.style.height = height + "px";
  context.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function clampByte(value) {
  return Math.max(0, Math.min(255, Math.round(value)));
}

function renderGrain() {
  const pixelWidth = artwork.width;
  const pixelHeight = artwork.height;
  const image = art.createImageData(pixelWidth, pixelHeight);
  const data = image.data;

  // Restore the original fine pixel grain and soft stippled forest edge.
  const fade = height * 0.18;

  for (let py = 0; py < pixelHeight; py++) {
    const y = (py + 0.5) / dpr;

    for (let px = 0; px < pixelWidth; px++) {
      const x = (px + 0.5) / dpr;
      const edge = forestLine(x);
      const belowEdge = y - edge;
      const normalized = clamp((belowEdge + fade) / fade);
      const pForest = Math.pow(normalized, 3);

      const i = (py * pixelWidth + px) * 4;
      let r, g, b;

      if (Math.random() < pForest) {
        const depth = clamp(belowEdge / (height * 0.58));
        const edgeLight = 1 - smoothstep(0, height * 0.34, Math.max(0, belowEdge));
        const horizontalShade = 1 - 0.16 * (x / width);
        const light = clamp(0.18 + edgeLight * 0.72 + (1 - depth) * 0.10);
        const shade = clamp((0.72 + 0.28 * horizontalShade) * (0.72 + 0.28 * depth));

        // Keep the tonal structure, but use one continuous green tone:
        // grain comes from fine brightness variation, not dark speckles.
        const blend = light * 0.72;
        const grain = random(-3.2, 3.2);
        r = clampByte(mix(FOREST_DARK[0], FOREST_LIGHT[0], blend) * shade + grain);
        g = clampByte(mix(FOREST_DARK[1], FOREST_LIGHT[1], blend) * shade + grain);
        b = clampByte(mix(FOREST_DARK[2], FOREST_LIGHT[2], blend) * shade + grain);
      } else {
        const skyNoise = random(-1.5, 1.5);
        r = clampByte(SKY[0] + skyNoise);
        g = clampByte(SKY[1] + skyNoise);
        b = clampByte(SKY[2] + skyNoise);
      }

      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
      data[i + 3] = 255;
    }
  }

  art.putImageData(image, 0, 0);
}

function makeFlakes() {
  const amount = Math.min(1900, Math.max(520, Math.round((width * height) / 2350)));

  flakes = Array.from({ length: amount }, () => {
    const depth = Math.random();
    const layer = depth < 0.68 ? 0 : depth < 0.92 ? 1 : 2;

    return {
      x: random(0, width),
      y: random(0, height),
      layer,
      radius: layer === 0 ? random(0.35, 0.85) : layer === 1 ? random(0.8, 1.55) : random(1.5, 2.8),
      fall: layer === 0 ? random(0.45, 0.95) : layer === 1 ? random(0.8, 1.45) : random(1.15, 1.9),
      drift: random(-0.18, 0.18),
      phase: random(0, Math.PI * 2),
      sway: random(0.15, 0.75),
      opacity: layer === 0 ? random(0.22, 0.48) : layer === 1 ? random(0.38, 0.68) : random(0.55, 0.88),
      rotation: random(0, Math.PI * 2),
      spin: random(-0.012, 0.012),
      crystal: layer === 2 && Math.random() > 0.45
    };
  });
}

function drawFlake(flake, time) {
  const { x, y, radius, opacity, layer } = flake;
  snowCtx.fillStyle = `rgba(255, 252, 251, ${opacity})`;

  if (layer === 0) {
    snowCtx.beginPath();
    snowCtx.arc(x, y, radius, 0, Math.PI * 2);
    snowCtx.fill();
    return;
  }

  if (layer === 1 || !flake.crystal) {
    // Slightly elongated flakes catch the light as they drift.
    snowCtx.save();
    snowCtx.translate(x, y);
    snowCtx.rotate(flake.rotation);
    snowCtx.globalAlpha = opacity;
    snowCtx.beginPath();
    snowCtx.ellipse(0, 0, radius * 0.72, radius * 1.35, 0, 0, Math.PI * 2);
    snowCtx.fill();
    snowCtx.restore();
    return;
  }

  // Sparse foreground crystals: six delicate arms, not graphic snowflakes everywhere.
  snowCtx.save();
  snowCtx.translate(x, y);
  snowCtx.rotate(flake.rotation + time * flake.spin);
  snowCtx.strokeStyle = `rgba(255, 253, 252, ${opacity * 0.8})`;
  snowCtx.lineWidth = Math.max(0.45, radius * 0.28);
  snowCtx.lineCap = "round";

  for (let arm = 0; arm < 6; arm++) {
    const angle = arm * Math.PI / 3;
    const length = radius * 1.65;
    snowCtx.beginPath();
    snowCtx.moveTo(0, 0);
    snowCtx.lineTo(Math.cos(angle) * length, Math.sin(angle) * length);
    snowCtx.stroke();

    const branch = radius * 0.55;
    const bx = Math.cos(angle) * length * 0.62;
    const by = Math.sin(angle) * length * 0.62;
    for (const side of [-1, 1]) {
      snowCtx.beginPath();
      snowCtx.moveTo(bx, by);
      snowCtx.lineTo(
        bx + Math.cos(angle + side * 0.78) * branch,
        by + Math.sin(angle + side * 0.78) * branch
      );
      snowCtx.stroke();
    }
  }

  snowCtx.restore();
}

function drawSnow(timestamp) {
  const elapsed = lastFrame ? Math.min((timestamp - lastFrame) / 16.667, 2.5) : 1;
  lastFrame = timestamp;

  wind = mix(wind, targetWind, 0.045);
  fallSpeed = mix(fallSpeed, targetFallSpeed, 0.045);

  snowCtx.clearRect(0, 0, width, height);

  for (const flake of flakes) {
    const wave = Math.sin(flake.y * 0.008 + flake.phase + timestamp * 0.00035) * flake.sway;
    const layerWind = wind * (0.38 + flake.layer * 0.42);

    flake.x += (flake.drift + wave + layerWind) * elapsed;
    flake.y += flake.fall * fallSpeed * (0.72 + flake.layer * 0.28) * elapsed;
    flake.rotation += flake.spin * elapsed;

    if (flake.y > height + 12) {
      flake.y = random(-24, -4);
      flake.x = random(0, width);
    }
    if (flake.x < -18) flake.x = width + 18;
    if (flake.x > width + 18) flake.x = -18;

    // Fast snowfall gains a faint directional trail.
    if (fallSpeed > 1.55 && flake.layer > 0 && flake.radius > 1.1) {
      snowCtx.strokeStyle = `rgba(255, 252, 251, ${flake.opacity * 0.22})`;
      snowCtx.lineWidth = Math.max(0.45, flake.radius * 0.35);
      snowCtx.beginPath();
      snowCtx.moveTo(flake.x - wind * 1.8, flake.y - flake.radius * 2.8);
      snowCtx.lineTo(flake.x, flake.y + flake.radius * 1.8);
      snowCtx.stroke();
    }

    drawFlake(flake, timestamp);
  }

  requestAnimationFrame(drawSnow);
}

function updateFromPointer(event) {
  pointerActive = true;
  const x = clamp(event.clientX / width, 0, 1);
  const y = clamp(event.clientY / height, 0, 1);

  // Left/right position steers the wind; top/bottom controls fall speed.
  targetWind = (x - 0.5) * 5.2;
  targetFallSpeed = mix(0.42, 2.8, y);
}

function resetPointerControl() {
  pointerActive = false;
  targetWind = 0;
  targetFallSpeed = 1;
}

function resize() {
  width = window.innerWidth;
  height = window.innerHeight;
  dpr = Math.min(window.devicePixelRatio || 1, 2);

  resizeCanvas(artwork, art);
  resizeCanvas(snow, snowCtx);
  renderGrain();
  makeFlakes();
}

window.addEventListener("pointermove", updateFromPointer, { passive: true });
window.addEventListener("pointerleave", resetPointerControl, { passive: true });
window.addEventListener("blur", resetPointerControl);
window.addEventListener("resize", resize, { passive: true });

resize();
requestAnimationFrame(drawSnow);
