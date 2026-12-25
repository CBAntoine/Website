// Draws a list of boards in 3D. Drag sideways to walk round it. Only draws when something moves.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Mesh, BoxGeometry, ExtrudeGeometry, CircleGeometry, Shape, MeshStandardMaterial, MeshBasicMaterial, ShadowMaterial,
  HemisphereLight, DirectionalLight, CanvasTexture, RepeatWrapping, SRGBColorSpace, Vector3, BufferAttribute,
} from '../vendor/three.js';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// One strip of grain, tinted per board
function grain() {
  const c = Object.assign(document.createElement('canvas'), { width: 512, height: 128 }), g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 128);
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 46; i++) {
    const y = rnd() * 128, a = 2 + rnd() * 5, k = 1 + Math.floor(rnd() * 2);
    g.strokeStyle = `rgba(96,58,18,${0.05 + rnd() * 0.13})`; g.lineWidth = 0.6 + rnd() * 1.8; g.beginPath();
    for (let x = 0; x <= 512; x += 16) g.lineTo(x, y + Math.sin(x / 512 * Math.PI * 2 * k + i) * a);
    g.stroke();
  }
  const t = new CanvasTexture(c);
  t.wrapS = t.wrapT = RepeatWrapping; t.colorSpace = SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// Grain runs the long way on every face, at the same size on every board
function mapGrain(geo) {
  geo.computeBoundingBox();
  const b = geo.boundingBox, size = [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z];
  const along = size.indexOf(Math.max(...size));
  const p = geo.attributes.position, n = geo.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const v = [p.getX(i), p.getY(i), p.getZ(i)], face = [n.getX(i), n.getY(i), n.getZ(i)].map(Math.abs);
    const flat = face.indexOf(Math.max(...face)), across = [0, 1, 2].find(k => k !== along && k !== flat) ?? (along + 1) % 3;
    uv[i * 2] = v[flat === along ? across : along] / 44; uv[i * 2 + 1] = v[across] / 11;
  }
  geo.setAttribute('uv', new BufferAttribute(uv, 2));
  return geo;
}

export function scene(host) {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  host.append(renderer.domElement);
  const world = new Scene(), camera = new PerspectiveCamera(28, 1, 1, 6000);

  const tex = grain();
  const wood = color => new MeshStandardMaterial({ color, map: tex, roughness: 0.82 });
  const LOOKS = {
    pine: wood('#efc985'), deck: wood('#f8e6c4'), frame: new MeshStandardMaterial({ color: '#c3ced5', roughness: 0.9 }),
    paint: new MeshStandardMaterial({ color: '#4d79b3', roughness: 0.75 }), paintback: new MeshStandardMaterial({ color: '#3f69a1', roughness: 0.85 }), plaster: new MeshStandardMaterial({ color: '#f6f4ef', roughness: 1 }),
  };
  const ink = new MeshBasicMaterial({ color: '#14212b' }), faint = new MeshBasicMaterial({ color: '#93a1ab' });

  world.add(new HemisphereLight('#ffffff', '#c9b79a', 1.75));
  const sun = new DirectionalLight('#fff3df', 2.3);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.35; sun.shadow.radius = 3;
  world.add(sun, sun.target);
  const ground = new Mesh(new CircleGeometry(1, 48).rotateX(-Math.PI / 2), new ShadowMaterial({ opacity: 0.2 }));
  ground.receiveShadow = true; world.add(ground);

  const meshes = new Map(), labels = [];
  const eye = { turn: -0.62, tilt: 0.26, at: new Vector3(), away: 0 }, goal = { at: new Vector3(), away: 0 };
  let fit, lines = [], frame = 0, last = 0, first = true, spinUntil = 0;

  function lineMesh(i, kind) {
    const key = `line${i}${kind}`;
    if (!meshes.has(key)) { const m = new Mesh(new BoxGeometry(1, 1, 1), kind === 'guide' ? faint : ink); m.userData.line = true; meshes.set(key, m); world.add(m); }
    const m = meshes.get(key); m.userData.seen = true; return m;
  }
  function stretch(m, a, b, w) {
    const A = new Vector3(...a), B = new Vector3(...b), d = B.clone().sub(A), len = Math.max(0.01, d.length());
    m.position.copy(A).add(B).multiplyScalar(0.5); m.scale.set(w, w, len);
    m.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), d.normalize());
  }

  // Swap in new boards. A board that wasn't there before grows into place.
  function show(next, build = false) {
    const now = performance.now();
    for (const m of meshes.values()) m.userData.seen = false;
    next.parts.forEach((p, i) => {
      let m = meshes.get(p.key);
      const isNew = !m;
      if (isNew) { m = new Mesh(); m.castShadow = m.receiveShadow = true; meshes.set(p.key, m); world.add(m); }
      const same = JSON.stringify(p.box || [p.prism, p.z1, p.z2]);
      if (m.userData.same !== same) {
        m.geometry?.dispose?.();
        let geo;
        if (p.box) {
          const [x1, y1, z1, x2, y2, z2] = p.box;
          geo = new BoxGeometry(x2 - x1, y2 - y1, z2 - z1); m.position.set((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
        } else {
          const xs = p.prism.map(q => q[0]), ys = p.prism.map(q => q[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
          const shape = new Shape(); p.prism.forEach(([x, y], k) => k ? shape.lineTo(x - cx, y - cy) : shape.moveTo(x - cx, y - cy));
          geo = new ExtrudeGeometry(shape, { depth: p.z2 - p.z1, bevelEnabled: false }).translate(0, 0, (p.z1 - p.z2) / 2);
          m.position.set(cx, cy, (p.z1 + p.z2) / 2);
        }
        m.geometry = /pine|deck/.test(p.look) ? mapGrain(geo) : geo;
        m.userData.same = same;
      }
      m.material = LOOKS[p.look];
      if (build && !still) { m.userData.born = now + 120 + i * Math.min(26, 900 / next.parts.length); m.scale.setScalar(0.001); }
      else if (isNew && !first && !still) { m.userData.born = now; m.scale.setScalar(0.5); }
      m.userData.seen = true;
    });
    lines = next.lines; fit = next.fit;
    lines.forEach((l, i) => { lineMesh(i, 'rule'); lineMesh(i, 'enda'); lineMesh(i, 'endb'); if (l.guide) lineMesh(i, 'guide'); });
    for (const [k, m] of meshes) if (!m.userData.seen) { world.remove(m); m.geometry.dispose(); meshes.delete(k); }
    while (labels.length < lines.length) { const e = document.createElement('span'); e.className = 'measure'; host.append(e); labels.push(e); }
    labels.forEach((e, i) => { e.hidden = !lines[i]; if (lines[i]) e.innerHTML = lines[i].text.replace(/\d+\/\d+/, '<i>$&</i>'); });

    const c = [0, 1, 2].map(k => (fit[k] + fit[k + 3]) / 2), reach = Math.hypot(fit[3] - fit[0], fit[4] - fit[1], fit[5] - fit[2]);
    ground.position.y = next.ground ?? 0; ground.scale.setScalar(reach * 1.6); ground.position.x = c[0]; ground.position.z = c[2];
    sun.position.set(c[0] - reach * 0.55, c[1] + reach, c[2] + reach * 0.75); sun.target.position.set(...c);
    Object.assign(sun.shadow.camera, { left: -reach * 0.75, right: reach * 0.75, top: reach * 0.75, bottom: -reach * 0.75, near: 1, far: reach * 3 }); sun.shadow.camera.updateProjectionMatrix();
    aim();
    if (first) { eye.at.copy(goal.at); eye.away = goal.away; first = false; }
    wake();
  }

  // Far enough back that every corner of `fit` is on screen
  function aim() {
    if (!fit) return;
    const w = host.clientWidth, h = host.clientHeight;
    goal.at.set((fit[0] + fit[3]) / 2, (fit[1] + fit[4]) / 2, (fit[2] + fit[5]) / 2);
    const ty = Math.tan(camera.fov * Math.PI / 360), tx = ty * w / h;
    const f = new Vector3(Math.sin(eye.turn) * Math.cos(eye.tilt), Math.sin(eye.tilt), Math.cos(eye.turn) * Math.cos(eye.tilt)), r = new Vector3(Math.cos(eye.turn), 0, -Math.sin(eye.turn)), u = new Vector3().crossVectors(f, r);
    let away = 0;
    for (let i = 0; i < 8; i++) {
      const v = new Vector3(fit[i & 1 ? 3 : 0], fit[i & 2 ? 4 : 1], fit[i & 4 ? 5 : 2]).sub(goal.at);
      away = Math.max(away, Math.abs(v.dot(r)) / (tx * 0.9) + v.dot(f), Math.abs(v.dot(u)) / (ty * 0.9) + v.dot(f));
    }
    for (const l of lines) if (l.side === 'left') for (const q of [l.a, l.b]) {   // and room for the label that hangs off the left
      const v = new Vector3(...q).sub(goal.at), room = 1 - 2 * (l.text.length * 8.2 + 18) / w;
      away = Math.max(away, -v.dot(r) / (tx * Math.max(0.3, room)) + v.dot(f));
    }
    goal.away = away;
  }

  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); aim(); wake();
  }

  function draw(now) {
    frame = 0;
    const dt = Math.min(50, now - last || 16); last = now;
    let busy = false;
    for (const m of meshes.values()) {
      const born = m.userData.born; if (!born) continue;
      const t = (now - born) / 260;
      if (t >= 1) { m.scale.setScalar(1); m.userData.born = 0; } else { busy = true; if (t > 0) { const k = 1 - (1 - t) ** 3; m.scale.setScalar(0.4 + 0.6 * k + Math.sin(t * Math.PI) * 0.07); } }
    }
    if (now < spinUntil) { eye.turn += dt * 0.0005; aim(); busy = true; }
    const ease = still ? 1 : 1 - Math.exp(-dt / 90);
    eye.at.lerp(goal.at, ease); eye.away += (goal.away - eye.away) * ease;
    if (eye.at.distanceTo(goal.at) > 0.05 || Math.abs(eye.away - goal.away) > 0.1) busy = true;
    camera.position.set(Math.sin(eye.turn) * Math.cos(eye.tilt), Math.sin(eye.tilt), Math.cos(eye.turn) * Math.cos(eye.tilt)).multiplyScalar(eye.away).add(eye.at);
    camera.lookAt(eye.at); camera.updateMatrixWorld();

    const w = eye.away * 0.0022;
    lines.forEach((l, i) => {
      stretch(meshes.get(`line${i}rule`), l.a, l.b, w);
      const up = l.a[0] === l.b[0] && l.a[2] === l.b[2] ? [w * 6, 0, 0] : l.a[1] === l.b[1] ? [0, w * 6, 0] : [w * 4, w * 5, 0];
      for (const [k, e] of [['enda', l.a], ['endb', l.b]]) stretch(meshes.get(`line${i}${k}`), e.map((v, j) => v - up[j]), e.map((v, j) => v + up[j]), w);
      if (l.guide) stretch(meshes.get(`line${i}guide`), ...l.guide, w * 0.7);
      const p = new Vector3(...l.a).lerp(new Vector3(...l.b), l.at ?? 0.5).project(camera);
      labels[i].style.transform = `translate(${(p.x + 1) / 2 * host.clientWidth}px, ${(1 - p.y) / 2 * host.clientHeight}px) ${{ left: 'translate(calc(-100% - 9px), -50%)', inside: 'translate(9px, -50%)', right: 'translate(10px, -95%)', below: 'translate(-50%, 7px)', above: 'translate(-50%, calc(-100% - 7px))', corner: 'translate(8px, calc(-100% + 2px))' }[l.side]}`;
    });
    renderer.render(world, camera);
    if (busy) wake();
  }
  const wake = () => { frame ||= requestAnimationFrame(draw); };

  let grab = null;
  host.addEventListener('pointerdown', e => { grab = [e.clientX, e.clientY]; host.setPointerCapture(e.pointerId); spinUntil = 0; });
  host.addEventListener('pointermove', e => {
    if (!grab) return;
    eye.turn -= (e.clientX - grab[0]) * 0.008; eye.tilt = Math.min(1.1, Math.max(0.04, eye.tilt + (e.clientY - grab[1]) * 0.006));
    grab = [e.clientX, e.clientY]; aim(); wake();
  });
  for (const t of ['pointerup', 'pointercancel']) host.addEventListener(t, () => { grab = null; });
  new ResizeObserver(resize).observe(host);
  resize();

  return {
    show,
    look(turn, tilt) { eye.turn = turn; eye.tilt = tilt; aim(); wake(); },
    draw: now => { cancelAnimationFrame(frame); draw(now); },     // for stepping it frame by frame
    clear() { for (const m of meshes.values()) { world.remove(m); m.geometry.dispose(); } meshes.clear(); first = true; },
  };
}
