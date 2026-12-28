import * as T from 'three'
import { rnd } from './common.js'
export function skyAndRain(scene) {
  const sky = new T.Mesh(
    new T.SphereGeometry(900, 32, 16),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { time: { value: 0 }, haze: { value: scene.fog.color } },
      vertexShader: `varying vec3 pos;void main(){pos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform vec3 haze;uniform float time;varying vec3 pos;
   float hash(vec2 st){return fract(sin(dot(st,vec2(12.9898,78.233)))*43758.5453);}
   float cloudy(vec2 a){vec2 b=floor(a),f=smoothstep(0.,1.,fract(a));
   return mix(mix(hash(b),hash(b+vec2(1.,0.)),f.x),mix(hash(b+vec2(0.,1.)),hash(b+1.),f.x),f.y);}
   void main(){
   vec3 dir=normalize(pos);vec2 st=dir.xz/(.15+max(.0,dir.y))*3.+vec2(time*.012,0.);
   float puff=cloudy(st)*.52+cloudy(st*2.4)*.28+cloudy(st*7.)*.2;
   vec3 c=mix(haze,vec3(.006,.008,.042),smoothstep(.0,.65,dir.y));
   c+=vec3(.052,.044,.11)*max(0.,puff-.23);
   c+=pow(max(.0,dot(dir,normalize(vec3(.31,.4,-1.)))),60.)*vec3(.18,.36,.55);
   gl_FragColor=vec4(c,1.);}`,
    }),
  )
  sky.renderOrder = -10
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
      uniforms: { time: { value: 0 }, intensity: { value: 1 } },
      vertexShader: `uniform float time;varying float brightness;
  void main(){float k=mod(float(gl_VertexID),2.);
  vec3 p=position+vec3(1.8,-19.,-.72)*mod(time,500.);
  p.xz=mod(p.xz-cameraPosition.xz,46.)-23.+cameraPosition.xz;p.y=mod(p.y,22.);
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
      vertexShader: `uniform float time;varying float life;void main(){
   vec2 xz=mod(position.xz-cameraPosition.xz,28.)-14.+cameraPosition.xz;
   life=fract(position.y+time*2.);
   vec4 v=viewMatrix*vec4(xz.x,.024,xz.y,1.);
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
    update(p, time, amount) {
      sky.position.copy(p)
      sky.material.uniforms.time.value = time
      rain.material.uniforms.time.value = time
      rain.material.uniforms.intensity.value = amount
      g.setDrawRange(0, Math.floor(count * amount) * 2)
      rain.visible = splash.visible = amount > 0.01
    },
  }
}
