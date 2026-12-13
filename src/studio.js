import * as T from 'three'

// A continuous horizon and broad softboxes give the clear coat long, readable reflections.
export function studio(renderer) {
  const sky = new T.Scene()
  const dome = new T.Mesh(new T.SphereGeometry(30, 48, 32), new T.ShaderMaterial({
    side:T.BackSide,
    vertexShader:`
      varying vec3 dir;
      void main(){
        dir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 dir;
      float strip(vec2 uv, vec2 radii, float feather) {
        vec2 a = abs(uv)/radii;
        return 1.-smoothstep(1.-feather,1.+feather,max(a.x,a.y));
      }
      void main(){
        vec3 n=normalize(dir);
        float y=n.y;
        float floorLight=mix(.015,.45,smoothstep(.08,.98,-y));
        float wallLight=mix(.013,.94,smoothstep(.075,.61,y));
        wallLight*=1.-.94*smoothstep(.47,.89,y);
        vec3 light = (y<0. ? floorLight : wallLight) * vec3(1.,.997,.96);
        vec2 side=n.xy/max(.001,abs(n.z));
        vec2 end=n.zy/max(.001,abs(n.x));
        vec2 top=n.xz/max(.001,n.y);
        light += vec3(.97,1.,1.04)*4.9*strip(side-vec2(.0,.58),vec2(1.35,.082),.18);
        light += vec3(1.,.965,.89)*1.2*strip(end-vec2(.18,.46),vec2(.62,.17),.28);
        light += vec3(1.,1.,1.)*1.65*strip(top-vec2(-.21,.18),vec2(1.04,.25),.32);
        light += vec3(.91,.964,1.)*5.*strip(top-vec2(-.05,-.65),vec2(1.5,.062),.08);
        light += vec3(.91,.975,1.)*2.4*strip(side-vec2(.15,.045),vec2(1.12,.012),.12);
        light += vec3(1.,.97,.93)*6.*strip(side-vec2(-1.15,.42),vec2(.049,.41),.12);
        gl_FragColor=vec4(light,1.);
      }`
  }))
  sky.add(dome)
  const gen = new T.PMREMGenerator(renderer)
  const target = gen.fromScene(sky, 0, .1, 60, {size:256})
  gen.dispose()
  dome.geometry.dispose()
  dome.material.dispose()
  return target.texture
}

export function ground(texture) {
  const plane = new T.Mesh(new T.PlaneGeometry(8,6),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{shadowMapTex:{value:texture}},
    vertexShader:`
      varying vec2 st;
      void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      varying vec2 st; uniform sampler2D shadowMapTex;
      void main(){
        float shade=texture2D(shadowMapTex,st).r;
        vec2 ed = min(st,1.-st);
        float mask = smoothstep(.0,.15,min(ed.x,ed.y));
        gl_FragColor=vec4(.025,.015,.01,mask*(1.-pow(shade,1.98)));
      }`
  }))
  plane.rotation.x=-Math.PI/2
  plane.position.y=-.002
  plane.renderOrder=-1
  return plane
}

export function finish(model) {
  let paint
  model.traverse(part => {
    if (!part.isMesh) return
    const m=part.material
    if (m.name.startsWith('Petrol teal')) {
      if(!paint) {
        paint=new T.MeshPhysicalMaterial()
        T.MeshStandardMaterial.prototype.copy.call(paint,m)
        paint.defines.PHYSICAL=''
        paint.clearcoat=.77
        paint.clearcoatRoughness=.067
        paint.roughness=.21
        paint.metalness=.85
      }
      part.material=paint
    } else if (m.name==='Triplex') {
      m.transparent=true
      m.opacity=.34
      m.depthWrite=false
      m.color.set('#56615e')
      m.metalness=.62
      m.side=T.DoubleSide
      m.forceSinglePass=true
      part.renderOrder=2
    } else if(m.name==='Borosilicate') {
      m.transparent=true
      m.opacity=.42
      m.metalness=.75
      m.roughness=.15
      m.depthWrite=false
      part.renderOrder=1
    } else if (m.name==='Vulcanised rubber' || m.name==='Shoulder ribs') {
      m.color.set(m.name==='Shoulder ribs'?'#17171a':'#1d1c1d')
      m.roughness=.68
    } else if (m.name.startsWith('Ruby')) {
      m.color.set(m.name.includes('flute')?'#cd150f':'#940807')
    }
  })
  return paint
}
