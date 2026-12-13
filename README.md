# Fastback GT

[**Explore the car in 3D**](https://samg-coder.github.io/Fastback-GT/) · [BlenderCLI](https://github.com/SamG-Coder/BlenderCLI) · [Model in GLB format](public/fastback.glb)

An original 1960s-style grand tourer, modelled with BlenderCLI using two generated reference images. The viewer uses real geometry and a procedural studio environment. Open **Build notes** to compare the two references with the matching Cycles renders.

![Front left Cycles render of the original petrol teal car](public/front-left.png)

Drag or use the arrow keys to orbit. Pinch, scroll or use + and − to zoom. Home resets the camera. Select a paint finish, open both doors through 60°, or choose **Auto rotate**. Use **Top** to inspect how the doors meet the wings.

## How BlenderCLI shaped the model

[The engine changes used for this study](https://github.com/SamG-Coder/BlenderCLI/commit/769414488aea45223d5005aa47871be48fd62458) cover camera calibration, guide curves, panel openings and assembly motion checks. All modelling happened in one shared world frame, with an inferred wheelbase of 2.67 m. No reference image is mapped onto the car.

| Check | Front left | Rear right |
| --- | ---: | ---: |
| Camera fit RMS, 11 points per view | 13.16 px | 11.57 px |
| Largest error among four held-out points | 27.55 px | 16.38 px |
| Mean vertical difference along the top silhouette, 37 samples | 9.91 px | 9.75 px |

Both reference images measure 1774 × 887. The top edge cannot measure accuracy inside the silhouette. The rear glass and shoulders were inferred. Door cuts required a custom split to preserve both surfaces. Tests caught the hinges clipping the wings and a switch crossing a gauge. All 1,440 sampled wheel positions and 128 sampled door positions cleared the surrounding geometry after correction. The assembly has 849 intentional fixed overlaps. The visual model uses open panels and simplified hidden mechanical parts.

## Web export

The source scene had 552 meshes and two curves. BlenderCLI applied the modifiers and converted the stitching curves. [The packer](tools/pack.mjs) combines compatible siblings by material, compresses geometry with Meshopt and checks the decoded model. The GLB retains both door pivots, all four axle pivots, 30 materials and 1,604,884 triangles. Positions and normals are quantized for transfer. The viewer adapts the Cycles materials for real-time rendering. A [ground shadow](tools/shadow.py) was rendered from the closed car and stays fixed when the doors open. WebGL 2 is required for interaction.

The original editable scene is separate from this web repository. The published GLB is sufficient to run the viewer. The PNGs are the two references, two comparison renders and the floor shadow.

## Run locally

Use Node.js 24 and npm. Run the following from this directory.

~~~sh
npm ci
npm run dev
~~~

Build and test with Chromium.

~~~sh
npm run build
npx playwright install chromium
npm test
~~~

Tests check live pixel changes, input, a phone-sized layout and the labelled static fallback. Set `VIEWER_URL` to exercise a deployed build. GitHub Pages deploys the tested build on pushes to main.

With a copy of the original source scene in `work/car.blend`, these commands reproduce the web assets using BlenderCLI. Inspect the open result for subdivision warnings first.

~~~sh
blender open work/car.blend
blender open work/car.blend run tools/export.py
blender open work/car.blend run tools/shadow.py
node tools/pack.mjs
node tools/paths.mjs
~~~

The renderer includes [Three.js](public/notices/three.txt), [meshoptimizer](public/notices/meshoptimizer.txt), [Manrope](public/notices/Manrope.txt) and [Bodoni Moda](public/notices/Bodoni-Moda.txt). Their license texts travel with each deployment.
