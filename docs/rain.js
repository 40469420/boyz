(() => {
  const canvas = document.querySelector(".sky canvas"),
    ctx = canvas.getContext("2d");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const photo = new Image(),
    sky = document.querySelector(".sky");
  photo.src = getComputedStyle(sky).backgroundImage.match(/url\(["']?([^"')]+)/)[1];
  let on = !reduced.matches,
    frame,
    last = 0,
    w,
    h,
    scale,
    beads,
    runs,
    traces,
    box;

  const rand = (a, b) => a + (b - a) * Math.random(),
    clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  // Sample the background to match the light behind each drop.
  const glass = new Image();
  glass.src = "window.png";
  const cool = [
    [24, 26, 16, 24],
    [50, 47, 14, 27],
    [17, 233, 14, 26],
    [46, 724, 17, 28],
    [63, 797, 13, 27],
    [21, 702, 12, 20],
  ];
  const warm = [
    [1428, 45, 32, 34],
    [1416, 73, 24, 27],
    [1478, 96, 31, 37],
    [1537, 132, 37, 44],
    [1568, 425, 32, 43],
    [1530, 590, 33, 45],
  ];
  const masks = [];
  function makeMasks() {
    // Each swatch has a feathered boundary. Screen blending preserves deep shadows.
    for (const [x, y, sw, sh] of cool.concat(warm)) {
      const c = document.createElement("canvas");
      c.width = 48;
      c.height = 64;
      const g = c.getContext("2d");
      g.drawImage(glass, x - sw / 2, y - sh / 2, sw, sh, 0, 0, 48, 64);
      g.globalCompositeOperation = "destination-in";
      g.scale(24, 32);
      const grad = g.createRadialGradient(1, 1, 0.26, 1, 1, 1);
      grad.addColorStop(0, "#fff");
      grad.addColorStop(0.72, "#ffffffac");
      grad.addColorStop(1, "#ffffff00");
      g.fillStyle = grad;
      g.fillRect(0, 0, 2, 2);
      masks.push(c);
    }
  }
  glass.onload = makeMasks;
  function bead(x = rand(0, w), y = rand(0, h), r = 0.45 + Math.random() ** 3 * 2.35) {
    return {
      x,
      y,
      r,
      k: Math.floor(rand(0, 6)),
      tilt: rand(-0.33, 0.33),
      a: rand(0.18, 0.65),
      age: 1,
    };
  }
  function run(x, y) {
    return {
      ...bead(x, y, rand(3.1, 5.1)),
      v: 0,
      hold: rand(0.3, 5),
      distance: rand(18, 115),
      phase: rand(0, 100),
      next: 0,
      trail: [],
    };
  }
  function fit() {
    w = innerWidth;
    h = innerHeight;
    scale = Math.min(2, devicePixelRatio || 1);
    canvas.width = w * scale;
    canvas.height = h * scale;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    const ratio = photo.naturalWidth / photo.naturalHeight || 1.6;
    const bw = w > 970 ? w : Math.max(w, h * ratio),
      bh = w > 970 ? h : bw / ratio;
    box = {
      w: bw,
      h: bh,
      x: ((w - bw) * parseFloat(getComputedStyle(sky).backgroundPositionX)) / 100,
      y: (h - bh) / 2,
    };
    if (!Number.isFinite(box.x)) box.x = 0;
    beads = Array.from({ length: clamp((w * h) / 3000, 110, 800) }, () => bead());
    runs = Array.from({ length: clamp(Math.round(w / 185), 5, 18) }, (_, i) =>
      run(((i + rand(0.22, 0.78)) * w) / clamp(Math.round(w / 185), 5, 18), rand(0, h * 0.84)),
    );
    runs[0] = run(w * 0.075, h * 0.65);
    runs[0].hold = 0;
    runs[runs.length - 1] = run(w * 0.95, h * 0.31);
    runs.at(-1).hold = 0.75;
    traces = [];
  }
  function paint(d, stretch = 1) {
    if (!masks.length || !photo.naturalWidth) return;
    const { x, y, r } = d,
      u = (x - box.x) / box.w,
      v = (y - box.y) / box.h;
    const blue = Math.exp(-((u - 0.105) ** 2 / 0.038 + (v - 0.74) ** 2 / 0.16));
    const amber =
      Math.exp(-((u - 0.917) ** 2 / 0.029 + (v - 0.39) ** 2 / 0.18)) +
      0.55 * Math.exp(-((u - 0.9) ** 2 / 0.023 + (v - 0.96) ** 2 / 0.035));
    const power = Math.max(blue, amber);
    const opacity = d.a * Math.min(1, d.age) * (0.17 + 0.82 * power);
    if (opacity < 0.045) return;
    const lens = masks[d.k + (amber > blue ? 6 : 0)];
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(d.tilt * 0.55);
    ctx.scale(r, r * stretch);
    if (r > 2.9) {
      // A rounded leading edge and a thinner pinned neck as the drop starts to slip.
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-0.8, 0.15);
      ctx.bezierCurveTo(-0.72, -0.5, -0.32, -0.79, d.tilt, -1.03);
      ctx.bezierCurveTo(0.57, -0.83, 0.92, 0.06, 0.66, 0.64);
      ctx.bezierCurveTo(0.41, 1.25, -0.99, 1.05, -0.8, 0.15);
      ctx.clip();
      ctx.scale(-1, -1);
      ctx.globalAlpha = 0.52 * d.a;
      ctx.drawImage(
        photo,
        clamp(u - 0.16, 0, 0.68) * photo.naturalWidth,
        clamp(v - 0.24, 0, 0.52) * photo.naturalHeight,
        0.32 * photo.naturalWidth,
        0.48 * photo.naturalHeight,
        -1,
        -1.05,
        2,
        2.1,
      );
      ctx.restore();
    }
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = Math.min(0.95, opacity * 1.18);
    ctx.drawImage(lens, -1.1, -1.04, 2.2, 2.6);
    ctx.restore();
  }
  function move(d, dt) {
    d.hold -= dt;
    const target = d.hold > 0 ? 0 : Math.min(182, 5 + d.r * d.r * 3.6);
    d.v += (target - d.v) * (1 - Math.exp(-dt * (target ? 5 : 13)));
    const dy = d.v * dt;
    d.distance -= dy;
    if (d.distance <= 0) {
      d.hold = rand(0.6, 4.6);
      d.distance = rand(12, 94);
    }
    if (dy < 0.02) return;
    d.y += dy;
    d.x +=
      dy *
      (0.14 * Math.sin(d.phase + d.y * 0.094) + 0.085 * Math.cos(d.phase + d.y * 0.033) - 0.014);
    d.r = Math.max(2.2, d.r - dy * 0.005);
    d.next -= dy;
    if (d.next <= 0) {
      traces.push({ ...bead(d.x + rand(-0.6, 0.6), d.y, rand(0.65, 1.65)), a: rand(0.24, 0.59) });
      d.next = rand(2, 14);
    }
    for (const b of beads) {
      if (Math.abs(b.y - d.y) > d.r + b.r || Math.abs(b.x - d.x) > d.r + b.r) continue;
      const f = b.r ** 3 / (d.r ** 3 + b.r ** 3);
      d.x += (b.x - d.x) * f;
      d.r = Math.min(5.5, Math.cbrt(d.r ** 3 + b.r ** 3));
      Object.assign(b, bead());
      b.age = -rand(1, 8);
    }
    if (!d.trail.length || d.y - d.trail.at(-1).y > 1.4)
      d.trail.push({ ...d, r: d.r * 0.64, age: 1, trail: null });
  }
  function draw(now) {
    frame = requestAnimationFrame(draw);
    if (now - last < 24) return;
    const dt = Math.min(60, now - last) / 1000;
    last = now;
    ctx.clearRect(0, 0, w, h);
    for (const b of beads) {
      b.age += dt;
      if (b.age < 0) continue;
      paint(b);
    }
    traces = traces.filter((b) => {
      b.a *= Math.exp(-dt * 0.26);
      if (b.a < 0.04) return false;
      paint(b);
      return true;
    });
    for (const d of runs) {
      move(d, dt);
      if (d.y > h + 12) {
        Object.assign(
          d,
          run(
            Math.random() < 0.7
              ? (Math.random() < 0.5 ? rand(0.02, 0.16) : rand(0.91, 0.99)) * w
              : rand(0, w),
            -6,
          ),
        );
        continue;
      }
      // Short, narrowing wakes of refracted light break up into smaller beads.
      d.trail = d.trail.filter((p) => (p.age -= dt * 1.6) > 0);
      for (const p of d.trail) {
        p.a = 0.14 * p.age;
        p.r *= Math.exp(-dt * 2.4);
        paint(p, 1.5);
      }
      d.a = 0.93;
      paint(d, 1 + d.v * 0.005);
    }
    ctx.globalAlpha = 1;
  }
  function update() {
    cancelAnimationFrame(frame);
    ctx.clearRect(0, 0, w, h);

    if (on && !document.hidden) frame = requestAnimationFrame(draw);
  }

  reduced.onchange = () => {
    on = !reduced.matches;
    update();
  };
  document.addEventListener("visibilitychange", update);
  window.addEventListener("resize", fit);
  photo.onload = fit;
  fit();
  update();
})();
