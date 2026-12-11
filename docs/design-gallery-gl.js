window.createDesignGalleryRenderer = function createDesignGalleryRenderer(canvas) {
  const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: false, antialias: false });
  if (!gl) return null;

  function program(vertexCode, fragmentCode, names) {
    const shaders = [[gl.VERTEX_SHADER, vertexCode], [gl.FRAGMENT_SHADER, fragmentCode]].map(([type, source]) => {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      return shader;
    });
    const handle = gl.createProgram();
    shaders.forEach(shader => gl.attachShader(handle, shader));
    gl.bindAttribLocation(handle, 0, "aPoint");
    gl.linkProgram(handle);
    shaders.forEach(shader => gl.deleteShader(shader));
    if (!gl.getProgramParameter(handle, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(handle));
    return { handle, ...Object.fromEntries(names.map(name => [name, gl.getUniformLocation(handle, name)])) };
  }

  const card = program(`
    attribute vec2 aPoint;
    varying vec2 vUV;
    uniform vec2 uView;
    uniform vec4 uRect;
    uniform vec2 uLift;
    void main() {
      vUV = aPoint;
      vec2 px = uRect.xy + aPoint * uRect.zw;
      px.y += mix(uLift.x, uLift.y, aPoint.x) * (1.0 - aPoint.y);
      gl_Position = vec4(px / uView * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
    }
  `, `
    precision mediump float;
    varying vec2 vUV;
    uniform sampler2D uTexture;
    uniform vec2 uCrop;
    uniform float uReveal, uSeed, uHover;
    vec3 sampleCover(vec2 uv) { return texture2D(uTexture, (uv - .5) * uCrop + .5).rgb; }
    void main() {
      vec2 grid = vec2(5., 7.);
      vec2 cell = floor(vUV * grid);
      float threshold = .04 + .92 * fract(sin(dot(cell + uSeed, vec2(127.1, 311.7))) * 4375.5);
      vec3 color = sampleCover(vUV);
      if (uReveal < threshold) color = vec3(.062, .046, .049);
      else if (uReveal < threshold + .12) color = mix(color, sampleCover((cell + .5) / grid) * .8, .85);
      gl_FragColor = vec4(color * (1. + .08 * uHover), 1.);
    }
  `, ["uView", "uRect", "uLift", "uCrop", "uReveal", "uSeed", "uHover"]);

  const glass = program(`
    attribute vec2 aPoint;
    varying vec2 vUV;
    void main() { vUV = aPoint; gl_Position = vec4(aPoint * 2. - 1., 0., 1.); }
  `, `
    precision mediump float;
    varying vec2 vUV;
    uniform sampler2D uScene;
    uniform vec2 uView;
    uniform float uTime;
    void main() {
      vec2 px = (vUV - .5) * uView;
      float minSide = min(uView.x, uView.y);
      float edge = 1. - smoothstep(0., minSide * .19, uView.x * min(vUV.x, 1. - vUV.x));
      vec2 refraction = vec2(sign(px.x), 0.) * edge * edge * minSide * .06 / uView;
      vec4 scene = texture2D(uScene, vUV);
      if (edge > .015) {
        vec2 shifted = vUV - refraction;
        vec4 middle = texture2D(uScene, shifted);
        scene = vec4(texture2D(uScene, vUV - refraction * 1.08).r, middle.g,
                     texture2D(uScene, vUV - refraction * .92).b, middle.a);
      }
      float angle = atan(px.y / uView.y, px.x / uView.x);
      vec3 light = .5 + .5 * sin(vec3(angle * 2. + uTime * .64, angle * 3. - uTime * .43 + 2., angle + uTime * .4 + 3.));
      vec3 glow = vec3(.65, .19, .075) + light * vec3(.25, .13, .09);
      float glowAlpha = pow(edge, 2.2) * .22 * smoothstep(0., .18, vUV.y) * (1. - smoothstep(.77, 1., vUV.y));
      float alpha = scene.a + glowAlpha * (1. - scene.a);
      gl_FragColor = vec4(mix(scene.rgb, glow * alpha, glowAlpha) / max(alpha, .001), alpha);
    }
  `, ["uView", "uTime"]);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  function texture() {
    const result = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, result);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return result;
  }

  const renderTarget = gl.createFramebuffer();
  const sceneTexture = texture();
  gl.bindFramebuffer(gl.FRAMEBUFFER, renderTarget);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sceneTexture, 0);

  function resize(width, height, ratio) {
    canvas.width = Math.max(1, Math.round(width * ratio));
    canvas.height = Math.max(1, Math.round(height * ratio));
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.bindTexture(gl.TEXTURE_2D, sceneTexture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, canvas.width, canvas.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  }

  function cover(source) {
    const handle = texture();
    try {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      return { handle, aspect: (source.naturalWidth || source.width) / (source.naturalHeight || source.height) };
    } catch {
      gl.deleteTexture(handle);
      return null;
    }
  }

  function render(entries, width, height, time, updateScene) {
    if (updateScene) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, renderTarget);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.disable(gl.BLEND);
      gl.useProgram(card.handle);
      gl.uniform2f(card.uView, width, height);
      entries.forEach(({ x, y, wide, tall, lift, poster, reveal, seed, hover }) => {
        if (!poster) return;
        const aspect = wide / tall;
        gl.bindTexture(gl.TEXTURE_2D, poster.handle);
        gl.uniform4f(card.uRect, x, y, wide, tall);
        gl.uniform2f(card.uLift, lift[0], lift[1]);
        gl.uniform2f(card.uCrop, Math.min(1, aspect / poster.aspect), Math.min(1, poster.aspect / aspect));
        gl.uniform1f(card.uReveal, reveal);
        gl.uniform1f(card.uSeed, seed);
        gl.uniform1f(card.uHover, hover);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      });
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.disable(gl.BLEND);
    gl.useProgram(glass.handle);
    gl.bindTexture(gl.TEXTURE_2D, sceneTexture);
    gl.uniform2f(glass.uView, width, height);
    gl.uniform1f(glass.uTime, time);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  return { resize, cover, render, remove: poster => gl.deleteTexture(poster.handle) };
};
