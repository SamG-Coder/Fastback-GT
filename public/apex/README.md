# Apex 01

[Open the 3D viewer](https://samg-coder.github.io/Fastback-GT/apex/)

A separate Three.js study of a rear-engined two-seater. The shape started with a hand sketch, followed by generated front and side guides and editable surfaces in BlenderCLI. The silver fallback image is a Cycles render of the same model.

Drag or press the arrow keys to orbit. Scroll, pinch or press + and − to zoom. Home restores the three-quarter view. Choose a finish or a camera preset, or start auto rotation. Details includes a link to the static web GLB.

## Implementation

The viewer loads 718,303 triangles and 20 materials in 23 mesh objects. Opaque parts are grouped by material and compressed using Draco. The glass stays separate for transparency sorting. The car has no projected reference imagery. Lighting uses a procedural studio environment and contact shadows. The visual study has simplified cockpit and engine components.

All runtime assets are local to this directory. Run the repository's regular dev server and open /apex/ or serve this folder over HTTP directly. The existing Vite build copies this folder unchanged into dist/apex/.

The three.js module bundles Three.js 0.180.0, OrbitControls, GLTFLoader and DRACOLoader with esbuild. The bundled decoder is the matching WebAssembly glTF decoder. Font and dependency licences are in THIRD-PARTY.txt.
