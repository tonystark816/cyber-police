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
      rain: { value: 0 },
      crossingLights: { value: new T.Vector2() },
      shadow: { value: new T.Vector2(0.11, 1.5) },
      motion: { value: new V(0, 1, 1) },
      wet: { value: 1 },
      sun: { value: new V() },
      day: { value: 0 },
      density: { value: 0.0057 },
      fogCol: { value: scene.fog.color },
    },
    vertexShader: `varying vec3 p;varying vec4 screen;varying vec2 track;
 void main(){track=uv;p=(modelMatrix*vec4(position,1.)).xyz;screen=projectionMatrix*viewMatrix*vec4(p,1.);gl_Position=screen;}`,
    fragmentShader: `varying vec3 p;varying vec4 screen;varying vec2 track;
 uniform sampler2D mirror,atlas,noiseMap;uniform float clock,wet,day,density;uniform vec2 shadow,crossingLights;uniform float rain;uniform vec3 sun;uniform vec3 car,motion,fogCol;
 void main(){
  vec2 world=p.xz;
  vec2 tile=fract(world/104.+.5);
  vec3 paint=texture2D(atlas,vec2(tile.x,1.-tile.y)).rgb;
  if(abs(p.x)>429.){
    float laneDist=abs(track.x);
    float edge=1.-smoothstep(.08,.14,abs(laneDist-10.75));
    float mid=1.-smoothstep(.065,.105,abs(laneDist-.21));
    float dash=(1.-smoothstep(.075,.12,abs(laneDist-5.65)))*step(.48,fract(track.y/8.));
    float seam=abs(mod(p.x-434.,36.)-18.);
    float lineMask=1.-step(12.6,laneDist);
    paint=vec3(.019,.021,.032)+lineMask*(edge*vec3(.85)+mid*vec3(.94,.47,.07)+dash*vec3(.45));
    if(p.x>429.&&p.x<713.)paint*=.54+.46*smoothstep(.018,.091,abs(seam-.086));
  }
  if(world.x>783.&&world.x<987.&&abs(world.y)<11.){
    float arm=abs(abs(world.y)-3.1);
    float stripe=1.-smoothstep(.23,.31,abs(mod(abs(world.x-885.)-arm,7.)-3.5));
    paint+=vec3(.22,.63,.69)*stripe*(1.-smoothstep(2.2,2.36,arm));
  }
  if(world.x>1052.4&&abs(world.y-156.)<12.51){
    vec2 bay=abs(world-vec2(1115.,156.));
    float box=max(bay.x-7.,bay.y-6.);
    float edge=1.-smoothstep(.1,.19,abs(box));
    float hatch=step(.5,fract((world.x+world.y)*.66))*step(8.,bay.y)*step(bay.y,9.);
    float guide=(1.-smoothstep(.13,.22,abs(mod(world.x-bay.y,6.)-3.)))*step(bay.y,2.8)*step(world.x,1104.);
    paint=vec3(.068,.086,.12)+vec3(.11,1.,.66)*(edge+guide+.18*step(box,0.))+vec3(1.,.56,.08)*hatch;
  }
  float depth=length(cameraPosition-p);
  vec3 n=texture2D(noiseMap,world*.082).rgb-.5;
  vec3 r=texture2D(noiseMap,world*vec2(.012,.029)).rgb-.5;
  float puddle=smoothstep(.38,.85,texture2D(noiseMap,world*.0007).b+.26*r.x+.17*n.y);
  vec2 offset=(n.rg*.56+r.rg*.75)*mix(1.,.22,puddle);
  // Puddle impacts are anchored in world space and fade before the far field.
  float ripple=0.;
  if(rain>.03 && depth<18.){
    vec2 patchUV=world*1.5;
    vec3 seed=textureLod(noiseMap,(floor(patchUV)+.5)/512.,0.).rgb;
    vec2 radial=fract(patchUV)-.5-(seed.xy-.5)*.46;
    float life=fract(clock*(1.35+seed.y)+seed.z);
    float radius=length(radial);
    float ring=radius-life*.26;
    ripple=rain*(1.-smoothstep(7.,18.,depth))*(.25+.75*puddle)*(1.-life)*(1.-smoothstep(.009,.048,abs(ring)));
    offset+=radial*ripple*3.6;
  }
  vec2 uv=screen.xy/screen.w*.5+.5;uv.y=1.-uv.y;
  uv+=offset*vec2(.019,.095)*clamp(8./depth,.35,1.1);
  vec3 image=texture2D(mirror,uv).rgb*.44;
  image+=(texture2D(mirror,uv+vec2(.001,.007)).rgb+texture2D(mirror,uv-vec2(.001,.007)).rgb)*.28;
  float fres=1.-clamp((cameraPosition.y-p.y)/depth,0.,1.);
  vec3 col=image*(.23+.74*wet)*(.11+fres*.47+puddle*.19+n.y*.18);
  col+=vec3(.14,.27,.38)*ripple;
  vec2 cell=abs(tile-.5)*104.;
  float lane=min(cell.x,cell.y);
  float along=max(cell.x,cell.y);
  if(abs(world.x)<408.&&abs(world.y)<408.&&lane<12.6&&abs(along-14.25)<2.){
    float status=cell.x>cell.y?crossingLights.x:crossingLights.y;
    vec3 led=status>1.5?vec3(.04,1.,.54):status>.5?vec3(1.,.43,.02):vec3(1.,.04,.03);
    float d=abs(abs(along-14.25)-1.12);
    float studs=1.-smoothstep(.10,.16,abs(mod(lane,1.5)-.75));
    col+=led*((1.-smoothstep(.035,.09,d))*studs*1.75+exp(-d*7.)*.13*wet);
  }
  float lamp=exp(-.016*pow(abs(along-34.),2.)-.03*pow(abs(lane-10.),2.));
  col+=paint*vec3(.59,.68,.98)*(.66+lamp*2.+n.y*.52);
  col+=vec3(.03,.06,.12)*lamp*(.65+r.g);
  col*=1.+n.x*.45+r.z*.26;
  if(day>0.001 && !(world.x>1080. && abs(world.y-156.)<13.)){
  vec2 projected=world+sun.xz*31./max(.22,sun.y);
  vec2 occluder=abs(fract(projected/104.+.5)-.5)*104.;
  float shade=1.-smoothstep(12.,19.,min(occluder.x,occluder.y));
  vec3 v=normalize(cameraPosition-p);
  vec3 halfVector=normalize(v+sun);
  float spec=pow(max(0.,dot(normalize(vec3(offset.x*.15,1.,offset.y*.15)),halfVector)),84.);
  col+=day*((.34+shade*.91)*(paint*vec3(1.14,1.16,1.21)+vec3(.061,.075,.086)*(1.+n.x*.43))+
    shade*spec*vec3(.94,.69,.48)*wet);
  }
  vec2 a=world-car.xz;
  if(dot(a,a)<45.*45.){
  vec2 q=vec2(dot(a,vec2(cos(car.y),-sin(car.y))),dot(a,vec2(sin(car.y),cos(car.y))));
  if(motion.x>.5)q*=vec2(2.25,1.88);
  float cone=smoothstep(1.7,3.,-q.y)*(1.-smoothstep(5.,39.,-q.y))*(1.-smoothstep(.38,1.,abs(q.x)/max(1.,1.7-q.y*.24)));
  col+=motion.y*cone*(vec3(.085,.13,.19)+paint*1.8)*(1.+n.z*.6);
  if(dot(a,a)<13.*13.){
  float tail=exp(-1.4*abs(q.y-2.21)-1.5*abs(abs(q.x)-.79));
  col+=motion.z*vec3(.7,.001,.015)*tail*(.75+n.z*.58);
  col*=mix(shadow.x,1.,smoothstep(.72,shadow.y,length(max(abs(q)-vec2(.32,1.52),0.))));
  col+=vec3(.012,.04,.082)*exp(-abs(abs(q.x)-.95)*3.-max(abs(q.y)-1.45,0.)*4.);
  }}
  gl_FragColor=vec4(mix(col,fogCol,1.-exp(-depth*depth*density*density)),1.);
 }`,
  })
  const m = new T.Mesh(new T.PlaneGeometry(858, 858), mat)
  m.rotation.x = -Math.PI / 2
  scene.add(m)
  return m
}
