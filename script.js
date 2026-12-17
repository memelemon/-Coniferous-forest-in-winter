const artwork = document.getElementById("artwork");
const art = artwork.getContext("2d", { alpha: false });
const snow = document.getElementById("snow");
const snowCtx = snow.getContext("2d");

const SKY = [232, 226, 224];       // #e8e2e0
const FOREST_DARK = [74, 88, 62];  // #4a583e
const FOREST_LIGHT = [107, 119, 96]; // #6b7760

let width = 0;
let height = 0;
let dpr = 1;
let flakes = [];
let lastFrame = 0;

const random = (min, max) => Math.random() * (max - min) + min;
const clamp = (v, min = 0, max = 1) => Math.max(min, Math.min(max, v));
const mix = (a, b, t) => a + (b - a) * t;
const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

// The forest occupies the lower part of the frame: its edge descends
// from 70% of the height on the left to the bottom-right corner.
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

function renderGrain() {
  const pixelWidth = artwork.width;
  const pixelHeight = artwork.height;
  const image = art.createImageData(pixelWidth, pixelHeight);
  const data = image.data;

  // One sample per physical canvas pixel. The edge fades upward over
  // 18% of the viewport, with a steep but continuous density curve.
  const fade = height * 0.18;

  for (let py = 0; py < pixelHeight; py++) {
    const y = (py + 0.5) / dpr;

    for (let px = 0; px < pixelWidth; px++) {
      const x = (px + 0.5) / dpr;
      const edge = forestLine(x);
      const belowEdge = y - edge;

      // pForest is near 1 at the edge and below it, then decays
      // exponentially into the sky. The random comparison creates
      // dense 1-device-pixel stippling instead of a polygon or blur.
      const normalized = clamp((belowEdge + fade) / fade);
      const pForest = Math.pow(normalized, 3);

      const i = (py * pixelWidth + px) * 4;
      let r, g, b;

      if (Math.random() < pForest) {
        // Darker, richer lower-left; lighter and hazier near the edge.
        const depth = clamp(belowEdge / (height * 0.58));
        const edgeLight = 1 - smoothstep(0, height * 0.34, Math.max(0, belowEdge));
        const horizontalShade = 1 - 0.16 * (x / width);
        const light = clamp(0.18 + edgeLight * 0.72 + (1 - depth) * 0.10);
        const shade = clamp((0.72 + 0.28 * horizontalShade) * (0.72 + 0.28 * depth));

        // Mix the two forest tones with restrained pixel-level variation.
        const tone = Math.random() < light * 0.72
          ? FOREST_LIGHT
          : FOREST_DARK;
        const grain = random(-5, 5);
        r = clampByte(tone[0] * shade + grain);
        g = clampByte(tone[1] * shade + grain);
        b = clampByte(tone[2] * shade + grain);
      } else {
        // Sky pixels dominate above the fade zone; tiny variation
        // prevents a perfectly flat digital fill.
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

function clampByte(value) {
  return Math.max(0, Math.min(255, Math.round(value)));
}

function makeFlakes() {
  // Dense snowfall: many fine flakes, with a smaller number of
  // larger foreground flakes to give the snowfall depth.
  const amount = Math.min(1800, Math.max(420, Math.round((width * height) / 2600)));

  flakes = Array.from({ length: amount }, () => {
    const depth = Math.random();

    return {
      x: random(0, width),
      y: random(0, height),
      radius: depth < 0.72 ? random(0.35, 1.05) : random(1.05, 2.0),
      speed: depth < 0.72 ? random(0.35, 0.9) : random(0.8, 1.65),
      drift: random(-0.28, 0.28),
      opacity: depth < 0.72 ? random(0.28, 0.58) : random(0.48, 0.82)
    };
  });
}

function drawSnow(timestamp) {
  // Cap the animation workload on high-refresh displays.
  if (!lastFrame || timestamp - lastFrame >= 1000 / 40) {
    lastFrame = timestamp;
    snowCtx.clearRect(0, 0, width, height);

    for (const flake of flakes) {
      flake.x += flake.drift + Math.sin(flake.y * 0.008 + flake.x * 0.01) * 0.12;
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
  }

  requestAnimationFrame(drawSnow);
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

window.addEventListener("resize", resize, { passive: true });
resize();
requestAnimationFrame(drawSnow);
