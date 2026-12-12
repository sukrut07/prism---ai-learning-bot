import * as THREE from 'three';
import {lightSources} from './lightSources';

const spectrum = ['#ff747a', '#ffab58', '#ffe36d', '#a9da81', '#6fcbea', '#aa86ef'];

// Revolve the radial thickness profile around the beam axis.
function lensThickness(name, radius) {
  const curvature = (radius / 1.35) ** 2;
  return name === 'Convex lens' ? 0.46 - 0.36 * curvature : 0.12 + 0.34 * curvature;
}

function lensGeometry(name) {
  const profile = [];
  for (let i = 0; i <= 32; i++) {
    const radius = 1.35 * i / 32;
    profile.push(new THREE.Vector2(radius, -lensThickness(name, radius)));
  }
  const back = profile.slice().reverse().map(({x, y}) => new THREE.Vector2(x, -y));
  return new THREE.LatheGeometry([...profile, ...back], 64).rotateZ(-Math.PI / 2);
}

export function mountPrism(canvas) {
  const renderer = new THREE.WebGLRenderer({canvas, alpha: true, antialias: true});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-4, 4, 2.5, -2.5, 0.1, 40);
  const rig = new THREE.Group();
  scene.add(rig);

  const triangle = new THREE.Shape();
  triangle.moveTo(-1.3, -1.15);
  triangle.lineTo(1.3, -1.15);
  triangle.lineTo(0, 1.55);
  triangle.closePath();
  const triangleGeometry = new THREE.ExtrudeGeometry(triangle, {depth: 1, bevelEnabled: false});
  triangleGeometry.translate(0, 0, -0.5);
  const geometries = {
    Prism: triangleGeometry,
    Sphere: new THREE.SphereGeometry(1.28, 64, 48),
    Block: new THREE.BoxGeometry(2.1, 1.85, 1.35),
    'Convex lens': lensGeometry('Convex lens'),
    'Concave lens': lensGeometry('Concave lens')
  };
  const prism = new THREE.Mesh(triangleGeometry, new THREE.MeshPhongMaterial({
    color: 0xb9a2f5, specular: 0xffffff, shininess: 95, opacity: 0.66,
    transparent: true, flatShading: true, depthWrite: false, side: THREE.DoubleSide
  }));
  rig.add(prism);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(triangleGeometry), new THREE.LineBasicMaterial({color: 0x31283e}));
  edges.renderOrder = 2;
  rig.add(edges);
  scene.add(new THREE.HemisphereLight(0xfffbff, 0x9381ae, 2));
  const light = new THREE.DirectionalLight(0xffffff, 2.4);
  light.position.set(-3, 5, 4);
  scene.add(light);

  // Each ribbon grows from the point where its preceding light path ends.
  function ribbon(x, y, length, endY, startWidth, endWidth, color) {
    const shape = new THREE.Shape();
    shape.moveTo(0, -startWidth / 2);
    shape.lineTo(length, endY - endWidth / 2);
    shape.lineTo(length, endY + endWidth / 2);
    shape.lineTo(0, startWidth / 2);
    shape.closePath();
    const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({color, side: THREE.DoubleSide}));
    mesh.position.set(x, y, 0);
    rig.add(mesh);
    return mesh;
  }
  let beams = [[], [], []];
  let currentShape = 'Prism';
  let source = lightSources[0];
  function setShape(name) {
    currentShape = name;
    prism.geometry = geometries[name];
    const faceted = name === 'Prism' || name === 'Block';
    prism.material.flatShading = faceted;
    prism.material.needsUpdate = true;
    edges.geometry.dispose();
    edges.geometry = new THREE.EdgesGeometry(prism.geometry);
    edges.visible = faceted;
    rebuildBeams();
  }
  function setSource(nextSource) {
    source = nextSource;
    rebuildBeams();
  }
  function rebuildBeams() {
    const name = currentShape;
    for (const beam of beams.flat()) {
      rig.remove(beam);
      beam.geometry.dispose();
      beam.material.dispose();
    }
    beams = [[], [], []];
    // A parallel bundle enters from the left. Each stage shares its end
    // points with the next, so the rays stay attached when the view rotates.
    const heights = source.color ? [0.36] : [-0.48, -0.24, 0, 0.24, 0.48];
    function path(stage, x, y, endX, endY, color, width = 0.034, endWidth = width) {
      beams[stage].push(ribbon(x, y, endX - x, endY - y, width, endWidth, source.color ?? color));
    }
    if (name === 'Prism') {
      const edge = 1.3 * 1.55 / 2.7;
      path(0, -3.85, -0.38, -edge, 0, '#d0bf92', 0.08);
      path(1, -edge, 0, edge, 0, '#ffffff', 0.08);
      spectrum.forEach((color, i) => {
        if (source.color && i !== source.prismBand) return;
        const offset = 2.5 - i;
        path(2, edge, offset * 0.014, 3.9, offset * 0.334, color, 0.014, source.color ? 0.034 : 0.29);
      });
    } else {
      for (const height of heights) {
        if (name.endsWith('lens')) {
          const convex = name === 'Convex lens';
          const exitY = height * (convex ? 0.92 : 1.08);
          const entry = -lensThickness(name, height);
          const exit = lensThickness(name, exitY);
          const slope = -exitY / ((convex ? 2.45 : -2.45) - exit);
          path(0, -3.85, height, entry, height, '#b59c63');
          path(1, entry, height, exit, exitY, '#ffffff');
          path(2, exit, exitY, 3.9, exitY + slope * (3.9 - exit), '#b59c63');
          continue;
        }
        const sphere = name === 'Sphere';
        const entry = sphere ? -Math.sqrt(1.28 ** 2 - height ** 2) : -1.05;
        const exitY = sphere ? height / 3 : height + 0.21;
        const exit = sphere ? Math.sqrt(1.28 ** 2 - exitY ** 2) : 1.05;
        const slope = sphere ? 0 : 0.16;
        const outgoingSlope = sphere ? -exitY / (1.94 - exit) : slope;
        path(0, -3.85, height - slope * (entry + 3.85), entry, height, '#b59c63');
        path(1, entry, height, exit, exitY, '#ffffff');
        path(2, exit, exitY, 3.9, exitY + outgoingSlope * (3.9 - exit), '#b59c63');
      }
    }
    wake();
  }

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let yaw = 0.34, pitch = 0.18, hovered = false, pinned = false;
  let drag = null, progress = 0, frame = 0, last = 0;
  function draw(time) {
    frame = 0;
    const target = hovered || pinned || drag ? 1 : 0;
    const step = reduced.matches ? 1 : Math.min(0.08, (time - last) / 1000 || 0.016) * 2.6;
    progress += Math.sign(target - progress) * Math.min(Math.abs(target - progress), step);
    last = time;
    const reveal = (mesh, fraction) => {
      mesh.visible = fraction > 0;
      mesh.scale.setScalar(THREE.MathUtils.clamp(fraction, 0.001, 1));
    };
    const stages = [progress * 4, (progress - 0.25) * 4, (progress - 0.5) * 2];
    beams.forEach((group, i) => group.forEach(mesh => reveal(mesh, stages[i])));
    rig.rotation.set(pitch, yaw, 0, 'YXZ');
    renderer.render(scene, camera);
    if (progress !== target) wake();
  }
  function wake() { if (!frame) frame = requestAnimationFrame(draw); }
  function resize() {
    const {width, height} = canvas.getBoundingClientRect();
    if (!width || !height) return;
    camera.top = 4.15 * height / width;
    camera.bottom = -camera.top;
    camera.left = -4.15;
    camera.right = 4.15;
    camera.position.z = 8;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    renderer.setSize(width, height, false);
    wake();
  }
  const ray = new THREE.Raycaster();
  function hit(event) {
    const box = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(2 * (event.clientX - box.left) / box.width - 1, 1 - 2 * (event.clientY - box.top) / box.height), camera);
    return ray.intersectObject(prism).length > 0;
  }
  function move(event) {
    if (drag && event.pointerId === drag.id) {
      const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
      drag.moved ||= Math.hypot(dx, dy) > 4;
      if (drag.moved) {
        yaw = drag.yaw + dx * 0.012;
        pitch = THREE.MathUtils.clamp(drag.pitch + dy * 0.012, -1.45, 1.45);
      }
    } else hovered = event.pointerType !== 'touch' && hit(event);
    wake();
  }
  function down(event) {
    if (event.button !== 0 || drag || !hit(event)) return;
    drag = {id:event.pointerId, x:event.clientX, y:event.clientY, pitch, yaw, moved:false};
    canvas.setPointerCapture(event.pointerId);
    wake();
  }
  function end(event) {
    if (event.pointerId !== drag?.id) return;
    if (event.type === 'pointerup' && !drag.moved) pinned = !pinned;
    drag = null;
    hovered = event.type === 'pointerup' && event.pointerType === 'mouse' && hit(event);
    wake();
  }
  function leave() { hovered = false; wake(); }
  function key(event) {
    switch (event.key) {
      case 'Enter': case ' ': pinned = !pinned; break;
      case 'ArrowLeft': yaw -= 0.15; break;
      case 'ArrowRight': yaw += 0.15; break;
      case 'ArrowUp': pitch = Math.max(-1.45, pitch - 0.15); break;
      case 'ArrowDown': pitch = Math.min(1.45, pitch + 0.15); break;
      default: return;
    }
    event.preventDefault(); wake();
  }
  const handlers = {pointermove:move, pointerdown:down, pointerup:end, pointercancel:end, lostpointercapture:end, pointerleave:leave, keydown:key};
  for (const [type, handler] of Object.entries(handlers)) canvas.addEventListener(type, handler);
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  setShape('Prism');
  resize();
  function dispose() {
    observer.disconnect();
    cancelAnimationFrame(frame);
    for (const [type, handler] of Object.entries(handlers)) canvas.removeEventListener(type, handler);
    scene.traverse(object => { object.geometry?.dispose(); object.material?.dispose(); });
    Object.values(geometries).filter(g => g !== prism.geometry).forEach(g => g.dispose());
    renderer.dispose();
  }
  return {setShape, setSource, dispose};
}
