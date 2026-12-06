# Game C · notices

The production JavaScript includes Three.js 0.180.0 and its BufferGeometryUtils module. The MIT license and copyright notice are included in `licenses/three.txt`. Source: https://github.com/mrdoob/three.js/tree/r180

Three.js includes Mapbox Earcut 3.0.1 for triangulation. Its ISC notice is in `licenses/earcut.txt`. Source: https://github.com/mapbox/earcut/tree/v3.0.1

The game’s environment, character meshes, animation, texture fields and raster icons are original procedural work. Sources are in `src/`, `tools/materials.py` and `tools/icons.py`. Web Audio synthesizes the score and sound effects. Typography uses fonts already available on the player's device. Reference screenshots are used for internal comparison only.

Build and QA tools are not included in the game bundle. esbuild 0.25.12 and its platform binary use MIT. Playwright Core 1.56.1 uses Apache-2.0. The Python raster tools use Pillow and NumPy solely during authoring. Generated raster assets are checked in. No license is assigned here to the game's original source or assets.

