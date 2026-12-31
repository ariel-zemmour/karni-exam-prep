import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  ACCESSORIES,
  FUR_COLORS,
  HATS,
  PANTS,
  SHIRTS,
  SHOES,
  type DressupItemDef,
} from '../src/components/BearLayers';
import {
  CHARACTER_PARTS,
  CharacterModelManager,
  RotationController,
  itemFitsCharacter,
  parseCharacterGlb,
} from '../src/lib/dressup3d';
import type { BearOutfit, CharacterId } from '../src/lib/storage';

const CHARACTERS: CharacterId[] = ['bear', 'boy', 'girl', 'fox', 'robot'];

function glbPath(id: CharacterId): string {
  return join(process.cwd(), 'src', 'assets', 'models', `${id}.glb`);
}

async function loadModel(id: CharacterId): Promise<THREE.Group> {
  const buf = readFileSync(glbPath(id));
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
  return parseCharacterGlb(ab);
}

const outfitFor = (character: CharacterId, over: Partial<BearOutfit> = {}): BearOutfit => ({
  character,
  fur: 'brown',
  hat: 'none',
  accessory: 'none',
  shirt: 'classic',
  pants: 'classic',
  shoes: 'classic',
  ...over,
});

describe('§66.2 rotation controller (drag, release, 45° arrows, 360°)', () => {
  it('a 200px drag changes the angle, and releasing the pointer stops rotation', () => {
    const c = new RotationController();
    expect(c.yaw).toBe(0);
    c.pointerDown(100, 100);
    expect(c.pointerMove(300, 100)).toBe(true);
    expect(c.yaw).not.toBe(0);
    expect(c.yaw).toBe(120);
    c.pointerUp();
    expect(c.pointerMove(600, 100)).toBe(false);
    expect(c.yaw).toBe(120);
  });

  it('arrow rotation is exactly 45° each and eight steps complete 360°', () => {
    const c = new RotationController();
    c.rotateBy(45);
    expect(c.yaw).toBe(45);
    c.rotateBy(-45);
    expect(c.yaw).toBe(0);
    for (let i = 0; i < 8; i += 1) {
      c.rotateBy(45);
      expect(c.yaw).toBe(((i + 1) * 45) % 360);
    }
    expect(c.yaw).toBe(0);
  });

  it('horizontal yaw is free while vertical camera pitch is clamped and wheel zooms in range', () => {
    const c = new RotationController();
    c.pointerDown(0, 0);
    c.pointerMove(5000, 0);
    expect(c.yaw).toBeGreaterThanOrEqual(0);
    expect(c.yaw).toBeLessThan(360);
    c.pointerMove(5000, 100000);
    expect(c.pitch).toBeLessThanOrEqual(0.6);
    c.pointerMove(5000, -100000);
    expect(c.pitch).toBeGreaterThanOrEqual(-0.5);
    c.wheelZoom(-100000);
    expect(c.distance).toBe(2.8);
    c.wheelZoom(100000);
    expect(c.distance).toBe(6.5);
    c.reset();
    expect(c.yaw).toBe(0);
    expect(c.pitch).toBe(0);
    expect(c.distance).toBe(4.5);
  });
});

describe('§66.1 original GLB models and clothing part metadata', () => {
  it('every character model is under 1 MB and has all named body parts', () => {
    for (const id of CHARACTERS) {
      const file = glbPath(id);
      expect(statSync(file).isFile()).toBe(true);
      expect(statSync(file).size).toBeLessThan(1024 * 1024);
      const buf = readFileSync(file);
      const jsonLen = buf.readUInt32LE(12);
      const json = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8')) as {
        nodes: { name?: string }[];
      };
      const names = new Set(json.nodes.map((n) => n.name));
      for (const part of CHARACTER_PARTS) expect(names.has(part), `${id}.${part}`).toBe(true);
    }
  });

  it('every clothing item names a part that exists in every character model', () => {
    const groups: DressupItemDef[][] = [
      FUR_COLORS,
      HATS,
      ACCESSORIES,
      SHIRTS,
      PANTS,
      SHOES,
    ];
    for (const defs of groups) {
      for (const def of defs) {
        expect(CHARACTER_PARTS).toContain(def.part);
        for (const character of CHARACTERS) {
          const buf = readFileSync(glbPath(character));
          const jsonLen = buf.readUInt32LE(12);
          const json = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8')) as {
            nodes: { name?: string }[];
          };
          const names = new Set(json.nodes.map((n) => n.name));
          expect(names.has(def.part), `${character}.${def.part}`).toBe(true);
        }
      }
    }
  });
});

describe('§66.3/§66.4 model switching, disposal and clothing attachment', () => {
  it('switching bear → human leaves exactly one character object and disposes the bear geometry', async () => {
    const manager = new CharacterModelManager((id) => loadModel(id));
    await manager.switchCharacter(
      'bear',
      outfitFor('bear', { fur: 'sky', hat: 'crown', shirt: 'royal-kit', pants: 'royal-kit' }),
    );
    expect(manager.characterObjects).toHaveLength(1);
    expect(manager.currentId).toBe('bear');
    expect(manager.current?.getObjectByName('head')).toBeTruthy();
    const bear = manager.current!;
    expect(bear).toBeTruthy();
    let disposedBearGeometries = 0;
    bear.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      const original = mesh.geometry.dispose.bind(mesh.geometry);
      mesh.geometry.dispose = () => {
        disposedBearGeometries += 1;
        original();
      };
    });
    const bearExpired = manager.switchCharacter(
      'boy',
      outfitFor('boy', { fur: 'sky', hat: 'crown', shirt: 'lab', pants: 'jeans', shoes: 'boots' }),
    );
    // While the new model loads the previous model is still the only one in the scene.
    expect(manager.characterObjects).toHaveLength(1);
    expect(manager.current).toBe(bear);
    await bearExpired;

    expect(manager.characterObjects).toHaveLength(1);
    expect(manager.currentId).toBe('boy');
    expect(manager.current).not.toBe(bear);
    expect(manager.current?.getObjectByName('head')).toBeTruthy();
    expect(disposedBearGeometries).toBeGreaterThan(0);
    expect(manager.stats.disposedCharacters).toBe(1);
    expect(manager.characterObjects[0]).toBe(manager.current);
    expect(manager.characterObjects.some((o) => o === bear)).toBe(false);
  });

  it('attaches shirt to torso, pants to legs, hat/glasses to head, shoes to feet', async () => {
    const manager = new CharacterModelManager((id) => loadModel(id));
    await manager.switchCharacter(
      'bear',
      outfitFor('bear', {
        hat: 'crown',
        accessory: 'smart',
        shirt: 'royal-kit',
        pants: 'royal-kit',
        shoes: 'sneakers',
      }),
    );
    expect(manager.attached.get('hat')?.part).toBe('head');
    expect(manager.attached.get('accessory')?.part).toBe('head');
    expect(manager.attached.get('shirt')?.part).toBe('torso');
    expect(manager.attached.get('pants')?.part).toBe('legs');
    expect(manager.attached.get('shoes')?.part).toBe('feet');
    expect(manager.current?.getObjectByName('torso')?.getObjectByName('clothing-shirt')).toBeTruthy();
    expect(manager.current?.getObjectByName('legs')?.getObjectByName('clothing-pants')).toBeTruthy();
    expect(manager.current?.getObjectByName('feet')?.getObjectByName('clothing-shoes')).toBeTruthy();
  });

  it('an item that does not fit the character is not attached (fur on a human)', async () => {
    const manager = new CharacterModelManager((id) => loadModel(id));
    expect(itemFitsCharacter(FUR_COLORS[0]!, 'boy')).toBe(false);
    expect(itemFitsCharacter(FUR_COLORS[0]!, 'bear')).toBe(true);
    await manager.switchCharacter(
      'boy',
      outfitFor('boy', { fur: 'sky', shirt: 'lab', pants: 'jeans' }),
    );
    expect(manager.attached.has('fur')).toBe(false);
    expect(manager.appliedFur).toBeNull();
    expect(manager.current?.getObjectByName('clothing-fur')).toBeUndefined();
    // Compatible clothing is still attached.
    expect(manager.attached.get('shirt')?.itemId).toBe('lab');
  });

  it('changing an item replaces only that slot mesh, not the character', async () => {
    const manager = new CharacterModelManager((id) => loadModel(id));
    await manager.switchCharacter(
      'girl',
      outfitFor('girl', { shirt: 'classic', pants: 'jeans', hat: 'beanie' }),
    );
    const model = manager.current!;
    const oldShirt = manager.attached.get('shirt')!.node;
    const pantsNode = manager.attached.get('pants')!.node;
    let oldShirtDisposed = 0;
    oldShirt.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      const original = mesh.geometry.dispose.bind(mesh.geometry);
      mesh.geometry.dispose = () => {
        oldShirtDisposed += 1;
        original();
      };
    });
    manager.applyOutfit('girl', outfitFor('girl', { shirt: 'hoodie', pants: 'jeans', hat: 'beanie' }));
    expect(manager.current).toBe(model);
    expect(manager.characterObjects).toHaveLength(1);
    expect(manager.attached.get('shirt')?.node).not.toBe(oldShirt);
    expect(manager.attached.get('shirt')?.itemId).toBe('hoodie');
    expect(manager.attached.get('pants')?.node).toBe(pantsNode);
    expect(oldShirtDisposed).toBeGreaterThan(0);
    manager.dispose();
  });
});
