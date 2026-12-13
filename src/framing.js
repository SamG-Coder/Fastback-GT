import {Matrix4, Vector3} from 'three'

// Track a sparse set of surface samples in part coordinates. Measure at the
// default distance, so the user's intentional zoom stays independent of fitting.
export function fitToView(model, camera, radius, target) {
  const parts=[]
  model.traverse(o=>{
    if(!o.isMesh) return
    const attr=o.geometry.getAttribute('position')
    const samples=[]
    const step=Math.max(1,Math.floor(attr.count/100))
    for (let i=0;i<attr.count;i+=step) samples.push(new Vector3().fromBufferAttribute(attr,i))
    parts.push([o,samples])
  })
  const modelView=new Matrix4(), v=new Vector3()
  const nominal=new Matrix4(), last=new Vector3()
  let oldWidth, oldHeight, oldDoor
  return (w,h,door)=>{
    if (last.distanceToSquared(camera.position)<1e-12 && w===oldWidth && h===oldHeight && oldDoor===door) return
    last.copy(camera.position)
    oldDoor=door
    oldWidth=w
    oldHeight=h
    camera.updateMatrixWorld()
    model.updateMatrixWorld()
    nominal.copy(camera.matrixWorldInverse)
    nominal.elements[14]+=camera.position.distanceTo(target)-radius
    let left=0,right=0,top=0,bottom=0
    for(const [part,points] of parts) {
      modelView.multiplyMatrices(nominal,part.matrixWorld)
      for(const point of points) {
        v.copy(point).applyMatrix4(modelView)
        const s=-radius/v.z
        left=Math.min(left,v.x*s)
        right=Math.max(right,v.x*s)
        bottom=Math.min(bottom,v.y*s)
        top=Math.max(top,v.y*s)
      }
    }
    const portrait=w<=910 && h>w
    const center=portrait ? (h<730 ? .433 : .465) : .505
    const aspect=w/h
    const usable=portrait ? Math.min(.48,Math.max(.22,(h-434)/h)) : h<540 ? .52 : .534
    const size=Math.max(2.85, (portrait?5.08:5.85)/aspect,(right-left)/((portrait ? .91 : .806)*aspect),
      (top-bottom)/usable)
    camera.fov=2*Math.atan(size/(2*radius))*180/Math.PI
    const tx=(left+right)*h/(size*2)
    const ty=(.5-center)*h-(top+bottom)*h/(size*2)
    camera.setViewOffset(w,h,tx,ty,w,h)
  }
}
