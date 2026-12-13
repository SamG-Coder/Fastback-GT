// Remove local Blender scene paths from PNG metadata. Preserve all image chunks byte for byte.
import {readFile, writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

for(const name of ['ground','front-left','rear-right']) {
  const file='public/'+name+'.png'
  const data=await readFile(file)
  const chunks=[data.subarray(0,8)]
  assert.equal(data.readUInt32BE(0),0x89504e47)
  let i=8
  while(i<data.length) {
    const next=i+12+data.readUInt32BE(i)
    assert(next<=data.length)
    if (data.toString('ascii',i+4,i+13)!=='tEXtFile\0') chunks.push(data.subarray(i,next))
    i=next
  }
  await writeFile(file,Buffer.concat(chunks))
}
