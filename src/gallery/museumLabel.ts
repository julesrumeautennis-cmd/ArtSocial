import * as THREE from 'three'
import { GALLERY_PASSAGES, LABEL_DEPTH_CM } from '../core/layout'
import type { Surface } from '../core/types'
import { Faces, tint, type V3 } from './museumGeometry'
import { labelFontsReady, paintLabelInk, sizeLabelCanvas } from './labelTypography'
import { H, plasterZ } from './space'

interface InkOptions {
  textureLimit: number
  anisotropy?: number
  alive: () => boolean
  invalidate: () => void
}

function outline(width: number, height: number, radius: number, inset = 0) {
  const x = width / 2 - inset, y = height / 2 - inset, r = radius - inset
  const shape = new THREE.Shape()
  shape.moveTo(-x + r, -y)
  shape.lineTo(x - r, -y); shape.quadraticCurveTo(x, -y, x, -y + r)
  shape.lineTo(x, y - r); shape.quadraticCurveTo(x, y, x - r, y)
  shape.lineTo(-x + r, y); shape.quadraticCurveTo(-x, y, -x, y - r)
  shape.lineTo(-x, -y + r); shape.quadraticCurveTo(-x, -y, -x + r, -y)
  return shape
}

// Ink and frost share a single front surface. The ink has its own coverage,
// so the alpha of the glass never fades the printed letters.
function printedGlass(texture: THREE.Texture) {
  const mat = new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false })
  mat.onBeforeCompile = shader => {
    const varyings = 'varying vec3 labelNormal;\nvarying vec3 labelEye;\n'
    shader.vertexShader = varyings + shader.vertexShader
    shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      labelNormal = normalize(mat3(modelMatrix) * normal);
      labelEye = isOrthographic ? vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2])
        : cameraPosition - (modelMatrix * vec4(position, 1.0)).xyz;
    `)
    shader.fragmentShader = varyings + shader.fragmentShader
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      vec3 eye = normalize(labelEye), n = normalize(labelNormal);
      float grazing = pow(1.0 - clamp(dot(n, eye), 0.0, 1.0), 3.0);
      float sky = smoothstep(-0.45, 0.7, reflect(-eye, n).y);
      float glassAlpha = 0.29 + 0.08 * sky + 0.38 * grazing;
      vec3 glass = mix(vec3(0.49, 0.55, 0.51), vec3(0.91, 0.94, 0.88), sky * 0.64 + grazing * 0.32);
      float ink = texture2D(map, vMapUv).a;
      float alpha = ink + glassAlpha * (1.0 - ink);
      diffuseColor = vec4(mix(glass, vec3(0.0194, 0.0222, 0.0185), ink / alpha), alpha);
    `)
  }
  mat.customProgramCacheKey = () => 'museum-label-frost'
  return mat
}

function contactShadow(width: number, height: number, inset: number, radius: number) {
  const mat = new THREE.MeshBasicMaterial({ color: 0x39372f, transparent: true, depthWrite: false })
  mat.onBeforeCompile = shader => {
    shader.uniforms.labelSize = { value: new THREE.Vector2(width, height) }
    shader.uniforms.fixing = { value: new THREE.Vector2(inset, radius) }
    shader.vertexShader = 'varying vec2 shadowUv;\n' + shader.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nshadowUv = uv;')
    shader.fragmentShader = 'varying vec2 shadowUv;\nuniform vec2 labelSize;\nuniform vec2 fixing;\n' + shader.fragmentShader
    shader.fragmentShader = shader.fragmentShader.replace('#include <alphamap_fragment>', `
      vec2 q = (shadowUv - 0.5) * labelSize;
      vec2 edge = labelSize * 0.5 - abs(q);
      float d = min(edge.x, edge.y);
      float shade = smoothstep(0.0, 0.006, d) * (0.04 + 0.13 * exp(-d / 0.012));
      vec2 pin = abs(q - vec2(0.001, -0.002)) - (labelSize * 0.5 - fixing.x);
      diffuseColor.a = shade + 0.41 * exp(-dot(pin, pin) / (fixing.y * fixing.y * 4.0));
    `)
  }
  mat.customProgramCacheKey = () => 'museum-label-contact'
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat)
  mesh.raycast = () => {}
  mesh.renderOrder = 2
  return mesh
}

export function museumLabel(text: string, width: number, height: number, surface: Surface, options: InkOptions) {
  const group = new THREE.Group(), pane = new THREE.Group()
  group.name = 'Museum label'
  const radius = Math.min(.002, width * .03, height * .03)
  const glass = Math.min(.005, width * .06, height * .06)
  const bevel = Math.min(.0006, radius * .4, glass * .13)
  const face = outline(width, height, radius, bevel), full = outline(width, height, radius)
  const geometry = new THREE.ShapeGeometry(face, 3)
  const uv = geometry.getAttribute('uv'), pos = geometry.getAttribute('position')
  for (let i = 0; i < uv.count; i++) uv.setXY(i, .5 + pos.getX(i) / width, .5 + pos.getY(i) / height)
  const canvas = document.createElement('canvas')
  sizeLabelCanvas(canvas, width, height, options.textureLimit)
  paintLabelInk(canvas, text)
  const ink = new THREE.CanvasTexture(canvas)
  ink.anisotropy = options.anisotropy ?? 1
  ink.minFilter = THREE.LinearMipmapLinearFilter
  void labelFontsReady().then(() => {
    if (!options.alive()) return
    paintLabelInk(canvas, text)
    ink.needsUpdate = true
    options.invalidate()
  })
  const front = new THREE.Mesh(geometry, printedGlass(ink))
  front.renderOrder = 4
  const ring = (shape: THREE.Shape, z: number): V3[] => shape.getPoints(3).slice(0, -1).map(p => [p.x, p.y, z])
  const back = ring(face, -glass), rearBevel = ring(full, -glass + bevel)
  const foreBevel = ring(full, -bevel), outer = ring(face, 0)
  const edge = new Faces()
  edge.skin(back, rearBevel, tint(0xc0d2c7))
  edge.skin(rearBevel, foreBevel, tint(0x83a799))
  edge.skin(foreBevel, outer, tint(0xe3eae1))
  const backCenter: V3 = [0, 0, -glass]
  for (let i = 0; i < back.length; i++) edge.quad(back[(i + 1) % back.length], back[i], backCenter, backCenter, tint(0xc1d0c6))
  const shell = edge.mesh(new THREE.MeshPhongMaterial({ vertexColors: true, transparent: true, opacity: .7, depthWrite: false, shininess: 75, specular: 0x716c61 }))
  shell.renderOrder = 3
  pane.add(shell, front)

  const pinR = Math.min(.0027, width * .018, height * .025)
  const inset = Math.min(.009, width * .06, height * .07), cap = Math.min(.0009, pinR * .37)
  const shadow = contactShadow(width, height, inset, pinR)
  const cylinder = new THREE.CylinderGeometry(1, 1, 1, 14)
  cylinder.rotateX(Math.PI / 2)
  const pins = new THREE.InstancedMesh(cylinder, new THREE.MeshStandardMaterial({ color: 0xb4b7aa, roughness: .4, metalness: .42 }), 8)
  group.add(shadow, pins, pane)

  // A short standoff fits the bare plaster. Taller spacers clear the picture
  // rail, panelling or archivolt for installations crossing a moulding.
  function mountAt(x: number, y: number) {
    const bottom = y / 100 - height / 2, top = y / 100 + height / 2
    const arch = GALLERY_PASSAGES[surface]
    const nearArch = arch && Math.abs(x - arch.center) / 100 <= (width + arch.width / 100) / 2 + .22 && bottom <= arch.height / 100 + .20
    const overTrim = bottom < .775 || top > H - .23 || nearArch
    const faceZ = overTrim || surface === 'floor' ? LABEL_DEPTH_CM / 100 - cap : plasterZ + .014 + glass
    const backing = surface === 'floor' ? -.0008 : plasterZ
    const receiver = surface !== 'floor' && top < .69 ? plasterZ + .012 : backing
    if (pane.position.z === faceZ && shadow.position.z === receiver + .0006) return
    pane.position.z = faceZ
    shadow.position.z = receiver + .0006
    const matrix = new THREE.Matrix4()
    let i = 0
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      const px = sx * (width / 2 - inset), py = sy * (height / 2 - inset)
      const shaftEnd = faceZ - glass
      matrix.makeScale(pinR * .69, pinR * .69, Math.max(.0001, shaftEnd - backing))
      matrix.setPosition(px, py, (Math.max(shaftEnd, backing) + backing) / 2)
      pins.setMatrixAt(i++, matrix)
      matrix.makeScale(pinR, pinR, cap); matrix.setPosition(px, py, faceZ + cap / 2)
      pins.setMatrixAt(i++, matrix)
    }
    pins.instanceMatrix.needsUpdate = true
    pins.computeBoundingBox()
    pins.computeBoundingSphere()
  }
  return { group, mountAt }
}
