import * as T from 'three'
import { asphalt, grit } from './textures.js'
import { V } from './common.js'
export function makeRoad(scene, reflection) {
  const mat = new T.ShaderMaterial({
    uniforms: {
      atlas: { value: asphalt() },
      noiseMap: { value: grit() },
      mirror: { value: reflection },
      car: { value: new V() },
      clock: { value: 0 },
      motion: { value: new V(0, 1, 1) },
      wet: { value: 1 },
      fogCol: { value: scene.fog.color },
    },
    vertexShader: `varying vec3 p;varying vec4 screen;
 void main(){p=(modelMatrix*vec4(position,1.)).xyz;screen=projectionMatrix*viewMatrix*vec4(p,1.);gl_Position=screen;}`,
    fragmentShader: `varying vec3 p;varying vec4 screen;
 uniform sampler2D mirror,atlas,noiseMap;uniform float clock,wet;uniform vec3 car,motion,fogCol;
 void main(){
  vec2 world=p.xz;
  vec2 tile=fract(world/104.+.5);
  vec3 paint=texture2D(atlas,vec2(tile.x,1.-tile.y)).rgb;
  float depth=length(cameraPosition-p);
  vec3 n=texture2D(noiseMap,world*.082).rgb-.5;
  vec3 r=texture2D(noiseMap,world*vec2(.012,.029)).rgb-.5;
  float puddle=smoothstep(.38,.85,texture2D(noiseMap,world*.0007).b+.26*r.x+.17*n.y);
  vec2 offset=(n.rg*.56+r.rg*.75)*mix(1.,.22,puddle);
  vec2 uv=screen.xy/screen.w*.5+.5;uv.y=1.-uv.y;
  uv+=offset*vec2(.019,.095)*clamp(8./depth,.35,1.1);
  vec3 image=texture2D(mirror,uv).rgb*.44;
  image+=(texture2D(mirror,uv+vec2(.001,.007)).rgb+texture2D(mirror,uv-vec2(.001,.007)).rgb)*.28;
  float fres=1.-clamp(cameraPosition.y/depth,0.,1.);
  vec3 col=image*(.23+.74*wet)*(.11+fres*.47+puddle*.19+n.y*.18);
  vec2 cell=abs(tile-.5)*104.;
  float lane=min(cell.x,cell.y);
  float along=max(cell.x,cell.y);
  float lamp=exp(-.016*pow(abs(along-34.),2.)-.03*pow(abs(lane-10.),2.));
  col+=paint*vec3(.59,.68,.98)*(.66+lamp*2.+n.y*.52);
  col+=vec3(.03,.06,.12)*lamp*(.65+r.g);
  col*=1.+n.x*.45+r.z*.26;
  vec2 a=world-car.xz;
  vec2 q=vec2(dot(a,vec2(cos(car.y),-sin(car.y))),dot(a,vec2(sin(car.y),cos(car.y))));
  float cone=smoothstep(1.7,3.,-q.y)*(1.-smoothstep(5.,39.,-q.y))*(1.-smoothstep(.38,1.,abs(q.x)/max(1.,1.7-q.y*.24)));
  col+=motion.y*cone*(vec3(.085,.13,.19)+paint*1.8)*(1.+n.z*.6);
  float tail=exp(-1.4*abs(q.y-2.21)-1.5*abs(abs(q.x)-.79));
  col+=motion.z*vec3(.7,.001,.015)*tail*(.75+n.z*.58);
  col*=mix(.11,1.,smoothstep(.72,1.5,length(max(abs(q)-vec2(.32,1.52),0.))));
  col+=vec3(.012,.04,.082)*exp(-abs(abs(q.x)-.95)*3.-max(abs(q.y)-1.45,0.)*4.);
  gl_FragColor=vec4(mix(col,fogCol,1.-exp(-depth*depth*.000033)),1.);
 }`,
  })
  const m = new T.Mesh(new T.PlaneGeometry(900, 900), mat)
  m.rotation.x = -Math.PI / 2
  scene.add(m)
  return m
}
