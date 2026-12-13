// Batch siblings by material while retaining the two hinges and four axles.
import {NodeIO} from '@gltf-transform/core'
import {ALL_EXTENSIONS} from '@gltf-transform/extensions'
import {join, meshopt, dedup, prune} from '@gltf-transform/functions'
import {MeshoptEncoder, MeshoptDecoder} from 'meshoptimizer'
import assert from 'node:assert/strict'
import {stat} from 'node:fs/promises'

await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready])
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.encoder': MeshoptEncoder,
  'meshopt.decoder': MeshoptDecoder
})
const file = 'public/fastback.glb'
const doc = await io.read('work/original.glb')
const summary = file => {
  const nodes = file.getRoot().listNodes()
  const pivots = nodes.filter(n => n.listChildren().length)
  const prims = nodes.flatMap(n => n.getMesh()?.listPrimitives() ?? [])
  return {
    pivots: Object.fromEntries(pivots.map(n => [n.getName(), n.getTranslation()])),
    triangles: prims.reduce((n, p) => n + p.getIndices().getCount() / 3, 0),
    draws: prims.length, materials:file.getRoot().listMaterials().length
  }
}
const before = summary(doc)
assert.equal(Object.keys(before.pivots).length, 6)
await doc.transform(
  join({filter:node => !node.getParentNode()?.getName().startsWith('Axle ')}),
  prune(), dedup(),
  meshopt({encoder:MeshoptEncoder, level:'medium',quantizePosition:16,quantizeNormal:14})
)
await io.write(file, doc)
const after = summary(await io.read(file))
assert.deepEqual(after.pivots,before.pivots)
assert.equal(after.triangles,before.triangles)
assert.equal(after.materials,before.materials)
console.log({before,after,bytes:(await stat(file)).size})
