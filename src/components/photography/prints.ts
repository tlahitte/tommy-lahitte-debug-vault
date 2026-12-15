import assets from './assets.json'
import catalogue from './catalogue.json'

export const details = {
  table: {
    name: 'Reading corner',
    clue: 'Where would you put down a cup of coffee?',
    eye: [-1.86, 1.19, 3.94],
  },
  sideboard: {
    name: 'The sideboard',
    clue: 'Look behind you as you enter.',
    eye: [-0.27, 1.19, 3.79],
  },
  bench: { name: 'The bench', clue: 'A reader left a bookmark.', eye: [0.43, 1.35, 2.17] },
}
export type Detail = keyof typeof details
export const atlasSize = assets.size
export const atlasUrl = '/images/photography/room/prints.webp?v=' + assets.revision
export const prints = catalogue.map(({ id, title, alt, discovery }, index) => {
  const image = assets.photos[id as keyof typeof assets.photos]
  const { width, height, rect, fingerprint } = image
  const [x, y, w, h] = rect
  const base = '/images/photography/v1/' + id
  return {
    id,
    title,
    alt,
    index,
    width,
    height,
    fingerprint,
    rect,
    detail: (discovery ?? null) as Detail | null,
    number: String(index + 1).padStart(2, '0'),
    small: base + '-896.webp?v=' + fingerprint,
    large: base + '-2048.webp?v=' + fingerprint,
    thumbnail: {
      aspectRatio: width + '/' + height,
      backgroundImage: 'url(' + atlasUrl + ')',
      backgroundSize: (100 * atlasSize) / w + '% ' + (100 * atlasSize) / h + '%',
      backgroundPosition: (100 * x) / (atlasSize - w) + '% ' + (100 * y) / (atlasSize - h) + '%',
    },
  }
})
export const discoveryIndex = (place: Detail) => prints.findIndex((p) => p.detail === place)
