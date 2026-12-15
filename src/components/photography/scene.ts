import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import layout from './layout.json'
import { prints, discoveryIndex, atlasSize, atlasUrl } from './prints'
import { addFrames, artwork, type Artwork } from './frames'

const root = '/images/photography/room/'
const plane = () => new THREE.PlaneGeometry()
export function release(scene: THREE.Object3D) {
  const materials = new Set<THREE.Material>()
  const geometries = new Set<THREE.BufferGeometry>()
  const textures = new Set<THREE.Texture>()
  scene.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return
    geometries.add(obj.geometry)
    for (const m of [obj.material].flat()) materials.add(m)
  })
  materials.forEach((m) => {
    if ('map' in m && m.map instanceof THREE.Texture) textures.add(m.map)
    if (m instanceof THREE.MeshPhongMaterial && m.emissiveMap) textures.add(m.emissiveMap)
    m.dispose()
  })
  textures.forEach((tex) => {
    if (typeof ImageBitmap !== 'undefined' && tex.image instanceof ImageBitmap) tex.image.close()
    tex.dispose()
  })
  geometries.forEach((g) => g.dispose())
}

// Cycles supplies indirect light, the track lights and static shadows.
// Only the frames, floor finish and furniture respond to these real-time lights.
function lightRoom(scene: THREE.Scene) {
  const sky = new THREE.HemisphereLight(0xfffbf7, 0xeadcd0, 2.54)
  const sun = new THREE.DirectionalLight(0xfff2db, 1.42)
  sun.position.set(0.39, 1, 0.26) // Match the skylight shadows on the parquet.
  const lamp = new THREE.PointLight(0xffcb93, 0.49, 2.65, 2)
  lamp.position.set(-1.728, 1.6, 5.61)
  scene.add(sky, sun, lamp)
}
export async function prepareScene() {
  const scene = new THREE.Scene()
  lightRoom(scene)
  scene.background = new THREE.Color('#ede9e0')
  const targets: THREE.Mesh[] = []
  const art = layout.locations.map(artwork)
  addFrames(scene, art)
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const images = new THREE.TextureLoader()
  const hitMaterial = new THREE.MeshBasicMaterial()
  const quad = plane()
  const box = new THREE.BoxGeometry()
  function hit(
    geometry: THREE.BufferGeometry,
    position: number[],
    scale: number[],
    data: Record<string, unknown>,
    yaw = 0,
  ) {
    const m = new THREE.Mesh(geometry, hitMaterial)
    m.position.fromArray(position)
    m.scale.fromArray(scale)
    m.rotation.y = yaw
    m.userData = data
    targets.push(m)
    return m
  }
  const loadTexture = async (url: string) => {
    // Match the CSS filmstrip request mode so the browser can reuse its atlas.
    const image = new Image()
    if (url !== atlasUrl) image.crossOrigin = 'anonymous'
    image.src = url
    await image.decode()
    const texture = new THREE.Texture(image)
    texture.needsUpdate = true
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 4
    return texture
  }
  // Keep the photographs independent of the room lighting.
  const map = async (url: string) => new THREE.MeshBasicMaterial({ map: await loadTexture(url) })
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 12), new THREE.MeshPhongMaterial())
  floor.rotation.x = -Math.PI / 2

  scene.add(floor)
  targets.push(floor)
  const pending: Promise<unknown>[] = [
    loadTexture(root + 'floor.webp?v=3').then((texture) => {
      floor.material.dispose()
      // Use the baked diffuse layer once. Only the sheen changes with the camera.
      floor.material = new THREE.MeshPhongMaterial({
        color: 0x000000,
        emissive: 0xffffff,
        emissiveMap: texture,
        specular: 0x292621,
        shininess: 18,
      })
    }),
    loader.loadAsync(root + 'architecture.glb?v=2').then((g) => scene.add(g.scene)),
  ]
  for (let side = 0; side < 4; side++) {
    pending.push(
      map(root + 'wall.' + side + '.webp?v=3').then((surface) => {
        const wall = new THREE.Mesh(new THREE.PlaneGeometry(side % 2 ? 12 : 9.6, 4.25), surface)
        wall.rotation.y = (-side * Math.PI) / 2
        wall.position.y = 2.125
        wall.translateZ(side % 2 ? -4.8 : -6)
        scene.add(wall)
      }),
    )
  }
  // One atlas draw for the smaller prints, with individual ray targets.
  const batches = new Map<string, THREE.BufferGeometry[]>()
  for (const a of art) {
    const { index, rotation, center, featured, w, h, kind } = a
    const geo = new THREE.PlaneGeometry(w, h)
    const uv = geo.attributes.uv
    if (!featured) {
      const [x, y, width, height] = prints[index].rect
      for (let i = 0; i < uv.count; i++)
        uv.setXY(
          i,
          (x + width * uv.getX(i)) / atlasSize,
          1 - (y + height * (1 - uv.getY(i))) / atlasSize,
        )
    }
    // Keep the single-sided emulsion just clear of its backing, even at
    // the far end of the room on mobile GPUs with limited depth precision.
    const face = center.clone().addScaledVector(a.normal, 0.002)
    geo.applyQuaternion(rotation).translate(face.x, face.y, face.z)
    const url = featured ? prints[index].small : atlasUrl
    if (!batches.has(url)) batches.set(url, [])
    batches.get(url)!.push(geo)
    hit(quad, center.toArray(), [a.outerW, a.outerH, 1], { art: a }).quaternion.copy(rotation)
    if (kind === 'suspended') {
      const back = center.clone().addScaledVector(a.normal, -0.012)
      hit(box, back.toArray(), [w, 0.001 + h, 0.013], {}).quaternion.copy(rotation)
    }
  }
  for (const [url, geos] of batches) {
    pending.push(
      map(url).then((material) => {
        material.polygonOffset = true
        material.polygonOffsetFactor = -1
        material.polygonOffsetUnits = -2
        scene.add(new THREE.Mesh(mergeGeometries(geos), material))
        geos.forEach((g) => g.dispose())
      }),
    )
  }
  // Use light-weight proxies instead of raycasting dense scan geometry on hover.
  hit(box, [-3.99, 1.43, -0.746], [1.51, 2.29, 0.064], {}, 0.019)
  hit(box, [3.994, 1.43, 3.154], [1.51, 2.29, 0.064], {}, 0.019)
  hit(box, [-0.296, 0.225, 1.524], [2.31, 0.444, 0.66], { area: discoveryIndex('bench') })
  hit(box, [1.62, 0.25, -0.12], [0.65, 0.5, 2.31], {})
  hit(box, [-2.215, 0.273, 5.529], [0.56, 0.546, 0.46], { area: discoveryIndex('table') })
  hit(box, [-3.09, 0.45, 5.28], [0.94, 0.9, 0.98], { area: discoveryIndex('table') }, -2.714)
  hit(box, [0, 0.34, 5.64], [2.44, 0.68, 0.52], { area: discoveryIndex('sideboard') })
  hit(box, [-4.18, 0.8, 5.37], [1.17, 0.03, 1.17], { desk: true })
  targets.forEach((t) => t.updateMatrixWorld())
  // Keep at most one high-resolution detail on the GPU. The atlas stays visible while
  // loading, or if the optional higher resolution image is unavailable.
  let detail: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> | null = null
  let requested: Artwork | null = null
  function sharpen(a: Artwork | null, refresh: () => void) {
    if (requested === a) return
    requested = a
    if (detail) {
      scene.remove(detail)
      release(detail)
      detail = null
    }
    if (!a || a.featured) return
    images.load(prints[a.index].small, (texture) => {
      if (requested !== a || detail) {
        texture.dispose()
        return
      }
      texture.colorSpace = THREE.SRGBColorSpace
      texture.anisotropy = 4
      const material = new THREE.MeshBasicMaterial({
        map: texture,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -3,
      })
      detail = new THREE.Mesh(new THREE.PlaneGeometry(a.w, a.h), material)
      detail.position.copy(a.center).addScaledVector(a.normal, 0.0025)
      detail.quaternion.copy(a.rotation)
      detail.renderOrder = 1
      scene.add(detail)
      refresh()
    })
  }
  const close = () => {
    requested = null
    release(scene)
    hitMaterial.dispose()
    quad.dispose()
    box.dispose()
  }
  const done = await Promise.allSettled(pending)
  if (done.some((r) => r.status === 'rejected')) {
    close()
    throw Error('Could not load the gallery surfaces')
  }
  // Behind the initial view. Reuse shared glTF buffers for repeat objects.
  async function furnish(refresh: () => void, disposed: () => boolean) {
    await Promise.all(
      [...new Set(layout.furniture.map((o) => o.asset))].map(async (asset) => {
        const { scene: model } = await loader.loadAsync(root + asset + '.glb')
        if (disposed()) {
          release(model)
          return
        }
        for (const item of layout.furniture.filter((f) => f.asset === asset)) {
          const group = model.clone()
          group.applyMatrix4(new THREE.Matrix4().fromArray(item.matrix))
          scene.add(group)
        }
        refresh()
      }),
    )
  }
  return { scene, targets, art, floor, close, furnish, sharpen }
}
