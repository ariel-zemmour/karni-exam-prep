// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import * as THREE from 'three';
import DressUpPage from '../src/pages/DressUpPage';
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
  CharacterModelManager,
  FULL_TURN_MS,
  RotationController,
  fullTurnYaw,
} from '../src/lib/dressup3d';
import {
  getBearOutfit,
  getTotalStarsBothTracks,
  setBearOutfit,
  setName,
  getName,
} from '../src/lib/storage';
import type { BearOutfit, CharacterId } from '../src/lib/storage';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT =
  true;

let container: HTMLDivElement;
let root: Root;

function installStorageStub() {
  const store = new Map<string, string>();
  const stub = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, String(v));
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    clear: () => store.clear(),
    key: (i: number) => [...store.keys()][i] ?? null,
    get length() {
      return store.size;
    },
  };
  Object.defineProperty(globalThis, 'localStorage', {
    value: stub,
    configurable: true,
  });
}

/** Seed 30 stars in the local game-level map (10 levels × 3 stars). */
function seedStars() {
  const levels: Record<string, { stars: number; best: number; plays: number }> = {};
  for (let i = 0; i < 10; i += 1) {
    levels[`karni.level${i + 1}`] = { stars: 3, best: 100, plays: 1 };
  }
  localStorage.setItem('karni.v1.gameLevels', JSON.stringify(levels));
}

beforeEach(() => {
  installStorageStub();
  window.scrollTo = vi.fn();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

function renderPage() {
  act(() => {
    root.render(
      React.createElement(MemoryRouter, null, React.createElement(DressUpPage)),
    );
  });
}

function remountPage() {
  act(() => root.unmount());
  root = createRoot(container);
  renderPage();
}

function click(el: Element | undefined | null) {
  if (!el) throw new Error('button not found');
  act(() => {
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  });
}

function buttonByLabel(label: string): HTMLButtonElement | undefined {
  return [...container.querySelectorAll('button')].find(
    (b) => b.getAttribute('aria-label') === label,
  ) as HTMLButtonElement | undefined;
}

function clickTab(label: string) {
  const tab = [...container.querySelectorAll<HTMLButtonElement>('[role="tab"]')].find(
    (b) => (b.textContent ?? '').trim() === label,
  );
  click(tab);
}

function previewMascot(): HTMLElement | null {
  return container.querySelector('.dressup-preview .mascot');
}

const CHARACTERS: CharacterId[] = ['bear', 'boy', 'girl', 'fox', 'robot'];

function glbPath(id: CharacterId): string {
  return join(process.cwd(), 'src', 'assets', 'models', `${id}.glb`);
}

/**
 * Lightweight model with the same named hierarchy as the GLB files
 * (the real GLB parse is covered in tests/section66dressup3d.test.ts).
 */
async function loadModel(id: CharacterId): Promise<THREE.Group> {
  const root = new THREE.Group();
  root.name = `character-${id}`;
  for (const partName of ['head', 'torso', 'legs', 'feet']) {
    const part = new THREE.Group();
    part.name = partName;
    root.add(part);
  }
  const hatAnchor = new THREE.Group();
  hatAnchor.name = 'hat-anchor';
  hatAnchor.position.set(0, 0.36, 0);
  root.getObjectByName('head')!.add(hatAnchor);
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.5, 0.5),
    new THREE.MeshStandardMaterial({ color: '#a06a42' }),
  );
  mesh.name = 'body-mesh';
  root.add(mesh);
  return root;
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

describe('dress-up room: rotation (drag, 45° arrows, full 360° turn)', () => {
  it('drag changes the rotation angle at drag speed and releasing stops it', () => {
    const c = new RotationController();
    expect(c.yaw).toBe(0);
    c.pointerDown(100, 100);
    expect(c.pointerMove(260, 100)).toBe(true);
    expect(c.yaw).toBe(96);
    c.pointerUp();
    expect(c.pointerMove(600, 100)).toBe(false);
    expect(c.yaw).toBe(96);
  });

  it('left/right arrows rotate exactly 45° each and eight steps complete 360°', () => {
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

  it('the 360° control completes one full turn and returns to the same angle', () => {
    expect(FULL_TURN_MS).toBeGreaterThan(0);
    const start = 135;
    expect(fullTurnYaw(start, 0)).toBe(start);
    expect(fullTurnYaw(start, 0.5)).toBe((start + 180) % 360);
    expect(fullTurnYaw(start, 1)).toBe(start);
    // Every sampled frame moves forward around the vertical axis.
    let travelled = 0;
    let prev = fullTurnYaw(start, 0);
    for (let i = 1; i <= 10; i += 1) {
      const yaw = fullTurnYaw(start, i / 10);
      const delta = ((yaw - prev) % 360 + 360) % 360;
      travelled += delta;
      prev = yaw;
    }
    expect(travelled).toBeCloseTo(360, 5);
  });
});

describe('dress-up room: 3D models, switching and clothing parts', () => {
  it('every model has named body parts + hat anchor and is under 1 MB', () => {
    for (const id of CHARACTERS) {
      const file = glbPath(id);
      const buf = readFileSync(file);
      expect(buf.byteLength).toBeLessThan(1024 * 1024);
      const jsonLen = buf.readUInt32LE(12);
      const json = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8')) as {
        nodes: { name?: string }[];
      };
      const names = new Set(json.nodes.map((n) => n.name));
      for (const part of ['head', 'torso', 'legs', 'feet', 'hat-anchor']) {
        expect(names.has(part), `${id}.${part}`).toBe(true);
      }
    }
  });

  it('character switch leaves exactly one character object and removes the bear', async () => {
    const manager = new CharacterModelManager((id) => loadModel(id));
    await manager.switchCharacter(
      'bear',
      outfitFor('bear', { fur: 'sky', hat: 'crown', shirt: 'royal-kit' }),
    );
    expect(manager.characterObjects).toHaveLength(1);
    expect(manager.currentId).toBe('bear');
    const bear = manager.current!;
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
    const switchPromise = manager.switchCharacter(
      'boy',
      outfitFor('boy', { fur: 'sky', hat: 'crown', shirt: 'lab' }),
    );
    // While loading, the previous model remains the only character on screen.
    expect(manager.characterObjects).toEqual([bear]);
    const applied = await switchPromise;
    expect(applied).toBe(true);
    expect(manager.characterObjects).toHaveLength(1);
    expect(manager.currentId).toBe('boy');
    expect(manager.current).not.toBe(bear);
    expect(manager.characterObjects.some((o) => o === bear)).toBe(false);
    expect(disposedBearGeometries).toBeGreaterThan(0);
    expect(manager.current?.getObjectByName('head')).toBeTruthy();
    expect(manager.current?.getObjectByName('hat-anchor')).toBeTruthy();
    manager.dispose();
  });

  it('clothing incompatible with the character is never attached', async () => {
    const manager = new CharacterModelManager((id) => loadModel(id));
    await manager.switchCharacter(
      'boy',
      outfitFor('boy', { fur: 'sky', shirt: 'lab', pants: 'jeans' }),
    );
    expect(manager.attached.has('fur')).toBe(false);
    expect(manager.appliedFur).toBeNull();
    expect(manager.current?.getObjectByName('clothing-fur')).toBeUndefined();
    expect(manager.attached.get('shirt')?.itemId).toBe('lab');
    expect(manager.attached.get('pants')?.itemId).toBe('jeans');
    manager.dispose();
  });

  it('changing one category never changes another category (manager + page)', async () => {
    const manager = new CharacterModelManager((id) => loadModel(id));
    await manager.switchCharacter(
      'girl',
      outfitFor('girl', { shirt: 'classic', pants: 'jeans', hat: 'beanie', accessory: 'smart' }),
    );
    const pantsNode = manager.attached.get('pants')!.node;
    const hatNode = manager.attached.get('hat')!.node;
    const accessoryNode = manager.attached.get('accessory')!.node;
    manager.applyOutfit(
      'girl',
      outfitFor('girl', { shirt: 'hoodie', pants: 'jeans', hat: 'beanie', accessory: 'smart' }),
    );
    expect(manager.attached.get('shirt')?.itemId).toBe('hoodie');
    expect(manager.attached.get('pants')?.node).toBe(pantsNode);
    expect(manager.attached.get('hat')?.node).toBe(hatNode);
    expect(manager.attached.get('accessory')?.node).toBe(accessoryNode);
    manager.dispose();

    renderPage();
    clickTab('חולצות');
    click(buttonByLabel('חולצת כדורגל מלכותית'));
    expect(previewMascot()?.getAttribute('data-shirt')).toBe('royal-kit');
    clickTab('משקפיים ואביזרים');
    click(buttonByLabel('משקפיים עגולים'));
    expect(previewMascot()?.getAttribute('data-accessory')).toBe('smart');
    expect(previewMascot()?.getAttribute('data-shirt')).toBe('royal-kit');
    clickTab('מכנסיים');
    click(buttonByLabel('מכנסי כדורגל מלכותיים'));
    expect(previewMascot()?.getAttribute('data-pants')).toBe('royal-kit');
    expect(previewMascot()?.getAttribute('data-shirt')).toBe('royal-kit');
    expect(previewMascot()?.getAttribute('data-accessory')).toBe('smart');
  });

  it('the none/remove option removes the item from every clothing category', async () => {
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
    expect(manager.attached.has('shirt')).toBe(true);
    expect(manager.attached.has('shoes')).toBe(true);
    manager.applyOutfit(
      'bear',
      outfitFor('bear', {
        hat: 'none',
        accessory: 'none',
        shirt: 'none',
        pants: 'none',
        shoes: 'none',
      }),
    );
    for (const slot of ['hat', 'accessory', 'shirt', 'pants', 'shoes'] as const) {
      expect(manager.attached.has(slot), slot).toBe(false);
      expect(manager.current?.getObjectByName(`clothing-${slot}`)).toBeUndefined();
    }
    expect(manager.characterObjects).toHaveLength(1);
    manager.dispose();

    renderPage();
    const noneLabels: Record<string, string> = {
      'צבע פרווה': 'בלי צבע',
      'כובעים': 'בלי כובע',
      'משקפיים ואביזרים': 'בלי אביזר',
      'חולצות': 'בלי חולצה',
      'מכנסיים': 'בלי מכנסיים',
      'נעליים': 'בלי נעליים',
    };
    for (const [tab, label] of Object.entries(noneLabels)) {
      clickTab(tab);
      expect(buttonByLabel(label), `${tab} → ${label}`).toBeTruthy();
    }
    clickTab('חולצות');
    click(buttonByLabel('חולצת כדורגל מלכותית'));
    expect(previewMascot()?.getAttribute('data-shirt')).toBe('royal-kit');
    expect(previewMascot()?.querySelector('[data-accessory="shirt-royal-kit"]')).toBeTruthy();
    click(buttonByLabel('בלי חולצה'));
    expect(previewMascot()?.getAttribute('data-shirt')).toBe('none');
    expect(previewMascot()?.querySelector('[data-accessory="shirt-royal-kit"]')).toBeNull();
  });

  it('every clothing/fur catalog has a none option and Hebrew-only labels', () => {
    const groups: [string, DressupItemDef[]][] = [
      ['FUR_COLORS', FUR_COLORS],
      ['HATS', HATS],
      ['ACCESSORIES', ACCESSORIES],
      ['SHIRTS', SHIRTS],
      ['PANTS', PANTS],
      ['SHOES', SHOES],
    ];
    for (const [name, group] of groups) {
      expect(group.some((item) => item.id === 'none'), `${name} none`).toBe(true);
      for (const item of group) {
        expect(/[\u0590-\u05FF]/.test(item.labelHe), `${name}.${item.id} Hebrew`).toBe(true);
        expect(/[A-Za-z]/.test(item.labelHe), `${name}.${item.id} Latin`).toBe(false);
      }
    }
  });

  it('saving stores the character and all slots, survives remount, and changes nothing else', () => {
    seedStars();
    setName('נועה');
    const starsBefore = getTotalStarsBothTracks();
    setBearOutfit(outfitFor('bear'));
    renderPage();
    expect(container.querySelector('.dressup-stars-pill')?.textContent).toContain(String(starsBefore));

    click(buttonByLabel('ילד'));
    clickTab('כובעים');
    click(buttonByLabel('כובע צמר'));
    clickTab('משקפיים ואביזרים');
    click(buttonByLabel('משקפיים עגולים'));
    clickTab('חולצות');
    click(buttonByLabel('חולצת כדורגל מלכותית'));
    clickTab('מכנסיים');
    click(buttonByLabel('מכנסי כדורגל מלכותיים'));
    clickTab('נעליים');
    click(buttonByLabel('נעלי ספורט'));

    // Two save buttons (one per card) call the same save action.
    expect(
      [...container.querySelectorAll('button')].filter((b) =>
        (b.textContent ?? '').includes('שמור תלבושת'),
      ),
    ).toHaveLength(2);
    click(
      [...container.querySelectorAll('button')].find((b) =>
        (b.textContent ?? '').includes('שמור תלבושת'),
      ),
    );

    const saved = getBearOutfit();
    expect(saved).toMatchObject({
      character: 'boy',
      hat: 'beanie',
      accessory: 'smart',
      shirt: 'royal-kit',
      pants: 'royal-kit',
      shoes: 'sport',
    });
    expect(JSON.parse(localStorage.getItem('karni.v1.bearOutfit') ?? '{}')).toMatchObject({
      character: 'boy',
      hat: 'beanie',
      shirt: 'royal-kit',
      pants: 'royal-kit',
      shoes: 'sport',
    });
    expect(getTotalStarsBothTracks()).toBe(starsBefore);
    expect(getName()).toBe('נועה');
    expect(localStorage.getItem('karni.v1.profile')).toContain('נועה');

    remountPage();
    const mascot = previewMascot();
    expect(mascot?.getAttribute('data-character')).toBe('boy');
    expect(mascot?.getAttribute('data-hat')).toBe('beanie');
    expect(mascot?.getAttribute('data-accessory')).toBe('smart');
    expect(mascot?.getAttribute('data-shirt')).toBe('royal-kit');
    expect(mascot?.getAttribute('data-pants')).toBe('royal-kit');
    expect(mascot?.getAttribute('data-shoes')).toBe('sport');
    expect(mascot?.querySelector('[data-accessory="shirt-royal-kit"]')).toBeTruthy();
    expect(getTotalStarsBothTracks()).toBe(starsBefore);
    expect(getName()).toBe('נועה');
  });
});
