import * as THREE from 'three'
import { Faces, type V3, tint } from './museumGeometry'

export interface WindowProbe {
  pane: THREE.Mesh
  camera: THREE.PerspectiveCamera
  target: THREE.WebGLRenderTarget
}

export function interiorGlass(group: THREE.Group, outline: V3[], middle: V3, amber: boolean): WindowProbe {
  const faces = new Faces(), white = tint(0xffffff)
  for (let i = 0; i < outline.length; i++) {
    const j = (i + 1) % outline.length
    faces.quad(outline[i], outline[j], middle, middle, white)
  }
  const size = matchMedia('(pointer: coarse)').matches ? 128 : 256
  const target = new THREE.WebGLRenderTarget(size, size, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter })
  const camera = new THREE.PerspectiveCamera(155, 1, .035, 110)
  camera.position.set(...middle)
  // The sash sees its own room. The reflection camera and local glazing
  // share the same transform, including in the perpendicular south chamber.
  camera.rotateY(Math.PI)
  group.add(camera)
  const material = new THREE.ShaderMaterial({
    uniforms: {
      roomView: { value: target.texture },
      probeMatrix: { value: new THREE.Matrix4() },
      tintColor: { value: new THREE.Color(amber ? 0xe3bf79 : 0xc7dcce) },
      absorption: { value: amber ? .13 : .018 },
    },
    transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true,
    vertexShader: `
      varying vec3 worldPoint;
      varying vec3 localPoint;
      varying vec3 normalWorld;
      varying vec3 tangentWorld;
      void main() {
        localPoint = position;
        worldPoint = (modelMatrix * vec4(position, 1.0)).xyz;
        normalWorld = normalize(mat3(modelMatrix) * vec3(0.0, 0.0, 1.0));
        tangentWorld = normalize(mat3(modelMatrix) * vec3(1.0, 0.0, 0.0));
        gl_Position = projectionMatrix * viewMatrix * vec4(worldPoint, 1.0);
      }`,
    fragmentShader: `
      uniform sampler2D roomView;
      uniform mat4 probeMatrix;
      uniform vec3 tintColor;
      uniform float absorption;
      varying vec3 worldPoint;
      varying vec3 localPoint;
      varying vec3 normalWorld;
      varying vec3 tangentWorld;
      void main() {
        vec3 eye = normalize(cameraPosition - worldPoint);
        vec2 ripple = vec2(sin(localPoint.x * 7.7 + localPoint.y * 2.4), sin(localPoint.y * 8.8 + localPoint.x * 4.9)) * 0.004;
        vec3 n = normalize(normalWorld + tangentWorld * ripple.x + vec3(0.0, ripple.y, 0.0));
        float facing = max(0.0, dot(eye, n));
        float reflectance = 0.047 + 0.80 * pow(1.0 - facing, 5.0);
        vec4 p = probeMatrix * vec4(reflect(-eye, n), 0.0);
        vec2 uv = clamp(0.5 + 0.5 * p.xy / max(p.w, 0.001), 0.002, 0.998);
        vec3 reflected = texture2D(roomView, uv).rgb;
        // A much weaker second reflection comes from the rear face of the sheet.
        reflected = mix(reflected, texture2D(roomView, clamp(uv + ripple * (1.0 - facing), 0.002, 0.998)).rgb, 0.13);
        float absorb = min(0.25, absorption / max(0.42, facing));
        float opacity = reflectance + absorb * (1.0 - reflectance);
        gl_FragColor = vec4((reflected * reflectance + tintColor * absorb * (1.0-reflectance)) / opacity, opacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const pane = faces.mesh(material)
  pane.renderOrder = 2
  pane.raycast = () => {}
  group.add(pane)
  return { pane, camera, target }
}

// The very faint reflection changes continuously with the viewer's angle.
// Its source is captured once after geometry or images change.
export function captureGlazing(renderer: THREE.WebGLRenderer, scene: THREE.Scene, probes: WindowProbe[]) {
  if (!probes.length) return
  const previous = renderer.getRenderTarget()
  for (const { pane } of probes) pane.visible = false
  try {
    scene.updateMatrixWorld(true)
    for (const { camera, target, pane } of probes) {
      const glass = pane.material as THREE.ShaderMaterial
      glass.uniforms.probeMatrix.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      renderer.setRenderTarget(target)
      renderer.render(scene, camera)
    }
  } finally {
    renderer.setRenderTarget(previous)
    for (const { pane } of probes) pane.visible = true
  }
}

export function diffusingRoofGlass(panorama: THREE.Texture) {
  return new THREE.ShaderMaterial({
    uniforms: { sky: { value: panorama } }, vertexColors: true, side: THREE.DoubleSide, toneMapped: false,
    vertexShader: `
      varying vec3 paneColor;
      varying vec3 worldPoint;
      void main() {
        paneColor = color;
        worldPoint = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(worldPoint, 1.0);
      }`,
    fragmentShader: `
      uniform sampler2D sky;
      varying vec3 paneColor;
      varying vec3 worldPoint;
      void main() {
        const float pi=3.14159265;
        vec3 ray=normalize(worldPoint-cameraPosition);
        vec2 uv=vec2(0.5-(atan(ray.z,ray.x)+1.47655)/(2.0*pi), 0.5+asin(clamp(ray.y,.34,1.0))/pi);
        vec3 daylight=textureLod(sky,uv,4.8).rgb;
        vec3 milk=paneColor * vec3(.98,1.00,1.01);
        gl_FragColor=vec4(mix(milk, daylight*1.20, .31),1.0);
        #include <colorspace_fragment>
      }`,
  })
}
