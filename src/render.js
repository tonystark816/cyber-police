import * as T from 'three'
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
  const road = makeRoad(scene, mirror.texture)
  const city = await buildCity(scene),
    air = skyAndRain(scene),
    skyline = landmarks(scene)
  const key = new T.DirectionalLight(0xb7e5ff, 2.5)
  key.position.set(4, 8, 3)
  const rim = new T.DirectionalLight(0xff4082, 2.65)
  rim.position.set(-4, 2, -3)
  scene.add(key, rim, new T.HemisphereLight(0xc9eaff, 0x605173, 1.45))
  const u = road.material.uniforms
  const quadCamera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const pass = (values, src) =>
    new T.Mesh(
      new T.PlaneGeometry(2, 2),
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
      bloom: small.texture,
      glow: wide.texture,
      px: new T.Vector2(),
      strength: 0.27,
      speed: 0,
      exposure: 1,
    },
    `
  uniform sampler2D source,bloom,glow;uniform vec2 px;uniform float strength,speed,exposure;
  float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
  vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
  void main(){
   vec2 a=tc-.5;
   vec3 c=texture2D(source,tc).rgb;
   float n=lum(texture2D(source,tc+vec2(0.,px.y)).rgb),s=lum(texture2D(source,tc-vec2(0.,px.y)).rgb);
   float w=lum(texture2D(source,tc-vec2(px.x,0.)).rgb),e=lum(texture2D(source,tc+vec2(px.x,0.)).rgb);
   vec2 dir=vec2(n-s,w-e);
   float edge=smoothstep(.055,.52,length(dir));
   vec2 ds=dir/(length(dir)+.001)*px*.69;
   vec3 aa=(texture2D(source,tc+ds).rgb+texture2D(source,tc-ds).rgb)*.5;
   c=mix(c,aa,.57*edge);
   if(speed>.001) for(int i=1;i<=4;i++)c=mix(c,texture2D(source,tc-a*float(i)*speed*.007).rgb,.16);
   c+=(texture2D(bloom,tc).rgb*.91+texture2D(glow,tc).rgb*1.6)*strength;
   c=aces(c*exposure*(1.04-dot(a,a)*.84));
   c=pow(c,vec3(.47));
   c+=.013*(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5);
   gl_FragColor=vec4(c,1.);
  }`,
  )
  let quality,
    scale = 1,
    width,
    height
  function resize() {
    quality = levels[settings.quality]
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
  // Capture local street lighting before the vehicle is inserted, then prefilter for clearcoat.
  function probe(pos) {
    const probeRT = new T.WebGLCubeRenderTarget(128, { type: main.texture.type })
    const cube = new T.CubeCamera(0.4, 340, probeRT)
    cube.position.copy(pos)
    cube.position.y = 1.2
    road.visible = false
    air.rain.visible = air.splash.visible = false
    city(pos, 0, 145)
    cube.update(gl, scene)
    const pm = new T.PMREMGenerator(gl)
    const env = pm.fromCubemap(probeRT.texture)
    scene.environment = env.texture
    scene.environmentIntensity = 1.75
    pm.dispose()
    probeRT.dispose()
    road.visible = true
  }
  function draw(player, time, weather) {
    gl.info.reset()
    skyline(time)
    city(player.pos, time, quality[2])
    scene.fog.density = 0.0045 + 0.0016 * weather
    u.wet.value = 0.38 + weather * 0.62
    u.car.value.set(player.pos.x, player.yaw, player.pos.z)
    u.motion.value.set(0, player.lights ? 1 : 0, player.braking ? 1.5 : 0.48)
    u.clock.value = time
    air.update(camera.position, time, weather)
    flip.copy(camera)
    flip.position.y *= -1
    flip.quaternion.x *= -1
    flip.quaternion.z *= -1
    road.visible = air.rain.visible = air.splash.visible = false
    gl.setRenderTarget(mirror)
    gl.render(scene, flip)
    road.visible = true
    air.rain.visible = air.splash.visible = weather > 0.01
    gl.setRenderTarget(main)
    gl.render(scene, camera)
    const params = grade.material.uniforms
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
    gl.render(grade, quadCamera)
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
