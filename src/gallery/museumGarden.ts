import * as THREE from 'three'
import { galleryTexture } from './museumFloor'
import { Faces, tint, type V3 } from './museumGeometry'

const panoramaYaw = Math.PI * .47

export function garden(manager: THREE.LoadingManager) {
  const texture = galleryTexture(manager, matchMedia('(pointer: coarse)').matches ? 'greenwich-mobile' : 'greenwich-park', true)
  texture.wrapT = THREE.ClampToEdgeWrapping
  const material = new THREE.MeshBasicMaterial({ map: texture, side: THREE.BackSide, toneMapped: false, depthWrite: false })
  material.color.setRGB(1.20, 1.22, 1.25)
  const dome = new THREE.Mesh(new THREE.SphereGeometry(100, 72, 48), material)
  dome.position.y = 1.72
  dome.rotation.y = panoramaYaw
  dome.renderOrder = -100
  dome.raycast = () => {}
  return dome
}

// For each window, place the photographic point of capture just outside its
// sash. Project downward rays onto a physical lawn, and distant scenery onto
// a finite shell. Approaching a window keeps the foreground grass in scale.
export function gardenView(group: THREE.Group, texture: THREE.Texture, width: number, height: number) {
  group.updateMatrixWorld(true)
  const capture = group.localToWorld(new THREE.Vector3(0, 1.72, -.55))
  const material = new THREE.ShaderMaterial({
    uniforms: { panorama: { value: texture }, source: { value: capture }, yaw: { value: panoramaYaw } },
    side: THREE.DoubleSide, depthWrite: false, toneMapped: false,
    vertexShader: `
      varying vec3 worldPoint;
      void main() {
        worldPoint = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(worldPoint, 1.0);
      }`,
    fragmentShader: `
      uniform sampler2D panorama;
      uniform vec3 source;
      uniform float yaw;
      varying vec3 worldPoint;
      void main() {
        const float pi = 3.14159265;
        vec3 ray = normalize(worldPoint - cameraPosition);
        vec3 offset = cameraPosition - source;
        float b = dot(offset,ray);
        float range = mix(47.0, 76.0, smoothstep(0.07,0.7,ray.y));
        float travel = -b + sqrt(max(0.01, b*b - dot(offset,offset) + range*range));
        if (ray.y < -0.001) travel = min(travel, (-0.21 - cameraPosition.y) / ray.y);
        vec3 sampleDir = normalize(offset + travel*ray);
        vec2 uv = vec2(0.5 - (atan(sampleDir.z,sampleDir.x) + yaw)/(2.0*pi),
                       0.5 + asin(clamp(sampleDir.y,-1.0,1.0))/pi);
        // Supply wrapped derivatives at the panorama's longitudinal seam.
        vec2 dx = dFdx(uv), dy = dFdy(uv);
        dx.x -= round(dx.x); dy.x -= round(dy.x);
        vec3 outside = textureGrad(panorama, uv, dx, dy).rgb * vec3(1.20,1.22,1.25);
        gl_FragColor = vec4(outside,1.0);
        #include <colorspace_fragment>
      }`,
  })
  const view = new THREE.Mesh(new THREE.PlaneGeometry(width + .6, height + .3), material)
  view.position.set(0, height / 2, -.50)
  view.renderOrder = -90
  view.raycast = () => {}
  group.add(view)
}

// Outside the sash, a weathered sill, gravel drain and stone edging supply
// the nearest independent depth cues. The garden photograph supplies the lawn.
export function windowApron(group: THREE.Group, center: number, roomWidth: number, material: THREE.Material) {
  const f = new Faces(), width = roomWidth / 2 + .06
  const rows = [[-.40,-.54,-.127,0x9a9382],[-.54,-1.13,-.14,0xb0a99a],[-1.13,-1.21,-.113,0x8d8979]]
  for (const [start, end, y, color] of rows) {
    for (let x = -width; x < width; x += .64) {
      const right = Math.min(x + .64, width)
      f.quad([x,y,start],[right,y,start],[right,y,end],[x,y,end],
        [tint(color,.83),tint(color,.88),tint(color,1.08),tint(color,1.06)])
    }
  }
  const sill = (a: number, b: number, y: number, z: number): V3[] => [[center-a,y,z],[center+a,y,z],[center+b,y-.047,z-.11],[center-b,y-.047,z-.11]]
  const top = sill(1.17,1.19,.915,-.37)
  f.quad(top[0],top[1],top[2],top[3],tint(0xd6cbbb))
  f.quad(top[3],top[2],[top[2][0],.81,top[2][2]],[top[3][0],.81,top[3][2]],tint(0x978d79))
  const apron = f.mesh(material)
  apron.raycast = () => {}
  group.add(apron)
}
