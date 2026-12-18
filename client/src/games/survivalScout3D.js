import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createZombieModels } from './survivalZombie3D.js';

const scoutScale = 142 / 3.18;

function buildScout() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const alloy = color => new THREE.MeshStandardMaterial({ color, roughness: .57, metalness: .14 });
  const ivory = alloy(0xe0eae5), fabric = alloy(0x9fb3b6), teal = alloy(0x26999f);
  const dark = alloy(0x203037), trim = alloy(0x51656e), hair = alloy(0x513023);
  const skin = alloy(0xe9b195), lip = alloy(0x9b605b), white = alloy(0xfaf1e2);
  const cyan = new THREE.MeshStandardMaterial({ color: 0x7af4ff, emissive: 0x237e8a, emissiveIntensity: .65, roughness: .36 });
  const sphere = new THREE.SphereGeometry(1, 18, 12);
  const roundBox = new RoundedBoxGeometry(1, 1, 1, 3, .17);

  function part(parent, geometry, material, x, y, z, width, height, depth) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(width, height, depth);
    parent.add(mesh);
    return mesh;
  }
  const oval = (parent, material, x, y, z, rx, ry, rz) =>
    part(parent, sphere, material, x, y, z, rx, ry, rz);
  const box = (parent, material, x, y, z, width, height, depth) =>
    part(parent, roundBox, material, x, y, z, width, height, depth);
  function limb(parent, material, start, end, width, depth = width) {
    const from = new THREE.Vector3(...start), to = new THREE.Vector3(...end);
    const mid = from.clone().lerp(to, .5);
    const mesh = oval(parent, material, mid.x, mid.y, mid.z, width, from.distanceTo(to) * .58, depth);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.sub(from).normalize());
    return mesh;
  }

  oval(body, ivory, 0, 1.54, 0, .278, .324, .167);
  oval(body, ivory, 0, 1.31, 0, .198, .23, .142);
  oval(body, fabric, 0, 1.13, 0, .222, .157, .146);
  oval(body, teal, 0, 1.79, 0, .139, .104, .124);
  oval(body, skin, 0, 1.86, 0, .083, .11, .082);
  box(body, dark, 0, 1.175, 0, .425, .057, .285);
  box(body, trim, -.02, 1.176, .151, .101, .078, .031);
  box(body, dark, 0, 1.51, .162, .019, .39, .017);
  box(body, teal, 0, 1.55, -.212, .33, .43, .21);
  box(body, dark, 0, 1.54, -.326, .28, .33, .048);
  box(body, cyan, 0, 1.63, -.357, .163, .022, .012);

  for (const side of [-1, 1]) {
    oval(body, teal, side * .177, 1.465, .088, .057, .258, .069).rotation.z = side * -.16;
    box(body, dark, side * .128, 1.585, .135, .05, .33, .032).rotation.z = side * -.18;
    box(body, trim, side * .137, 1.47, .168, .056, .07, .024);
    box(body, ivory, side * .144, 1.658, .15, .099, .037, .022);
  }

  const head = new THREE.Group();
  head.position.y = 2.09;
  body.add(head);
  oval(head, hair, 0, .025, -.038, .17, .218, .151);
  oval(head, skin, 0, -.029, .058, .132, .173, .115);
  oval(head, skin, 0, -.074, .167, .029, .036, .03);
  oval(head, lip, 0, -.129, .148, .035, .012, .014);
  const ponytail = new THREE.Group();
  ponytail.position.set(0, .108, -.169);
  head.add(ponytail);
  oval(ponytail, teal, 0, 0, .01, .058, .059, .039);
  limb(ponytail, hair, [0, 0, -.015], [.068, -.171, -.116], .088, .066);
  limb(ponytail, hair, [.067, -.111, -.092], [.107, -.289, -.145], .057, .041);
  for (const side of [-1, 1]) {
    oval(head, skin, side * .13, -.041, .053, .025, .041, .029);
    oval(head, hair, side * .112, .077, .105, .044, .109, .053).rotation.z = side * -.32;
    oval(head, white, side * .054, -.027, .158, .033, .018, .011);
    oval(head, dark, side * .053, -.026, .17, .012, .015, .006);
    oval(head, hair, side * .054, .004, .155, .036, .008, .012).rotation.z = side * -.12;
    box(head, ivory, side * .067, .133, .102, .119, .072, .066).rotation.z = side * .1;
    box(head, dark, side * .067, .135, .140, .09, .047, .023);
    box(head, cyan, side * .068, .146, .153, .059, .01, .009);
  }
  box(head, trim, 0, .13, .125, .035, .026, .03);

  const carbine = new THREE.Group();
  carbine.position.set(.09, 1.48, .35);
  body.add(carbine);
  box(carbine, dark, 0, .035, .207, .127, .105, .59);
  box(carbine, ivory, 0, .058, .264, .141, .08, .326);
  box(carbine, trim, 0, .04, .548, .073, .069, .155);
  box(carbine, dark, 0, .1, .133, .06, .057, .132);
  box(carbine, cyan, .072, .061, .267, .009, .015, .201);
  box(carbine, dark, 0, -.05, .193, .059, .127, .109).rotation.x = -.19;

  for (const side of [-1, 1]) {
    const shoulder = [side * .255, 1.68, 0], elbow = [side * .28, 1.43, .14];
    const wrist = side === 1 ? [.093, 1.425, .449] : [.048, 1.447, .653];
    limb(body, ivory, shoulder, elbow, .087);
    limb(body, ivory, elbow, wrist, .07);
    oval(body, teal, ...shoulder, .097, .103, .106);
    oval(body, dark, ...wrist, .058, .057, .062);
  }

  const legs = [-1, 1].map(side => {
    const hip = new THREE.Group(), knee = new THREE.Group();
    hip.position.set(side * .116, 1.13, 0);
    knee.position.y = -.46;
    body.add(hip);
    hip.add(knee);
    oval(hip, ivory, 0, -.217, 0, .109, .277, .102);
    box(hip, fabric, side * .071, -.189, .048, .105, .15, .096);
    oval(knee, dark, 0, -.006, .071, .095, .106, .064);
    oval(knee, teal, 0, -.035, .111, .053, .045, .024);
    oval(knee, ivory, 0, -.226, 0, .076, .242, .078);
    box(knee, ivory, 0, -.443, .019, .149, .174, .164);
    box(knee, ivory, 0, -.494, .079, .162, .121, .28);
    box(knee, dark, 0, -.552, .077, .169, .036, .282);
    box(knee, teal, side * .075, -.476, .091, .017, .045, .1);
    return { hip, knee };
  });

  return { root, body, legs, carbine, ponytail };
}

export function createSurvivalScout(gameCanvas, worldWidth, worldHeight, onContextLost) {
  const output = document.createElement('canvas');
  const context = output.getContext('webgl2', { alpha: true, antialias: true });
  if (!context) return null;

  const renderer = new THREE.WebGLRenderer({ canvas: output, context, alpha: true, antialias: true });
  renderer.setClearColor(0, 0);
  const pixelRatio = () => Math.min(window.devicePixelRatio || 1, 3);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-worldWidth / 2, worldWidth / 2, worldHeight / 2, -worldHeight / 2, .1, 1000);
  camera.position.z = 500;
  const model = buildScout();
  const scout = new THREE.Group();
  scout.rotation.x = .215;
  scout.scale.setScalar(scoutScale);
  scout.add(model.root);
  scene.add(scout);
  const zombies = createZombieModels(scene, worldWidth, worldHeight);
  scene.add(new THREE.HemisphereLight(0xe6f9ff, 0x637682, 2.2));
  const key = new THREE.DirectionalLight(0xffeddb, 2.8);
  key.position.set(2, 4, 6);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x63dcff, 1.7);
  rim.position.set(-2, 3, -4);
  scene.add(rim);

  const host = gameCanvas.parentElement;
  const viewport = document.createElement('div');
  const actor = document.createElement('div');
  viewport.className = 'survival-scout-viewport';
  viewport.setAttribute('aria-hidden', 'true');
  actor.className = 'survival-scout-model';
  actor.append(output);
  viewport.append(actor);
  host.append(viewport);

  let phase = 0, recoil = 0, facing = .95;

  function resize(redraw = true) {
    const view = gameCanvas.getBoundingClientRect(), origin = host.getBoundingClientRect();
    const scale = Math.min(view.width / worldWidth, view.height / worldHeight);
    const width = worldWidth * scale, height = worldHeight * scale;
    viewport.style.left = `${view.left - origin.left + (view.width - width) / 2}px`;
    viewport.style.top = `${view.top - origin.top + (view.height - height) / 2}px`;
    viewport.style.width = `${width}px`;
    viewport.style.height = `${height}px`;
    renderer.setDrawingBufferSize(Math.max(1, Math.ceil(width)), Math.max(1, Math.ceil(height)), pixelRatio());
    if (redraw) renderer.render(scene, camera);
  }
  const observer = new ResizeObserver(resize);
  observer.observe(gameCanvas);
  observer.observe(host);
  output.addEventListener('webglcontextlost', onContextLost, { once: true });
  resize();

  return {
    fire() { recoil = 1; },
    update(frame, dt) {
      scout.position.set(frame.x - worldWidth / 2, worldHeight / 2 - frame.y - 3, 20);
      scout.visible = frame.alpha > .5;
      const desired = frame.left ? -.95 : .95;
      facing = THREE.MathUtils.lerp(facing, desired, dt ? Math.min(1, dt * 19) : 1);
      model.root.rotation.y = facing;
      phase = frame.moving ? phase + dt * 13 : 0;
      const step = Math.sin(phase);
      model.body.position.y = frame.moving ? .035 * Math.abs(step) : 0;
      model.legs.forEach(({ hip, knee }, i) => {
        const stride = i === 0 ? step : -step;
        hip.rotation.x = .32 * stride;
        knee.rotation.x = .44 * Math.max(0, -stride);
      });
      model.ponytail.rotation.y = step * .14;
      model.carbine.position.z = .35 - recoil * .048;
      recoil = Math.max(0, recoil - dt * 10);
      zombies.update(frame.enemies, frame, frame.clock, frame.stage);
      if (renderer.getPixelRatio() !== pixelRatio()) resize(false);
      renderer.render(scene, camera);
    },
    destroy() {
      observer.disconnect();
      output.removeEventListener('webglcontextlost', onContextLost);
      viewport.remove();
      const geometries = new Set(), materials = new Set();
      model.root.traverse(object => {
        if (!object.isMesh) return;
        geometries.add(object.geometry);
        materials.add(object.material);
      });
      geometries.forEach(geometry => geometry.dispose());
      materials.forEach(material => material.dispose());
      zombies.destroy();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
