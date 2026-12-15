import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import layout from './layout.json'
import { prints } from './prints'

type Location = (typeof layout.locations)[number]
export type Artwork = ReturnType<typeof artwork>

// The Blender layout supplies only an anchor and a maximum envelope.
// One scale, in metres per source pixel, drives the print and its surround.
export function fit(bounds: number[], width: number, height: number) {
  const scale = Math.min(bounds[0] / width, bounds[1] / height)
  return { w: width * scale, h: height * scale }
}

export function artwork(loc: Location) {
  const index = prints.findIndex((p) => p.id === loc.id)
  const p = prints[index]
  const { w, h } = fit(loc.bounds, p.width, p.height)
  const kind = loc.kind
  const center = new THREE.Vector3().fromArray(loc.center)
  const rotation = new THREE.Quaternion().fromArray(loc.rotation).normalize()
  const normal = new THREE.Vector3(0, 0, 1).applyQuaternion(rotation)
  const flat = normal.y > 0.95
  const suspended = kind === 'suspended'
  const tabletop = kind === 'hidden' && !flat
  const walnut = loc.finish === 'walnut-brass'
  const surround = walnut ? 1.36 : suspended ? 1 : flat ? 1.13 : kind === 'wall' ? 1.14 : 1.19
  const outerW = w * surround,
    outerH = h * surround
  let depth = 0.012
  if (suspended) {
    // Pin the top edge to the hanging rail.
    center.y += (loc.bounds[1] - h) / 2
  } else if (flat) {
    depth = 0.006
  } else if (tabletop) {
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(rotation)
    center.y = loc.supportY! + (outerH / 2) * up.y + depth * normal.y
  } else if (kind === 'divider') {
    const pivot =
      center.x < 0
        ? new THREE.Vector3(-3.98975, 0, -0.74605)
        : new THREE.Vector3(3.99445, 0, 3.15355)
    depth = center.clone().sub(pivot).dot(normal) - 0.0315 + 0.00035
  } else {
    depth = (Math.abs(normal.x) > 0.99 ? 4.8 : 6) + center.dot(normal) + 0.00035
  }
  return {
    center,
    rotation,
    normal,
    w,
    h,
    outerW,
    outerH,
    walnut,
    depth,
    index,
    kind,
    flat,
    suspended,
    tabletop,
    featured: kind === 'wall' || suspended,
  }
}

function canvasMap(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  return { map, ctx: canvas.getContext('2d')! }
}

// Batch the physical frames and fittings once when the exhibition opens.
export function addFrames(scene: THREE.Scene, art: Artwork[]) {
  const parts: THREE.BufferGeometry[] = [],
    shadows: THREE.BufferGeometry[] = [],
    labels: THREE.BufferGeometry[] = []
  const plaque = canvasMap(512, 256 * art.filter((a) => a.kind === 'wall').length)
  const shadow = canvasMap(256, 256)
  const ctx = shadow.ctx
  ctx.shadowColor = 'rgba(35,21,10,0.68)'
  ctx.shadowBlur = 11
  ctx.shadowOffsetY = 7
  ctx.fillStyle = 'rgba(32,20,12,.75)'
  ctx.fillRect(32, 32, 192, 192)

  for (const a of art) {
    const { outerW: W, outerH: H, depth, rotation, center, kind, flat, suspended, tabletop } = a
    const position = (g: THREE.BufferGeometry) =>
      g.applyQuaternion(rotation).translate(center.x, center.y, center.z)
    function block(
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      hex: number,
      tilt = 0,
    ) {
      const g = new THREE.BoxGeometry(w, h, d)
      g.rotateX(tilt).translate(x, y, z)
      position(g)
      const color = new THREE.Color(hex)
      const rgb = []
      for (let i = 0; i < g.attributes.position.count; i++) rgb.push(color.r, color.g, color.b)
      g.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3))
      parts.push(g)
    }
    if (suspended) {
      block(0, 0, -depth / 2, W, H, depth, 0xe9e4d9)
      const wireHeight = 1.302
      for (const side of [-1, 1]) {
        block(0, side * (H / 2 + 0.017), -0.006, W + 0.07, 0.034, 0.037, 0x302e2d)
        const x = side * Math.min(0.623, W * 0.43)
        block(x, (H + wireHeight) / 2, -0.006, 0.006, wireHeight, 0.006, 0x514f4a)
        block(x, H / 2 + 0.06, -0.006, 0.016, 0.07, 0.016, 0x423e39)
      }
      continue
    }
    const trim = Math.min(W, H) * (a.walnut ? 0.045 : tabletop ? 0.033 : 0.022)
    const wood = a.walnut ? 0x39241b : tabletop ? 0x835335 : 0x231f1b
    // Recess the mount behind the print and keep the moulding outside its visible edges.
    block(0, 0, -depth / 2, W, H, depth, flat ? 0xfaf7ed : wood)
    if (!flat) {
      const rim = (inset: number, width: number, height: number, color: number) => {
        const rw = W - 2 * inset,
          rh = H - 2 * inset
        for (const side of [-1, 1]) {
          block((side * (rw - width)) / 2, 0, height / 2, width, rh, height, color)
          block(0, (side * (rh - width)) / 2, height / 2, rw - 2 * width, width, height, color)
        }
      }
      block(0, 0, 0, W - 2 * trim, H - 2 * trim, 0.001, a.walnut ? 0xf4efe4 : 0xfffcf3)
      if (a.walnut) {
        // Stepped walnut moulding with a narrow brass fillet inside the rebate.
        rim(0, trim * 0.14, 0.007, 0x281912)
        rim(trim * 0.14, trim * 0.12, 0.009, 0x76503a)
        rim(trim * 0.26, trim * 0.58, 0.009, 0x482d21)
        rim(trim * 0.84, trim * 0.16, 0.006, 0x211712)
        rim(trim, trim * 0.19, 0.004, 0xb18b50)
        rim(trim * 1.19, trim * 0.065, 0.003, 0xe8cc91)
        rim(trim * 1.255, trim * 0.07, 0.002, 0x79603d)
      } else rim(0, trim, Math.min(0.007, trim * 0.4), wood)
    }
    if (tabletop) {
      // Fold-out stand, from the rear of the frame down to the support.
      const tilt = 0.52
      const length =
        (H * 0.47) / (Math.cos(tilt) + Math.tan(Math.asin(a.normal.y)) * Math.sin(tilt))
      block(
        0,
        -H * 0.03 - (length * Math.cos(tilt)) / 2,
        -depth - (length * Math.sin(tilt)) / 2,
        W * 0.18,
        length,
        0.007,
        wood,
        tilt,
      )
    } else if (!flat) {
      // Contact shadows follow changes to the frame dimensions.
      shadows.push(
        position(new THREE.PlaneGeometry((W * 4) / 3, (H * 4) / 3).translate(0, 0, -depth + 0.002)),
      )
    }
    if (kind === 'wall') {
      const y = -H / 2 - 0.142
      const p = prints[a.index]
      const row = labels.length
      const c = plaque.ctx
      c.fillStyle = '#f6f3ea'
      c.fillRect(0, row * 256, 512, 256)
      c.fillStyle = '#27221d'
      c.font = 'bold 30px Arial'
      c.fillText(p.number, 28, row * 256 + 54)
      c.font = 'italic 43px Georgia'
      c.fillText(p.title, 28, row * 256 + 130, 460)
      c.font = '27px Arial'
      c.fillText('Tommy Lahitte', 28, row * 256 + 211)
      block(0, y, -depth + 0.006, 0.3, 0.15, 0.012, 0xdcd7cc)
      const g = new THREE.PlaneGeometry(0.3, 0.15)
      const uv = g.attributes.uv
      for (let i = 0; i < uv.count; i++)
        uv.setY(i, 1 - ((row + 1 - uv.getY(i)) * 256) / c.canvas.height)
      labels.push(position(g.translate(0, y, -depth + 0.014)))
    }
  }
  function batch(geos: THREE.BufferGeometry[], material: THREE.Material) {
    scene.add(new THREE.Mesh(mergeGeometries(geos), material))
    geos.forEach((g) => g.dispose())
  }
  batch(
    parts,
    new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x24211e, shininess: 36 }),
  )
  batch(labels, new THREE.MeshBasicMaterial({ map: plaque.map }))
  batch(
    shadows,
    new THREE.MeshBasicMaterial({ map: shadow.map, transparent: true, depthWrite: false }),
  )
}
