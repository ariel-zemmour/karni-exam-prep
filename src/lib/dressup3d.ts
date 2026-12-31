import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  ACCESSORIES,
  FUR_COLORS,
  HATS,
  PANTS,
  SHIRTS,
  SHOES,
  type ClothingPart,
  type DressupItemDef,
} from '../components/BearLayers';
import type { BearOutfit, CharacterId } from './storage';

/**
 * §66.3/§66.4: scene-graph manager for the 3D dress-up preview.
 * Kept free of DOM/WebGL APIs so the model switching, disposal and
 * clothing attachment logic can be unit tested in Node/jsdom.
 */

export const CHARACTER_PARTS: ClothingPart[] = ['head', 'torso', 'legs', 'feet'];

export const DEFAULT_VIEW_DISTANCE = 4.5;

export function normalizeDeg(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

export function clampViewValue(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

/** Duration of the clickable 360° full-turn animation. */
export const FULL_TURN_MS = 700;

/**
 * Smooth full turn: starts at `startDeg`, passes through start+180° at the
 * midpoint and returns to the same normalized angle after one full 360° turn.
 */
export function fullTurnYaw(startDeg: number, progress: number): number {
  const p = Math.min(1, Math.max(0, progress));
  const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
  return normalizeDeg(startDeg + 360 * eased);
}

/**
 * §66.2 pure rotation/zoom state used by the 3D preview and unit tests.
 * Horizontal yaw is free (wraps at 360°); camera pitch is clamped so the
 * model cannot flip upside down. Releasing the pointer stops rotation.
 */
export class RotationController {
  yaw = 0;
  pitch = 0;
  distance = DEFAULT_VIEW_DISTANCE;
  dragging = false;
  private lastX = 0;
  private lastY = 0;

  pointerDown(x: number, y: number) {
    this.dragging = true;
    this.lastX = x;
    this.lastY = y;
  }

  pointerMove(x: number, y: number): boolean {
    if (!this.dragging) return false;
    const dx = x - this.lastX;
    const dy = y - this.lastY;
    this.lastX = x;
    this.lastY = y;
    if (dx !== 0) this.yaw = normalizeDeg(this.yaw + dx * 0.6);
    if (dy !== 0) this.pitch = clampViewValue(this.pitch + dy * 0.004, -0.5, 0.6);
    return true;
  }

  pointerUp() {
    this.dragging = false;
  }

  rotateBy(deg: number) {
    this.yaw = normalizeDeg(this.yaw + deg);
  }

  wheelZoom(deltaY: number) {
    this.distance = clampViewValue(this.distance + deltaY * 0.0025, 2.8, 6.5);
  }

  reset() {
    this.yaw = 0;
    this.pitch = 0;
    this.distance = DEFAULT_VIEW_DISTANCE;
  }
}

export type ClothingSlot = 'fur' | 'hat' | 'accessory' | 'shirt' | 'pants' | 'shoes';

const ALL_CHARACTERS: CharacterId[] = ['bear', 'boy', 'girl', 'fox', 'robot'];

export function itemFitsCharacter(item: DressupItemDef, character: CharacterId): boolean {
  return !item.fits || item.fits.includes(character);
}

function itemDefsFor(slot: ClothingSlot): DressupItemDef[] {
  switch (slot) {
    case 'fur':
      return FUR_COLORS;
    case 'hat':
      return HATS;
    case 'accessory':
      return ACCESSORIES;
    case 'shirt':
      return SHIRTS;
    case 'pants':
      return PANTS;
    case 'shoes':
      return SHOES;
  }
}

export function outfitValueFor(outfit: BearOutfit, slot: ClothingSlot): string {
  switch (slot) {
    case 'fur':
      return outfit.fur;
    case 'hat':
      return outfit.hat;
    case 'accessory':
      return outfit.accessory;
    case 'shirt':
      return outfit.shirt;
    case 'pants':
      return outfit.pants;
    case 'shoes':
      return outfit.shoes ?? 'classic';
  }
}

export function findItemDef(slot: ClothingSlot, id: string): DressupItemDef | undefined {
  return itemDefsFor(slot).find((d) => d.id === id);
}

export function disposeObject3D(root: THREE.Object3D): { geometries: number; materials: number } {
  let geometries = 0;
  let materials = 0;
  const disposedMaterials = new Set<THREE.Material>();
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
      geometries += 1;
    }
    const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
    const list = Array.isArray(mat) ? mat : mat ? [mat] : [];
    for (const m of list) {
      if (!disposedMaterials.has(m)) {
        disposedMaterials.add(m);
        m.dispose();
        materials += 1;
      }
    }
  });
  return { geometries, materials };
}

export async function parseCharacterGlb(buffer: ArrayBuffer): Promise<THREE.Group> {
  const loader = new GLTFLoader();
  const gltf = await new Promise<{ scene: THREE.Group }>((resolve, reject) => {
    loader.parse(buffer, '', resolve, reject);
  });
  return gltf.scene;
}

export async function loadCharacterModel(url: string): Promise<THREE.Group> {
  const loader = new GLTFLoader();
  return new Promise<THREE.Group>((resolve, reject) => {
    loader.load(url, (gltf) => resolve(gltf.scene), undefined, reject);
  });
}

export interface AttachedItem {
  slot: ClothingSlot;
  itemId: string;
  part: ClothingPart;
  node: THREE.Object3D;
}

function material(color: string, opts: { opacity?: number; roughness?: number; metalness?: number } = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.65,
    metalness: opts.metalness ?? 0.05,
    transparent: opts.opacity !== undefined,
    opacity: opts.opacity ?? 1,
  });
}

function addMesh(
  group: THREE.Group,
  geometry: THREE.BufferGeometry,
  color: string,
  position: [number, number, number],
  scale: [number, number, number] = [1, 1, 1],
  rotation: [number, number, number] = [0, 0, 0],
  opts: { opacity?: number; roughness?: number; metalness?: number } = {},
): THREE.Mesh {
  const m = new THREE.Mesh(geometry, material(color, opts));
  m.position.set(...position);
  m.scale.set(...scale);
  m.rotation.set(...rotation);
  group.add(m);
  return m;
}

function shirtColor(shirt: string): string {
  switch (shirt) {
    case 'royal-kit':
      return '#ffffff';
    case 'lab':
      return '#f8fafc';
    case 'space':
      return '#dfe6ee';
    case 'hero':
      return '#3b6fe0';
    case 'sailor':
      return '#ffffff';
    case 'hoodie':
      return '#7a5fd0';
    case 'explorer':
      return '#8a6d3b';
    case 'tuxedo':
      return '#241d4f';
    case 'tiedye':
      return '#ff8fab';
    case 'classic':
    default:
      return '#e8dcc3';
  }
}

function pantsColor(pants: string): string {
  switch (pants) {
    case 'royal-kit':
      return '#ffffff';
    case 'jeans':
      return '#3b6ea5';
    case 'space':
      return '#b9c4d6';
    case 'cargo':
      return '#8a6d3b';
    case 'sport':
      return '#5b4bdb';
    case 'scientist':
      return '#d8dee9';
    case 'tuxedo':
      return '#241d4f';
    case 'pajama':
      return '#2f3e7a';
    case 'rainbow':
      return '#ff8fab';
    case 'classic':
    default:
      return '#a06a42';
  }
}

function shoesColor(shoes: string): string {
  switch (shoes) {
    case 'sport':
      return '#e63946';
    case 'boots':
      return '#7a4a21';
    case 'sneakers':
      return '#3ec1d3';
    case 'sandals':
      return '#c99a5b';
    case 'classic':
    default:
      return '#8b5e3c';
  }
}

/** Builds the replacement mesh group for one clothing slot. */
export function buildClothingGroup(slot: ClothingSlot, itemId: string): THREE.Group | null {
  const group = new THREE.Group();
  group.name = `clothing-${slot}`;
  group.userData.slot = slot;
  group.userData.itemId = itemId;

  if (slot === 'shirt') {
    if (itemId === 'none') return null;
    const color = shirtColor(itemId);
    const body = new THREE.CylinderGeometry(0.35, 0.4, 0.64, 20);
    addMesh(group, body, color, [0, 0.01, 0], [1, 1, 0.8]);
    if (itemId === 'royal-kit') {
      addMesh(group, new THREE.CylinderGeometry(0.16, 0.2, 0.08, 16), '#14532d', [0, 0.33, 0.05]);
      addMesh(group, new THREE.BoxGeometry(0.05, 0.5, 0.03), '#8e2a3c', [-0.24, 0.02, 0.29], [1, 1, 1], [0, 0, 0.08]);
      addMesh(group, new THREE.BoxGeometry(0.05, 0.5, 0.03), '#8e2a3c', [0.24, 0.02, 0.29], [1, 1, 1], [0, 0, -0.08]);
      addMesh(group, new THREE.BoxGeometry(0.11, 0.11, 0.04), '#d4af37', [0.16, 0.09, 0.3], [1, 1, 1], [0, 0, Math.PI / 4]);
    } else if (itemId === 'lab') {
      addMesh(group, new THREE.BoxGeometry(0.045, 0.58, 0.03), '#b9c4d6', [0, 0.02, 0.3]);
      addMesh(group, new THREE.BoxGeometry(0.16, 0.12, 0.04), '#e8eef7', [0.14, -0.12, 0.3]);
    } else if (itemId === 'space') {
      addMesh(group, new THREE.BoxGeometry(0.26, 0.18, 0.05), '#7db8dd', [0, 0.05, 0.3]);
      addMesh(group, new THREE.SphereGeometry(0.035, 10, 8), '#e63946', [-0.07, 0.08, 0.34]);
      addMesh(group, new THREE.SphereGeometry(0.035, 10, 8), '#ffd166', [0.07, 0.08, 0.34]);
    } else if (itemId === 'hero') {
      addMesh(group, new THREE.BoxGeometry(0.15, 0.15, 0.04), '#ffd166', [0, 0.05, 0.31], [1, 1, 1], [0, 0, Math.PI / 4]);
    } else if (itemId === 'sailor') {
      for (const y of [0.16, 0, -0.16]) {
        addMesh(group, new THREE.TorusGeometry(0.37, 0.035, 8, 24), '#2f6fb2', [0, y, 0], [1, 1, 0.8], [Math.PI / 2, 0, 0]);
      }
    } else if (itemId === 'hoodie') {
      addMesh(group, new THREE.SphereGeometry(0.23, 16, 12), '#5b4bdb', [0, 0.3, -0.16], [1.1, 0.7, 0.7]);
      addMesh(group, new THREE.BoxGeometry(0.3, 0.16, 0.04), '#5b4bdb', [0, -0.12, 0.3]);
    } else if (itemId === 'explorer') {
      addMesh(group, new THREE.BoxGeometry(0.17, 0.15, 0.04), '#6d5228', [-0.16, 0.02, 0.32]);
      addMesh(group, new THREE.BoxGeometry(0.17, 0.15, 0.04), '#6d5228', [0.16, 0.02, 0.32]);
    } else if (itemId === 'tuxedo') {
      addMesh(group, new THREE.BoxGeometry(0.2, 0.44, 0.03), '#ffffff', [0, 0.04, 0.3]);
      addMesh(group, new THREE.BoxGeometry(0.07, 0.18, 0.04), '#241d4f', [0, 0.14, 0.33], [1, 1, 1], [0, 0, Math.PI / 4]);
    } else if (itemId === 'tiedye') {
      addMesh(group, new THREE.SphereGeometry(0.1, 12, 10), '#ffd166', [-0.15, 0.12, 0.29]);
      addMesh(group, new THREE.SphereGeometry(0.12, 12, 10), '#7bf1a8', [0.13, -0.05, 0.29]);
      addMesh(group, new THREE.SphereGeometry(0.08, 12, 10), '#7db8dd', [-0.02, -0.2, 0.3]);
    }
    return group;
  }

  if (slot === 'pants') {
    if (itemId === 'none') return null;
    const color = pantsColor(itemId);
    const legGeo = new THREE.CylinderGeometry(0.135, 0.14, 0.52, 16);
    addMesh(group, legGeo, color, [-0.17, 0.0, 0]);
    addMesh(group, legGeo.clone(), color, [0.17, 0.0, 0]);
    if (itemId === 'royal-kit') {
      addMesh(group, new THREE.BoxGeometry(0.035, 0.42, 0.03), '#8e2a3c', [-0.21, 0.01, 0.12]);
      addMesh(group, new THREE.BoxGeometry(0.035, 0.42, 0.03), '#8e2a3c', [0.21, 0.01, 0.12]);
      addMesh(group, new THREE.CylinderGeometry(0.142, 0.145, 0.07, 16), '#14532d', [-0.17, -0.23, 0]);
      addMesh(group, new THREE.CylinderGeometry(0.142, 0.145, 0.07, 16), '#14532d', [0.17, -0.23, 0]);
    } else if (itemId === 'jeans') {
      addMesh(group, new THREE.BoxGeometry(0.04, 0.4, 0.02), '#2b5585', [-0.17, 0.0, 0.13]);
      addMesh(group, new THREE.BoxGeometry(0.04, 0.4, 0.02), '#2b5585', [0.17, 0.0, 0.13]);
    } else if (itemId === 'cargo') {
      addMesh(group, new THREE.BoxGeometry(0.13, 0.14, 0.04), '#6d5228', [-0.18, 0.02, 0.13]);
      addMesh(group, new THREE.BoxGeometry(0.13, 0.14, 0.04), '#6d5228', [0.18, 0.02, 0.13]);
    } else if (itemId === 'sport') {
      addMesh(group, new THREE.BoxGeometry(0.03, 0.44, 0.02), '#ffffff', [-0.25, 0.0, 0.1]);
      addMesh(group, new THREE.BoxGeometry(0.03, 0.44, 0.02), '#ffffff', [0.25, 0.0, 0.1]);
    } else if (itemId === 'pajama') {
      addMesh(group, new THREE.SphereGeometry(0.035, 8, 8), '#ffd166', [-0.2, 0.14, 0.13]);
      addMesh(group, new THREE.SphereGeometry(0.035, 8, 8), '#ffd166', [0.14, -0.02, 0.13]);
      addMesh(group, new THREE.SphereGeometry(0.035, 8, 8), '#ffffff', [0.2, 0.18, 0.13]);
    } else if (itemId === 'rainbow') {
      for (const [y, c] of [
        [0.16, '#ffd166'],
        [0.06, '#7bf1a8'],
        [-0.04, '#7db8dd'],
        [-0.14, '#a78bca'],
      ] as const) {
        addMesh(group, new THREE.TorusGeometry(0.142, 0.025, 8, 20), c, [-0.17, y, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
        addMesh(group, new THREE.TorusGeometry(0.142, 0.025, 8, 20), c, [0.17, y, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
      }
    }
    return group;
  }

  if (slot === 'shoes') {
    if (itemId === 'none') return null;
    const color = shoesColor(itemId);
    const geo = new THREE.SphereGeometry(0.16, 14, 10);
    if (itemId === 'boots') {
      const boot = new THREE.BoxGeometry(0.24, 0.34, 0.36);
      addMesh(group, boot, color, [-0.18, 0.05, 0.06]);
      addMesh(group, boot.clone(), color, [0.18, 0.05, 0.06]);
    } else {
      addMesh(group, geo, color, [-0.18, -0.02, 0.08], [0.95, 0.6, 1.35]);
      addMesh(group, geo.clone(), itemId === 'sneakers' ? '#ff8fab' : color, [0.18, -0.02, 0.08], [0.95, 0.6, 1.35]);
    }
    if (itemId === 'sneakers') {
      addMesh(group, new THREE.BoxGeometry(0.22, 0.035, 0.34), '#ffffff', [-0.18, -0.09, 0.08]);
      addMesh(group, new THREE.BoxGeometry(0.22, 0.035, 0.34), '#ffffff', [0.18, -0.09, 0.08]);
    }
    return group;
  }

  if (slot === 'hat') {
    if (itemId === 'none') return null;
    switch (itemId) {
      case 'graduation':
        addMesh(group, new THREE.BoxGeometry(0.78, 0.045, 0.78), '#241d4f', [0, 0.46, 0], [1, 1, 1], [0, Math.PI / 4, 0]);
        addMesh(group, new THREE.CylinderGeometry(0.2, 0.22, 0.16, 16), '#241d4f', [0, 0.38, 0]);
        addMesh(group, new THREE.CylinderGeometry(0.015, 0.015, 0.26, 6), '#f5a623', [0.3, 0.39, 0.1]);
        break;
      case 'explorer':
        addMesh(group, new THREE.CylinderGeometry(0.52, 0.56, 0.04, 24), '#c99a5b', [0, 0.36, 0]);
        addMesh(group, new THREE.SphereGeometry(0.3, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), '#b07a3f', [0, 0.35, 0]);
        addMesh(group, new THREE.CylinderGeometry(0.305, 0.305, 0.07, 20), '#7a4a21', [0, 0.37, 0]);
        break;
      case 'crown':
        addMesh(group, new THREE.CylinderGeometry(0.3, 0.32, 0.12, 16), '#ffd166', [0, 0.42, 0], [1, 1, 1], [0, 0, 0], { metalness: 0.4 });
        for (let i = 0; i < 5; i += 1) {
          const a = (i / 5) * Math.PI * 2;
          addMesh(group, new THREE.ConeGeometry(0.06, 0.18, 8), '#ffd166', [Math.sin(a) * 0.28, 0.54, Math.cos(a) * 0.28], [1, 1, 1], [0, 0, 0], { metalness: 0.4 });
        }
        break;
      case 'astronaut':
        addMesh(group, new THREE.SphereGeometry(0.42, 22, 16), '#dfe6ee', [0, 0.03, 0], [1, 1, 1], [0, 0, 0], { opacity: 0.38, roughness: 0.2 });
        addMesh(group, new THREE.TorusGeometry(0.4, 0.04, 10, 24), '#ffffff', [0, 0.03, 0.06], [1, 1, 1], [0.2, 0, 0]);
        break;
      case 'propeller':
        addMesh(group, new THREE.CylinderGeometry(0.27, 0.3, 0.14, 18), '#3ec1d3', [0, 0.42, 0]);
        addMesh(group, new THREE.CylinderGeometry(0.03, 0.03, 0.16, 8), '#241d4f', [0, 0.55, 0]);
        addMesh(group, new THREE.BoxGeometry(0.58, 0.03, 0.12), '#f5a623', [0, 0.64, 0]);
        addMesh(group, new THREE.BoxGeometry(0.12, 0.03, 0.58), '#7db8dd', [0, 0.64, 0]);
        break;
      case 'wizard':
        addMesh(group, new THREE.ConeGeometry(0.27, 0.66, 18), '#5b4bdb', [0, 0.68, 0]);
        addMesh(group, new THREE.CylinderGeometry(0.5, 0.5, 0.035, 24), '#4a3ec2', [0, 0.36, 0]);
        addMesh(group, new THREE.SphereGeometry(0.06, 10, 8), '#ffd166', [-0.1, 0.56, 0.2]);
        break;
      case 'chef':
        addMesh(group, new THREE.CylinderGeometry(0.26, 0.28, 0.2, 18), '#ffffff', [0, 0.46, 0]);
        addMesh(group, new THREE.SphereGeometry(0.32, 16, 12), '#ffffff', [0, 0.62, 0], [1, 0.7, 1]);
        break;
      case 'visor':
        addMesh(group, new THREE.CylinderGeometry(0.36, 0.38, 0.06, 20, 1, false, -Math.PI / 2, Math.PI), '#e63946', [0, 0.34, 0.04]);
        break;
      case 'beanie':
        addMesh(group, new THREE.SphereGeometry(0.37, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), '#3ec1d3', [0, 0.3, 0]);
        addMesh(group, new THREE.TorusGeometry(0.37, 0.055, 8, 24), '#2a9db1', [0, 0.32, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
        addMesh(group, new THREE.SphereGeometry(0.085, 12, 10), '#ffffff', [0, 0.68, 0]);
        break;
      default:
        return null;
    }
    return group;
  }

  // accessory
  if (itemId === 'none') return null;
  switch (itemId) {
    case 'smart': {
      const ring = new THREE.TorusGeometry(0.105, 0.026, 10, 20);
      addMesh(group, ring, '#241d4f', [-0.14, 0.02, 0.33]);
      addMesh(group, ring.clone(), '#241d4f', [0.14, 0.02, 0.33]);
      addMesh(group, new THREE.BoxGeometry(0.1, 0.025, 0.03), '#241d4f', [0, 0.02, 0.33]);
      addMesh(group, new THREE.BoxGeometry(0.03, 0.025, 0.26), '#241d4f', [-0.26, 0.03, 0.2]);
      addMesh(group, new THREE.BoxGeometry(0.03, 0.025, 0.26), '#241d4f', [0.26, 0.03, 0.2]);
      break;
    }
    case 'star': {
      const ring = new THREE.TorusGeometry(0.105, 0.035, 8, 18);
      addMesh(group, ring, '#ffd166', [-0.14, 0.02, 0.33], [1, 1, 1], [0, 0, 0], { metalness: 0.35 });
      addMesh(group, ring.clone(), '#ffd166', [0.14, 0.02, 0.33], [1, 1, 1], [0, 0, 0], { metalness: 0.35 });
      addMesh(group, new THREE.SphereGeometry(0.045, 10, 8), '#ffd166', [-0.14, 0.02, 0.34]);
      addMesh(group, new THREE.SphereGeometry(0.045, 10, 8), '#ffd166', [0.14, 0.02, 0.34]);
      break;
    }
    case 'pixel':
      addMesh(group, new THREE.BoxGeometry(0.2, 0.12, 0.05), '#241d4f', [-0.14, 0.02, 0.33]);
      addMesh(group, new THREE.BoxGeometry(0.2, 0.12, 0.05), '#241d4f', [0.14, 0.02, 0.33]);
      addMesh(group, new THREE.BoxGeometry(0.1, 0.04, 0.05), '#241d4f', [0, 0.02, 0.33]);
      break;
    case 'bowtie':
      addMesh(group, new THREE.ConeGeometry(0.13, 0.18, 4), '#ff5d8f', [-0.12, 0.28, 0.32], [1, 1, 1], [0, 0, Math.PI / 2]);
      addMesh(group, new THREE.ConeGeometry(0.13, 0.18, 4), '#ff5d8f', [0.12, 0.28, 0.32], [1, 1, 1], [0, 0, -Math.PI / 2]);
      addMesh(group, new THREE.SphereGeometry(0.055, 10, 8), '#c2185b', [0, 0.28, 0.33]);
      break;
    case 'tie':
      addMesh(group, new THREE.BoxGeometry(0.09, 0.3, 0.04), '#e63946', [0, 0.1, 0.32]);
      addMesh(group, new THREE.ConeGeometry(0.09, 0.16, 4), '#e63946', [0, -0.14, 0.32]);
      addMesh(group, new THREE.BoxGeometry(0.12, 0.07, 0.04), '#b81f2d', [0, 0.28, 0.33]);
      break;
    case 'cape':
      addMesh(group, new THREE.BoxGeometry(0.95, 1.15, 0.035), '#e63946', [0, -0.12, -0.31], [0.9, 1, 1], [0.12, 0, 0], { opacity: 0.9 });
      break;
    case 'scarf':
      addMesh(group, new THREE.TorusGeometry(0.27, 0.075, 10, 22), '#3ec1d3', [0, 0.33, 0], [1, 1, 0.85], [Math.PI / 2, 0, 0]);
      addMesh(group, new THREE.BoxGeometry(0.13, 0.38, 0.07), '#3ec1d3', [0.24, 0.12, 0.26], [1, 1, 1], [0, 0, -0.12]);
      break;
    case 'medal':
      addMesh(group, new THREE.BoxGeometry(0.035, 0.3, 0.03), '#3ec1d3', [-0.06, 0.15, 0.32], [1, 1, 1], [0, 0, 0.16]);
      addMesh(group, new THREE.BoxGeometry(0.035, 0.3, 0.03), '#3ec1d3', [0.06, 0.15, 0.32], [1, 1, 1], [0, 0, -0.16]);
      addMesh(group, new THREE.CylinderGeometry(0.1, 0.1, 0.035, 18), '#ffd166', [0, -0.02, 0.33], [1, 1, 1], [Math.PI / 2, 0, 0], { metalness: 0.4 });
      break;
    case 'backpack':
      addMesh(group, new THREE.BoxGeometry(0.42, 0.55, 0.2), '#7db8dd', [0, 0.0, -0.34]);
      addMesh(group, new THREE.BoxGeometry(0.24, 0.18, 0.04), '#5593bd', [0, -0.08, -0.45]);
      addMesh(group, new THREE.TorusGeometry(0.18, 0.025, 8, 16, Math.PI), '#5593bd', [0, 0.28, -0.3], [1, 1, 1], [0, 0, 0]);
      break;
    default:
      return null;
  }
  return group;
}

type MaterialWithBase = THREE.MeshStandardMaterial & {
  userData: { baseColor?: number };
};

function prepareModelMaterials(model: THREE.Group) {
  model.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mat = mesh.material as THREE.MeshStandardMaterial | THREE.MeshStandardMaterial[];
    const list = Array.isArray(mat) ? mat : [mat];
    const cloned = list.map((m) => {
      const c = m.clone() as MaterialWithBase;
      c.userData.baseColor = c.color.getHex();
      return c;
    });
    mesh.material = Array.isArray(mat) ? cloned : cloned[0]!;
  });
}

function applyFurColor(model: THREE.Group, furId: string) {
  const fur = FUR_COLORS.find((f) => f.id === furId) ?? FUR_COLORS[0]!;
  const main = new THREE.Color(fur.main);
  const dark = new THREE.Color(fur.dark);
  const light = new THREE.Color(fur.light);
  model.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.name.startsWith('fur-')) return;
    const mat = mesh.material as MaterialWithBase;
    if (!mat?.color) return;
    let color = main;
    if (/snout|belly|tail-tip/.test(mesh.name)) color = light;
    else if (/leg|foot|ear-tip|tail$/.test(mesh.name)) color = dark;
    mat.color.copy(color);
    mat.needsUpdate = true;
  });
}

export interface CharacterManagerStats {
  disposedGeometries: number;
  disposedMaterials: number;
  disposedCharacters: number;
}

export class CharacterModelManager {
  readonly scene: THREE.Scene;
  readonly characterLayer: THREE.Group;
  readonly attached = new Map<ClothingSlot, AttachedItem>();
  current: THREE.Group | null = null;
  currentId: CharacterId | null = null;
  appliedFur: string | null = null;
  stats: CharacterManagerStats = {
    disposedGeometries: 0,
    disposedMaterials: 0,
    disposedCharacters: 0,
  };
  private loadModel: (id: CharacterId) => Promise<THREE.Group>;
  private switchToken = 0;

  constructor(loadModel: (id: CharacterId) => Promise<THREE.Group>, scene = new THREE.Scene()) {
    this.loadModel = loadModel;
    this.scene = scene;
    this.characterLayer = new THREE.Group();
    this.characterLayer.name = 'character-layer';
    this.scene.add(this.characterLayer);
  }

  get characterObjects(): THREE.Object3D[] {
    return [...this.characterLayer.children];
  }

  private removeClothing(slot: ClothingSlot) {
    const existing = this.attached.get(slot);
    if (!existing) return;
    existing.node.removeFromParent();
    const disposed = disposeObject3D(existing.node);
    this.stats.disposedGeometries += disposed.geometries;
    this.stats.disposedMaterials += disposed.materials;
    this.attached.delete(slot);
  }

  clearClothing() {
    for (const slot of [...this.attached.keys()]) this.removeClothing(slot);
    this.appliedFur = null;
  }

  private disposeCharacter(model: THREE.Group) {
    const disposed = disposeObject3D(model);
    this.stats.disposedGeometries += disposed.geometries;
    this.stats.disposedMaterials += disposed.materials;
    this.stats.disposedCharacters += 1;
  }

  private partNode(part: ClothingPart): THREE.Object3D | null {
    if (!this.current) return null;
    const node = this.current.getObjectByName(part);
    return node ?? null;
  }

  /**
   * §66.3: load new model; while it loads the old model stays in the scene
   * (so the previous image remains visible), then it is removed and fully
   * disposed before the new model is added. Exactly one character object
   * exists in `characterLayer` after the switch resolves.
   */
  async switchCharacter(id: CharacterId, outfit: BearOutfit): Promise<boolean> {
    const token = ++this.switchToken;
    const model = await this.loadModel(id);
    if (token !== this.switchToken) {
      // A newer switch superseded this load: dispose without adding.
      this.disposeCharacter(model);
      return false;
    }
    const old = this.current;
    // Detach/dispose clothing first so shared disposals are counted once.
    this.clearClothing();
    if (old) {
      old.removeFromParent();
      this.disposeCharacter(old);
    }
    prepareModelMaterials(model);
    model.userData.characterId = id;
    this.current = model;
    this.currentId = id;
    this.characterLayer.add(model);
    this.applyOutfit(id, outfit);
    return true;
  }

  /**
   * §66.4: attaches only clothing whose part exists on the selected model
   * and whose compatibility list includes the character. Changing an item
   * replaces only that slot's mesh group.
   */
  applyOutfit(character: CharacterId, outfit: BearOutfit) {
    if (!this.current || this.currentId !== character) return;
    const slots: ClothingSlot[] = ['hat', 'accessory', 'shirt', 'pants', 'shoes'];
    for (const slot of slots) {
      const value = outfitValueFor(outfit, slot);
      const def = findItemDef(slot, value);
      const existing = this.attached.get(slot);
      if (!def || value === 'none' || !itemFitsCharacter(def, character)) {
        this.removeClothing(slot);
        continue;
      }
      const part = this.partNode(def.part);
      if (!part) {
        this.removeClothing(slot);
        continue;
      }
      if (existing && existing.itemId === value && existing.part === def.part) continue;
      const group = buildClothingGroup(slot, value);
      if (!group) {
        this.removeClothing(slot);
        continue;
      }
      this.removeClothing(slot);
      group.userData.part = def.part;
      group.userData.itemId = value;
      // Hats sit on the named hat anchor when the model provides one.
      const anchor =
        slot === 'hat' ? this.current.getObjectByName('hat-anchor') ?? part : part;
      if (anchor !== part) group.position.sub(anchor.position);
      anchor.add(group);
      this.attached.set(slot, { slot, itemId: value, part: def.part, node: group });
    }

    // Fur is a material tint on fur-bearing models only (bear/fox).
    const furDef = findItemDef('fur', outfit.fur);
    if (furDef && itemFitsCharacter(furDef, character) && this.partNode(furDef.part)) {
      applyFurColor(this.current, outfit.fur);
      this.appliedFur = outfit.fur;
    } else {
      // Ensure a non-fur character never has a fur tint/attachment.
      this.appliedFur = null;
    }
  }

  dispose() {
    this.clearClothing();
    if (this.current) {
      this.current.removeFromParent();
      this.disposeCharacter(this.current);
      this.current = null;
      this.currentId = null;
    }
    this.scene.remove(this.characterLayer);
  }
}

export { ALL_CHARACTERS };
