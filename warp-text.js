// Shader adapted from the supplied React Bits WarpText source.
(() => {
  const title = document.querySelector("#hero-title");
  if (!title || title.closest("[hidden]")) return;
  const canvas = title.querySelector("canvas");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const vertex = `#version 300 es
out vec2 vUv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}
`;

  const fragment = `#version 300 es
precision highp float;

uniform sampler2D uTextTexture;
uniform vec2 uResolution;
uniform vec2 uPointer;
uniform float uPointerActive;
uniform float uTime;
uniform float uWarpStrength;
uniform float uWarpScale;
uniform float uSpeed;
uniform float uPointerInfluence;
uniform float uPointerStrength;
uniform float uRefraction;
uniform float uChromatic;
uniform float uRipple;
uniform float uMotion;
uniform float uLens;
uniform float uIntro;
uniform float uReveal;
uniform float uBackdrop;
uniform vec4 uClicks[4];

in vec2 vUv;
out vec4 fragColor;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);

  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));

  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float value = 0.0;
  float amplitude = 0.5;
  for (int i = 0; i < 4; i++) {
    value += amplitude * noise(p);
    p *= 2.02;
    amplitude *= 0.5;
  }
  return value;
}

vec4 sampleText(vec2 uv) {
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
    return vec4(0.0);
  }
  return texture(uTextTexture, uv);
}

void main() {
  vec2 uv = vUv;
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  float time = uTime * uSpeed;
  float scale = max(uWarpScale, 0.001);

  vec2 drift = vec2(time * 0.055, -time * 0.045);
  float n1 = fbm(uv * scale * 3.1 + drift);
  float n2 = fbm((uv + 19.17) * scale * 3.4 - drift.yx);
  vec2 ambient = (vec2(n1, n2) - 0.5) * (uWarpStrength * 0.045 * uMotion + uIntro * 0.18);

  vec2 pointerDelta = uv - uPointer;
  vec2 aspectDelta = vec2(pointerDelta.x * aspect, pointerDelta.y);
  float dist = length(aspectDelta);
  float radius = max(uPointerInfluence, 0.001);
  float t = clamp(dist / radius, 0.0, 1.0);
  float lens = (1.0 - smoothstep(0.0, radius, dist)) * uPointerActive;
  float bulge = t * (1.0 - t) * (1.0 - t) * 6.75 * uPointerActive;
  vec2 dir = dist > 0.0001 ? vec2(aspectDelta.x / aspect, aspectDelta.y) / dist : vec2(0.0);

  float rippleWave = sin(dist * 28.0 - time * 4.2) * 0.5 + 0.5;
  float rippleRing = (rippleWave - 0.5) * uRipple;
  vec2 pointerWarp = dir * rippleRing * bulge * uPointerStrength * 0.016;

  if (uLens > 1.5) {
    float twist = (1.0 - t) * (1.0 - t) * uPointerActive * uPointerStrength * 2.4;
    float s = sin(twist);
    float c = cos(twist);
    vec2 turned = vec2(aspectDelta.x * c - aspectDelta.y * s, aspectDelta.x * s + aspectDelta.y * c);
    pointerWarp += vec2(turned.x / aspect, turned.y) - pointerDelta;
  } else {
    float side = uLens > 0.5 ? -1.0 : 1.0;
    pointerWarp -= dir * side * bulge * uPointerStrength * 0.045;
  }

  vec2 shock = vec2(0.0);
  float shockLight = 0.0;
  for (int i = 0; i < 4; i++) {
    vec4 click = uClicks[i];
    if (click.w <= 0.0) continue;
    vec2 clickDelta = uv - click.xy;
    vec2 clickAspect = vec2(clickDelta.x * aspect, clickDelta.y);
    float clickDist = length(clickAspect);
    float age = click.z;
    float offset = (clickDist - age * 0.9) / (0.06 + age * 0.06);
    float fade = 1.0 - smoothstep(0.0, 1.6, age);
    float energy = exp(-offset * offset) * fade * smoothstep(0.0, 0.08, age) * click.w;
    vec2 clickDir = clickDist > 0.0001 ? vec2(clickAspect.x / aspect, clickAspect.y) / clickDist : vec2(0.0);
    shock -= clickDir * offset * energy * 0.09;
    shockLight += energy;
  }

  vec2 bend = pointerWarp + shock;
  vec2 rest = uv + ambient;
  vec2 splitDir = ambient + bend;
  float splitLen = length(splitDir);
  splitDir = splitLen > 0.00001 ? splitDir / splitLen : vec2(0.7071, 0.7071);
  vec2 split = splitDir * uRefraction * 0.16 * (0.35 + lens * 1.65 + uIntro * 3.0);
  float dispersion = uChromatic * 0.5;

  vec3 ink = vec3(0.0);
  vec3 cover = vec3(0.0);
  vec3 weight = vec3(0.0);
  for (int i = 0; i < 7; i++) {
    float k = 1.0 - float(i) / 3.0;
    vec4 tap = sampleText(rest + bend * (1.0 + dispersion * k) + split * k);
    vec3 band = vec3(max(k, 0.0), 1.0 - abs(k), max(-k, 0.0));
    ink += tap.rgb * band;
    cover += tap.a * band;
    weight += band;
  }
  ink /= weight;
  cover /= weight;
  float a = max(max(cover.r, cover.g), cover.b);
  vec3 color = ink + (a - cover) * uBackdrop;
  color = min(color + (lens + shockLight * 0.5) * cover.g * 0.055, vec3(a));
  fragColor = vec4(color, a) * uReveal;
}
`;

  const gl = canvas.getContext("webgl2", { alpha: true, antialias: false });
  const raster = document.createElement("canvas");
  const ctx = raster.getContext("2d");
  if (!gl || !ctx) return;

  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
    gl.deleteShader(shader);
    return null;
  }

  const vs = compile(gl.VERTEX_SHADER, vertex);
  const fs = compile(gl.FRAGMENT_SHADER, fragment);
  if (!vs || !fs) return;
  const program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;

  gl.useProgram(program);
  const uniform = name => gl.getUniformLocation(program, name);
  const dynamic = Object.fromEntries(
    ["uResolution", "uPointer", "uPointerActive", "uTime", "uIntro", "uReveal", "uClicks[0]"]
      .map(name => [name, uniform(name)])
  );
  for (const [name, value] of Object.entries({
    uWarpStrength: .08, uWarpScale: 1.7, uSpeed: .55, uPointerInfluence: .42,
    uPointerStrength: .38, uRefraction: .018, uChromatic: .35, uRipple: 1,
    uMotion: 1, uLens: 0, uBackdrop: .06
  })) gl.uniform1f(uniform(name), value);
  gl.uniform1i(uniform("uTextTexture"), 0);
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

  const pointer = { x: .5, y: .5, targetX: .5, targetY: .5, active: 0, inside: false };
  const ripples = [];
  const clicks = new Float32Array(16);
  let frame = 0;
  let visible = true;
  let ready = false;
  let start;
  let last = 0;

  function coordinates(event) {
    const box = canvas.getBoundingClientRect();
    return [(event.clientX - box.left) / box.width, 1 - (event.clientY - box.top) / box.height];
  }

  function wake() {
    if (!frame && ready && visible && !motion.matches && !document.hidden && !gl.isContextLost()) {
      frame = requestAnimationFrame(draw);
    }
  }

  function draw(now) {
    frame = 0;
    if (motion.matches) {
      title.classList.remove("warp-ready");
      return;
    }
    if (!ready || !visible || document.hidden || gl.isContextLost()) return;
    start ??= now;
    if (now - last < 30) {
      wake();
      return;
    }
    last = now;
    const time = (now - start) / 1000;
    const idleX = .5 + Math.sin(time * .38) * .23;
    const idleY = .5 + Math.cos(time * .49) * .14;
    pointer.x += ((pointer.inside ? pointer.targetX : idleX) - pointer.x) * .15;
    pointer.y += ((pointer.inside ? pointer.targetY : idleY) - pointer.y) * .15;
    pointer.active += ((pointer.inside ? 1 : .2) - pointer.active) * .12;
    while (ripples.length && now - ripples[0].time > 1600) ripples.shift();
    clicks.fill(0);
    ripples.forEach(({ x, y, time: created }, index) => clicks.set([x, y, Math.max(0, now - created) / 1000, 1], index * 4));
    gl.uniform2f(dynamic.uPointer, pointer.x, pointer.y);
    gl.uniform1f(dynamic.uPointerActive, pointer.active);
    gl.uniform1f(dynamic.uTime, time);
    gl.uniform1f(dynamic.uIntro, (1 - Math.min(1, time / 1.6)) ** 3 * .52);
    gl.uniform1f(dynamic.uReveal, Math.min(1, .48 + time * 2.4));
    gl.uniform4fv(dynamic["uClicks[0]"], clicks);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    title.classList.add("warp-ready");
    wake();
  }

  function rasterize() {
    if (motion.matches || gl.isContextLost()) return;
    const box = canvas.getBoundingClientRect();
    if (!(box.width && box.height)) return;
    const scale = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = raster.width = Math.ceil(box.width * scale);
    canvas.height = raster.height = Math.ceil(box.height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.fillStyle = "#fff";
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    for (const line of title.querySelectorAll("span, em")) {
      const bounds = line.getBoundingClientRect();
      const style = getComputedStyle(line);
      ctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      if ("letterSpacing" in ctx) ctx.letterSpacing = style.letterSpacing;
      const text = line.textContent;
      const { fontBoundingBoxAscent: ascent, fontBoundingBoxDescent: descent } = ctx.measureText(text);
      const fontSize = parseFloat(style.fontSize);
      const baseline = bounds.top - box.top + (bounds.height + (ascent ?? fontSize * .8) - (descent ?? fontSize * .2)) / 2;
      ctx.fillText(text, bounds.left - box.left, baseline);
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(dynamic.uResolution, canvas.width, canvas.height);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, raster);
    ready = true;
    wake();
  }

  title.addEventListener("pointermove", event => {
    if (event.pointerType === "touch") return;
    [pointer.targetX, pointer.targetY] = coordinates(event);
    pointer.inside = true;
  });
  title.addEventListener("pointerleave", () => { pointer.inside = false; });
  title.addEventListener("pointerdown", event => {
    if (motion.matches) return;
    const [x, y] = coordinates(event);
    ripples.push({ x, y, time: performance.now() });
    if (ripples.length > 4) ripples.shift();
  });
  canvas.addEventListener("webglcontextlost", () => title.classList.remove("warp-ready"));
  motion.addEventListener("change", () => {
    if (motion.matches) title.classList.remove("warp-ready");
    else rasterize();
  });
  title.addEventListener("captionchange", rasterize);
  new ResizeObserver(rasterize).observe(title);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) wake();
  }).observe(title);
  document.addEventListener("visibilitychange", wake);
  document.fonts?.ready.then(rasterize);
  rasterize();
})();
