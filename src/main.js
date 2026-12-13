import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {studio,ground,finish} from './studio'
import {icon} from './icons'
import {fitToView} from './framing'

const $=sel=>document.querySelector(sel)
const $$=sel=>document.querySelectorAll(sel)
const view=$('#view')
const notes=$('dialog')
const files = name => new URL(name, document.baseURI).href
function select(group,selected) {
  $$(group).forEach(el=>el.setAttribute('aria-pressed',String(el===selected)))
}
function compare(button) {
  select('[data-shot]',button)
  const angle=button.dataset.shot
  $('#reference').src=files(angle+'-ref.png')
  $('#render').src=files(angle+'.png')
}
$('#notes').onclick=()=>{
  if(!$('#reference').hasAttribute('src')) compare($('[data-shot]'))
  notes.showModal()
}
for (const el of $$('[data-shot]')) el.onclick=()=>compare(el)
$('#close').onclick=()=>notes.close()
notes.onclick=e=>{ if(e.target===notes) notes.close() }
$('#retry').onclick=()=>location.reload()

const colours=[
  ['Petrol teal','#164f50','#104e50'],
  ['Garnet red','#922f32','#8a0d18'],
  ['Champagne','#c4a57a','#c39d6a'],
  ['Glacier silver','#d4d6d5','#c3c6ca'],
  ['Midnight blue','#293545','#14243c']
]
const views={front:[-47,6],side:[0,5],rear:[131,7],top:[0,89.9]}
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)')
const rad=T.MathUtils.degToRad
const target=new T.Vector3(-.02,.61,0)
const radius=10
const camera=new T.PerspectiveCamera(14,1,.035,100)

async function start() {
  const renderer=new T.WebGLRenderer({canvas:view,alpha:true,antialias:true,powerPreference:'high-performance'})
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=.855
  const scene = new T.Scene()
  const controls=new OrbitControls(camera,view)
  controls.enablePan=false
  controls.rotateSpeed=.66
  controls.zoomSpeed=.8
  controls.minDistance=2.8
  controls.maxDistance=18
  controls.maxPolarAngle=Math.PI/2-.018
  controls.minPolarAngle=.0004
  controls.target.copy(target)
  controls.autoRotateSpeed=.84
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const loading=Promise.all([
    loader.loadAsync(files('fastback.glb'),e=>{
      if(e.total){
        $('progress').value=e.loaded/e.total
        $('#percent').textContent=e.loaded===e.total?'Preparing studio':'Loading model · '+Math.round(e.loaded/e.total*100)+'%'
      }
    }),
    new T.TextureLoader().loadAsync(files('ground.png'))
  ])
  scene.environment=studio(renderer)
  const [{scene:model},shadow]=await loading
  const paint=finish(model)
  const doors=['L','R'].map(s=>model.getObjectByName('Door_'+s+'_hinge'))
  if (!paint || doors.some(d=>!d)) throw Error('Model is missing the paint or door pivots.')
  scene.add(model,ground(shadow))
  const fit=fitToView(model,camera,radius,target)
  controls.target.copy(target)
  let request=0,transition=null,last=0,open=false,progress=0,doorTime=0
  function invalidate(){
    if(!request && !notes.open && !document.hidden) request=requestAnimationFrame(draw)
  }
  function position(azimuth,elevation,length) {
    camera.position.setFromSphericalCoords(length,Math.PI/2-elevation,azimuth).add(target)
    camera.lookAt(target)
  }
  function resize(){
    const w=view.clientWidth,h=view.clientHeight
    if (!w || !h) return
    fit(w,h,progress)
    renderer.setPixelRatio(Math.min(2,Math.max(1.35,window.devicePixelRatio),Math.sqrt(3800000/(w*h))))
    renderer.setSize(w,h,false)
    invalidate()
  }
  function draw(time){
    request=0
    if (document.hidden || notes.open) return
    const dt=Math.min(.06,(time-last)/1000)
    last=time
    if(transition) {
      const t=transition
      const f=T.MathUtils.smootherstep(time,t.start,t.start+t.duration)
      position(t.az+t.da*f,t.el+t.de*f,T.MathUtils.lerp(t.r,t.to,f))
      if(f===1) transition=null
    }
    const end=+open
    if(progress!==end) {
      // Advance by elapsed time even when software rendering takes longer than a frame.
      const elapsed=Math.max(0,time-doorTime)
      doorTime=time
      progress=reduceMotion.matches?end:T.MathUtils.clamp(progress+(open?1:-1)*elapsed/820,0,1)
      const theta=rad(60)*T.MathUtils.smootherstep(progress,0,1)
      doors[0].rotation.y=-theta
      doors[1].rotation.y=theta
    }
    controls.update(dt)
    fit(view.clientWidth,view.clientHeight,progress)
    $('#showroom').classList.toggle('detail',controls.getDistance()<radius*.89)
    renderer.render(scene,camera)
    if (transition || controls.autoRotate || progress!==end) invalidate()
  }
  function spin(on) {
    controls.autoRotate=on
    $('#spin').setAttribute('aria-pressed',String(on))
    if(on) {
      transition=null
      select('[data-angle]',null)
    }
    invalidate()
  }
  function preset(el) {
    spin(false)
    select('[data-angle]',el)
    const [a,e]=views[el.dataset.angle].map(rad)
    const az=controls.getAzimuthalAngle(),elevation=Math.PI/2-controls.getPolarAngle()
    const da=Math.atan2(Math.sin(a-az),Math.cos(a-az))
    if(reduceMotion.matches) {
      transition=null
      position(a,e,radius)
    } else {
      transition={az,da,el:elevation,de:e-elevation,r:controls.getDistance(),to:radius,start:performance.now(),duration:420+Math.abs(da)*140}
    }
    invalidate()
  }
  function manual() {
    spin(false)
    transition=null
    select('[data-angle]',null)
  }
  function zoom(factor){
    transition=null
    camera.position.sub(target).multiplyScalar(factor).add(target)
    controls.update()
    invalidate()
  }
  controls.addEventListener('start',manual)
  controls.addEventListener('change',invalidate)
  $('#spin').onclick=()=>spin(!controls.autoRotate)
  $('#doors').onclick=()=>{
    open=!open
    doorTime=performance.now()
    $('#doors').setAttribute('aria-pressed',String(open))
    if(controls.getDistance()<8 && open) zoom(radius/controls.getDistance())
    invalidate()
  }
  $('#plus').onclick=()=>zoom(.83)
  $('#minus').onclick=()=>zoom(1/.83)
  $('#reset').onclick=()=>preset($('[data-angle="front"]'))
  for(const el of $$('[data-angle]')) el.onclick=()=>preset(el)
  for (const [label,swatch,colour] of colours) {
    const btn=document.createElement('button')
    btn.setAttribute('aria-label',label)
    btn.title=label
    btn.style.setProperty('--swatch',swatch)
    btn.onclick=()=>{
      select('#paints button',btn)
      $('#finish-name').textContent=label
      paint.color.set(colour)
      invalidate()
    }
    $('#paints').append(btn)
  }
  $('#paints button').click()
  if (!document.fullscreenEnabled) $('#full').hidden=true
  $('#full').onclick=async()=>{
    if(document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  }
  document.addEventListener('fullscreenchange',()=>{
    const full=document.fullscreenElement
    icon($('#full i'),full?'exit':'full')
    $('#full').title=full?'Exit fullscreen':'Fullscreen'
    $('#full').setAttribute('aria-label',$('#full').title)
    resize()
  })
  if (matchMedia('(pointer:coarse)').matches) $('#help').textContent='Drag to rotate  ·  Pinch to zoom'
  window.addEventListener('keydown',e=>{
    if(notes.open||e.metaKey||e.altKey||e.ctrlKey) return
    switch(e.key){
      case '+': case '=': zoom(.83);break
      case '-': zoom(1/.83);break
      case 'Home': $('#reset').click();break
      case 'ArrowRight': case 'ArrowLeft': manual();controls.rotateLeft(e.key==='ArrowRight'?-.14:.14);break
      case 'ArrowUp': case 'ArrowDown': manual();controls.rotateUp(e.key==='ArrowUp' ? .10 : -.10);break
      default:return
    }
    e.preventDefault()
  })
  notes.addEventListener('close',invalidate)
  document.addEventListener('visibilitychange',invalidate)
  new ResizeObserver(resize).observe(view)
  position(...views.front.map(rad),radius)
  controls.update()
  resize()
  renderer.render(scene,camera)
  $('#loading').hidden=true
  document.body.classList.add('ready')
}

function fallback(err){
  console.error(err)
  document.body.classList.remove('ready')
  view.hidden=true
  $('#loading').hidden=true
  $('#fallback img').src=files('front-left.png')
  $('#fallback').hidden=false
}
view.addEventListener('webglcontextlost',()=>fallback('WebGL context lost'))
start().catch(fallback)
