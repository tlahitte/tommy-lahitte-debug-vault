import sharp from 'sharp'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import { mkdir, readFile, writeFile } from 'node:fs/promises'

const source = process.argv[2]
if (!source) throw new Error('Pass the directory with the original photographs.')
const components = 'src/components/photography'
const read = async (name) => JSON.parse(await readFile(join(components, name + '.json'), 'utf8'))
const catalogue = await read('catalogue')
const { locations } = await read('layout')
const ids = new Set(catalogue.map((p) => p.id))
if (
  ids.size !== catalogue.length ||
  ids.size !== locations.length ||
  new Set(locations.map((a) => a.id)).size !== ids.size ||
  locations.some((a) => !ids.has(a.id))
)
  throw new Error('Every photograph must have exactly one placement.')

const dest = 'public/images/photography'
const folder = join(dest, 'v1')
const room = join(dest, 'room')
await mkdir(folder, { recursive: true })
await mkdir(room, { recursive: true })
const hash = (data) => createHash('sha256').update(data).digest('hex').slice(0, 20)
const rows = Math.ceil(Math.sqrt(catalogue.length))
// Fit all tiles in a single texture on devices with a 2048 px limit.
const cell = Math.min(288, Math.floor(2048 / rows)),
  padding = 4,
  size = rows * cell
const photos = {},
  seen = new Map(),
  tiles = []
for (const [index, p] of catalogue.entries()) {
  const input = sharp(join(source, p.file)).autoOrient().toColourspace('srgb')
  const meta = await input.metadata()
  const { width, height } = meta.autoOrient
  const inside = (n) => input.clone().resize(n, n, { fit: 'inside', withoutEnlargement: true })
  // Compare decoded pixels so a renamed copy or a metadata edit cannot create a second print.
  const fingerprint = hash(await inside(128).removeAlpha().raw().toBuffer())
  if (seen.has(fingerprint))
    throw new Error('Duplicate photographs ' + p.file + ' and ' + seen.get(fingerprint))
  seen.set(fingerprint, p.file)
  const small = await inside(896).webp({ quality: 81 }).toBuffer()
  const large = await inside(2048).webp({ quality: 84 }).toBuffer()
  await writeFile(join(folder, p.id + '-896.webp'), small)
  await writeFile(join(folder, p.id + '-2048.webp'), large)
  // Preserve each aspect ratio inside the atlas. UVs sample only the image,
  // with four replicated edge pixels outside it to protect mipmaps.
  const left = (index % rows) * cell,
    top = Math.floor(index / rows) * cell
  const tile = await inside(cell - padding * 2)
    .extend({ top: padding, bottom: padding, left: padding, right: padding, extendWith: 'copy' })
    .png()
    .toBuffer({ resolveWithObject: true })
  tiles.push({ input: tile.data, left, top })
  const rect = [
    left + padding,
    top + padding,
    tile.info.width - 2 * padding,
    tile.info.height - 2 * padding,
  ]
  photos[p.id] = { width, height, fingerprint, rect }
  console.log(index + 1, p.id, width, height)
}
const atlas = await sharp({
  create: { width: size, height: size, channels: 3, background: '#f4f1ea' },
})
  .composite(tiles)
  .webp({ quality: 86 })
  .toBuffer()
await writeFile(join(room, 'prints.webp'), atlas)
await writeFile(
  join(components, 'assets.json'),
  JSON.stringify({ size, revision: hash(atlas), photos }, null, 2) + '\n',
)
