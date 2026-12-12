import * as THREE from 'three';

const spectrum = ['#ff747a', '#ffab58', '#ffe36d', '#a9da81', '#6fcbea', '#aa86ef'];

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
  const glass = new THREE.ExtrudeGeometry(triangle, {depth: 1, bevelEnabled: false});
  glass.translate(0, 0, -0.5);
  const prism = new THREE.Mesh(glass, new THREE.MeshPhongMaterial({
    color: 0xb9a2f5, specular: 0xffffff, shininess: 95, opacity: 0.66,
    transparent: true, flatShading: true, depthWrite: false, side: THREE.DoubleSide
  }));
  rig.add(prism);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(glass), new THREE.LineBasicMaterial({color: 0x31283e}));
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
  const entryX = -1.3 * 1.55 / 2.7;
  const exitX = -entryX;
  const incoming = ribbon(-3.85, -0.38, 3.85 + entryX, 0.38, 0.08, 0.08, '#d0bf92');
  const through = ribbon(entryX, 0, exitX - entryX, 0, 0.08, 0.08, '#ffffff');
  const outgoing = spectrum.map((color, i) => {
    const offset = (2.5 - i) * 0.014;
    return ribbon(exitX, offset, 3.2, (2.5 - i) * 0.32, 0.014, 0.29, color);
  });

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
    reveal(incoming, progress * 4);
    reveal(through, (progress - 0.25) * 4);
    outgoing.forEach(mesh => reveal(mesh, (progress - 0.5) * 2));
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
  resize();
  return () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
    for (const [type, handler] of Object.entries(handlers)) canvas.removeEventListener(type, handler);
    scene.traverse(object => { object.geometry?.dispose(); object.material?.dispose(); });
    renderer.dispose();
  };
}
