import * as T from 'three'
import { rnd } from './common.js'
export function skyAndRain(scene) {
  const sky = new T.Mesh(
    new T.SphereGeometry(900, 32, 16),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        time: { value: 0 },
        haze: { value: scene.fog.color },
        sun: { value: new T.Vector3(0, -1, 0) },
        day: { value: 0 },
        gold: { value: 0 },
        rainfall: { value: 0 },
      },
      vertexShader: `varying vec3 pos;void main(){pos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform vec3 haze,sun;uniform float time,day,gold,rainfall;varying vec3 pos;
   float hash(vec2 st){return fract(sin(dot(st,vec2(12.9898,78.233)))*43758.5453);}
   float cloudy(vec2 a){vec2 b=floor(a),f=smoothstep(0.,1.,fract(a));
   return mix(mix(hash(b),hash(b+vec2(1.,0.)),f.x),mix(hash(b+vec2(0.,1.)),hash(b+1.),f.x),f.y);}
   void main(){
   vec3 dir=normalize(pos);
   vec2 st=dir.xz/(.15+max(.0,dir.y))*2.85+vec2(time*.011,0.);
   float puff=cloudy(st)*.51+cloudy(st*2.34)*.27+cloudy(st*6.)*.14+cloudy(st*14.)*.08;
   float cloud=smoothstep(.47-.24*rainfall,.77,puff);
   float h=smoothstep(.01,.67,dir.y);
   vec3 c=mix(haze,mix(vec3(.005,.009,.042),vec3(.058,.29,.77),day),h);
   float sd=dot(dir,sun);
   float m=dot(dir,-sun);
   vec2 starGrid=dir.xz/(.35+max(0.,dir.y))*215.;
   float stars=step(.994,hash(floor(starGrid)))*(1.-smoothstep(.02,.21,length(fract(starGrid)-.5)));
   c+=vec3(.73,.85,1.)*stars*h*(1.-day)*1.4;
   c+=vec3(.27,.46,.83)*pow(max(0.,m),40.)+vec3(1.4,1.8,2.5)*smoothstep(.99953,.99963,m);
   vec3 tone=mix(vec3(1.,.91,.68),vec3(1.,.31,.095),gold);
   c+=tone*(pow(max(0.,sd),13.)*.59+pow(max(0.,sd),122.)*.91+smoothstep(.99967,.99975,sd)*5.);
   c=mix(c,mix(haze*.48,vec3(1.05,1.08,1.2),day*(1.-rainfall*.66))*(.65+.7*puff),cloud*.82);
   c+=vec3(.04,.032,.1)*max(0.,puff-.23);
   gl_FragColor=vec4(c,1.);}`,
    }),
  )
  sky.renderOrder = 20
  scene.add(sky)
  const r = rnd(552),
    g = new T.BufferGeometry(),
    count = 9600
  const a = []
  for (let i = 0; i < count; i++) {
    const x = r() * 46,
      y = r() * 22,
      z = r() * 46
    a.push(x, y, z, x, y, z)
  }
  g.setAttribute('position', new T.Float32BufferAttribute(a, 3))
  const rain = new T.LineSegments(
    g,
    new T.ShaderMaterial({
      depthWrite: false,
      blending: T.AdditiveBlending,
      transparent: true,
      uniforms: { time: { value: 0 }, intensity: { value: 1 }, ground: { value: 0 } },
      vertexShader: `uniform float time,ground;varying float brightness;
  void main(){float k=mod(float(gl_VertexID),2.);
  vec3 p=position+vec3(1.8,-19.,-.72)*mod(time,500.);
  p.xz=mod(p.xz-cameraPosition.xz,46.)-23.+cameraPosition.xz;p.y=mod(p.y,22.)+ground;
  vec3 v=p-cameraPosition;float d=length(v);
  brightness=(.22+k*.78)*smoothstep(.8,4.,d)*(1.-smoothstep(8.,23.,d))*(.22+.78*fract(position.x*71.));
  p+=vec3(.023,-.25,-.008)*k;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `uniform float intensity;varying float brightness;void main(){gl_FragColor=vec4(.4,.63,1.,brightness*.48*intensity);}`,
    }),
  )
  rain.frustumCulled = false
  scene.add(rain)
  const splash = new T.Points(
    g,
    new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      uniforms: rain.material.uniforms,
      vertexShader: `uniform float time,ground;varying float life;void main(){
   vec2 xz=mod(position.xz-cameraPosition.xz,28.)-14.+cameraPosition.xz;
   life=fract(position.y+time*2.);
   vec4 v=viewMatrix*vec4(xz.x,.024+ground,xz.y,1.);
   gl_Position=projectionMatrix*v;gl_PointSize=clamp(48.*life/max(-v.z,1.),1.,22.);
  }`,
      fragmentShader: `uniform float intensity;varying float life;void main(){vec2 p=(gl_PointCoord-.5)*vec2(2.,6.);
  gl_FragColor=vec4(.38,.66,.98,max(0.,1.-abs(length(p)-.74)*4.)*.24*(1.-life)*intensity);}`,
    }),
  )
  splash.frustumCulled = false
  scene.add(splash)
  return {
    rain,
    splash,
    update(p, time, amount, { sun, day, gold }, ground = 0) {
      const skyU = sky.material.uniforms
      skyU.sun.value.copy(sun)
      skyU.day.value = day
      skyU.gold.value = gold
      skyU.rainfall.value = amount
      rain.material.uniforms.ground.value = ground
      sky.position.copy(p)
      sky.material.uniforms.time.value = time
      rain.material.uniforms.time.value = time
      rain.material.uniforms.intensity.value = amount
      g.setDrawRange(0, Math.floor(count * amount) * 2)
      rain.visible = splash.visible = amount > 0.01
    },
  }
}
