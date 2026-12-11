import * as THREE from "./vendor/three/three.module.min.js";

const cardWidth = 2.5;
const cardHeight = 1.5625;
const planeSize = new THREE.Vector2(cardWidth, cardHeight);
const sceneColor = value => new THREE.Color().setStyle(value, THREE.LinearSRGBColorSpace);

function artwork(campaign) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext("2d");
  const font = (size, weight = 800) => `${weight} ${size}px "Anybody Variable", Arial, sans-serif`;

  function text(lines, x, y, size, width, color) {
    ctx.font = font(size);
    ctx.fontStretch = "condensed";
    while (size > 22 && lines.some(line => ctx.measureText(line).width > width)) ctx.font = font(size -= 2);
    ctx.fillStyle = color;
    lines.forEach((line, index) => ctx.fillText(line, x, y + index * size * .99));
  }

  function photo(image, x, y, width, height) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 16);
    ctx.clip();
    if (image) {
      const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
      const wide = image.naturalWidth * scale;
      const tall = image.naturalHeight * scale;
      ctx.drawImage(image, x + (width - wide) / 2, y + (height - tall) * campaign.focus, wide, tall);
    } else {
      ctx.fillStyle = "#100a10";
      ctx.fillRect(x, y, width, height);
      ctx.strokeStyle = campaign.color;
      ctx.lineWidth = 16;
      for (let lane = 1; lane < 8; lane += 1) {
        ctx.beginPath();
        ctx.moveTo(x, y + lane * height / 9);
        ctx.lineTo(x + width, y + (lane - 4) * height / 11);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function brand(color, background) {
    ctx.font = font(31);
    const width = ctx.measureText(campaign.brand).width + 68;
    const x = 984 - width;
    if (background) {
      ctx.fillStyle = background;
      ctx.beginPath();
      ctx.roundRect(x, 39, width, 54, 27);
      ctx.fill();
    }
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x + 23, 66, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillText(campaign.brand, x + 40, 77);
  }

  function paint(image) {
    ctx.fillStyle = campaign.color;
    ctx.fillRect(0, 0, 1024, 640);
    if (campaign.layout === "band") {
      photo(image, 26, 172, 972, 442);
      text(campaign.headline, 40, 74, 62, 660, campaign.ink);
      brand(campaign.ink);
    } else if (campaign.layout === "side") {
      photo(image, 226, 26, 772, 588);
      ctx.save();
      ctx.translate(73, 602);
      ctx.rotate(-Math.PI / 2);
      text(campaign.headline.map(line => line.toUpperCase()), 0, 0, 82, 560, campaign.ink);
      ctx.restore();
      brand("#ffffff", "#100a10c9");
    } else {
      photo(image, 18, 18, 988, 604);
      const shade = ctx.createLinearGradient(0, 274, 0, 620);
      shade.addColorStop(0, "#0000");
      shade.addColorStop(1, "#000b");
      ctx.fillStyle = shade;
      ctx.fillRect(18, 274, 988, 345);
      text(campaign.headline, 56, 473, 76, 895, "#fff7f3");
      brand(campaign.ink, campaign.color);
    }
  }

  paint();
  return { canvas, paint };
}

export function createRedlineScene(canvas, campaigns, invalidate) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
  renderer.autoClear = false;
  const camera = new THREE.PerspectiveCamera(50, 1, .05, 120);
  const scene = new THREE.Scene();
  const background = new THREE.Scene();
  const stageColor = sceneColor("#0d0809");
  const accent = sceneColor(campaigns[0].color);
  const colors = campaigns.map(campaign => sceneColor(campaign.color));
  const backdrop = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: {
      core: { value: new THREE.Vector2() }, size: { value: new THREE.Vector2() }, stage: { value: stageColor },
      accent: { value: accent }, phase: { value: 0 }, travel: { value: 0 }, light: { value: 0 }, dim: { value: 0 }
    },
    vertexShader: "varying vec2 uvScene; void main(){uvScene=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `
      varying vec2 uvScene;
      uniform vec2 core, size;
      uniform vec3 stage, accent;
      uniform float phase, travel, light, dim;
      void main() {
        vec2 point = (uvScene - core) * vec2(size.x / size.y, 1.);
        float r = length(point), angle = atan(point.y, point.x);
        float rays = pow((.5 + .5*sin(9.*angle+2.*phase))*(.5+.5*sin(23.*angle-3.*phase+1.7)),3.)*exp(-2.4*r)*smoothstep(0.,.14,r);
        float rings = pow(1.-abs(fract(log(r+.001)*2.4-travel)-.5)*2.,22.)*smoothstep(.06,.35,r)*exp(-1.1*r);
        float halo = exp(-5.2*r), spark = exp(-265.*r*r);
        float vignette = 1.-smoothstep(.15,1.3,length((uvScene-.5)*vec2(size.x/size.y,1.)));
        vec3 tint = mix(vec3(1.,.94,.87),accent,.55);
        vec3 dark = (stage * mix(.48,1.,vignette) + tint*(halo*.30+rays*.14) + vec3(rings*.045) + vec3(1.,.91,.85)*spark*.80)*(1.-dim*.63);
        vec3 bright = mix(stage, mix(vec3(1.),accent,.22),halo*.38) + vec3(rays*.10+spark*.24-rings*.039);
        float grain = fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5;
        gl_FragColor = vec4(mix(dark,bright,light)+grain*.034,1.);
      }
    `
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), backdrop);
  screen.frustumCulled = false;
  background.add(screen);

  const cards = campaigns.map((campaign, index) => {
    const art = artwork(campaign);
    const texture = new THREE.CanvasTexture(art.canvas);
    texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const material = new THREE.ShaderMaterial({
      side: THREE.DoubleSide, transparent: true, depthWrite: false,
      uniforms: { poster: { value: texture }, ink: { value: colors[index] }, stage: { value: stageColor },
        fog: { value: 0 }, alpha: { value: 1 }, glint: { value: -3 }, hover: { value: 0 }, size: { value: planeSize } },
      vertexShader: `
        varying vec2 vUV; varying vec3 vNormal,vView;
        void main(){ vUV=uv; vNormal=normalize(normalMatrix*normal); vec4 point=modelViewMatrix*vec4(position,1.); vView=-point.xyz; gl_Position=projectionMatrix*point; }
      `,
      fragmentShader: `
        varying vec2 vUV; varying vec3 vNormal,vView;
        uniform sampler2D poster; uniform vec3 ink,stage;
        uniform float fog,alpha,glint,hover; uniform vec2 size;
        void main(){
          vec2 corner=abs(vUV-.5)*size-size*.5+.052;
          float distance=length(max(corner,0.))+min(max(corner.x,corner.y),0.)-.052;
          float aa=max(fwidth(distance),.004);
          float coverage=1.-smoothstep(-aa,aa,distance);
          if(coverage<.002)discard;
          float face=abs(dot(normalize(vNormal),normalize(vView)));
          vec3 col=(gl_FrontFacing?texture2D(poster,vUV).rgb:ink*.58)*(.82+.18*face);
          float band=vUV.x*.85+vUV.y*.4-glint;
          col+=vec3(pow(1.-face,3.)*.14+exp(-60.*band*band)*.19+hover*.035);
          gl_FragColor=vec4(mix(col,stage,fog),coverage*alpha);
        }
      `
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(cardWidth, cardHeight, 32, 1), material);
    mesh.frustumCulled = false;
    mesh.userData.index = index;
    scene.add(mesh);
    const image = new Image();
    if (location.protocol !== "file:") image.crossOrigin = "anonymous";
    image.src = campaign.photo;
    Promise.all([image.decode().catch(() => null), document.fonts.load('800 64px "Anybody Variable"').catch(() => [])])
      .then(() => { art.paint(image.naturalWidth ? image : null); texture.needsUpdate = true; invalidate(); });
    return { mesh, material, texture, bend: -1, hover: 0, glint: -3, progress: 0 };
  });

  const normal = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3();
  const worldUp = new THREE.Vector3(0, 1, 0), core = new THREE.Vector3(), target = new THREE.Vector3();
  const basis = new THREE.Matrix4(), ray = new THREE.Raycaster(), cursor = new THREE.Vector2();
  const roll = new THREE.Quaternion(), viewAxis = new THREE.Vector3(0, 0, 1);
  let width = 0, height = 0, spin = 0, warp = 0, openAmount = 0, lookX = 0, lookY = 0, previous = 0;

  function bend(card, curvature) {
    if (Math.abs(card.bend - curvature) < .003) return;
    card.bend = curvature;
    const geometry = card.mesh.geometry;
    const points = geometry.attributes.position;
    const normals = geometry.attributes.normal;
    const uvs = geometry.attributes.uv;
    for (let vertex = 0; vertex < points.count; vertex += 1) {
      const x = (uvs.getX(vertex) - .5) * cardWidth;
      const phase = x * curvature;
      points.setX(vertex, curvature ? Math.sin(phase) / curvature : x);
      points.setZ(vertex, curvature ? (1 - Math.cos(phase)) / curvature : 0);
      normals.setXYZ(vertex, -Math.sin(phase), 0, Math.cos(phase));
    }
    points.needsUpdate = normals.needsUpdate = true;
    geometry.computeBoundingSphere();
  }

  function resize(wide, tall) {
    width = wide;
    height = tall;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.55));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.fov = camera.aspect < .85 ? 64 : 50;
    camera.updateProjectionMatrix();
    backdrop.uniforms.size.value.set(width, height);
  }

  function render({ position, delta, time, pointer, picked, active, open, slot, bounds, reduced, light }) {
    const mix = rate => 1 - Math.exp(-rate * delta);
    const tall = camera.aspect < .85;
    const axisX = tall ? .65 : 1.6, axisY = tall ? -.62 : -.37;
    const radius = tall ? 2.45 : 2.8, start = tall ? -6.4 : -5.4;
    const depth = tall ? 1.4 : 1.35, front = tall ? 1.84 : 2.75;
    const velocity = (position - previous) / Math.max(.01, delta);
    previous = position;
    warp = reduced ? 0 : THREE.MathUtils.lerp(warp, Math.min(1.3, Math.abs(velocity) * .32), mix(5));
    openAmount = THREE.MathUtils.lerp(openAmount, open < 0 ? 0 : 1, mix(7));
    if (!reduced) spin += delta * .035 * (1 - openAmount * .7);
    lookX = reduced ? 0 : THREE.MathUtils.lerp(lookX, pointer?.x || 0, mix(3));
    lookY = reduced ? 0 : THREE.MathUtils.lerp(lookY, pointer?.y || 0, mix(3));
    camera.rotation.set(lookY * .035, -lookX * .05, 0);
    camera.updateMatrixWorld();
    core.set(axisX, axisY, start - depth * 12).project(camera);
    accent.lerp(colors[open < 0 ? active : open], mix(3));
    stageColor.setStyle(light ? "#f5f3f2" : "#0d0809", THREE.LinearSRGBColorSpace);
    backdrop.uniforms.core.value.set(core.x * .5 + .5, core.y * .5 + .5);
    backdrop.uniforms.phase.value = spin * 2 + position * .15;
    backdrop.uniforms.travel.value = position * .5 + (reduced ? 0 : time * .04);
    backdrop.uniforms.dim.value = openAmount;
    backdrop.uniforms.light.value = Number(light);
    const smooth = THREE.MathUtils.smoothstep;
    const wrap = THREE.MathUtils.euclideanModulo;

    cards.forEach((card, index) => {
      let offset = wrap(index - position, cards.length);
      if (offset > cards.length - 2.5) offset -= cards.length;
      const angle = front - offset * .8 * (1 - warp * .06) + spin;
      const oldHover = card.hover;
      card.hover = THREE.MathUtils.lerp(card.hover, index === picked && open < 0 && !reduced ? 1 : 0, mix(9));
      if (oldHover < .08 && card.hover >= .08) card.glint = -.4;
      card.glint += delta * 2.2;
      const cosine = Math.cos(angle), sine = Math.sin(angle);
      card.mesh.position.set(axisX + (radius - .32 * card.hover) * cosine, axisY + (radius - .32 * card.hover) * sine,
        start - depth * offset * (1 + warp * .2) + .3 * card.hover);
      normal.set(-cosine, -sine, (tall ? .95 : .86) * (1 + card.hover * .35)).normalize();
      up.copy(worldUp).addScaledVector(normal, -normal.y).normalize();
      right.crossVectors(up, normal);
      card.mesh.quaternion.setFromRotationMatrix(basis.makeBasis(right, up, normal));

      const direction = index === open ? 1 : -1;
      card.progress = THREE.MathUtils.clamp(card.progress + direction * delta / (direction > 0 ? .9 : .75), 0, 1);
      const flight = smooth(card.progress, 0, 1);
      if (flight > 0 && slot && !reduced) {
        const wanted = Math.max(40, Math.min(slot.width, slot.height * 1.6));
        const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
        const dist = cardWidth * height / (2 * wanted * tan);
        const ndcX = (slot.left + slot.width / 2 - bounds.left) * 2 / width - 1;
        const ndcY = 1 - (slot.top + slot.height / 2 - bounds.top) * 2 / height;
        target.set(ndcX * dist * tan * camera.aspect, ndcY * dist * tan, -dist + Math.sin(Math.PI * flight) * .45);
        target.applyQuaternion(camera.quaternion);
        card.mesh.position.lerp(target, flight);
        roll.setFromAxisAngle(viewAxis, Math.sin(Math.PI * flight) * .19 * (index % 2 ? 1 : -1));
        card.mesh.quaternion.slerp(camera.quaternion, flight).multiply(roll);
      }
      card.mesh.scale.setScalar(1 + .035 * card.hover * (1 - flight));
      card.mesh.renderOrder = flight > .02 ? 100 + flight : 0;
      bend(card, .42 * (1 + warp * .9) * (1 - .25 * card.hover) * (1 - flight));
      const back = smooth(offset, 1.5, 11);
      const exposed = smooth(offset, -.95, -.25) * (1 - back * .9) * (1 - smooth(offset, 9.5, 11.3));
      const opacity = THREE.MathUtils.lerp(exposed, 1, reduced ? 0 : flight) * (1 - openAmount * (1 - flight) * .65);
      card.mesh.visible = opacity > .008;
      card.material.uniforms.alpha.value = opacity;
      card.material.uniforms.fog.value = Math.min(1, (back * .42 + openAmount * .56) * (1 - flight));
      card.material.uniforms.hover.value = card.hover;
      card.material.uniforms.glint.value = reduced ? -3 : card.glint;
    });
    renderer.clear();
    renderer.render(background, camera);
    renderer.clearDepth();
    renderer.render(scene, camera);
  }

  function pick(pointer) {
    cursor.set(pointer.x, pointer.y);
    ray.setFromCamera(cursor, camera);
    return ray.intersectObjects(cards.filter(card => card.mesh.visible && card.material.uniforms.alpha.value > .35).map(card => card.mesh))[0]?.object.userData.index ?? -1;
  }

  return { resize, render, pick };
}
