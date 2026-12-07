import * as THREE from 'three'
import { LIGHT_HALL_BAY_CM, LIGHT_HALL_GLASS } from '../../core/rooms'
import { W } from '../space'
import { Faces, tint, type V3 } from '../museumGeometry'
import { interiorGlass } from '../museumGlass'

export const westEnd = -W / 2 - LIGHT_HALL_BAY_CM / 100
export const sunward = new THREE.Vector3(-0.92, 1.1, 0.49).normalize()
const skyYaw = 0.17

// The sun-facing projections and the visible panes use the same surveyed planes.
const glassColors = [0xffbd47, 0xf6a638, 0xffc75e, 0xde751f, 0xfbd08c, 0xffb83e, 0xef9b35]
export const panes = LIGHT_HALL_GLASS.map(({ x, y, z, width: w, height: h, yaw, tilt }, index) => {
  const rotation = new THREE.Euler((tilt * Math.PI) / 180, (yaw * Math.PI) / 180, 0, 'YXZ')
  const u = new THREE.Vector3(1, 0, 0).applyEuler(rotation),
    v = new THREE.Vector3(0, 1, 0).applyEuler(rotation)
  const color = new THREE.Color(glassColors[index])
  const center = new THREE.Vector3(x, y, z)
  const hangers = [-1, 1].map((sign) =>
    center
      .clone()
      .addScaledVector(u, sign * (w / 2 - 0.1))
      .addScaledVector(v, h / 2)
  )
  return {
    center,
    hangers,
    w,
    h,
    rotation,
    u,
    v,
    color,
    transmission: new THREE.Vector3(color.r, color.g, color.b).multiplyScalar(0.8).addScalar(0.19),
  }
})

export const glassUniforms = () => ({
  paneCenters: { value: panes.map((p) => p.center) },
  paneU: { value: panes.map((p) => new THREE.Vector4(...p.u.toArray(), p.w / 2)) },
  paneV: { value: panes.map((p) => new THREE.Vector4(...p.v.toArray(), p.h / 2)) },
  paneFilter: { value: panes.map((p) => p.transmission) },
  toSun: { value: sunward },
})

export const rayCode = `
  uniform vec3 paneCenters[7], paneFilter[7], toSun;
  uniform vec4 paneU[7], paneV[7];
  vec3 filteredRay(vec3 origin, vec3 ray, float soft, float maxDist) {
    vec3 transmission = vec3(1.);
    for (int i = 0; i < 7; ++i) {
      vec3 n = cross(paneU[i].xyz, paneV[i].xyz);
      float denom = dot(ray,n);
      if (abs(denom) < .001) continue;
      float t = dot(paneCenters[i]-origin,n)/denom;
      if (t < 0. || t > maxDist) continue;
      vec3 p = origin + ray*t - paneCenters[i];
      vec2 d = abs(vec2(dot(p,paneU[i].xyz),dot(p,paneV[i].xyz))) - vec2(paneU[i].w,paneV[i].w);
      float b = soft*(1.+t*.12);
      float coverage = 1.-smoothstep(-b,b,max(d.x,d.y));
      transmission *= mix(vec3(1.),paneFilter[i],coverage);
    }
    return transmission;
  }
`
export const skyCode = `
  uniform sampler2D hallSky;
  vec3 skyAt(vec3 dir) {
    vec2 uv = vec2(.5 - atan(dir.z,dir.x)/6.2831853 - ${skyYaw.toFixed(3)}, .5 + asin(clamp(dir.y,-1.,1.))/3.14159265);
    vec2 dx = dFdx(uv), dy = dFdy(uv);
    dx.x -= round(dx.x); dy.x -= round(dy.x);
    return textureGrad(hallSky,uv,dx,dy).rgb;
  }
`

export function hallExterior(scene: THREE.Scene, manager: THREE.LoadingManager) {
  const file = matchMedia('(pointer: coarse)').matches ? 'museumplein-mobile' : 'museumplein'
  const panorama = new THREE.TextureLoader(manager).load(
    import.meta.env.BASE_URL + 'gallery/light-hall/' + file + '.webp'
  )
  panorama.colorSpace = THREE.SRGBColorSpace
  panorama.wrapS = THREE.RepeatWrapping
  const material = new THREE.ShaderMaterial({
    uniforms: { hallSky: { value: panorama } },
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: `varying vec3 point; void main(){point=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:
      skyCode +
      `
      varying vec3 point;
      void main(){
        vec3 ray=normalize(point-cameraPosition);
        // Finite skyline and a horizontal lawn retain parallax near the curtain wall.
        vec3 source=vec3(-12.,1.62,1.);
        vec3 offset=cameraPosition-source;
        float b=dot(offset,ray);
        float t=-b+sqrt(max(.01,b*b-dot(offset,offset)+72.*72.));
        if(ray.y<-.001)t=mix(t,min(t,(-.22-cameraPosition.y)/ray.y),smoothstep(.08,.28,-ray.y));
        vec3 col=skyAt(normalize(offset+t*ray));
        gl_FragColor=vec4(col*vec3(1.24,1.12,.98),1.);
        #include <colorspace_fragment>
      }`,
  })
  // Store the shared map on its owning material for the scene's texture disposer.
  Object.assign(material, { map: panorama })
  const sky = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), material)
  sky.raycast = () => {}
  sky.renderOrder = -90
  scene.add(sky)
  return panorama
}

// Batch the layered mullion webs, stops, sill and exterior pressure caps.
function rect(f: Faces, x: number, y: number, z: number, w: number, h: number, d: number, hex: number) {
  const ring = (at: number): V3[] => [
    [x - w / 2, y - h / 2, at],
    [x + w / 2, y - h / 2, at],
    [x + w / 2, y + h / 2, at],
    [x - w / 2, y + h / 2, at],
  ]
  const a = ring(z - d / 2),
    b = ring(z + d / 2)
  f.skin(a, b, tint(hex, 0.88))
  f.quad(b[0], b[1], b[2], b[3], tint(hex))
  f.quad(a[3], a[2], a[1], a[0], tint(hex))
}
export function curtain(group: THREE.Group, width: number, height: number, lights: number, probe: boolean) {
  const f = new Faces(),
    level = 2.73
  for (let i = 0; i <= lights; i++) {
    const x = width * (i / lights - 0.5)
    rect(f, x, height / 2, -0.06, 0.048, height, 0.15, 0x554e43)
    rect(f, x, height / 2, 0.024, 0.057, height, 0.018, 0x85796b)
    rect(f, x, height / 2, -0.148, 0.065, height, 0.033, 0x49453e)
  }
  for (const y of [0.065, level, 5.6, height - 0.05]) {
    rect(f, 0, y, -0.065, width, 0.045, 0.133, 0x696155)
    rect(f, 0, y, 0.014, width, 0.054, 0.024, 0x928675)
  }
  rect(f, 0, 0.041, -0.033, width, 0.082, 0.255, 0x7c7363)
  const metal = f.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.52 }))
  metal.castShadow = true
  metal.receiveShadow = true
  group.add(metal)
  const hw = width / 2,
    z = -0.087
  const reflection = probe
    ? interiorGlass(
        group,
        [
          [-hw, 0.066, z],
          [hw, 0.066, z],
          [hw, height, z],
          [-hw, height, z],
        ],
        [0, height / 2, z],
        false
      )
    : undefined
  return { metal, reflection }
}

export function suspendedGlass(
  scene: THREE.Scene,
  roofHeight: (x: number, z: number) => number,
  sky: THREE.Texture
) {
  const glass = new THREE.Group(),
    steel = new Faces(),
    fixtures: THREE.Mesh[] = []
  for (const p of panes) {
    const node = new THREE.Group()
    node.position.copy(p.center)
    node.rotation.copy(p.rotation)
    glass.add(node)
    // Multiplicative filtering lets the colours of all overlapping sheets accumulate.
    const pane = new THREE.Mesh(
      new THREE.PlaneGeometry(p.w, p.h),
      new THREE.ShaderMaterial({
        uniforms: { glassColor: { value: p.transmission } },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        forceSinglePass: true,
        premultipliedAlpha: true,
        blending: THREE.MultiplyBlending,
        vertexShader: `varying vec3 N,E;void main(){vec4 v=modelViewMatrix*vec4(position,1.);N=normalMatrix*normal;E=-v.xyz;gl_Position=projectionMatrix*v;}`,
        fragmentShader: `uniform vec3 glassColor;varying vec3 N,E;void main(){float path=1./max(.68,abs(dot(normalize(N),normalize(E))));gl_FragColor=vec4(pow(glassColor,vec3(path)),1.);
      #include <colorspace_fragment>
      }`,
      })
    )
    pane.renderOrder = 8
    node.add(pane)
    const coat = new THREE.Mesh(
      pane.geometry,
      new THREE.ShaderMaterial({
        uniforms: { hallSky: { value: sky } },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        forceSinglePass: true,
        vertexShader: `varying vec3 N,P;void main(){P=(modelMatrix*vec4(position,1.)).xyz;N=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader:
          skyCode +
          `varying vec3 N,P;void main(){vec3 eye=normalize(cameraPosition-P);vec3 ray=reflect(-eye,normalize(N));
        float f=.032+.48*pow(1.-abs(dot(eye,normalize(N))),4.);
        float outside=smoothstep(.12,.72,-ray.x);vec3 reflected=mix(vec3(.67,.44,.22),skyAt(ray),outside);
        gl_FragColor=vec4(reflected,f);
        #include <colorspace_fragment>
      }`,
      })
    )
    coat.renderOrder = 9
    node.add(coat)
    const e = new Faces(),
      thickness = 0.012
    const ring = (z: number): V3[] => [
      [-p.w / 2, -p.h / 2, z],
      [p.w / 2, -p.h / 2, z],
      [p.w / 2, p.h / 2, z],
      [-p.w / 2, p.h / 2, z],
    ]
    e.skin(ring(-thickness / 2), ring(thickness / 2), (i) =>
      tint(i === 2 ? 0xffe4a2 : i === 1 ? 0xf5aa39 : 0xa25e1a)
    )
    const edge = e.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }))
    node.add(edge)
    fixtures.push(edge, pane)
    for (const foot of p.hangers) {
      const top = roofHeight(foot.x, foot.z)
      rect(steel, foot.x, (foot.y + top) / 2, foot.z, 0.004, top - foot.y, 0.004, 0x776d5e)
      rect(steel, foot.x, foot.y - 0.022, foot.z, 0.034, 0.078, 0.03, 0x978977)
      rect(steel, foot.x, top - 0.046, foot.z, 0.034, 0.09, 0.035, 0x584c3d)
    }
  }
  const clamps = steel.mesh(
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.43, metalness: 0.46 })
  )
  glass.add(clamps)
  scene.add(glass)
  return [...fixtures, clamps]
}
