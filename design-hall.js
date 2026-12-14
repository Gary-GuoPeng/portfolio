window.initDesignHall = function initDesignHall(projects) {
  const hall = document.querySelector(".hall-banner");
  const canvas = hall.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  const frames = hall.querySelector(".hall-exhibits");
  const hint = hall.querySelector(".hall-hint");
  const open = hall.querySelector(".hall-open");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const step = Math.PI / 12;
  const ring = [12.2, 18];
  const walk = { angle: .22, radius: 15.2, yaw: -.12 };
  let pose = { ...walk };
  let selected = null;
  let hits = [];
  let drag;
  let frame = 0;
  let lastTime = 0;
  let width = 0;
  let height = 0;
  let inView = false;
  let idleUntil = 0;
  hall.hidden = false;
  if (!ctx) return;

  const textures = projects.map(project => {
    if (!project.cover) return null;
    const image = new Image();
    image.onload = requestDraw;
    image.src = project.cover;
    return image;
  });
  const exhibits = Array.from({ length: 48 }, (_, i) => ({
    angle: (Math.floor(i / 2) + (i % 2 ? .48 : 0)) * step,
    wall: i % 2,
    index: (Math.floor(i / 2) + (i % 2 ? 1 : 2)) % projects.length
  }));
  const frameSize = 512;

  function requestDraw() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function polygon(points) {
    ctx.beginPath();
    points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.closePath();
  }

  function placeExhibit(item, image, rim, corners, half, imageHeight, order) {
    if (!item.frame) {
      const frame = document.createElement("div");
      frame.className = "hall-frame";
      frame.style.width = frame.style.height = `${frameSize}px`;
      const mount = document.createElement("div");
      mount.className = "hall-frame-mount";
      mount.textContent = projects[item.index].title;
      frame.append(mount);
      frames.append(frame);
      item.frame = frame;
      item.mount = mount;
    }
    if (image?.naturalWidth && !item.mount.firstElementChild) {
      const cover = image.cloneNode();
      cover.alt = "";
      item.mount.replaceChildren(cover);
    }
    const [left, right, , bottom] = corners;
    const depthRatio = rim[1][2] / rim[0][2];
    // The homogeneous depth term keeps the whole cover in one perspective transform.
    const matrix = [
      (right[0] * depthRatio - left[0]) / frameSize, (right[1] * depthRatio - left[1]) / frameSize, 0, (depthRatio - 1) / frameSize,
      (bottom[0] - left[0]) / frameSize, (bottom[1] - left[1]) / frameSize, 0, 0,
      0, 0, 1, 0,
      ...left, 0, 1
    ];
    item.frame.style.transform = `matrix3d(${matrix.join(",")})`;
    item.frame.style.zIndex = String(order);
    item.mount.style.inset = `${9 / (imageHeight + .18)}% ${9 / (2 * (half + .09))}%`;
    item.frame.hidden = false;
  }

  function draw(now) {
    frame = 0;
    if (!width || !height) return;
    const t = lastTime ? Math.min((now - lastTime) / 1000, .05) : 1 / 60;
    lastTime = now;
    const autoRunning = inView && !document.hidden && !reduced.matches && !selected && !drag;
    if (autoRunning && now >= idleUntil) walk.angle -= .036 * t;
    let moving = false;
    for (const key of Object.keys(walk)) {
      if (reduced.matches || Math.abs(walk[key] - pose[key]) < .0001) pose[key] = walk[key];
      else {
        pose[key] += (walk[key] - pose[key]) * (1 - Math.exp(-t / .22));
        moving = true;
      }
    }
    const { angle, radius, yaw } = pose;
    const sin = Math.sin(angle), cos = Math.cos(angle);
    const fx = sin * Math.cos(yaw) + cos * Math.sin(yaw);
    const fz = -cos * Math.cos(yaw) + sin * Math.sin(yaw);
    const focal = height * (width < height ? .77 : .93);
    const horizon = height * .48;
    const near = .25;
    const cameraPoint = (a, r, y, offset = 0) => {
      const x = Math.cos(a) * r - Math.sin(a) * offset - cos * radius;
      const z = Math.sin(a) * r + Math.cos(a) * offset - sin * radius;
      return [x * -fz + z * fx, 1.92 - y, x * fx + z * fz];
    };
    const project = ([x, y, z]) => [width / 2 + focal * x / z, horizon + focal * y / z];
    const roomSurface = points => {
      const clipped = [];
      points.forEach((point, index) => {
        const next = points[(index + 1) % points.length];
        if (point[2] >= near) clipped.push(point);
        if ((point[2] >= near) !== (next[2] >= near)) {
          const mix = (near - point[2]) / (next[2] - point[2]);
          clipped.push([point[0] + mix * (next[0] - point[0]), point[1] + mix * (next[1] - point[1]), near]);
        }
      });
      if (clipped.length > 2) {
        polygon(clipped.map(project));
        ctx.fill();
      }
    };

    ctx.fillStyle = "#19161c";
    ctx.fillRect(0, 0, width, height);
    const floor = ctx.createLinearGradient(0, horizon, 0, height);
    floor.addColorStop(0, "#2d2830");
    floor.addColorStop(1, "#55483f");
    const ceiling = ctx.createLinearGradient(0, 0, 0, horizon);
    ceiling.addColorStop(0, "#18151b");
    ceiling.addColorStop(1, "#36303a");
    const wallLight = ["#332d35", "#393139"];
    for (let i = 0; i < 128; i++) {
      const a = i * Math.PI / 64, b = a + Math.PI / 64 + .0004;
      const ringPoints = y => [cameraPoint(a, ring[0], y), cameraPoint(b, ring[0], y),
        cameraPoint(b, ring[1], y), cameraPoint(a, ring[1], y)];
      ctx.fillStyle = floor;
      roomSurface(ringPoints(0));
      ctx.fillStyle = ceiling;
      roomSurface(ringPoints(5.4));
    }
    const walls = [];
    for (let i = 0; i < 128; i++) {
      const a = i * Math.PI / 64, b = a + Math.PI / 64 + .0004;
      ring.forEach((r, side) => {
        if (side === 0 && Math.cos(a - angle) < r / radius - .02) return;
        const points = [cameraPoint(a, r, 5.4), cameraPoint(b, r, 5.4), cameraPoint(b, r, 0), cameraPoint(a, r, 0)];
        walls.push({ points, side, depth: (points[0][2] + points[1][2]) / 2 });
      });
    }
    walls.sort((a, b) => b.depth - a.depth);
    for (const wall of walls) {
      ctx.fillStyle = wallLight[wall.side];
      roomSurface(wall.points);
      ctx.fillStyle = "#221c24";
      roomSurface(wall.points.map(([x, y, z], i) => [x, i < 2 ? 1.67 : y, z]));
    }

    const visible = exhibits.map(item => {
      const r = ring[item.wall] + (item.wall ? -.045 : .045);
      const facing = item.wall ? 1 : -1;
      const plane = (u, y) => cameraPoint(item.angle, r, y, u * facing);
      return { item, plane, depth: plane(0, 2)[2] };
    }).filter(({ item, depth }) => depth > .65 &&
      (item.wall || Math.cos(item.angle - angle) > ring[0] / radius)).sort((a, b) => b.depth - a.depth);
    hits = [];
    for (const { item, plane, depth } of visible) {
      const quad = (half, top, bottom) => [plane(-half, top), plane(half, top), plane(half, bottom), plane(-half, bottom)];
      const image = textures[item.index];
      const aspect = image?.naturalWidth ? image.naturalWidth / image.naturalHeight : .78;
      const half = Math.min(1.45, 1.05 * aspect);
      const imageHeight = 2 * half / aspect;
      const top = 2.18 + imageHeight / 2;
      const bottom = top - imageHeight;
      const rim = quad(half + .09, top + .09, bottom - .09);
      if (rim.some(point => point[2] < near)) continue;
      const corners = rim.map(project);
      if (corners.every(([x]) => x < -80) || corners.every(([x]) => x > width + 80)) continue;
      const [gx, gy] = project(plane(0, top + .29));
      const glowRadius = Math.min(width, focal * 2.2 / depth);
      const glow = ctx.createRadialGradient(gx, gy, 0, gx, gy, glowRadius);
      glow.addColorStop(0, "#ffae62a0");
      glow.addColorStop(.4, "#e8853c37");
      glow.addColorStop(1, "#da702800");
      ctx.fillStyle = glow;
      ctx.fillRect(gx - glowRadius, gy - glowRadius, glowRadius * 2, glowRadius * 2);
      placeExhibit(item, image, rim, corners, half, imageHeight, hits.length + 1);
      const [lx, ly] = project(plane(-half, bottom - .25));
      const labelSize = Math.min(15, focal * .095 / depth);
      if (labelSize > 6) {
        ctx.font = `500 ${labelSize}px serif`;
        ctx.textAlign = "left";
        ctx.fillStyle = "#eadbcac9";
        ctx.fillText(projects[item.index].title, lx, ly);
      }
      hits.push({ item, corners });
    }
    const rendered = new Set(hits.map(({ item }) => item));
    for (const item of exhibits) {
      if (item.frame && !rendered.has(item)) item.frame.hidden = true;
    }
    if (moving || autoRunning) requestDraw();
    else lastTime = 0;
  }

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const scale = Math.min(devicePixelRatio, 1.5);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    requestDraw();
  }

  function focus(item) {
    idleUntil = performance.now() + 2400;
    selected = item;
    open.hidden = !item;
    hint.textContent = item ? projects[item.index].title : "滚动或拖动漫游 · 点击展品查看";
    if (item) {
      const difference = item.angle - pose.angle;
      walk.angle = pose.angle + Math.atan2(Math.sin(difference), Math.cos(difference));
      walk.yaw = item.wall ? Math.PI / 2 : -Math.PI / 2;
      walk.radius = item.wall ? 14.1 : 16.1;
      open.href = `projects.html?${new URLSearchParams({ view: "design", id: projects[item.index].id })}`;
    } else {
      walk.radius = 15.2;
      walk.yaw = -.12;
    }
    requestDraw();
  }

  function move(distance) {
    idleUntil = performance.now() + 2400;
    if (selected) focus(null);
    walk.angle -= distance;
    requestDraw();
  }

  function hit(event) {
    const { left, top } = canvas.getBoundingClientRect();
    const x = event.clientX - left, y = event.clientY - top;
    return hits.findLast(({ corners }) => {
      polygon(corners);
      return ctx.isPointInPath(x * canvas.width / width, y * canvas.height / height);
    })?.item;
  }

  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry]) => {
    inView = entry.intersectionRatio >= .16;
    requestDraw();
  }, { threshold: .16 }).observe(hall);
  reduced.addEventListener("change", requestDraw);
  document.addEventListener("visibilitychange", requestDraw);
  requestDraw();
  hall.querySelectorAll("[data-hall-step]").forEach(button => button.addEventListener("click", () => move(step * Number(button.dataset.hallStep))));
  canvas.addEventListener("wheel", event => {
    if (event.ctrlKey) return;
    event.preventDefault();
    move(Math.max(-.38, Math.min(.38, (event.deltaY || event.deltaX) * (event.deltaMode === 1 ? .032 : .0016))));
  }, { passive: false });
  canvas.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = { id: event.pointerId, start: event.clientX, last: event.clientX, moved: false };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", event => {
    if (drag?.id !== event.pointerId) {
      canvas.style.cursor = hit(event) ? "pointer" : "";
      return;
    }
    if (!drag.moved && Math.abs(event.clientX - drag.start) < 6) return;
    drag.moved = true;
    canvas.classList.add("is-dragging");
    move((drag.last - event.clientX) * .003);
    drag.last = event.clientX;
  });
  canvas.addEventListener("pointerup", event => {
    if (drag?.id !== event.pointerId) return;
    if (!drag.moved) {
      const item = hit(event);
      if (item && item === selected) location.href = open.href;
      else focus(item || null);
    }
    drag = null;
    canvas.classList.remove("is-dragging");
    requestDraw();
  });
  canvas.addEventListener("pointercancel", () => {
    drag = null;
    canvas.classList.remove("is-dragging");
    requestDraw();
  });
  canvas.addEventListener("keydown", event => {
    if (event.key === "Escape") focus(null);
    else if (["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"].includes(event.key)) {
      event.preventDefault();
      move(["ArrowRight", "ArrowDown"].includes(event.key) ? step : -step);
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (selected) location.href = open.href;
      else if (hits.length) focus(hits.at(-1).item);
    }
  });
};
