/* Sample a tilted galactic disk onto an upright monospace grid. */
(() => {
  "use strict";
  const scene = document.querySelector(".galaxy-scene");
  if (!scene) return;
  const canvas = scene.querySelector("canvas");
  const context = canvas.getContext("2d");
  if (!context) return;

  const cellWidth = 5, cellHeight = 7;
  const columns = canvas.width / cellWidth, rows = canvas.height / cellHeight;
  const turn = 2 * Math.PI;
  const sectors = 640, shells = 192;
  const disk = new Float32Array(sectors * shells);
  const cells = [];
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = t => t * t * (3 - 2 * t);

  function noise(x, y) {
    let h = Math.imul(x, 1597334677) ^ Math.imul(y, 3812015801);
    h = Math.imul(h ^ (h >>> 16), 2246822519);
    return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
  }

  function clouds(x, y) {
    const i = Math.floor(x), j = Math.floor(y);
    const u = ease(x - i), v = ease(y - j);
    return mix(mix(noise(i, j), noise(i + 1, j), u),
      mix(noise(i, j + 1), noise(i + 1, j + 1), u), v);
  }

  // The spiral ridges wind logarithmically. Offset, narrower ridges absorb
  // light along the inner edges of the arms, breaking them into dust lanes.
  function ridge(angle, width) {
    return Math.exp((Math.cos(angle) - 1) / (width * width));
  }
  for (let row = 0; row < shells; row++) {
    const r = row / (shells - 1);
    const winding = 3.85 * Math.log1p(r / 0.25);
    const taper = 1 - ease(clamp((r - 0.68) / 0.32, 0, 1));
    for (let col = 0; col < sectors; col++) {
      const theta = turn * col / sectors;
      const x = r * Math.cos(theta), y = r * Math.sin(theta);
      const broad = clouds(5 * x + 13, 5 * y - 7);
      const knots = clouds(28 * x, 28 * y);
      const filaments = clouds(70 * x + 3, 70 * y - 8);
      const phase = theta - winding - 0.5 - (broad - 0.5) * 0.72 - 0.14 * Math.sin(theta + 7 * r);
      const other = phase - Math.PI - 0.20 * Math.sin(9 * r);
      const arms = ridge(phase, 0.30) + 0.90 * ridge(other, 0.34);
      const spurs = ridge(phase - 0.69 - 0.36 * Math.sin(6 * r), 0.16) +
        0.75 * ridge(other + 0.76, 0.20);
      const dust = ridge(phase + 0.29, 0.095) + ridge(other + 0.31, 0.12);
      const clusters = Math.max(0, knots + filaments * 0.4 - 0.69);
      const haze = 0.15 + 0.12 * broad;
      const emission = haze + arms * (0.37 + knots * 0.75 + 1.7 * clusters) +
        spurs * (0.16 + 0.52 * knots);
      disk[row * sectors + col] = emission * (1 - 0.72 * dust) *
        Math.exp(-1.22 * r) * taper * (0.71 + filaments * 0.51);
    }
  }

  const inclination = 0.61, tilt = -0.32;
  const scale = canvas.width * 0.51;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      const dx = ((x + 0.5) * cellWidth - canvas.width / 2) / scale;
      const dy = ((y + 0.5) * cellHeight - canvas.height / 2) / scale;
      const u = dx * Math.cos(tilt) + dy * Math.sin(tilt);
      const v = -dx * Math.sin(tilt) + dy * Math.cos(tilt);
      const radius = Math.hypot(u, v / inclination);
      if (radius >= 1) continue;
      const bulgeRadius = Math.hypot(u, v / 0.82);
      const bulge = 0.92 * Math.exp(-bulgeRadius * 13) + 0.34 * Math.exp(-bulgeRadius * 4.8);
      const angle = (Math.atan2(v / inclination, u) / turn + 1) * sectors;
      cells.push({ x, y, row: Math.round(radius * (shells - 1)),
        angle, bulge, grain: noise(x + 157, y - 49) });
    }
  }

  // Cache the blue exposure ramp in a small glyph atlas. Only angular lookups
  // and glyph copies are needed during rotation.
  const glyphs = " .,:~-+=*ioxO0%#@";
  const colors = ["#20334d","#2b4774","#355b9b","#436db7","#5083d1","#639ce4",
    "#79b2f1","#94c9ff","#b4ddff","#cfe8ff","#e4f3ff","#f4faff"];
  const atlas = document.createElement("canvas");
  atlas.width = glyphs.length * cellWidth;
  atlas.height = colors.length * cellHeight;
  const ink = atlas.getContext("2d");
  ink.font = "bold 8px monospace";
  for (let shade = 0; shade < colors.length; shade++) {
    ink.fillStyle = colors[shade];
    for (let k = 1; k < glyphs.length; k++) {
      ink.fillText(glyphs[k], k * cellWidth, shade * cellHeight + 6);
    }
  }

  // A softened rotation curve keeps the nucleus finite and lets the halo drift.
  // Angular speed falls with radius; each star's orbital radius stays constant.
  function angularSpeed(radius) {
    return 0.135 / (Math.hypot(radius, 0.19) * (1 + 0.65 * radius * radius)) *
      Math.exp(-2.4 * Math.max(0, radius - 0.95));
  }

  const stars = [];
  for (let i = 0; i < 1600; i++) {
    const halo = i >= 1300;
    const radius = halo ? 0.83 + 0.69 * noise(i, 41) : 0.035 + 0.91 * noise(i, 41) ** 0.78;
    const angle = turn * noise(i, 17);
    const lum = noise(i, 89);
    stars.push({ radius, angle, speed: angularSpeed(radius),
      symbol: halo ? (lum > 0.96 ? 7 : 1) : (lum > 0.94 ? 8 : lum > 0.62 ? 3 : 1),
      shade: halo ? Math.round(2 + 4 * lum) : Math.round(4 + 7 * lum) });
  }

  const shellSpeeds = Array.from({length: shells}, (_, i) => angularSpeed(i / (shells - 1)));
  const firstPhase = new Float64Array(shells), secondPhase = new Float64Array(shells);
  const cosTilt = Math.cos(tilt), sinTilt = Math.sin(tilt);
  function sampleDisk(row, position) {
    const floor = Math.floor(position);
    const first = (floor + sectors) % sectors;
    return mix(disk[row * sectors + first], disk[row * sectors + (first + 1) % sectors], position - floor);
  }

  function draw(seconds) {
    context.clearRect(0, 0, canvas.width, canvas.height);
    // Overlapping generations of luminous clouds shear at the local orbital
    // rate, then fade. Renewing them preserves open arms over long sessions.
    const lifetime = 14, patternSpeed = 0.085;
    const ageA = seconds % lifetime, ageB = (seconds + lifetime / 2) % lifetime;
    const weight = Math.sin(Math.PI * ageA / lifetime) ** 2;
    for (let row = 0; row < shells; row++) {
      const slip = shellSpeeds[row] - patternSpeed;
      const pattern = seconds * patternSpeed;
      firstPhase[row] = ((pattern + slip * (ageA - lifetime / 2)) % turn) * sectors / turn;
      secondPhase[row] = ((pattern + slip * (ageB - lifetime / 2)) % turn) * sectors / turn;
    }
    for (const p of cells) {
      const a = sampleDisk(p.row, p.angle - firstPhase[p.row]);
      const b = sampleDisk(p.row, p.angle - secondPhase[p.row]);
      const light = mix(b, a, weight);
      const exposure = (light + p.bulge) * (0.62 + 0.71 * p.grain);
      if (exposure < 0.028 + 0.17 * (1 - p.grain) ** 2) continue;
      const tone = Math.min(1, Math.pow(exposure, 0.73));
      const shade = Math.min(colors.length - 1, Math.floor(tone * colors.length));
      const symbol = clamp(Math.floor(tone * 14.2 + 2.2 * p.grain), 1, glyphs.length - 1);
      context.drawImage(atlas, symbol * cellWidth, shade * cellHeight, cellWidth, cellHeight,
        p.x * cellWidth, p.y * cellHeight, cellWidth, cellHeight);
    }
  
    for (const star of stars) {
      const angle = star.angle + seconds * star.speed;
      const u = scale * star.radius * Math.cos(angle);
      const v = scale * star.radius * Math.sin(angle) * inclination;
      const x = canvas.width / 2 + u * cosTilt - v * sinTilt;
      const y = canvas.height / 2 + u * sinTilt + v * cosTilt;
      context.drawImage(atlas, star.symbol * cellWidth, star.shade * cellHeight, cellWidth, cellHeight,
        x, y, cellWidth, cellHeight);
    }
  }
  const button = scene.querySelector("button");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let playing = !motion.matches, visible = true, timer = 0;
  let elapsed = 0, started = 0;

  function update() {
    const now = performance.now();
    if (timer) {
      clearInterval(timer);
      elapsed += (now - started) / 1000;
      timer = 0;
    }
    if (playing && visible && !document.hidden) {
      started = now;
      timer = setInterval(() => draw(elapsed + (performance.now() - started) / 1000), 1000 / 24);
    }
    button.textContent = playing ? "Pause rotation" : "Play rotation";
  }

  draw(0);
  scene.querySelector("img").hidden = true;
  canvas.hidden = false;
  button.hidden = false;
  button.addEventListener("click", () => { playing = !playing; update(); });
  motion.addEventListener("change", () => { playing = !motion.matches; update(); });
  document.addEventListener("visibilitychange", update);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); }).observe(scene);
  update();
})();
