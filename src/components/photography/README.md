# Still Hours | Photography gallery

[Open the gallery](https://tommylahitte.com/photography/) · [Project README](../../../README.md)

Use this guide to operate, change, and test the gallery. Run all commands from the repository root.

**Keep the complete photograph visible.** Make each frame fit the photograph. Give each photograph one position in the room.

## Find a procedure

- [Start the gallery](#start-the-gallery) or [use the controls](#use-the-gallery).
- [Find the file to edit](#select-the-correct-file).
- [Replace a photograph](#replace-one-photograph) or [change the total number](#change-the-number-of-photographs).
- [Set a frame size](#set-the-size), [move a print](#move-a-print), or [change a discovery](#change-a-discovery).
- [Change the Blender geometry or furniture](#change-the-blender-geometry-or-furniture).
- [Check performance](#keep-the-gallery-responsive), [test a change](#test-a-change), or [correct a fault](#correct-a-fault).
- [Release a change](#release-a-change).

## Start the gallery

Use Node.js 22.12 or later in the Node.js 22 series. Use pnpm 10.32.1 for this repository.
The separate npm preview uses its own lockfile.

1. Confirm that you are in the correct repository.
2. Check the branch and the pending changes.
3. Install the packages from the lockfile.
4. Start the development server.

```sh
git rev-parse --show-toplevel
git status --short --branch
pnpm install --frozen-lockfile
pnpm dev --hostname 127.0.0.1 --port 3000
```

Open [the local gallery](http://127.0.0.1:3000/photography/).
If port 3000 is busy, check which project uses it.
Use a different port for a second copy.
Stop the server with Control+C.

The repository contains all the web images and models.
You need the original photographs only to prepare new image files.
You need Blender only to change the source scene.

## Use the gallery

| Task | Action |
| --- | --- |
| Enter from the home page | Select **Photography**. Alternatively, open **Film Photography** and select **Enter the gallery**. |
| Enlarge the room | Select **Full screen**. Select **Exit full screen** to return to the page. |
| Turn | Drag the room view. On a phone, swipe left or right. Use full screen to tilt the camera up or down. |
| Walk | Select a clear point on the floor. On a keyboard, use W, A, S, and D. |
| Approach a print | Select its frame, hanging print, or thumbnail. |
| Open the viewer | Select the same print again. Alternatively, select **View print**. |
| Change the photograph | Use the left or right arrow. On a touch screen, swipe the image at its initial size. |
| Examine detail | Select the image to zoom in. Select it again to show the complete image. |
| Return | Close the viewer. Select **Room view** or press Escape in the room. |
| Find a hidden print | Select **Hidden prints**. Select a clue. Select the small print or **Look closer**. |
| Reset the discoveries | Open the clues. Select **Hide the prints again**. |
| Browse without movement | Select **Index**. Select a photograph to open the viewer. |

A new visitor can select 95 photographs in the filmstrip.
Each discovery adds one photograph to the filmstrip and the index.
If WebGL2 fails, the index gives access to all 98 photographs.

## Select the correct file

| Task | File |
| --- | --- |
| Change the sequence, title, description, or original file | [catalogue.json](catalogue.json) |
| Change a position, orientation, size limit, or furniture transform | [layout.json](layout.json) |
| Prepare the web images | [prepare-exhibition.mjs](../../scripts/prepare-exhibition.mjs) |
| Inspect the generated image dimensions and texture coordinates | [assets.json](assets.json) |
| Change image URLs, thumbnail styles, clues, or approach positions | [prints.ts](prints.ts) |
| Change frames, mats, stands, labels, or contact shadows | [frames.ts](frames.ts) |
| Change geometry, textures, lights, or selection targets | [scene.ts](scene.ts) |
| Change the camera, controls, or render loop | [room.ts](room.ts) |
| Change walking limits or routes | [navigation.ts](navigation.ts) |
| Change the viewer, index, help, or saved discoveries | [Exhibition.tsx](Exhibition.tsx) |
| Change the screen layout | [exhibition.css](exhibition.css) |
| Change the banner image, page title, description, or canonical URL | [page.tsx](../../app/photography/page.tsx) |
| Change the entry links | [Header.tsx](../layout/Header.tsx) and [DisciplinesSection.tsx](../home/DisciplinesSection.tsx) |
| Change the site map entry | [sitemap.ts](../../app/sitemap.ts) |
| Check geometry and navigation | [navigation.test.ts](navigation.test.ts) |

## Keep the site layout

Use the header, footer, Denim font, and palette from the site layout.
Use [PageBanner](../ui/PageBanner.tsx) for the page heading.
Keep the gallery controls below the banner.
Keep the page scroll available until the visitor opens a dialog or selects full screen.

To change the banner, set the cover ID in [page.tsx](../../app/photography/page.tsx).
Select a public print from the catalogue. The current cover is *In bloom*.
Use the two generated image URLs for the responsive banner.
Check the banner crop on a phone and a desktop.
Keep the complete photograph in the room, index, and viewer.

## Change the photographs

### Choose the smallest change

| Change | Procedure |
| --- | --- |
| Correct a title or description | Edit only `title` or `alt` in the catalogue. |
| Change the walk sequence | Move complete catalogue entries. Keep the discoveries last. Rebuild the images to refresh the texture order. |
| Move a photograph | Change its location in the layout. Keep its ID. |
| Exchange two positions | Exchange the two location IDs in the layout. Check the size and support at each position. |
| Replace a photograph | Use the procedure below. |
| Add or remove a photograph | Change both the catalogue and the layout. Update the counts and tests. Rebuild the images. |

The catalogue order sets the print numbers.
The location ID connects each print to its position.
The order of the locations does not set the walk sequence.

### Replace one photograph

1. Check that all catalogue originals are available locally.
2. Save a copy of any pending image edits outside the repository.
3. Find the catalogue entry by ID.
4. Keep the ID to reuse the position and discovery history.
5. Set `file` to the exact filename in the source folder.
6. Set `title` to the display title.
7. Describe the visible subject in `alt`.
8. Keep the existing `discovery` value for a hidden print.
9. Run the image preparation procedure.
10. Compare the four image edges with the original.

This example shows an existing catalogue entry.

```json
{
  "id": "across-the-harbour",
  "file": "000000350027.jpg",
  "title": "Across the harbour",
  "alt": "Two people in silhouette against the hazy Hong Kong skyline"
}
```

### Prepare the web images

**CAUTION**

The script writes files as it processes the catalogue.
A failure can leave an incomplete set.
Correct the cause and run the full procedure again.

1. Replace the example path with the folder that contains the originals.
2. Run the command once for the complete catalogue.

```sh
node src/scripts/prepare-exhibition.mjs "/absolute/path/to/Website_Gallery/v1.0"
```

3. Check the generated files in [the image directory](../../../public/images/photography/).
4. Check the changes to `assets.json`.
5. If you removed an ID, check for obsolete files with that ID.
6. Remove only the obsolete web copies.
7. Keep the original scans outside the repository.

| Output | Function |
| --- | --- |
| `v1/<id>-896.webp` | Supplies the index, large prints, and close views. The maximum long edge is 896 pixels. |
| `v1/<id>-2048.webp` | Supplies the viewer. The maximum long edge is 2048 pixels. |
| `room/prints.webp` | Contains small images for the filmstrip and the room. This shared texture is the atlas. |
| `assets.json` | Stores oriented dimensions, image fingerprints, atlas revision, and each image rectangle. |

Sharp applies the EXIF orientation before it resizes each image.
The script uses `fit: 'inside'` and prevents enlargement.
Keep the scan edges. Do not crop, stretch, or force a standard print ratio.

The script checks for one location per ID.
It compares fingerprints of decoded, reduced images.
A renamed copy can fail this check.
Different exposures of the same subject can pass.
Compare the photographs visually before publication.

The current atlas measures 2040 × 2040 pixels.
Each cell measures 204 × 204 pixels.
Four pixels of edge padding protect each side.
Use the same request mode for the filmstrip and the 3D atlas.
Check that the browser requests the atlas once.
The script limits the atlas to 2048 pixels per side.
The rectangle contains `[left, top, width, height]` in pixels.
Use this rectangle for the visible area.
Keep the padding outside the image.

### Change the number of photographs

1. Give each new print a unique ID with lowercase letters, digits, and hyphens.
2. Add one catalogue entry and one location for each new print.
3. Remove both entries for each print that you delete.
4. Keep each discovery key unique.
5. Update the page description, help text, tests, and this guide.
6. Check the new atlas size against the texture limits of target devices.
7. Prepare the images again.
8. Check the sequence from the last print to the first print.

## Change the room

### Read a location

Use metres for distances. The floor is at Y = 0.
At the entrance, positive X points right. Positive Y points up. Negative Z points into the room.
The side walls are at X = ±4.8. The end walls are at Z = ±6.

| Field | Meaning |
| --- | --- |
| `id` | Matches one catalogue ID. |
| `kind` | Selects the mounting method. |
| `center` | Sets the location anchor in world coordinates `[x, y, z]`. |
| `rotation` | Sets a unit quaternion in Three.js order `[x, y, z, w]`. Local positive Z points out of the print. |
| `bounds` | Limits the print width and height. The outer frame needs additional space. |
| `finish` | Selects the special frame for *In bloom*. Omit this field for the standard finish. |
| `supportY` | Sets the height of the support surface for an upright furniture frame. |

| Kind | Count | Mounting method |
| --- | ---: | --- |
| `wall` | 5 | Large wall frame with a label below it |
| `mosaic` | 72 | Small wall frame in a group |
| `diptych` | 2 | One of two frames near a corner |
| `divider` | 10 | Small frame on a painted partition |
| `suspended` | 2 | Single-sided print with rails and wires |
| `hidden` | 7 | Upright frame on furniture or flat print on the bench |

### Set the size

The function `fit()` calculates one scale for both dimensions.

```text
scale = min(maximum width / source width, maximum height / source height)
print width  = source width  × scale
print height = source height × scale
```

For example, a 3000 × 2000 image fits a 0.60 × 0.60 m space at 0.60 × 0.40 m.
A standard mosaic frame multiplies both dimensions by 1.19.
Its outer dimensions are 0.714 × 0.476 m.

The frame for *In bloom* uses the `walnut-brass` finish.
It has a wider ivory mat and a brass strip inside the walnut frame.
The outer dimensions are 1.36 times the print dimensions.
Keep the original print size and location when you change the finish.

1. Change the two limits in `bounds`.
2. Check the space around the outer frame.
3. Check the label and shadow.
4. Check the camera view at desktop and phone widths.

Do not change the texture coordinates to fill a frame.
Use the same plane dimensions for both views.

### Move a print

The first 48 locations preserve the original installation.
The next 50 locations use the four walls and the inward faces of the two partitions.
Keep new frames flush with the support surface.
The local positive Z axis must point towards the room interior.
Check the lamp in the reading corner from each camera position.

1. Find its ID in `layout.json`.
2. For a wall print, move the anchor parallel to the wall.
3. Keep the front of the print inside the room.
4. Check the frame from the side. Its back must touch the wall.
5. For a divider, check the pivot and thickness in `artwork()`.
6. For a suspended print, keep the top edge at the rail. Check both wires against the ceiling.
7. For an upright furniture frame, set `supportY` to the support height.
8. Point the frame towards the center of the room.
9. Select the frame from a distance. Check the complete photograph at close range.

### Change a discovery

The layout value `hidden` selects a mount.
The optional catalogue field `discovery` controls visibility.
Four furniture photographs are available from the start.
Only three require discovery.

| Key | Current print | Location |
| --- | --- | --- |
| `table` | A patch of sky | Reading corner |
| `sideboard` | Street corner | Cabinet behind the visitor |
| `bench` | Brixton steps | Book on the bench |

1. Set the discovery key in the catalogue entry.
2. Set the clue and camera position in `prints.ts`.
3. Check the furniture selection box in `scene.ts`.
4. Select the clue. Check that the small print is visible.
5. Select the print. Check that it appears once in the filmstrip.
6. Reload the page. Check that the discovery persists.
7. Reset the discoveries. Check that the initial count returns to 95.

The browser stores discovered IDs under `still-hours:found:collection-1`.
Keep this key for routine changes.
Change it only when a new exhibition needs separate progress.

### Change the Blender geometry or furniture

The source scene is `Still Hours1.blend`. The repository contains the web export.
The Blender source and the export scripts are separate from this repository.
A change to the Blender scene has no automatic effect on the website.

1. Confirm the source scene before you edit it.
2. Preserve the original scene and any unsaved changes.
3. Export static architecture, benches, partitions, desk, and props to `room/architecture.glb`.
4. Exclude photographs, frames, labels, stands, rails, and wires. Three.js creates these parts.
5. Exclude the separate furniture models and the runtime floor and wall planes.
6. Bake the floor and wall lighting without frame shadows.
7. Check `floor.webp` and `wall.0.webp` through `wall.3.webp`.
8. Update their URL versions in `scene.ts` when you replace the textures.
9. Check the two loading images, `entry.webp` and `entry-portrait.webp`. Refresh them if the entrance changes.

Use `layout.furniture` for the separate models.
Each `asset` names a GLB file without its extension.
Each `matrix` contains 16 values in column order.
The translation values are at indices 12, 13, and 14.

When you move furniture, check all four systems.

| System | Required check |
| --- | --- |
| Visible model | Check the transform in the layout. |
| Selection | Align the selection box in `scene.ts`. Use full dimensions. |
| Walking | Align the obstacle in `navigation.ts`. Use half-width and half-depth with clearance. |
| Camera | Check the print anchor, support height, clue position, and approach path. |

Keep the central benches accessible.
Keep plants clear of the prints.
A visitor must be able to walk around the partitions.
The focus camera can pass above a seat.

## Adjust the lighting

Use `lightRoom()` in `scene.ts` for the three real-time lights.

| Light | Purpose |
| --- | --- |
| Hemisphere light | Supplies diffuse light from the sky and reflected light from the floor. |
| Directional light | Adds highlights to the benches, frames, and floor finish. |
| Point light | Lights the furniture and frames near the floor lamp. |

Keep the photographs on unlit materials with sRGB textures.
Compare a print with the same image in the viewer after each change.
The room lights must have no effect on the image colors.

The wall textures contain the track lighting.
The floor texture contains the light and shadows from the skylight.
The floor material uses this texture as its emission map.
Its diffuse color is black to prevent a second diffuse light contribution.
The specular highlight changes with the camera position.
The frame shadows use one shared texture.
The renderer does not need a real-time shadow map.

To reproduce the current light in Blender, use a temporary copy of the scene.

1. Disable shadow visibility for the two skylight panes. Keep the glazing bars visible to shadow rays.
2. Set the daylight emission strength to 2.35. Set the exposure to −0.25.
3. Aim a sun along the Blender vector `[-0.39, 0.26, -1]`. Set its strength to 3.1 and its angle to 0.043 radians.
4. Set the end track lights to 62 W. Set the side track lights to 79 W.
5. Aim a soft 17 W spot at *In bloom* from `[-4.04, -5.12, 4.04]` in Blender coordinates.
6. Bake the walls and floor in Cycles. Keep the suspended panels in the shadow calculation.
7. Export the bench slats and cushions with normals and lit materials. Keep the other architectural surfaces unlit.
8. Update the model and texture URLs in `scene.ts`. Check the shadows against the geometry.
9. If you move the floor lamp, set its light position in Three.js coordinates.

## Keep the gallery responsive

- Load the 3D room only on the photography route.
- Load the entrance view before the separate furniture models.
- Reuse geometry for repeated models. Group the frame parts for rendering.
- Use the atlas for distant small prints. Load one sharper detail at a time.
- Load each 2048-pixel image when the visitor opens the viewer. The banner can also use this size.
- Keep the 2.4-million-pixel limit for the drawing buffer.
- Request a new frame after a change. Stop rendering when the scene is idle.
- Release textures, materials, geometry, and event listeners when the visitor leaves.
- Keep the reduced motion option and the 2D index operational.

The room uses approximately 2.35 MB of assets at startup.
The banner adds up to 98 kB.
This measurement excludes the website scripts and the full-size viewer images.
Use the Network panel with an empty cache to compare a new release.

## Test a change

Run these checks from the repository root.

```sh
pnpm exec vitest run src/components/photography
pnpm exec tsc --noEmit
pnpm exec eslint src/components/photography src/app/photography src/components/ui/PageBanner.tsx src/scripts/prepare-exhibition.mjs
git diff --check
pnpm run build
```

The full build also reads journal and tips data from Notion.
Use the project environment for this step.
Keep local environment files outside Git.
Check that the build produces `out/photography/index.html`.

### Check the result in a browser

- [ ] Open the gallery from both links on the home page.
- [ ] Check the shared header, banner, and footer. Change the palette.
- [ ] Switch between Gallery and Index. Enter and exit full screen.
- [ ] Scroll the page with a vertical swipe on the room.
- [ ] Test a desktop window and a phone in both orientations.
- [ ] Check all 95 initial prints. Compare each print with the source image.
- [ ] Check each image edge, film border, thumbnail, frame, and close view.
- [ ] Check for duplicate subjects and overlapping frames.
- [ ] Test the three discoveries. Check for 98 distinct entries after discovery.
- [ ] Test walking, dragging, keyboard movement, and selection from both sides of a divider.
- [ ] Test the arrows, swipe, zoom, close button, and return to the entrance.
- [ ] Test reduced motion. Check that the camera moves directly to the selected print.
- [ ] Test without WebGL2. Check that the index shows all 98 photographs.
- [ ] Check the browser console and network requests for errors.

### Correct a fault

| Symptom | Action |
| --- | --- |
| A photograph appears twice. | Check the catalogue fingerprints, location IDs, and static GLB. Compare similar exposures. |
| A photograph looks stretched. | Compare its oriented dimensions with `w / h` in `artwork()`. Check the atlas rectangle. |
| An image changes when you approach it. | Compare the atlas tile and both WebPs for that ID. Rebuild the complete set. |
| A frame floats or cuts into a wall. | Check the world position, surface normal, and depth calculation in `frames.ts`. |
| A click selects the wrong object. | Check the nearest selection target in `scene.ts`. Align its dimensions and rotation. |
| The camera crosses furniture. | Check the obstacle position, half-dimensions, and rotation in `navigation.ts`. |
| The room opens in the index. | Check WebGL2 support. Check the model and texture requests for errors. |
| A previous print remains visible. | Check the generated revision, URL fingerprint, and deployed files. Reload the page. |
| Changes appear in another copy. | Check the Git root, branch, and server port. Start the server from the intended checkout. |

## Release a change

1. Review the changed files with `git status --short`.
2. Stage only the intended files. Include the generated images and manifest together.
3. Run `git diff --cached --check`. Inspect `git diff --cached --stat`.
4. Confirm that the release excludes original scans, local paths, and environment files.
5. Commit the reviewed changes.
6. For an approved release, push the commit to `main`.
7. Wait for Netlify to build and publish `out`.
8. Open the [public home page](https://tommylahitte.com/). Select **Photography**.
9. Check the room, index, and viewer on the public domain.

For a faulty release, identify the affected commit.
Use a separate revert commit for an approved rollback.
Repeat the checks after deployment.

## Asset credits

The exhibition uses five local models from [Poly Haven](https://polyhaven.com/license). The models use [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).

| Model | Creator | Local GLB |
| --- | --- | --- |
| [Mid Century Lounge Chair](https://polyhaven.com/a/mid_century_lounge_chair) | Kuutti Siitonen | lounge.glb |
| [Side Table 01](https://polyhaven.com/a/side_table_01) | James Ray Cock | table.glb |
| [Modern Wooden Cabinet](https://polyhaven.com/a/modern_wooden_cabinet) | Patrik Pangerl | cabinet.glb |
| [Potted Plant 02](https://polyhaven.com/a/potted_plant_02) | Rico Cilliers | plant.glb |
| [Potted Plant 04](https://polyhaven.com/a/potted_plant_04) | James Ray Cock | succulent.glb |

The web versions use simplified meshes and smaller textures.
The architecture, benches, desk, books, and lights come from the Blender scene.
Tommy Lahitte owns the photographs. The CC0 license applies only to the five listed models.
