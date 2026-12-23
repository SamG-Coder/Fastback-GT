import * as T from './three.js';

const $ = selector => document.querySelector(selector);
const on = (selector, fn) => $(selector).addEventListener('click',fn);
const canvas = $('#stage');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const buttons = Array.from(document.querySelectorAll('#views button'));
const colors = [
  ['Ice silver','#acbacb',.73],['Graphite','#343940',.64],['Racing red','#cd1f1a',.38],
  ['Solar orange','#ff6315',.41],['Atlantic blue','#1654aa',.63],['Alpine white','#f6f7f6',.31]
];
const paints = new Set();
on('#details',()=>$('#spec').showModal());
$('#spec').addEventListener('click',e=>{ if(e.target===$('#spec'))$('#spec').close() });
on('#retry',()=>location.reload());
if(!document.fullscreenEnabled) $('#fullscreen').hidden=true;
on('#fullscreen',async()=>{
  try {
    if(document.fullscreenElement)await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  }catch{ $('#fullscreen').hidden=true }
});
document.addEventListener('fullscreenchange',()=>{
  const label = document.fullscreenElement ? 'Exit full screen':'Full screen';
  $('#fullscreen').title=label;
  $('#fullscreen').setAttribute('aria-label',label);
});
if(matchMedia('(pointer:coarse)').matches) $('#howzoom').textContent='Pinch to zoom';

function fail(error){
  console.error(error);
  $('#loading').hidden=true;
  document.body.classList.remove('ready');
  $('#fallback').hidden=false;
  canvas.hidden=true;
}
canvas.addEventListener('webglcontextlost',()=>fail('WebGL context lost'));
start().catch(fail);

async function start(){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.07;
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(23,1,.05,80);
  const controls=new T.OrbitControls(camera,canvas);
  controls.enablePan=false;
  controls.minDistance=3.1;
  controls.maxDistance=17;
  controls.rotateSpeed=.74;
  controls.zoomSpeed=.85;
  controls.maxPolarAngle=Math.PI*.51;
  controls.minPolarAngle=.002;
  controls.target.set(0,.555,0);
  const home=new T.Vector3(-5.91,2.13,8.28);
  camera.position.copy(controls.target).add(home);
  controls.update();

  const draco=new T.DRACOLoader().setDecoderPath('./draco/').setWorkerLimit(2);
  const pending=new T.GLTFLoader().setDRACOLoader(draco).loadAsync('./apex.glb',p=>{
    const pct=Math.round(93*p.loaded/(p.total || 2171264));
    $('#loading progress').value=Math.min(94,pct);
    $('#status').textContent=pct>=93?'Preparing studio':'Loading model · '+pct+'%';
  });
  const env=studio(renderer);
  scene.environment=env.texture;
  scene.environmentIntensity=1.08;
  const key=new T.DirectionalLight(0xfff7eb,1.05);
  key.position.set(-4,7,5);
  scene.add(key,new T.HemisphereLight(0xedf4ff,0x929fb2,.55));
  const shadow=contactShadow();
  scene.add(shadow);

  const model=(await pending).scene;
  draco.dispose();
  model.traverse(o=>{
    if(!o.isMesh)return;
    const m=o.material;
    if(m.name.startsWith('Iridium')){
      paints.add(m);
      m.clearcoat=.7; m.clearcoatRoughness=.115; m.roughness=.221;
    }
    if(m.name==='Solar glass'){
      m.depthWrite=false;m.opacity=.8;m.roughness=.085;m.metalness=.36;
      m.forceSinglePass=true;
    }
    if(m.name==='Ceramic LED') m.toneMapped=false;
    if(m.name==='Ruby guide')m.emissiveIntensity=1.6;
  });
  scene.add(model);
  // Render on interaction, or continuously while the turntable is enabled.
  let animation=null,frame=0,spin=false,prev=0,selected=0,top=false;
  const targets=[home,new T.Vector3(-10.5,.12,0),new T.Vector3(0,.14,10.6),new T.Vector3(10.5,.12,0),new T.Vector3(0,10.75,.024)];
  const focal=[5.72,3.45,5.7,3.45,5.75];
  const heights=[3.04,2.35,2.22,2.35,3.48];
  let width=focal[0],height=heights[0];
  function fit(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    const narrow=w<=860 && h>=520;
    camera.aspect=w/h;
    const y=height*(h<520?1.25:1);
    camera.fov=T.MathUtils.radToDeg(2*Math.atan(Math.max(y,width/camera.aspect)/(2*10.5)));
    camera.setViewOffset(w,h,0,h*(narrow?(h<680?.064:.054):.012),w,h);
    camera.updateProjectionMatrix();
  }
  function resize(){
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,matchMedia('(pointer:coarse)').matches?1.65:2));
    renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);
    fit();draw();
  }
  function draw(){if(!frame)frame=requestAnimationFrame(tick)}
  function tick(now){
    frame=0;
    if(document.hidden||canvas.hidden)return;
    const dt=Math.min((now-prev)/1000,.05);prev=now;
    if(animation){
      const m=animation;
      const t=reduceMotion.matches?1:Math.min(1,(now-m.start)/620);
      const a=.5-.5*Math.cos(t*Math.PI);
      const pose=new T.Spherical(T.MathUtils.lerp(m.from.radius,m.to.radius,a),T.MathUtils.lerp(m.from.phi,m.to.phi,a),m.from.theta+a*m.turn);
      camera.position.setFromSpherical(pose).add(controls.target);
      width=T.MathUtils.lerp(m.w,focal[selected],a);
      height=T.MathUtils.lerp(m.h,heights[selected],a);
      fit();controls.update();
      if(t===1)animation=null;
    }else if(spin&&!$('#spec').open){
      const pose=new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
      pose.theta+=dt*.31;
      camera.position.setFromSpherical(pose).add(controls.target);controls.update();
    }
    shadow.visible=camera.position.y>.09;
    renderer.render(scene,camera);
    if(animation||(spin&&!$('#spec').open))draw();
  }
  function setSpin(state){
    spin=state;$('#spin').setAttribute('aria-pressed',state);
    if(state){
      if(top||Math.abs(width-focal[1])<.01){view(0,true)}
      buttons.forEach(b=>b.setAttribute('aria-pressed','false'));
    }
    draw();
  }
  function view(i,keep=false){
    if(!keep)setSpin(false);
    selected=i;top=i===4;
    const from=new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
    const to=new T.Spherical().setFromVector3(targets[i]);
    const turn=to.theta-from.theta;
    animation={from,to,turn:Math.atan2(Math.sin(turn),Math.cos(turn)),start:performance.now(),w:width,h:height};
    buttons.forEach((b,j)=>b.setAttribute('aria-pressed',i===j));draw();
  }
  function zoom(mult){
    animation=null;
    const v=camera.position.clone().sub(controls.target);
    camera.position.copy(controls.target).add(v.setLength(T.MathUtils.clamp(v.length()*mult,controls.minDistance,controls.maxDistance)));
    controls.update();draw();
  }
  function orbit(){
    animation=null; setSpin(false);top=false;
    buttons.forEach(b=>b.setAttribute('aria-pressed','false'));
  }
  function color(i){
    const [name,hex,metallicity]=colors[i];
    for(const m of paints){m.color.set(hex);m.metalness=metallicity}
    $('#paint').textContent=name;
    [...$('#swatches').children].forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
    draw();
  }
  colors.forEach(([name,hex],i)=>{
    const b=document.createElement('button');b.title=name;b.setAttribute('aria-label',name);
    b.style.setProperty('--paint',hex);b.onclick=()=>color(i);$('#swatches').append(b);
  });
  buttons.forEach((b,i)=>b.onclick=()=>view(i));
  on('#plus',()=>zoom(.81));on('#minus',()=>zoom(1/.81));on('#reset',()=>view(0));
  on('#spin',()=>setSpin(!spin));
  controls.addEventListener('start',orbit);
  controls.addEventListener('change',draw);
  document.addEventListener('visibilitychange',draw);
  $('#spec').addEventListener('close',draw);
  window.addEventListener('resize',resize);
  window.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||$('#spec').open)return;
    if(e.key==='Home')view(0);
    else if(['+','=','-'].includes(e.key))zoom(e.key==='-'?1.12:1/1.12);
    else if(['ArrowDown','ArrowUp','ArrowRight','ArrowLeft'].includes(e.key)){
      orbit();const v=new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
      if(e.key==='ArrowRight')v.theta+=.11;
      if(e.key==='ArrowLeft')v.theta-=.11;
      if(e.key==='ArrowDown')v.phi+=.082;
      if(e.key==='ArrowUp')v.phi-=.082;
      camera.position.setFromSpherical(v).add(controls.target);controls.update();
    }else return;
    e.preventDefault();
  });
  color(0);resize();
  await renderer.compileAsync(scene,camera);
  renderer.render(scene,camera);
  $('#loading').hidden=true;
  document.body.classList.add('ready');
}

function studio(renderer){
  const room=new T.Scene();
  room.background=new T.Color(.23,.27,.34);
  const geo=new T.PlaneGeometry();
  function box(p,size,strength){
    const l=new T.Mesh(geo,new T.MeshBasicMaterial({color:new T.Color(...strength),side:T.DoubleSide}));
    l.scale.set(...size,1);l.position.set(...p);l.lookAt(0,0,0);room.add(l);
  }
  box([0,-4,0],[40,40],[.35,.39,.44]);
  box([0,7,.1],[10,5],[2.9,3.1,3.4]);
  box([0,4,-6],[14,1],[10,11,13]);
  box([0,4,6],[14,.74],[8,8.3,9.1]);
  box([-6,3,0],[7,1],[5.7,5.7,5.7]);
  box([6,2,0],[9,1.65],[5.9,6.6,8]);
  box([0,-.25,7],[18,1.45],[.03,.035,.05]);
  box([0,-.25,-7],[18,1.45],[.03,.035,.05]);
  box([0,1.7,7],[11,.28],[2.4,2.7,3.3]);
  const gen=new T.PMREMGenerator(renderer);
  const texture=gen.fromScene(room,.025,.1,50,{size:256});
  gen.dispose();room.children.forEach(o=>o.material.dispose());geo.dispose();
  return texture;
}
function contactShadow(){
  const map=document.createElement('canvas');map.width=1024;map.height=512;
  const ctx=map.getContext('2d');
  function patch(x,z,w,h,blur,alpha,r){
    ctx.filter='blur('+blur+'px)';ctx.fillStyle='rgba(10,16,26,'+alpha+')';
    ctx.beginPath();ctx.roundRect(512+(x-w/2)*128,256+(z-h/2)*128,w*128,h*128,r*128);ctx.fill();
  }
  patch(.02,0,4.7,2.05,39,.42,.71);
  patch(.01,0,4.39,1.84,14,.56,.45);
  patch(.01,0,4.18,1.65,5,.51,.37);
  for(const x of [-.91,1.735])for(const z of [-.85,.85]){
    patch(x,z,.66,.34,10,.77,.08);patch(x,z,.32,.32,3,.95,.06);
  }
  const texture=new T.CanvasTexture(map);texture.colorSpace=T.SRGBColorSpace;
  const plane=new T.Mesh(new T.PlaneGeometry(8,4),new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,toneMapped:false}));
  plane.position.y=-.002;plane.rotation.x=-Math.PI/2;plane.renderOrder=-1;
  return plane;
}
