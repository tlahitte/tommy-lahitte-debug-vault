import * as THREE from 'three'
import { details, prints } from './prints'
import { prepareScene } from './scene'
import type { Artwork } from './frames'
import { route, distance, walkable } from './navigation'

const clamp = THREE.MathUtils.clamp
const neutral = { x: 0, y: 1.42, z: 5.04, yaw: 0, pitch: 0.072 }
type Pose = typeof neutral

export async function mountRoom(
  canvas: HTMLCanvasElement,
  approach: (i: number | null) => void,
  select: (i: number | null) => void,
  enlarge: (i: number) => void,
  fail: () => void,
  isLive: () => boolean,
) {
  if (!canvas.getContext('webgl2', { antialias: true, alpha: false }))
    throw Error('WebGL2 not available')
  const { scene, targets, art, floor, close, furnish, sharpen } = await prepareScene()
  if (!isLive()) {
    close()
    return null
  }
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false })
  const camera = new THREE.PerspectiveCamera(52, 1, 0.06, 26)
  const ray = new THREE.Raycaster()
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  let disposed = false,
    animation = 0,
    last = 0
  let pose = { ...neutral }
  let current: Artwork | null = null,
    area: number | null = null,
    atEntrance = true
  let motion: {
    from: Pose
    to: Pose
    start: number
    duration: number
    path: ReturnType<typeof route>
    length: number
  } | null = null
  const keys = new Set<string>()
  const primary = prints.map((p) => art.find((a) => a.index === p.index)!)
  function invalidate() {
    if (!animation && !disposed && !canvas.hidden) animation = requestAnimationFrame(render)
  }
  function render(now: number) {
    animation = 0
    if (disposed || canvas.hidden) return
    if (motion) {
      const { from, to, start, duration, path, length } = motion
      const t = clamp((now - start) / duration, 0, 1),
        s = t * t * (3 - 2 * t)
      let remaining = s * length
      for (let i = 1; i < path.length; i++) {
        const a = path[i - 1],
          b = path[i],
          d = distance(a, b)
        if (remaining > d && i < path.length - 1) {
          remaining -= d
          continue
        }
        const f = d ? remaining / d : 1
        pose.x = a.x + (b.x - a.x) * f
        pose.z = a.z + (b.z - a.z) * f
        break
      }
      for (const k of ['y', 'pitch', 'yaw'] as const) pose[k] = from[k] + (to[k] - from[k]) * s
      const lift = Math.max(0, neutral.y - Math.min(from.y, to.y))
      pose.y += lift * Math.min(1, length / 2.5) * 4 * s * (1 - s)
      if (t === 1) {
        pose = { ...to }
        motion = null
      } else invalidate()
    }
    if (keys.size) {
      pose.y = neutral.y
      pose.pitch = clamp(pose.pitch, -0.55, 0.65)
      const forward = +keys.has('w') - +keys.has('s'),
        right = +keys.has('d') - +keys.has('a')
      const step =
        (Math.min(0.05, (now - last) / 1000) * 2.6) / Math.max(1, Math.hypot(forward, right))
      const c = Math.cos(pose.yaw),
        s = Math.sin(pose.yaw)
      const x = pose.x + step * (right * c - forward * s),
        z = pose.z - step * (forward * c + right * s)
      if (walkable({ x, z: pose.z }, pose)) pose.x = x
      if (walkable({ x: pose.x, z }, pose)) pose.z = z
      invalidate()
    }
    last = now
    camera.position.set(pose.x, pose.y, pose.z)
    camera.rotation.set(pose.pitch, pose.yaw, 0, 'YXZ')
    renderer.render(scene, camera)
  }
  function go(to: Pose, instant = false, walking = false) {
    keys.clear()
    const delta = to.yaw - pose.yaw
    to.yaw = pose.yaw + Math.atan2(Math.sin(delta), Math.cos(delta))
    const path = route({ ...pose }, to, walking)
    const length = path.slice(1).reduce((n, p, i) => n + distance(path[i], p), 0)
    if (instant || reduce.matches || !path.length) {
      motion = null
      pose = to
    } else
      motion = {
        from: { ...pose },
        to,
        start: performance.now(),
        duration: Math.min(1560, 440 + length * 101 + Math.abs(to.yaw - pose.yaw) * 65),
        path,
        length,
      }
    invalidate()
  }
  function lookAt(eye: number[], target: number[]): Pose {
    const [x, y, z] = eye
    const dir = new THREE.Vector3(x, y, z).sub(new THREE.Vector3().fromArray(target)).normalize()
    return { x, y, z, yaw: Math.atan2(dir.x, dir.z), pitch: -Math.asin(dir.y) }
  }
  function home() {
    return { ...neutral, pitch: camera.aspect < 1 ? 0.105 : 0.072 }
  }
  function visit(a: Artwork | null, instant = false) {
    area = null
    approach(null)
    atEntrance = !a
    current = a
    sharpen(a, invalidate)
    if (!a) {
      go(home(), instant)
      return
    }
    // Derive the close-up from the actual photo plane, including tilted easels.
    const { w, h, normal, center } = a
    const flat = normal.y > 0.95
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(a.rotation)
    const yaw = flat ? Math.atan2(-right.z, right.x) : Math.atan2(normal.x, normal.z)
    const pitch = flat ? -Math.PI / 2 : -Math.asin(clamp(normal.y, -1, 1))
    const padding = a.walnut ? 0.5 : a.kind === 'hidden' ? 0.56 : a.featured ? 0.64 : 0.57
    const d =
      Math.max(h, w / camera.aspect) / (2 * padding * Math.tan((camera.fov * Math.PI) / 360))
    const pos = center
      .clone()
      .add(new THREE.Vector3(0, 0, d).applyEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ')))
    go({ x: pos.x, y: pos.y, z: pos.z, yaw, pitch }, instant)
  }
  function focus(i: number | null, instant = false) {
    visit(i === null ? null : primary[i], instant)
  }
  function inspect(i: number, instant = false) {
    const view = primary[i]
    const place = prints[i].detail
    if (!place) return
    const eye = details[place].eye
    current = null
    sharpen(null, invalidate)
    select(null)
    atEntrance = false
    area = i
    approach(i)
    go(lookAt(eye, view.center.toArray()), instant)
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    camera.aspect = w / h
    camera.fov = clamp((2 * Math.atan(0.94 / camera.aspect) * 180) / Math.PI, 40, 80)
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(1.8, window.devicePixelRatio, Math.sqrt(2400000 / (w * h))))
    renderer.setSize(w, h, false)
    if (area !== null) inspect(area, true)
    else if (current || atEntrance) visit(current, true)
    invalidate()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()
  let drag: { x: number; y: number; id: number; start: Pose; active: boolean } | null = null
  let hover = 0
  function hit(e: MouseEvent) {
    const r = canvas.getBoundingClientRect()
    ray.setFromCamera(
      new THREE.Vector2(
        ((e.clientX - r.left) * 2) / r.width - 1,
        1 - ((e.clientY - r.top) * 2) / r.height,
      ),
      camera,
    )
    return ray.intersectObjects(targets, false)[0]
  }
  function free() {
    atEntrance = false
    motion = null
    if (area !== null) {
      area = null
      approach(null)
    }
    if (current) {
      current = null
      sharpen(null, invalidate)
      select(null)
    }
  }
  let tapped = false
  function down(e: PointerEvent) {
    if (!e.isPrimary || e.button !== 0) return
    tapped = false
    canvas.setPointerCapture(e.pointerId)
    drag = { x: e.clientX, y: e.clientY, id: e.pointerId, start: { ...pose }, active: false }
  }
  function move(e: PointerEvent) {
    if (!drag) {
      if (!hover && e.pointerType === 'mouse')
        hover = requestAnimationFrame(() => {
          hover = 0
          if (drag || canvas.hidden) return
          const obj = hit(e)?.object
          canvas.style.cursor =
            obj && (obj === floor || Object.keys(obj.userData).length) ? 'pointer' : 'grab'
        })
      return
    }
    if (e.pointerId !== drag.id) return
    const x = e.clientX - drag.x,
      y = e.clientY - drag.y
    if (!drag.active && Math.hypot(x, y) < 5) return
    if (!drag.active) {
      free()
      drag.active = true
    }
    canvas.style.cursor = 'grabbing'
    pose.yaw = drag.start.yaw + (x * 2.45) / Math.max(390, canvas.clientWidth)
    pose.pitch = clamp(drag.start.pitch + (y * 1.42) / canvas.clientHeight, -1.52, 0.86)
    invalidate()
  }
  function up(e: PointerEvent) {
    if (drag?.id !== e.pointerId) return
    tapped = !drag.active
    drag = null
    canvas.style.cursor = 'grab'
  }
  // Wait for the browser's click so a touch cannot also activate the newly opened viewer.
  function activate(e: MouseEvent) {
    if (!tapped) return
    tapped = false
    const result = hit(e)
    if (!result) return
    const { object, point } = result
    const data = object.userData
    if (object === floor) {
      const x = clamp(point.x, -4.42, 4.42),
        z = clamp(point.z, -5.51, 5.51)
      if (!walkable({ x, z })) return
      free()
      go({ ...pose, x, z, y: neutral.y, pitch: 0 }, false, true)
    } else if (data.area !== undefined) inspect(data.area)
    else if (data.desk) {
      free()
      go(lookAt([-2.31, 1.24, 3.46], [-4.2, 0.96, 5.31]))
    } else if (data.art) {
      const a: Artwork = data.art
      if (a === current) enlarge(a.index)
      else {
        visit(a)
        select(a.index)
      }
    }
  }
  function cancel() {
    drag = null
    tapped = false
    keys.clear()
    canvas.style.cursor = 'grab'
  }
  function key(e: KeyboardEvent) {
    const k = e.key.toLowerCase()
    if (e.type === 'keyup') {
      keys.delete(k)
      return
    }
    if (
      !['w', 'a', 's', 'd'].includes(k) ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      canvas.hidden ||
      document.querySelector('dialog[open]')
    )
      return
    free()
    keys.add(k)
    invalidate()
  }
  const events = new AbortController(),
    opts = { signal: events.signal }
  canvas.addEventListener('pointerdown', down, opts)
  canvas.addEventListener('pointermove', move, opts)
  canvas.addEventListener('pointerup', up, opts)
  canvas.addEventListener('click', activate, opts)
  canvas.addEventListener('pointercancel', cancel, opts)
  canvas.addEventListener('webglcontextlost', fail, opts)
  window.addEventListener('keydown', key, opts)
  window.addEventListener('keyup', key, opts)
  window.addEventListener('blur', cancel, opts)
  // Allow the entrance to paint before loading the models behind the visitor.
  void furnish(invalidate, () => disposed).catch(() => {
    if (!disposed) fail()
  })
  return {
    focus,
    inspect,
    cancel,
    dispose() {
      disposed = true
      events.abort()
      observer.disconnect()
      cancelAnimationFrame(animation)
      cancelAnimationFrame(hover)
      close()
      renderer.dispose()
    },
  }
}
