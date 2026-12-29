import { phaseAt, lightIndex } from './junction.js'
import * as T from 'three'
import { expansion } from './expansion.js'
import { tunnel } from './network.js'
import { lighting } from './daylight.js'
import { buildCity } from './environment.js'
import { landmarks } from './landmarks.js'
import { makeRoad } from './road.js'
import { skyAndRain } from './atmosphere.js'
import { V, clamp } from './common.js'
export const levels = [
  [0.62, 0.29, 118, 0],
  [0.8, 0.4, 148, 0.18],
  [1, 0.51, 179, 0.25],
  [1.2, 0.7, 224, 0.29],
  [1.6, 0.92, 310, 0.32],
]
export async function renderEngine(canvas, settings) {
  const gl = new T.WebGLRenderer({
    canvas,
    powerPreference: 'high-performance',
    antialias: false,
    preserveDrawingBuffer: false,
  })
  gl.info.autoReset = false
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(62, 1, 0.07, 1200),
    flip = camera.clone()
  scene.fog = new T.FogExp2(0x40517e, 0.0057)
  const hdr = gl.extensions.has('EXT_color_buffer_float')
  const rt = (depth = true) =>
    new T.WebGLRenderTarget(8, 8, {
      type: hdr ? T.HalfFloatType : T.UnsignedByteType,
      depthBuffer: depth,
    })
  const main = rt(),
    mirror = rt(),
    small = rt(false),
    blur = rt(false),
    wide = rt(false)
  main.depthTexture = new T.DepthTexture(8, 8, T.UnsignedIntType)
  const road = makeRoad(scene, mirror.texture)
  const suburbs = expansion(scene, road)
  const city = await buildCity(scene),
    air = skyAndRain(scene),
    skyline = landmarks(scene)
  camera.layers.enable(1)
  const key = new T.DirectionalLight(0xb7e5ff, 2.5)
  key.position.set(4, 8, 3)
  const rim = new T.DirectionalLight(0xff4082, 2.65)
  rim.position.set(-4, 2, -3)
  const hemi = new T.HemisphereLight(0xc9eaff, 0x605173, 1.45)
  scene.add(key, rim, hemi)
  const illuminate = lighting(scene, key, rim, hemi)
  let previous = -99
  const lastEye = new V(0, 1e4, 0),
    lastView = new T.Quaternion()
  const u = road.material.uniforms
  const quadCamera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  // Cover the screen with one shared triangle for all post-processing passes.
  const screenTri = new T.BufferGeometry()
  screenTri.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
  screenTri.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2))
  const pass = (values, src) =>
    new T.Mesh(
      screenTri,
      new T.ShaderMaterial({
        uniforms: Object.fromEntries(Object.entries(values).map(([k, v]) => [k, { value: v }])),
        depthTest: false,
        depthWrite: false,
        vertexShader: `varying vec2 tc;void main(){tc=uv;gl_Position=vec4(position.xy,0.,1.);}`,
        fragmentShader: 'varying vec2 tc;\n' + src,
      }),
    )
  const gaussian = pass(
    { source: null, axis: new T.Vector2(), extract: 0 },
    `
  uniform sampler2D source;uniform vec2 axis;uniform float extract;
  vec3 sampleColor(vec2 p){vec3 c=texture2D(source,p).rgb;return max(c-extract,0.);}
  void main(){
   vec3 c=sampleColor(tc)*.227;
   c+=(sampleColor(tc-axis*1.385)+sampleColor(tc+axis*1.385))*.316;
   c+=(sampleColor(tc-axis*3.23)+sampleColor(tc+axis*3.23))*.0705;
   gl_FragColor=vec4(c,1.);
  }`,
  )
  const grade = pass(
    {
      source: main.texture,
      depthMap: main.depthTexture,
      ao: 0,
      focus: 0,
      solarUV: new V(),
      bloom: small.texture,
      glow: wide.texture,
      px: new T.Vector2(),
      strength: 0.27,
      speed: 0,
      exposure: 1,
    },
    `
  uniform sampler2D source,bloom,glow,depthMap;uniform vec3 solarUV;uniform float focus,ao;uniform vec2 px;uniform float strength,speed,exposure;
  float depthAt(vec2 uv){return .07/(1.-texture2D(depthMap,uv).x*(1.-.07/1200.));}
  float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
  vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
  void main(){
   vec2 a=tc-.5;
   vec3 c=texture2D(source,tc).rgb;
   float n=lum(texture2D(source,tc+vec2(0.,px.y)).rgb),s=lum(texture2D(source,tc-vec2(0.,px.y)).rgb);
   float w=lum(texture2D(source,tc-vec2(px.x,0.)).rgb),e=lum(texture2D(source,tc+vec2(px.x,0.)).rgb);
   vec2 dir=vec2(n-s,w-e);
   float edge=smoothstep(.055,.52,length(dir));
   if(edge>0.){
   vec2 ds=dir/(length(dir)+.001)*px*.69;
   vec3 aa=(texture2D(source,tc+ds).rgb+texture2D(source,tc-ds).rgb)*.5;
   c=mix(c,aa,.57*edge);
   }
   if(ao>0.||focus>0.){
     float z=depthAt(tc);
     if(ao>0.&&z<65.){
       float occ=0.;
       float radius=clamp(.09/max(.2,z),.001,.015);
       for(int i=0;i<4;i++){
         float phi=float(i)*.785398;
         vec2 off=vec2(cos(phi)*px.x/px.y,sin(phi))*radius;
         float a=z-depthAt(tc+off),b=z-depthAt(tc-off);
         float threshold=max(.02,z*.008);
         float score=smoothstep(threshold,threshold*4.,a+b);
         occ+=score*(1.-smoothstep(.14,.96,max(abs(a),abs(b))));
       }
       c*=1.-.111*occ*ao*(1.-smoothstep(33.,65.,z));
     }
     if(focus>0.){
       float blur=clamp((abs(z-focus)-2.65)/max(z,1.),0.,1.);
       if(blur>.015){
         vec3 sum=c;float weight=1.;
         for(int i=1;i<=14;i++){
           float k=float(i),a=k*2.39996;
           vec2 tap=tc+px*vec2(cos(a),sin(a))*sqrt(k)*blur*2.6;
           float wt=smoothstep(-3.,-.6,depthAt(tap)-min(focus,z));
           sum+=texture2D(source,tap).rgb*wt;weight+=wt;
         }
         c=sum/weight;
       }
     }
   }
   if(speed>.001) for(int i=1;i<=4;i++)c=mix(c,texture2D(source,tc-a*float(i)*speed*.007).rgb,.16);
   if(strength>0.) c+=(texture2D(bloom,tc).rgb*.91+texture2D(glow,tc).rgb*1.6)*strength;
   #ifdef SUN_RAYS
   {
     vec2 delta=solarUV.xy-tc;
     vec2 aspect=vec2(px.y/px.x,1.);
     float distanceToSun=length(delta*aspect);
     float sky=step(.99996,texture2D(depthMap,solarUV.xy).r);
     float rays=0.;
     float jitter=fract(dot(gl_FragCoord.xy,vec2(.75488,.56984)));
     for(int j=0;j<10;j++){
       float fraction=(float(j)+jitter)*.1;
       rays+=step(.99996,texture2D(depthMap,tc+delta*fraction).r)*(1.-.65*fraction);
     }
     float glowSun=exp(-distanceToSun*3.);
     c+=vec3(1.,.69,.42)*solarUV.z*glowSun*(rays*.026+sky*.21);
     vec2 axis=solarUV.xy-.5;
     float flare=length((a+axis*.47)*aspect);
     float ring=length((a+axis*.89)*aspect);
     c+=sky*solarUV.z*(vec3(.041,.12,.146)*(1.-smoothstep(.043,.056,flare))+vec3(.15,.063,.032)*exp(-abs(ring-.108)*169.));
   }
   #endif
   c=aces(c*exposure*(1.04-dot(a,a)*.84));
   c=pow(c,vec3(.47));
   c+=.013*(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5);
   gl_FragColor=vec4(c,1.);
  }`,
  )
  // Keep the ten extra depth samples out of the night and low-preset program.
  const sunGrade = new T.Mesh(
    grade.geometry,
    new T.ShaderMaterial({
      uniforms: grade.material.uniforms,
      vertexShader: grade.material.vertexShader,
      fragmentShader: grade.material.fragmentShader,
      defines: { SUN_RAYS: 1 },
      depthTest: false,
      depthWrite: false,
    }),
  )
  let quality,
    scale = 1,
    width,
    height
  function resize() {
    previous = -99
    quality =
      settings.quality === 5
        ? [settings.renderScale, settings.reflection, settings.detail, 0.25]
        : levels[settings.quality]
    let ratio =
      Math.min(
        settings.height ? settings.height / innerHeight : devicePixelRatio * quality[0],
        settings.height ? 4 : quality[0],
        4096 / innerWidth,
      ) * scale
    width = Math.max(16, Math.round(innerWidth * ratio))
    height = Math.max(16, Math.round(innerHeight * ratio))
    gl.setSize(width, height, false)
    for (let [target, k] of [
      [main, 1],
      [mirror, quality[1]],
      [small, 0.33],
      [blur, 0.33],
      [wide, 0.12],
    ])
      target.setSize(Math.ceil(width * k), Math.ceil(height * k))
    grade.material.uniforms.px.value.set(1 / width, 1 / height)
    camera.aspect = innerWidth / innerHeight
    camera.updateProjectionMatrix()
  }
  resize()
  window.addEventListener('resize', resize)
  function filter(src, to, x, y, extract = 0) {
    const uniforms = gaussian.material.uniforms
    uniforms.source.value = src.texture
    uniforms.axis.value.set(x / width, y / height)
    uniforms.extract.value = extract
    gl.setRenderTarget(to)
    gl.render(gaussian, quadCamera)
  }
  // Reuse probe storage. Update one cubemap face per frame during a move between districts.
  const probeRT = new T.WebGLCubeRenderTarget(128, { type: main.texture.type, generateMipmaps: false })
  const cube = new T.CubeCamera(0.4, 1100, probeRT)
  const pm = new T.PMREMGenerator(gl)
  let env = null,
    face = -1,
    lastLight = 0
  const anchor = new V()
  function capture(pos) {
    anchor.copy(pos)
    cube.position.copy(pos)
    cube.position.y += 1.28
    cube.updateMatrixWorld()
  }
  function finishProbe() {
    env = pm.fromCubemap(probeRT.texture, env || undefined)
    scene.environment = env.texture
    face = -1
  }
  function probe(pos) {
    capture(pos)
    road.visible = air.rain.visible = air.splash.visible = false
    city(pos, 0, 145)
    cube.update(gl, scene)
    finishProbe()
    scene.environmentIntensity = 1.75
    road.visible = true
  }
  function refresh(pos, light, model) {
    if (settings.quality < 2 || !model) return
    if (
      face < 0 &&
      (anchor.distanceToSquared(pos) > 142 ** 2 || Math.abs(light.day - lastLight) > 0.32)
    ) {
      capture(pos)
      lastLight = light.day
      face = 0
    }
    if (face < 0) return
    if (face === 6) {
      finishProbe()
      return
    }
    const visible = model.visible
    road.visible = air.rain.visible = air.splash.visible = model.visible = false
    gl.setRenderTarget(probeRT, face)
    gl.render(scene, cube.children[face++])
    gl.setRenderTarget(null)
    model.visible = visible
  }
  function draw(
    player,
    time,
    weather,
    hour = 22,
    flash = 0,
    observer = player,
    photo = false,
    model = null,
  ) {
    const light = illuminate(hour, weather, flash)
    gl.info.reset()
    skyline(time)
    suburbs(observer.pos, time, light, quality[2])
    city(observer.pos, time, quality[2], light)
    scene.fog.density = 0.0037 + 0.0023 * weather
    if (Math.abs(observer.pos.x) > 420) scene.fog.density *= 0.63
    u.sun.value.copy(light.sun)
    u.day.value = light.day
    u.density.value = scene.fog.density
    u.wet.value = 0.38 + weather * 0.62
    u.car.value.set(player.pos.x, player.yaw, player.pos.z)
    u.shadow.value.set(
      0.9 - 0.79 * Math.exp(-(player.air || 0) * 0.72),
      1.5 + Math.min(player.air || 0, 0.9),
    )
    u.motion.value.set(
      player.model === 2 ? 1 : 0,
      player.lights && !player.tumble ? 1 : 0,
      player.tumble ? 0 : player.braking ? 1.5 : 0.48,
    )
    u.clock.value = time
    if (tunnel(camera.position.x, camera.position.z)) weather = 0
    const signal = phaseAt(time)
    u.crossingLights.value.set(lightIndex(signal, 0), lightIndex(signal, 1))
    u.rain.value = settings.quality >= 2 ? weather : 0
    air.update(camera.position, time, weather, light, observer.pos.y - (observer.air || 0))
    refresh(observer.pos, light, model)
    // Reuse the planar image for a stationary view between animation refreshes.
    const viewChanged =
      lastEye.distanceToSquared(camera.position) > 0.00036 ||
      Math.abs(lastView.dot(camera.quaternion)) < 0.99999995 ||
      camera.fov !== flip.fov
    if (viewChanged || time - previous > 0.067 || flash > 0) {
      previous = time
      lastEye.copy(camera.position)
      lastView.copy(camera.quaternion)
      // Only copy the camera parameters. Recursively cloning the attached cockpit would
      // append another dashboard to the mirror camera on every moving frame.
      flip.copy(camera, false)
      flip.position.y = 2 * (observer.pos.y - (observer.air || 0)) - camera.position.y
      flip.quaternion.x *= -1
      flip.quaternion.z *= -1
      road.visible = air.rain.visible = air.splash.visible = false
      gl.setRenderTarget(mirror)
      flip.layers.set(0)
      gl.render(scene, flip)
    }
    road.visible = true
    air.rain.visible = air.splash.visible = weather > 0.01
    gl.setRenderTarget(main)
    gl.render(scene, camera)
    const params = grade.material.uniforms
    const point = params.solarUV.value
    point.copy(light.sun).multiplyScalar(800).add(camera.position).project(camera)
    const visible =
      settings.shafts &&
      settings.quality >= 2 &&
      point.z < 1 &&
      point.z > 0 &&
      Math.abs(point.x) < 1 &&
      Math.abs(point.y) < 1
    point.set(
      point.x * 0.5 + 0.5,
      point.y * 0.5 + 0.5,
      visible
        ? clamp((1 - Math.max(Math.abs(point.x), Math.abs(point.y))) * 8, 0, 1) *
            (1 - weather * 0.84) *
            clamp((light.sun.y + 0.04) * 12, 0, 1)
        : 0,
    )
    params.ao.value = settings.occlusion && settings.quality > 0 ? 1 : 0
    params.focus.value = photo && settings.dof ? camera.position.distanceTo(observer.pos) : 0
    params.exposure.value = settings.exposure
    params.strength.value = settings.bloom ? quality[3] : 0
    params.speed.value = settings.blur ? clamp((Math.abs(player.speed) - 17) / 35, 0, 1) : 0
    if (params.strength.value) {
      filter(main, blur, 2, 0, 0.42)
      filter(blur, small, 0, 2)
      filter(small, blur, 9, 0)
      filter(blur, wide, 0, 9)
    }
    gl.setRenderTarget(null)
    gl.render(point.z > 0.001 ? sunGrade : grade, quadCamera)
  }
  let samples = 0,
    secs = 0
  function adapt(delta) {
    samples++
    secs += delta
    if (secs < 2.6) return
    let rate = samples / secs
    samples = secs = 0
    if (!settings.adaptive) return
    const next = clamp(scale + (rate < 53 ? -0.09 : rate > 65 ? 0.04 : 0), 0.61, 1)
    if (Math.abs(next - scale) > 0.01) {
      scale = next
      resize()
    }
  }
  return {
    scene,
    camera,
    gl,
    draw,
    probe,
    adapt,
    resize: () => {
      scale = 1
      resize()
    },
  }
}
