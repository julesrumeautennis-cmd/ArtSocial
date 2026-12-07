import * as THREE from 'three'
import { Faces, type V3, type UV } from '../museumGeometry'
import { D, W, plasterZ } from '../space'
import { panes, westEnd } from './glazing'

const east = W / 2 - plasterZ,
  side = D / 2 - plasterZ
const pitch = (east - westEnd) / 6,
  skew = -0.68,
  crossfall = 0.085
const width = 1.87,
  ridge = 7.82,
  sill = 6.98
// Coordinates across one folded concrete member: distance, elevation and
// additional depth over the end bearings. The last points form its downstand.
type Section = [number, number, number?]
const underside: Section[] = [
  [0, ridge - 0.235, 0.34],
  [0.04, ridge - 0.268, 0.35],
  [1.49, sill - 0.495, 0.77],
  [1.685, sill - 0.766, 0.98],
  [1.714, sill - 0.784, 0.99],
  [width - 0.024, sill - 0.784, 0.99],
  [width, sill - 0.759, 0.99],
]
const rib: Section[] = [...underside, [width, sill], [0, ridge]]
const haunch = (z: number) => Math.max(0, (Math.abs(z) - side + 1.32) / 1.32)
const altitude = (p: Section, z: number) => p[1] - crossfall * z - (p[2] || 0) * haunch(z)
const roofGlass = (s: number) => THREE.MathUtils.lerp(sill, ridge, (s - width) / (pitch - width))

export function roofHeight(x: number, z: number) {
  const s = THREE.MathUtils.euclideanModulo(x - westEnd - skew * z, pitch)
  if (s >= width) return roofGlass(s) - crossfall * z - 0.055
  const k = underside.findIndex((p) => p[0] > s)
  const a = underside[k - 1],
    b = underside[k]
  return THREE.MathUtils.lerp(altitude(a, z), altitude(b, z), (s - a[0]) / (b[0] - a[0]))
}

type FacePoint = { p: V3; uv: UV }
function clip(poly: FacePoint[], edge: number, sign: number) {
  const clipped: FacePoint[] = []
  for (let j = 0; j < poly.length; j++) {
    const a = poly[j],
      b = poly[(j + 1) % poly.length]
    const inside = sign * (a.p[0] - edge) >= 0
    if (inside) clipped.push(a)
    if (inside === sign * (b.p[0] - edge) >= 0) continue
    const t = (edge - a.p[0]) / (b.p[0] - a.p[0])
    clipped.push({
      p: [edge, THREE.MathUtils.lerp(a.p[1], b.p[1], t), THREE.MathUtils.lerp(a.p[2], b.p[2], t)],
      uv: [THREE.MathUtils.lerp(a.uv[0], b.uv[0], t), THREE.MathUtils.lerp(a.uv[1], b.uv[1], t)],
    })
  }
  return clipped
}

// Diffuse daylight is masked by the thick webs and by the return walls. The
// ambient term shares the position and spacing of the actual roof members.
export const roofAmbient = `
  float sideContact=exp(-max(0.,${side.toFixed(3)}-abs(hallPoint.z))/.72);
  float section=mod(hallPoint.x-(${westEnd.toFixed(3)})-(${skew})*hallPoint.z,${pitch.toFixed(5)});
  float innerFold=smoothstep(.52,1.66,section)*(1.-smoothstep(1.68,1.89,section));
  float access=1.-.35*sideContact-.15*innerFold;
  float westSky=exp(-max(0.,hallPoint.x-(${westEnd.toFixed(3)}))/4.);
  reflectedLight.indirectDiffuse *= vec3(access+.06*westSky,access+.034*westSky,access);
`

export function roof(scene: THREE.Scene, concrete: THREE.Material, aluminium: THREE.Material) {
  const cast = new Faces(),
    frames = new Faces(),
    glass = new Faces()
  const c = (value: number) => new THREE.Color().setScalar(value)
  const lightMetal = new THREE.Color(0xb4a48b),
    web = new THREE.Color(0x847d72),
    gasket = new THREE.Color(0x504d46)

  for (let i = -2; i < 8; i++) {
    const start = westEnd + i * pitch
    const uvStart = i * 0.63
    // Keep the scanned formwork at real scale along each slope and vertical
    // web. Carry the UVs through the façade cuts with the geometry.
    function strip(f: Faces, a: Section, b: Section, z0: number, z1: number, color: THREE.Color, across = 0) {
      const vertex = (s: Section, z: number, t: number): FacePoint => ({
        p: [start + s[0] + skew * z, altitude(s, z), z],
        uv: [
          uvStart + (z * Math.hypot(1, skew)) / 2.75,
          (across + t * Math.hypot(b[0] - a[0], altitude(b, z) - altitude(a, z))) / 2.75 + i * 0.17,
        ],
      })
      const corners = [vertex(a, z0, 0), vertex(b, z0, 1), vertex(b, z1, 1), vertex(a, z1, 0)]
      const poly = clip(clip(corners, westEnd - 0.075, 1), east + 0.03, -1)
      if (poly.length === 4) {
        f.quad(
          poly[0].p,
          poly[1].p,
          poly[2].p,
          poly[3].p,
          color,
          poly.map((v) => v.uv)
        )
      } else
        for (let k = 1; k < poly.length - 1; k++) {
          const face = [poly[0], poly[k], poly[k + 1], poly[k + 1]]
          f.quad(
            face[0].p,
            face[1].p,
            face[2].p,
            face[3].p,
            color,
            face.map((v) => v.uv)
          )
        }
    }

    const sections = [-side, -side + 1.32, side - 1.32, side]
    const shades = [0.89, 1.035, 0.77, 0.86, 0.86, 1.12, 1.06, 0.91, 0.85]
    let distance = 0
    for (let j = 0; j < rib.length; j++) {
      const a = rib[j],
        b = rib[(j + 1) % rib.length]
      for (let k = 0; k < sections.length - 1; k++)
        strip(cast, a, b, sections[k], sections[k + 1], c(shades[j]), distance)
      distance += Math.hypot(b[0] - a[0], b[1] - a[1])
    }

    // Two continuous extruded curbs support the insulating glass above the
    // concrete. Each bay has a deep glazing bar, a wider cap and an EPDM stop.
    for (const end of [width, pitch]) {
      const direction = end === width ? 1 : -1
      const profile: [number, number][] = [
        [-0.018, -0.06],
        [0.05, -0.06],
        [0.05, 0.008],
        [0.085, 0.008],
        [0.085, 0.035],
        [0.009, 0.035],
        [0.009, 0.055],
        [-0.018, 0.055],
      ]
      const rail = profile.map(([ds, dy]): Section => [end + direction * ds, roofGlass(end + direction * ds) + dy])
      for (let j = 0; j < rail.length; j++)
        strip(
          frames,
          rail[j],
          rail[(j + 1) % rail.length],
          -side,
          side,
          j === 3 ? gasket : j === 0 ? web : lightMetal
        )
    }
    const a = width + 0.06,
      b = pitch - 0.06
    const section = (at: number, dy: number): Section => [at, roofGlass(at) + dy]
    strip(glass, section(a, 0.045), section(b, 0.045), -side, side, c(1))
    const cross = (z: number, span: number, bottom: number, top: number, paint: THREE.Color) => {
      const p = section(a, bottom),
        q = section(b, bottom),
        r = section(b, top),
        s = section(a, top)
      strip(frames, p, q, z - span / 2, z + span / 2, paint)
      strip(frames, s, r, z - span / 2, z + span / 2, paint)
      for (const edge of [z - span / 2, z + span / 2]) {
        // Strip constructs surfaces between two longitudinal stations. The
        // side of a glazing bar instead has four different profile coordinates.
        const verts = [p, q, r, s].map(
          (pt): FacePoint => ({ p: [start + pt[0] + skew * edge, altitude(pt, edge), edge], uv: [pt[0], pt[1]] })
        )
        const poly = clip(clip(verts, westEnd - 0.075, 1), east + 0.03, -1)
        for (let k = 1; k < poly.length - 1; k++)
          frames.quad(poly[0].p, poly[k].p, poly[k + 1].p, poly[k + 1].p, paint)
      }
    }
    for (let j = 0; j <= 8; j++) {
      const z = -side + (j * (2 * side)) / 8
      cross(z, 0.041, -0.067, 0.037, web)
      cross(z, 0.064, 0.036, 0.045, gasket)
      cross(z, 0.052, 0.047, 0.061, lightMetal)
    }

    // Where a suspension falls under glass, carry it from curb to curb on
    // a secondary box section beneath the pane. Elsewhere it fixes to concrete.
    for (const pane of panes)
      for (const hanger of pane.hangers) {
        const dx = hanger.x - start - skew * hanger.z
        if (dx <= a || dx >= b) continue
        const bay = ((hanger.z + side) * 8) / (2 * side)
        const onBar = (Math.abs(bay - Math.round(bay)) * (2 * side)) / 8 < 0.02
        if (!onBar) cross(hanger.z, 0.035, -0.069, -0.009, web)
      }

    // At the ends the thickened webs bear on separate cast seats. A narrow
    // dark pad at the bed separates the two pours and resolves the wall joint.
    for (const sign of [-1, 1]) {
      const z = sign * side,
        station = start + skew * z + 1.52
      if (station < westEnd + 0.42 || station > east - 0.42 || (sign > 0 && station < -6)) continue
      const l = 1.19,
        r = 1.82,
        frontZ = z - sign * 0.3
      const level = roofHeight(start + 1.75 + skew * z, z) - 0.065
      const point = (s: number, zp: number, y: number): V3 => [start + s + skew * zp, y, zp]
      const section = (a: number, b: number, zp: number, y0: number, y1: number) => [
        point(a, zp, y0),
        point(b, zp, y0),
        point(b, zp, y1),
        point(a, zp, y1),
      ]
      const back = section(l - 0.035, r + 0.035, z, level - 0.36, level)
      const front = section(l - 0.035, r + 0.035, frontZ, level - 0.18, level)
      cast.skin(back, front, c(0.93))
      cast.quad(front[0], front[1], front[2], front[3], c(0.97))
      const padZ = frontZ + sign * 0.024,
        rubber = new THREE.Color(0x928678)
      const backPad = section(l + 0.035, r - 0.035, z, level, level + 0.017)
      const frontPad = section(l + 0.035, r - 0.035, padZ, level, level + 0.017)
      frames.skin(backPad, frontPad, rubber)
      frames.quad(frontPad[0], frontPad[1], frontPad[2], frontPad[3], rubber)
      // A cast shoe follows the fold above a level bearing, including every
      // change of soffit angle. This keeps the continuous bed visible in profile.
      const shoeZ = frontZ + sign * 0.012
      const points = [l, ...underside.map((p) => p[0]).filter((x) => x > l && x < r), r]
      for (let n = 0; n < points.length - 1; n++) {
        const a = points[n],
          b = points[n + 1]
        const shoe = (zp: number) => [
          point(a, zp, level + 0.017),
          point(b, zp, level + 0.017),
          point(b, zp, roofHeight(start + b + skew * zp, zp) + 0.008),
          point(a, zp, roofHeight(start + a + skew * zp, zp) + 0.008),
        ]
        const rear = shoe(z),
          face = shoe(shoeZ)
        cast.quad(face[0], face[1], face[2], face[3], c(0.98))
        cast.quad(rear[0], rear[1], face[1], face[0], c(0.85))
        if (n === 0) cast.quad(rear[3], rear[0], face[0], face[3], c(0.88))
        if (n === points.length - 2) cast.quad(rear[1], rear[2], face[2], face[1], c(0.92))
      }
    }
  }
  // A continuous folded edge beam closes the clipped rib ends over the west
  // curtain. Its underside follows the window head; its top follows each
  // roof plane. Bearing this edge on the corner piers gives the glazing an
  // independent, slender head rail.
  const innerX = westEnd + 0.2,
    outerX = westEnd - 0.075
  const joints = [-side, -side + 1.32, side - 1.32, side]
  for (let i = -2; i < 8; i++)
    for (const offset of [0, width, pitch]) {
      const z = (innerX - westEnd - i * pitch - offset) / skew
      if (z > -side && z < side) joints.push(z)
    }
  const stations = Array.from(new Set(joints)).sort((a, b) => a - b)
  const capHeight = (z: number) => {
    const dx = THREE.MathUtils.euclideanModulo(innerX - westEnd - skew * z, pitch)
    return (dx < width ? THREE.MathUtils.lerp(ridge, sill, dx / width) : roofGlass(dx)) - crossfall * z + 0.055
  }
  const profile = (z: number): V3[] => {
    const y = 6.34 - crossfall * z - 0.77 * haunch(z)
    return [
      [outerX, y, z],
      [innerX - 0.025, y, z],
      [innerX, y + 0.025, z],
      [innerX, capHeight(z), z],
      [outerX, capHeight(z), z],
    ]
  }
  for (let j = 0; j < stations.length - 1; j++) {
    const z0 = stations[j],
      z1 = stations[j + 1]
    if (z1 - z0 < 0.001) continue
    const a = profile(z0),
      b = profile(z1)
    for (let k = 0; k < 4; k++) {
      const n = (k + 1) % a.length
      const poly = [a[k], a[n], b[n], b[k]]
      cast.quad(
        poly[0],
        poly[1],
        poly[2],
        poly[3],
        c([0.83, 1.05, 0.98, 0.9][k]),
        poly.map(([x, y, z]) => [z / 2.4 + 0.28, (y + x) / 2.4])
      )
    }
  }
  const block = cast.mesh(concrete),
    steel = frames.mesh(aluminium)
  block.name = 'Folded concrete roof and bearing seats'
  steel.name = 'Glazing bars, curbs and bearing pads'
  for (const mesh of [block, steel]) {
    mesh.castShadow = true
    mesh.receiveShadow = true
    scene.add(mesh)
  }
  const glazing = glass.mesh(
    new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      transparent: true,
      forceSinglePass: true,
      depthWrite: false,
      vertexShader: `varying vec3 V,N;void main(){vec4 v=modelViewMatrix*vec4(position,1.);V=-v.xyz;N=normalMatrix*normal;gl_Position=projectionMatrix*v;}`,
      fragmentShader: `varying vec3 V,N;void main(){float f=pow(1.-abs(dot(normalize(N),normalize(V))),3.);
      gl_FragColor=vec4(mix(vec3(.95,.90,.78),vec3(.81,.85,.86),f),.25+.32*f);
      #include <colorspace_fragment>
    }`,
    })
  )
  glazing.name = 'Sloping roof lights'
  scene.add(glazing)
  return [block, steel, glazing]
}
