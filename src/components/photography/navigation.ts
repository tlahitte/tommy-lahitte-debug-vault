// Horizontal footprints in metres, with walking clearance included.
// Focus moves may rise over a seat but must still go around vertical displays.
type Point = { x: number; z: number }
function obstacle(x: number, z: number, w: number, d: number, yaw = 0) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  function local(p: Point) {
    return { x: (p.x - x) * c - (p.z - z) * s, z: (p.x - x) * s + (p.z - z) * c }
  }
  const inside = (p: Point) => {
    const a = local(p)
    return Math.abs(a.x) < w && Math.abs(a.z) < d
  }
  const corners = [-1, 1].flatMap((i) =>
    [-1, 1].map((j) => ({
      x: x + i * (w + 0.025) * c + j * (d + 0.025) * s,
      z: z - i * (w + 0.025) * s + j * (d + 0.025) * c,
    })),
  )
  // Clip a line segment against the two slabs of a rotated rectangle.
  function blocks(a: Point, b: Point) {
    const p = local(a),
      q = local(b)
    let lo = 0,
      hi = 1
    for (const [u, v, r] of [
      [p.x, q.x, w],
      [p.z, q.z, d],
    ]) {
      if (Math.abs(u - v) < 1e-7) {
        if (Math.abs(u) >= r) return false
        continue
      }
      const t = (-r - u) / (v - u),
        k = (r - u) / (v - u)
      lo = Math.max(lo, Math.min(t, k))
      hi = Math.min(hi, Math.max(t, k))
      if (lo >= hi) return false
    }
    return true
  }
  return { inside, blocks, corners }
}
const panels = [
  obstacle(-3.99, -0.746, 1.02, 0.4, 0.019),
  obstacle(3.994, 3.154, 1.02, 0.4, 0.019),
  obstacle(1.933, -3.545, 0.95, 0.22, -0.76),
  obstacle(-1.982, -3.754, 0.95, 0.22, 0.811),
]
const seats = [
  obstacle(-0.296, 1.524, 1.35, 0.53),
  obstacle(1.62, -0.12, 0.52, 1.36),
  obstacle(-3.09, 5.32, 0.72, 0.78),
  obstacle(-2.215, 5.53, 0.44, 0.42),
  obstacle(-4.18, 5.37, 0.81, 0.81),
  obstacle(0, 5.64, 1.4, 0.48),
]
const all = [...panels, ...seats]
const inBounds = (p: Point) => Math.abs(p.x) < 4.53 && Math.abs(p.z) < 5.74
export function walkable(p: Point, from?: Point) {
  return inBounds(p) && !all.some((o) => o.inside(p) && (!from || !o.inside(from)))
}
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
export function route(from: Point, to: Point, walk: boolean) {
  const obstacles = (walk ? all : panels).filter((o) => !o.inside(from) && !o.inside(to))
  const open = (a: Point, b: Point) => !obstacles.some((o) => o.blocks(a, b))
  if (open(from, to)) return [from, to]
  const nodes = [
    from,
    to,
    ...obstacles
      .flatMap((o) => o.corners)
      .filter((p) => inBounds(p) && !obstacles.some((o) => o.inside(p))),
  ]
  const cost = nodes.map(() => Infinity),
    prev = nodes.map(() => -1)
  const visited = new Set<number>()
  cost[0] = 0
  while (visited.size < nodes.length) {
    let best = -1
    for (let i = 0; i < nodes.length; i++)
      if (!visited.has(i) && cost[i] < (best < 0 ? Infinity : cost[best])) best = i
    if (best === -1) return []
    if (best === 1) break
    visited.add(best)
    for (let i = 0; i < nodes.length; i++) {
      if (visited.has(i)) continue
      const d = cost[best] + distance(nodes[best], nodes[i])
      if (d < cost[i] && open(nodes[best], nodes[i])) {
        cost[i] = d
        prev[i] = best
      }
    }
  }
  const path = []
  for (let i = 1; i >= 0; i = prev[i]) path.unshift(nodes[i])
  return path
}
