# Still Hours · Exhibition notes

The header and Film Photography section link to `/photography/`. The room loads Three.js only on entry. The architecture and furnishings come from the saved Still Hours1.blend scene. Three.js builds the frames from the dimensions of the photographs when the room opens.

## Changing the show

1. In `catalogue.json`, update the source filename, title and description. Keep the ID to reuse a position. The first 45 photographs form the walk. The last three are discoveries with clues and approach positions in `prints.ts`.
2. Run `node src/scripts/prepare-exhibition.mjs "/path/to/v1.0"` from the project root with the original photographs available locally. The script checks for a single placement per ID and compares decoded image fingerprints to reject duplicate prints. Check similar takes visually as well.
3. The script writes the oriented source dimensions and texture coordinates to `assets.json`. It builds full-composition WebPs at up to 896 and 2048 pixels with source metadata removed. The filmstrip and distant prints share `room/prints.webp`. Each tile preserves its original proportions and has four pixels of edge padding. Keep original files outside the repository.
4. Adjust `layout.json` to move an artwork. Each entry has a centre, quaternion and maximum available print width and height in metres. In `frames.ts`, one scale factor fits the original inside these bounds. The physical surround has the same aspect ratio. The top edge stays fixed for suspended prints, and `supportY` anchors upright tabletop frames. Labels, mounting hardware, contact shadows, click targets and camera framing follow the result.
5. Run `node_modules/.bin/vitest run src/components/photography`. Check the room at desktop and phone widths. If the entrance changes visibly, refresh the two blurred loading previews in `room/entry*.webp`.

## Rendering

`room/architecture.glb` holds the static room, dividers, benches and props. Export it without any artwork, frames, labels, hanging prints or their fittings. Bake the floor and wall textures without frame shadows. After a structural change, check the wall and divider planes in `frames.ts`, the hit targets in `scene.ts` and the footprints in `navigation.ts`.

The renderer batches the frame geometry, draws on demand and limits the drawing buffer to 2.4 megapixels. The five separate furniture models load after the initial room. The seven large prints use individual textures. Small prints share one texture and load a sharper version on approach. The viewer loads the full-size WebP on request. Reduced motion skips camera animation. Browsers without WebGL2 get the complete 2D index.

## Still Hours • Furniture

The exhibition uses locally hosted adaptations of five [Poly Haven](https://polyhaven.com/license) assets, released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).

| Model | Creator | Local GLB |
| --- | --- | --- |
| [Mid Century Lounge Chair](https://polyhaven.com/a/mid_century_lounge_chair) | Kuutti Siitonen | lounge.glb |
| [Side Table 01](https://polyhaven.com/a/side_table_01) | James Ray Cock | table.glb |
| [Modern Wooden Cabinet](https://polyhaven.com/a/modern_wooden_cabinet) | Patrik Pangerl | cabinet.glb |
| [Potted Plant 02](https://polyhaven.com/a/potted_plant_02) | Rico Cilliers | plant.glb |
| [Potted Plant 04](https://polyhaven.com/a/potted_plant_04) | James Ray Cock | succulent.glb |

The glTF meshes were simplified, quantized and packed with smaller textures. Where available, ambient occlusion was baked into the base colour. No external requests are needed for these models.

The exhibition architecture, benches, desk, books and lights come from the Blender scene. The original photographs are Tommy Lahitte's work and are separate from the CC0 furniture.
