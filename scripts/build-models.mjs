/**
 * §66.1: builds the original 3D character models (GLB) from primitives.
 * No third-party assets are downloaded — every character is constructed
 * here from boxes, spheres, capsules and cylinders, in one shared style.
 *
 * Run: node scripts/build-models.mjs
 * Output: src/assets/models/<characterId>.glb (each well under 1 MB)
 */
import { createWriteStream, mkdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = join(__dirname, '..', 'src', 'assets', 'models');
mkdirSync(OUT_DIR, { recursive: true });

// GLTFExporter uses FileReader in Node; provide a minimal polyfill.
if (typeof globalThis.FileReader === 'undefined') {
  globalThis.FileReader = class FileReader {
    readAsArrayBuffer(blob) {
      blob.arrayBuffer().then((buf) => {
        this.result = buf;
        if (typeof this.onloadend === 'function') this.onloadend();
      });
    }
  };
}

const mat = (color, opts = {}) =>
  new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.7,
    metalness: opts.metalness ?? 0.05,
    flatShading: !!opts.flatShading,
  });

function mesh(geometry, material, name, position = [0, 0, 0], scale = [1, 1, 1], rotation = [0, 0, 0]) {
  const m = new THREE.Mesh(geometry, material);
  m.name = name;
  m.position.set(...position);
  m.scale.set(...scale);
  m.rotation.set(...rotation);
  return m;
}

function part(name, position, children) {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(...position);
  for (const child of children) g.add(child);
  return g;
}

/** Named anchor node on the head where hats/headwear are positioned. */
function addHatAnchor(head, y = 0.36) {
  const anchor = new THREE.Group();
  anchor.name = 'hat-anchor';
  anchor.position.set(0, y, 0);
  head.add(anchor);
  return anchor;
}

const SPHERE = new THREE.SphereGeometry(1, 24, 18);
const BOX = new THREE.BoxGeometry(1, 1, 1);
const CYL = new THREE.CylinderGeometry(1, 1, 1, 18);
const CONE = new THREE.ConeGeometry(1, 1, 18);

function makeCharacter(characterId) {
  const root = new THREE.Group();
  root.name = `character-${characterId}`;
  root.userData.characterId = characterId;

  const addCommon = (parts) => {
    for (const p of parts) root.add(p);
    return root;
  };

  if (characterId === 'bear' || characterId === 'fox') {
    const fox = characterId === 'fox';
    const mainColor = fox ? '#e07b39' : '#a06a42';
    const darkColor = fox ? '#c45f22' : '#8b5e3c';
    const lightColor = fox ? '#fff7ea' : '#f3d9b8';
    const furMain = mat(mainColor);
    const furDark = mat(darkColor);
    const furLight = mat(lightColor);
    const eyeMat = mat('#241d4f', { roughness: 0.3 });
    const whiteMat = mat('#ffffff', { roughness: 0.3 });
    const scale = fox ? 0.92 : 1;

    const head = part('head', [0, 2.08 * scale, 0], [
      mesh(SPHERE, furMain, 'fur-head', [0, 0.02, 0], [0.38 * scale, 0.36 * scale, 0.36 * scale]),
      mesh(SPHERE, furMain, 'fur-ear-l', [-0.27 * scale, 0.31 * scale, 0], [0.14, 0.14, 0.08]),
      mesh(SPHERE, furMain, 'fur-ear-r', [0.27 * scale, 0.31 * scale, 0], [0.14, 0.14, 0.08]),
      mesh(SPHERE, furLight, 'fur-snout', [0, -0.07, 0.31 * scale], [0.17 * scale, 0.13 * scale, 0.12 * scale]),
      mesh(SPHERE, eyeMat, 'eye-l', [-0.13 * scale, 0.08, 0.33 * scale], [0.045, 0.055, 0.03]),
      mesh(SPHERE, eyeMat, 'eye-r', [0.13 * scale, 0.08, 0.33 * scale], [0.045, 0.055, 0.03]),
      mesh(SPHERE, eyeMat, 'nose', [0, -0.03, 0.42 * scale], [0.045, 0.035, 0.035]),
      mesh(SPHERE, whiteMat, 'eye-glint-l', [-0.14 * scale, 0.1, 0.355 * scale], [0.015, 0.015, 0.01]),
      mesh(SPHERE, whiteMat, 'eye-glint-r', [0.12 * scale, 0.1, 0.355 * scale], [0.015, 0.015, 0.01]),
    ]);
    if (fox) {
      // Pointed fox ears.
      head.add(mesh(CONE, furDark, 'fur-ear-tip-l', [-0.27, 0.36, 0], [0.12, 0.2, 0.08], [0, 0, 0.25]));
      head.add(mesh(CONE, furDark, 'fur-ear-tip-r', [0.27, 0.36, 0], [0.12, 0.2, 0.08], [0, 0, -0.25]));
    }
    const torso = part('torso', [0, 1.34 * scale, 0], [
      mesh(SPHERE, furMain, 'fur-torso', [0, 0, 0], [0.38 * scale, 0.4 * scale, 0.27 * scale]),
      mesh(SPHERE, furLight, 'fur-belly', [0, -0.05, 0.18 * scale], [0.25 * scale, 0.27 * scale, 0.14 * scale]),
      mesh(CYL, furMain, 'fur-arm-l', [-0.44 * scale, 0.06, 0], [0.1, 0.5, 0.1], [0, 0, -0.28]),
      mesh(CYL, furMain, 'fur-arm-r', [0.44 * scale, 0.06, 0], [0.1, 0.5, 0.1], [0, 0, 0.28]),
      mesh(SPHERE, furMain, 'fur-hand-l', [-0.52 * scale, -0.2 * scale, 0.02], [0.11 * scale, 0.11 * scale, 0.11 * scale]),
      mesh(SPHERE, furMain, 'fur-hand-r', [0.52 * scale, -0.2 * scale, 0.02], [0.11 * scale, 0.11 * scale, 0.11 * scale]),
    ]);
    addHatAnchor(head, 0.36 * scale);
    if (fox) {
      torso.add(mesh(CYL, furMain, 'fur-tail', [0.36, -0.25, -0.18], [0.14, 0.5, 0.14], [0.5, 0, -0.6]));
      torso.add(mesh(SPHERE, furLight, 'fur-tail-tip', [0.5, -0.48, -0.32], [0.11, 0.15, 0.11]));
    }
    const legs = part('legs', [0, 0.68 * scale, 0], [
      mesh(CYL, furDark, 'fur-leg-l', [-0.17 * scale, 0, 0], [0.13 * scale, 0.52 * scale, 0.13 * scale]),
      mesh(CYL, furDark, 'fur-leg-r', [0.17 * scale, 0, 0], [0.13 * scale, 0.52 * scale, 0.13 * scale]),
    ]);
    const feet = part('feet', [0, 0.2 * scale, 0], [
      mesh(SPHERE, furDark, 'fur-foot-l', [-0.18 * scale, 0, 0.07], [0.16 * scale, 0.1 * scale, 0.23 * scale]),
      mesh(SPHERE, furDark, 'fur-foot-r', [0.18 * scale, 0, 0.07], [0.16 * scale, 0.1 * scale, 0.23 * scale]),
    ]);
    return addCommon([head, torso, legs, feet]);
  }

  if (characterId === 'robot') {
    const metal = mat('#b9c4d6', { roughness: 0.35, metalness: 0.5 });
    const darkMetal = mat('#7d8aa0', { roughness: 0.4, metalness: 0.5 });
    const cyan = mat('#3ec1d3', { roughness: 0.25 });
    const pink = mat('#ff8fab', { roughness: 0.4 });
    const yellow = mat('#ffd166', { roughness: 0.4 });
    const head = part('head', [0, 2.08, 0], [
      mesh(BOX, metal, 'robot-head', [0, 0, 0], [0.72, 0.58, 0.56]),
      mesh(CYL, cyan, 'robot-eye-l', [-0.16, 0.06, 0.285], [0.07, 0.04, 0.07], [Math.PI / 2, 0, 0]),
      mesh(CYL, cyan, 'robot-eye-r', [0.16, 0.06, 0.285], [0.07, 0.04, 0.07], [Math.PI / 2, 0, 0]),
      mesh(BOX, darkMetal, 'robot-mouth', [0, -0.14, 0.29], [0.24, 0.04, 0.03]),
      mesh(CYL, darkMetal, 'robot-antenna', [0, 0.4, 0], [0.025, 0.22, 0.025]),
      mesh(SPHERE, pink, 'robot-antenna-tip', [0, 0.53, 0], [0.06, 0.06, 0.06]),
    ]);
    const torso = part('torso', [0, 1.32, 0], [
      mesh(BOX, metal, 'robot-torso', [0, 0, 0], [0.76, 0.72, 0.46]),
      mesh(BOX, darkMetal, 'robot-chest-frame', [0, 0.05, 0.235], [0.34, 0.28, 0.03]),
      mesh(SPHERE, yellow, 'robot-chest-light', [0, 0.05, 0.26], [0.1, 0.1, 0.04]),
      mesh(CYL, darkMetal, 'robot-arm-l', [-0.48, 0.02, 0], [0.1, 0.55, 0.1], [0, 0, -0.18]),
      mesh(CYL, darkMetal, 'robot-arm-r', [0.48, 0.02, 0], [0.1, 0.55, 0.1], [0, 0, 0.18]),
      mesh(SPHERE, metal, 'robot-hand-l', [-0.54, -0.28, 0], [0.12, 0.12, 0.12]),
      mesh(SPHERE, metal, 'robot-hand-r', [0.54, -0.28, 0], [0.12, 0.12, 0.12]),
    ]);
    addHatAnchor(head, 0.36);
    const legs = part('legs', [0, 0.66, 0], [
      mesh(BOX, darkMetal, 'robot-leg-l', [-0.2, 0, 0], [0.24, 0.56, 0.28]),
      mesh(BOX, darkMetal, 'robot-leg-r', [0.2, 0, 0], [0.24, 0.56, 0.28]),
      mesh(BOX, metal, 'robot-knee-l', [-0.2, 0.02, 0.15], [0.18, 0.12, 0.03]),
      mesh(BOX, metal, 'robot-knee-r', [0.2, 0.02, 0.15], [0.18, 0.12, 0.03]),
    ]);
    const feet = part('feet', [0, 0.17, 0], [
      mesh(BOX, darkMetal, 'robot-foot-l', [-0.2, 0, 0.07], [0.27, 0.2, 0.48]),
      mesh(BOX, darkMetal, 'robot-foot-r', [0.2, 0, 0.07], [0.27, 0.2, 0.48]),
    ]);
    return addCommon([head, torso, legs, feet]);
  }

  // boy / girl — original simple figures, shared skeleton.
  const girl = characterId === 'girl';
  const skin = mat(girl ? '#f2c79b' : '#f7d9b0');
  const hair = mat(girl ? '#6d4226' : '#3d2c1e');
  const eyeMat = mat('#241d4f', { roughness: 0.3 });
  const shirtBase = mat(girl ? '#ff8fab' : '#5b9bd5');
  const pantsBase = mat(girl ? '#7a5fd0' : '#3b6ea5');
  const shoeBase = mat('#6b4a3a');

  const head = part('head', [0, 2.06, 0], [
    mesh(SPHERE, skin, 'skin-head', [0, 0, 0], [0.34, 0.37, 0.33]),
    mesh(SPHERE, hair, 'hair-top', [0, 0.14, -0.02], [0.36, 0.3, 0.35]),
    mesh(SPHERE, eyeMat, 'eye-l', [-0.12, 0.02, 0.31], [0.04, 0.045, 0.025]),
    mesh(SPHERE, eyeMat, 'eye-r', [0.12, 0.02, 0.31], [0.04, 0.045, 0.025]),
    mesh(SPHERE, skin, 'nose', [0, -0.05, 0.34], [0.04, 0.04, 0.04]),
  ]);
  if (girl) {
    head.add(mesh(SPHERE, hair, 'hair-pigtail-l', [-0.36, 0.03, 0], [0.13, 0.2, 0.12]));
    head.add(mesh(SPHERE, hair, 'hair-pigtail-r', [0.36, 0.03, 0], [0.13, 0.2, 0.12]));
    head.add(mesh(SPHERE, hair, 'hair-fringe', [0, 0.13, 0.25], [0.3, 0.12, 0.12]));
  } else {
    head.add(mesh(SPHERE, hair, 'hair-fringe', [0, 0.18, 0.24], [0.26, 0.1, 0.12]));
  }

  addHatAnchor(head, 0.36);
  const torso = part('torso', [0, 1.32, 0], [
    mesh(CYL, shirtBase, 'body-torso', [0, 0, 0], [0.3, 0.72, 0.22]),
    mesh(CYL, skin, 'arm-l', [-0.37, 0.02, 0], [0.085, 0.58, 0.085], [0, 0, -0.2]),
    mesh(CYL, skin, 'arm-r', [0.37, 0.02, 0], [0.085, 0.58, 0.085], [0, 0, 0.2]),
    mesh(SPHERE, skin, 'hand-l', [-0.42, -0.3, 0], [0.09, 0.09, 0.09]),
    mesh(SPHERE, skin, 'hand-r', [0.42, -0.3, 0], [0.09, 0.09, 0.09]),
  ]);
  const legs = part('legs', [0, 0.66, 0], [
    mesh(CYL, pantsBase, 'leg-l', [-0.16, 0, 0], [0.12, 0.58, 0.12]),
    mesh(CYL, pantsBase, 'leg-r', [0.16, 0, 0], [0.12, 0.58, 0.12]),
  ]);
  const feet = part('feet', [0, 0.17, 0], [
    mesh(SPHERE, shoeBase, 'foot-l', [-0.17, 0, 0.06], [0.14, 0.09, 0.22]),
    mesh(SPHERE, shoeBase, 'foot-r', [0.17, 0, 0.06], [0.14, 0.09, 0.22]),
  ]);
  return addCommon([head, torso, legs, feet]);
}

const exporter = new GLTFExporter();

for (const id of ['bear', 'boy', 'girl', 'fox', 'robot']) {
  const root = makeCharacter(id);
  const result = await exporter.parseAsync(root, { binary: true });
  const buffer = Buffer.from(result);
  const file = join(OUT_DIR, `${id}.glb`);
  await new Promise((resolve, reject) => {
    const ws = createWriteStream(file);
    ws.on('finish', resolve);
    ws.on('error', reject);
    ws.end(buffer);
  });
  const size = statSync(file).size;
  if (size > 1024 * 1024) throw new Error(`${id}.glb is ${size} bytes (>1MB)`);
  console.log(`${id}.glb: ${size} bytes`);
}
