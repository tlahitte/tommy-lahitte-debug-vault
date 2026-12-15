import { expect, it } from 'vitest'
import { Quaternion, Vector3 } from 'three'
import { route, walkable } from './navigation'
import { artwork, fit } from './frames'
import { atlasSize } from './prints'
import layout from './layout.json'
import catalogue from './catalogue.json'
import { prints, discoveryIndex } from './prints'

it('keeps unobstructed walks direct and room edges closed', () => {
  const entrance = { x: 0, z: 5.04 }
  const landing = { x: 0, z: 2.5 }
  expect(route(entrance, landing, true)).toEqual([entrance, landing])
  expect(walkable({ x: 0, z: 5.8 })).toBe(false)
  expect(walkable({ x: -4.6, z: 0 })).toBe(false)
})
it.each([
  ['bench', 0, 5.04, 0, 0],
  ['painted partition', -4, -2, -4, 1],
  ['hanging photograph', 2, -5, 2, -2],
  ['two benches', 0, 5.04, 1.6, -2],
] as const)('routes walks around the %s', (_, x, z, tx, tz) => {
  const path = route({ x, z }, { x: tx, z: tz }, true)
  expect(path.length).toBeGreaterThan(2)
  expect(path.at(-1)).toEqual({ x: tx, z: tz })
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1],
      b = path[i]
    for (let step = 0; step <= 100; step++) {
      const t = step / 100
      expect(walkable({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t })).toBe(true)
    }
  }
})
it('keeps every frame connected to its original and all discoveries off the main walls', () => {
  expect(layout.locations).toHaveLength(98)
  expect(new Set(catalogue.map((p) => p.file)).size).toBe(98)
  expect(new Set(prints.map((p) => p.id)).size).toBe(98)
  expect(new Set(prints.map((p) => p.fingerprint)).size).toBe(98)
  for (const place of ['table', 'sideboard', 'bench'] as const)
    expect(discoveryIndex(place)).toBeGreaterThanOrEqual(0)
  expect(new Set(layout.locations.map((a) => a.id))).toEqual(new Set(prints.map((p) => p.id)))
  const discoveries = prints.filter((p) => p.detail)
  expect(discoveries).toHaveLength(3)
  for (const p of discoveries)
    expect(layout.locations.filter((a) => a.id === p.id).map((a) => a.kind)).toEqual(['hidden'])
  for (const a of layout.locations) {
    expect(a.bounds.every((n) => n > 0)).toBe(true)
    expect(a.center.every(Number.isFinite)).toBe(true)
    expect(new Quaternion().fromArray(a.rotation).length()).toBeCloseTo(1, 4)
  }
})
it('keeps the two suspended prints facing the room', () => {
  const hanging = layout.locations.filter((a) => a.kind === 'suspended')
  expect(hanging).toHaveLength(2)
  for (const a of hanging) {
    const normal = new Vector3(0, 0, 1).applyQuaternion(new Quaternion().fromArray(a.rotation))
    expect(normal.dot(new Vector3().fromArray(a.center))).toBeLessThan(0)
  }
})

it('keeps the wall prints facing inward and within their frame depths', () => {
  const mounted = layout.locations.filter((a) => ['wall', 'mosaic', 'diptych'].includes(a.kind))
  expect(mounted).toHaveLength(79)
  for (const a of mounted) {
    const n = new Vector3(0, 0, 1).applyQuaternion(new Quaternion().fromArray(a.rotation))
    const axis = Math.abs(n.x) > Math.abs(n.z) ? 'x' : 'z'
    const wall = axis === 'x' ? 4.8 : 6
    expect(Math.abs(n[axis])).toBeCloseTo(1, 5)
    // Art centres lie on the front of the moulding, with the back against the plaster.
    const depth = wall + new Vector3().fromArray(a.center)[axis] * Math.sign(n[axis])
    const [min, max] = a.kind === 'wall' ? [0.07, 0.105] : [0.025, 0.06]
    expect(depth).toBeGreaterThan(min)
    expect(depth).toBeLessThan(max)
  }
})

it('gives every outer frame and its print the aspect of the oriented original', () => {
  for (const loc of layout.locations) {
    const a = artwork(loc)
    const p = prints[a.index]
    expect(a.w / a.h).toBeCloseTo(p.width / p.height, 9)
    expect(a.outerW / a.outerH).toBeCloseTo(p.width / p.height, 9)
    expect(a.depth).toBeGreaterThan(0)
    expect(a.w).toBeLessThanOrEqual(loc.bounds[0] + 1e-8)
    expect(a.h).toBeLessThanOrEqual(loc.bounds[1] + 1e-8)
  }
  expect(fit([1, 2], 4000, 1000)).toEqual({ w: 1, h: 0.25 })
  expect(fit([2, 1], 1000, 4000)).toEqual({ w: 0.25, h: 1 })
})
it('samples complete, separate atlas regions with undistorted previews', () => {
  for (const [i, p] of prints.entries()) {
    const [x, y, w, h] = p.rect
    expect(Math.abs(w / h / (p.width / p.height) - 1)).toBeLessThan(0.006)
    expect(x + w).toBeLessThanOrEqual(atlasSize)
    expect(y + h).toBeLessThanOrEqual(atlasSize)
    for (const q of prints.slice(0, i)) {
      const [l, t, b, d] = q.rect
      expect(x + w <= l || l + b <= x || y + h <= t || t + d <= y).toBe(true)
    }
  }
})

it('seats every wall frame on its mounting plane without overlaps', () => {
  const frames = layout.locations.map(artwork).filter((a) => a.kind !== 'hidden' && !a.suspended)
  for (const [i, a] of frames.entries()) {
    const back = a.center.clone().addScaledVector(a.normal, -a.depth)
    const right = new Vector3(1, 0, 0).applyQuaternion(a.rotation)
    if (a.kind === 'divider') {
      const left = back.x < 0
      const pivot = left
        ? new Vector3(-3.989735, 0, -0.7460335)
        : new Vector3(3.994423, 0, 3.153538)
      const delta = back.sub(pivot)
      expect(Math.abs(delta.dot(a.normal) - 0.0315)).toBeLessThan(0.0005)
      expect(Math.abs(right.dot(delta)) + a.outerW / 2).toBeLessThan(0.741)
      expect(a.center.y + a.outerH / 2).toBeLessThan(2.563)
      expect(a.center.y - a.outerH / 2).toBeGreaterThan(0.305)
    } else {
      const limit = Math.abs(a.normal.x) > 0.99 ? 4.8 : 6
      expect(Math.abs(back.dot(a.normal) + limit)).toBeLessThan(0.0005)
      expect(Math.abs(right.dot(a.center)) + a.outerW / 2).toBeLessThan(limit === 6 ? 4.8 : 6)
      expect(a.center.y + a.outerH / 2).toBeLessThan(4.12)
      expect(a.center.y - a.outerH / 2).toBeGreaterThan(0.15)
    }
    for (const b of frames.slice(0, i)) {
      if (a.normal.dot(b.normal) < 0.99999) continue
      const delta = b.center.clone().sub(a.center)
      if (Math.abs(delta.dot(a.normal)) > 0.12) continue
      const gap = Math.max(
        Math.abs(delta.dot(right)) - (a.outerW + b.outerW) / 2,
        Math.abs(delta.y) - (a.outerH + b.outerH) / 2,
      )
      expect(gap, prints[a.index].id + ' / ' + prints[b.index].id).toBeGreaterThan(0.02)
    }
  }
})
it('keeps the additions on inward-facing walls and divider faces', () => {
  const additions = layout.locations.slice(48).map(artwork)
  expect(additions).toHaveLength(50)
  for (const a of additions) {
    expect(['mosaic', 'divider']).toContain(a.kind)
    expect(a.normal.dot(a.center)).toBeLessThan(0)
  }
  expect(layout.locations.filter((l) => l.finish === 'walnut-brass').map((l) => l.id)).toEqual([
    'in-bloom',
  ])
  expect(atlasSize).toBeLessThanOrEqual(2048)
})
