import * as THREE from 'three'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'

// Only the specular component comes from this planar view. The opaque stone
// beneath it keeps the slab joints, material variation and incident daylight.
export function polishedFloor(width: number, depth: number, centerX: number, slabs: THREE.Mesh[]) {
  const mobile = matchMedia('(pointer: coarse)').matches
  const resolution = mobile ? 256 : 512
  const floor = new Reflector(new THREE.PlaneGeometry(width, depth), {
    textureWidth: resolution,
    textureHeight: resolution,
    multisample: 0,
    clipBias: 0.001,
    shader: {
      name: 'Honed stone reflection',
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } },
      vertexShader: `
        uniform mat4 textureMatrix; varying vec4 mirrorUv; varying vec3 point;
        void main(){
          mirrorUv=textureMatrix*vec4(position,1.);
          point=(modelMatrix*vec4(position,1.)).xyz;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader: `
        uniform sampler2D tDiffuse; varying vec4 mirrorUv; varying vec3 point;
        void main(){
          vec3 eye=normalize(cameraPosition-point);
          vec2 uv=mirrorUv.xy/mirrorUv.w;
          float graze=1.-clamp(eye.y,0.,1.);
          vec3 reflection=textureLod(tDiffuse,uv,mix(.9,2.2,graze)).rgb;
          gl_FragColor=vec4(reflection,.055+.45*pow(graze,3.));
          #include <colorspace_fragment>
        }`,
    },
  })
  floor.rotation.x = -Math.PI / 2
  floor.position.set(centerX, 0.0001, 0)
  floor.raycast = () => {}
  const mat = floor.material as THREE.ShaderMaterial
  mat.transparent = true
  mat.depthWrite = false
  mat.polygonOffset = true
  mat.polygonOffsetFactor = -1
  const target = floor.getRenderTarget()
  target.texture.type = THREE.UnsignedByteType
  target.texture.generateMipmaps = true
  target.texture.minFilter = THREE.LinearMipmapLinearFilter
  mat.addEventListener('dispose', () => target.dispose())
  const capture = floor.onBeforeRender
  floor.onBeforeRender = function (renderer, ...args) {
    // The curtain wall has its own stationary probes. Never nest captures.
    if (renderer.getRenderTarget()) return
    for (const slab of slabs) slab.visible = false
    try {
      capture.call(this, renderer, ...args)
    } finally {
      for (const slab of slabs) slab.visible = true
    }
  }
  return floor
}
