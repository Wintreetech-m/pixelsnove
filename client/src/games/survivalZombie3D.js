import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { SURVIVAL_ACTIVE_LIMIT } from './survivalWaves.js';

export function createZombieModels(scene, worldWidth, worldHeight) {
  const root = new THREE.Group();
  const tilt = new THREE.Group();
  tilt.rotation.x = .215;
  root.add(tilt);
  const body = new THREE.Group();
  tilt.add(body);

  const sphere = new THREE.SphereGeometry(1, 14, 10);
  const box = new RoundedBoxGeometry(1, 1, 1, 2, .13);
  const rag = new THREE.ConeGeometry(1, 1, 4);
  const skin = new THREE.MeshStandardMaterial({ color: 0x558e78, roughness: .75 });
  const details = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .76 });
  const piles = new Map();
  const transform = new THREE.Object3D();

  function piece(joint, shape, color, position, size, rotation = [0, 0, 0]) {
    transform.position.set(...position);
    transform.scale.set(...size);
    transform.rotation.set(...rotation);
    transform.updateMatrix();
    // Use matching vertex attributes for all shapes, including the rounded boxes.
    const geometry = (shape.index ? shape.toNonIndexed() : shape.clone()).applyMatrix4(transform.matrix);
    geometry.deleteAttribute('uv');
    if (color !== null) {
      const tint = new THREE.Color(color);
      const values = new Float32Array(geometry.attributes.position.count * 3);
      for (let offset = 0; offset < values.length; offset += 3) tint.toArray(values, offset);
      geometry.setAttribute('color', new THREE.BufferAttribute(values, 3));
    }
    if (!piles.has(joint)) piles.set(joint, { skin: [], details: [] });
    piles.get(joint)[color === null ? 'skin' : 'details'].push(geometry);
  }

  const rust = 0x8c4126, rustDark = 0x633326, pants = 0x80622d, shadow = 0x285043;
  piece(body, sphere, rust, [0, 1.325, 0], [.342, .377, .208]);
  piece(body, sphere, rust, [0, 1.10, 0], [.352, .163, .192]);
  piece(body, sphere, rustDark, [.13, 1.18, .169], [.062, .10, .032], [0, 0, -.36]);
  piece(body, sphere, null, [.13, 1.195, .183], [.036, .06, .016], [0, 0, -.36]);
  piece(body, sphere, pants, [0, .935, 0], [.292, .162, .164]);
  for (const [i, x] of [-.25, -.103, .057, .205].entries()) {
    piece(body, rag, rust, [x, .99, .105], [.088, .13 + i % 2 * .075, .087], [0, .8, Math.PI + x]);
  }

  const head = new THREE.Group();
  head.position.set(0, 1.88, .045);
  body.add(head);
  piece(head, sphere, null, [0, .11, 0], [.373, .414, .323]);
  piece(head, sphere, null, [0, -.154, .089], [.262, .236, .235]);
  piece(head, sphere, 0x2e1b20, [0, -.179, .277], [.192, .149, .043]);
  piece(head, sphere, 0x925058, [-.027, -.25, .305], [.117, .052, .017]);
  piece(head, sphere, null, [0, -.289, .183], [.196, .075, .139]);
  for (const side of [-1, 1]) {
    piece(head, sphere, null, [side * .338, .008, .025], [.107, .139, .07], [0, 0, -side * .24]);
    piece(head, sphere, shadow, [side * .389, .012, .076], [.042, .076, .016], [0, 0, -side * .24]);
    piece(head, sphere, shadow, [side * .144, .094, .269], [.163, .189, .081]);
    piece(head, sphere, 0xf1e1ab, [side * .144, .091, .316], [.124, .143, .083]);
    piece(head, sphere, 0x151b19, [side * .144 - .024, .081, .389], [.035, .04, .014]);
    piece(head, sphere, 0xfcfae0, [side * .144 - .035, .097, .402], [.011, .011, .005]);
    piece(head, sphere, null, [side * .15, .234, .267], [.157, .051, .077], [0, 0, side * -.17]);
    piece(head, sphere, shadow, [side * .028, -.043, .312], [.018, .035, .009], [0, 0, side * .28]);
    piece(head, box, 0xd3c18b, [side * .072, -.097, .324], [.058, .068, .035], [0, 0, side * -.13]);
  }
  piece(head, box, 0xe4ce98, [.105, -.251, .31], [.052, .056, .034], [0, 0, -.17]);
  piece(head, sphere, 0x293b34, [-.107, .445, -.04], [.151, .067, .125], [0, 0, -.28]);
  piece(head, sphere, 0x293b34, [.024, .456, -.06], [.107, .056, .11], [0, 0, .31]);

  const arms = [-1, 1].map(side => {
    const arm = new THREE.Group();
    arm.position.set(side * .269, 1.47, .006);
    body.add(arm);
    piece(arm, sphere, rust, [side * .079, -.022, .044], [.146, .147, .147]);
    piece(arm, rag, rustDark, [side * .157, -.098, .092], [.096, .142, .091], [0, 0, side * 2.4]);
    piece(arm, sphere, null, [side * .209, -.088, .207], [.087, .094, .177], [.25, side * .4, 0]);
    piece(arm, sphere, null, [side * .246, -.083, .346], [.093, .064, .097], [.12, side * .24, 0]);
    for (let digit = 0; digit < 4; digit++) {
      const offset = (digit - 1.5) * .041;
      piece(arm, sphere, null, [side * .249 + offset, -.085 + digit * .014, .428], [.027, .033, .068], [.28, offset * 2, 0]);
    }
    return arm;
  });

  const legs = [-1, 1].map(side => {
    const leg = new THREE.Group();
    leg.position.set(side * .153, .924, 0);
    body.add(leg);
    piece(leg, sphere, pants, [0, -.176, .006], [.147, .246, .137], [0, 0, side * .085]);
    piece(leg, rag, pants, [side * .076, -.346, .052], [.09, .16, .074], [0, 0, Math.PI + side * .16]);
    piece(leg, sphere, null, [0, -.464, .024], [.087, .278, .088]);
    piece(leg, sphere, 0x533f34, [0, -.738, .016], [.109, .128, .112]);
    piece(leg, sphere, null, [0, -.818, .085], [.119, .077, .179]);
    return leg;
  });

  const batches = [];
  for (const [joint, groups] of piles) {
    for (const [type, parts] of Object.entries(groups)) {
      if (parts.length === 0) continue;
      const geometry = mergeGeometries(parts);
      parts.forEach(part => part.dispose());
      const mesh = new THREE.InstancedMesh(geometry, type === 'skin' ? skin : details, SURVIVAL_ACTIVE_LIMIT);
      mesh.count = 0;
      mesh.frustumCulled = false;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      scene.add(mesh);
      batches.push({ joint, mesh });
    }
  }
  [sphere, box, rag].forEach(shape => shape.dispose());

  let hue = null;
  return {
    update(enemies, player, clock, stage) {
      if (hue !== stage.hue) {
        hue = stage.hue;
        const original = new THREE.Color(0x558e78).getHSL({ h: 0, s: 0, l: 0 });
        skin.color.setHSL((original.h + 1 + hue / 360) % 1, original.s, original.l);
      }
      const count = Math.min(enemies.length, SURVIVAL_ACTIVE_LIMIT);
      for (let index = 0; index < count; index++) {
        const enemy = enemies[index];
        const step = Math.sin((clock - enemy.born) * (stage.speed / 8) + index * .5);
        root.position.set(enemy.x - worldWidth / 2, worldHeight / 2 - enemy.y - 3, 5);
        root.scale.setScalar(stage.scale * 448);
        body.position.y = .023 * Math.abs(step);
        const facing = Math.atan2(player.x - enemy.x, Math.abs(player.y - enemy.y) * .45 + 16);
        body.rotation.y = THREE.MathUtils.clamp(facing, -.93, .93);
        head.rotation.z = step * .05;
        arms.forEach((arm, i) => { arm.rotation.x = .12 * (i === 0 ? step : -step); });
        legs.forEach((leg, i) => { leg.rotation.x = .35 * (i === 0 ? step : -step); });
        root.updateMatrixWorld(true);
        for (const { joint, mesh } of batches) mesh.setMatrixAt(index, joint.matrixWorld);
      }
      for (const { mesh } of batches) {
        mesh.count = count;
        mesh.instanceMatrix.needsUpdate = true;
      }
    },
    destroy() {
      for (const { mesh } of batches) {
        mesh.geometry.dispose();
        mesh.dispose();
      }
      skin.dispose();
      details.dispose();
    },
  };
}
