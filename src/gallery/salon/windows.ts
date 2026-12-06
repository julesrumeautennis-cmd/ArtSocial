import * as T from 'three'
import { garden, gardenView } from '../museumGarden'
import { interiorGlass, type WindowProbe } from '../museumGlass'
import { Joinery, bead, finish } from './joinery'

const centres = [-2.76, 0, 2.76]
const radius = 0.88,
  sill = 0.83,
  spring = 2.43,
  upper = 3.93,
  eye = 0.315

function aperture(x: number) {
  const path = new T.Path()
  path.moveTo(x - radius, sill)
  path.lineTo(x - radius, spring)
  path.absarc(x, spring, radius, Math.PI, 0, true)
  path.lineTo(x + radius, sill)
  path.closePath()
  return path
}

/** Timber slips return behind the diamond leads. Overlapping leads are clipped to each light. */
function lattice(b: Joinery, m: T.Material, left: number, right: number, y0: number, y1: number, z: number) {
  for (const slope of [-1.7, 1.7]) {
    for (let level = y0 - 2; level < y1 + 2; level += 0.71) {
      const offsets = [(y0 - level) / slope, (y1 - level) / slope].sort((a, c) => a - c)
      const a = Math.max(0, offsets[0]),
        c = Math.min(right - left, offsets[1])
      if (c - a > 0.003) b.rod(m, [left + a, level + slope * a, z], [left + c, level + slope * c, z], 0.009, 6)
    }
  }
}

export function westWindows(
  group: T.Group,
  manager: T.LoadingManager,
  visit: boolean,
  wood: T.Material,
  brass: T.Material
) {
  const masonry = finish(0xaac3ad)
  const paper = new T.TextureLoader(manager).load(import.meta.env.BASE_URL + 'gallery/salon/damask.webp')
  paper.colorSpace = T.SRGBColorSpace
  paper.wrapS = paper.wrapT = T.RepeatWrapping
  paper.repeat.set(0.55, 0.55)
  paper.anisotropy = 4
  masonry.map = paper
  const shape = new T.Shape()
  shape.moveTo(-4.32, 0)
  shape.lineTo(4.32, 0)
  shape.lineTo(4.32, 4.6)
  shape.lineTo(-4.32, 4.6)
  shape.closePath()
  for (const x of centres) {
    shape.holes.push(aperture(x))
    const round = new T.Path()
    round.absarc(x, upper, eye, 0, Math.PI * 2, true)
    shape.holes.push(round)
  }
  const face = new T.Mesh(
    new T.ExtrudeGeometry(shape, { depth: 0.25, bevelEnabled: false, curveSegments: 40 }).translate(
      0,
      0,
      -0.29
    ),
    masonry
  )
  face.castShadow = face.receiveShadow = true
  group.add(face)
  const b = new Joinery(),
    sash = finish(0x3a3023),
    lead = finish(0x443f32, 0.4, 0.32)
  for (const x of centres) {
    for (const [rr, zz, thickness] of [
      [radius + 0.07, 0.005, 0.055],
      [radius + 0.026, 0.038, 0.023],
      [radius - 0.01, -0.12, 0.026],
    ]) {
      bead(b, wood, x, spring, rr, zz, thickness)
      for (const side of [-1, 1])
        b.rod(wood, [x + side * rr, sill, zz], [x + side * rr, spring, zz], thickness, 12)
    }
    b.box(wood, 2 * radius + 0.26, 0.075, 0.31, x, sill, 0.002)
    b.box(brass, 2 * radius + 0.22, 0.011, 0.016, x, sill + 0.011, 0.155)
    b.box(sash, 2 * radius, 0.055, 0.09, x, spring, -0.1)
    b.box(sash, 0.052, spring - sill, 0.08, x, (sill + spring) / 2, -0.1)
    b.box(sash, 2 * radius, 0.042, 0.085, x, sill + 0.037, -0.1)
    for (const side of [-1, 1]) {
      b.box(sash, 0.035, spring - sill, 0.074, x + side * (radius - 0.0175), (sill + spring) / 2, -0.1)
      for (const y of [1.04, 2.17])
        b.rod(
          brass,
          [x + side * (radius - 0.024), y, -0.061],
          [x + side * (radius - 0.024), y + 0.061, -0.061],
          0.007
        )
    }
    // Pivot plate and offset lever are picked out by the light at arm's length.
    b.box(brass, 0.032, 0.087, 0.013, x, 1.58, -0.051)
    b.rod(brass, [x, 1.589, -0.051], [x, 1.589, -0.022], 0.009)
    b.rod(brass, [x, 1.589, -0.022], [x + 0.065, 1.563, -0.018], 0.007)
    for (const a of [0.2, 0.4, 0.6, 0.8].map((v) => v * Math.PI)) {
      b.rod(
        lead,
        [x + 0.22 * Math.cos(a), spring + 0.22 * Math.sin(a), -0.13],
        [x + radius * Math.cos(a), spring + radius * Math.sin(a), -0.13],
        0.014
      )
    }
    bead(b, lead, x, spring, 0.22, -0.13, 0.015)
    for (const [l, r] of [
      [x - radius + 0.01, x - 0.026],
      [x + 0.026, x + radius - 0.01],
    ])
      lattice(b, lead, l, r, sill + 0.035, spring - 0.018, -0.13)
    bead(b, wood, x, upper, eye + 0.036, -0.008, 0.045, Math.PI * 2)
    bead(b, brass, x, upper, eye + 0.018, 0.02, 0.011, Math.PI * 2)
    bead(b, sash, x, upper, eye - 0.012, -0.14, 0.022, Math.PI * 2)
    for (const a of [0.25, 0.75].map((v) => v * Math.PI))
      b.rod(
        lead,
        [x - eye * Math.cos(a), upper - eye * Math.sin(a), -0.14],
        [x + eye * Math.cos(a), upper + eye * Math.sin(a), -0.14],
        0.013
      )
    // A short sill and the slate coursing beyond the jamb supply near-field parallax.
    b.box(wood, 2 * radius + 0.11, 0.065, 0.46, x, sill - 0.06, -0.27)
  }
  for (const x of [-4.15, -1.38, 1.38, 4.15]) {
    // The paired chamfers and capital stand clear of the face of the wallpaper.
    b.box(wood, 0.137, 3.51, 0.068, x, 2.4, -0.006)
    b.box(wood, 0.098, 3.39, 0.045, x, 2.42, 0.042)
    for (const dx of [-0.042, 0.042]) b.rod(brass, [x + dx, 0.78, 0.063], [x + dx, 4.09, 0.063], 0.004)
    for (const [y, w, h, d] of [
      [0.73, 0.2, 0.1, 0.086],
      [0.81, 0.17, 0.033, 0.075],
      [4.11, 0.17, 0.054, 0.079],
      [4.17, 0.21, 0.068, 0.095],
    ]) {
      b.box(wood, w, h, d, x, y, 0.011)
    }
  }
  for (const y of [3.43, 3.49]) {
    b.box(wood, 8.6, 0.024, 0.034, 0, y, -0.02)
  }
  const trim = b.finish(group)
  const probes: WindowProbe[] = []
  if (visit) {
    const dome = garden(manager)
    gardenView(group, dome.material.map!, 8.6, 4.6)
    // A brighter daylight adaptation at the treetops; foreground lawn retains its darker values.
    const veil = new T.Mesh(
      new T.PlaneGeometry(8.6, 4.6),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        vertexShader:
          'varying float height; void main(){height=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying float height;void main(){
        gl_FragColor=vec4(.95,.95,.83,.045+.29*smoothstep(.24,.89,height));
        #include <colorspace_fragment>
      }`,
      })
    )
    veil.position.set(0, 2.3, -0.38)
    veil.raycast = () => {}
    veil.renderOrder = 1
    group.add(veil)
    // Keep the shared photographic texture alive and discoverable by scene disposal.
    group.add(dome)
    dome.visible = false
    const scene = group.parent
    if (scene instanceof T.Scene) {
      const sky = dome.material.map!
      sky.mapping = T.EquirectangularReflectionMapping
      scene.environment = sky
      scene.environmentIntensity = 0.38
    }
    // One planar capture serves all three bays. The opaque architecture masks the glass perimeter.
    probes.push(
      interiorGlass(
        group,
        [
          [-4.23, 0.78, -0.175],
          [4.23, 0.78, -0.175],
          [4.23, 4.35, -0.175],
          [-4.23, 4.35, -0.175],
        ],
        [0, 2.5, -0.175],
        false
      )
    )
  }
  return { face, trim, probes }
}
