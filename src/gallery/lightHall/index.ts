import * as THREE from 'three'
import type { RoomBuild, RoomBuildOptions } from '../roomContract'
import type { Wall } from '../../core/types'
import { box, D, H, plasterZ, W, wallAngle } from '../space'
import { Faces, type V3 } from '../museumGeometry'
import { polishedFloor } from './polish'
import { ashlar, surfaceMaterials } from './stone'
import { curtain, hallExterior, sunward, suspendedGlass, westEnd } from './glazing'

const east = W / 2 - plasterZ,
  side = D / 2 - plasterZ
const pitch = (east - westEnd) / 6
const skew = -0.68,
  roofTop = 7.82,
  ribWidth = 1.87,
  easternLip = 6.98
const soffit = [
  [0, roofTop - 0.2, 0.36],
  [0.4, roofTop - 0.51, 0.65],
  [ribWidth - 0.045, easternLip - 0.68, 1.02],
  [ribWidth, easternLip - 0.635, 1.02],
  [ribWidth, easternLip, 0],
  [0, roofTop, 0],
]
function bearing(z: number) {
  return Math.max(0, (Math.abs(z) - side + 1.15) / 1.15)
}
function roofHeight(x: number, z: number) {
  const px = THREE.MathUtils.euclideanModulo(x - westEnd - skew * z, pitch)
  if (px >= ribWidth)
    return easternLip + ((roofTop - easternLip) * (px - ribWidth)) / (pitch - ribWidth) - 0.085 * z
  const i = px < 0.4 ? 0 : px < ribWidth - 0.045 ? 1 : 2
  const [a, y, h] = soffit[i],
    [b, yy, hh] = soffit[i + 1]
  return THREE.MathUtils.lerp(y - h * bearing(z), yy - hh * bearing(z), (px - a) / (b - a)) - 0.085 * z
}
function lights(scene: THREE.Scene, visit: boolean) {
  scene.add(new THREE.HemisphereLight(0xfff6e8, 0xdac3af, visit ? 1.34 : 2.05))
  const sun = new THREE.DirectionalLight(0xffdea9, visit ? 4.4 : 1.32)
  sun.target.position.set(-1.2, 2, 0)
  sun.position.copy(sun.target.position).addScaledVector(sunward, 22)
  sun.castShadow = visit
  if (visit) {
    const size = matchMedia('(pointer: coarse)').matches ? 1024 : 2048
    sun.shadow.mapSize.set(size, size)
    Object.assign(sun.shadow.camera, { left: -10.3, right: 10.3, top: 9.2, bottom: -9.2, near: 7, far: 37 })
    sun.shadow.camera.updateProjectionMatrix()
    sun.shadow.normalBias = 0.012
    sun.shadow.bias = -0.00016
  }
  scene.add(sun, sun.target)
  const sky = new THREE.DirectionalLight(0xe6ecf6, visit ? 0.38 : 0.58)
  sky.position.set(-7, 4, 1)
  scene.add(sky)
  if (visit) {
    const bounce = new THREE.DirectionalLight(0xffddac, 0.64)
    bounce.position.set(4, 1.2, -3.4)
    bounce.target.position.set(-1, 4.8, 0)
    scene.add(bounce, bounce.target)
  }
}
function roof(scene: THREE.Scene, stone: THREE.Material, metal: THREE.Material) {
  const f = new Faces(),
    rails = new Faces(),
    lights = new Faces()
  // Parallel folded ribs cross the room diagonally and are cut at the four
  // façades. The bands of insulated roof glass occupy the gaps between ribs.
  function strip(
    target: Faces,
    start: number,
    a: number[],
    b: number[],
    z0: number,
    z1: number,
    color: THREE.Color
  ) {
    const at = (p: number[], z: number): V3 => [
      start + p[0] + skew * z,
      p[1] - 0.085 * z - (p[2] || 0) * bearing(z),
      z,
    ]
    let poly = [at(a, z0), at(b, z0), at(b, z1), at(a, z1)]
    for (const [edge, sign] of [
      [westEnd - 0.075, 1],
      [east + 0.03, -1],
    ]) {
      const result: V3[] = []
      for (let k = 0; k < poly.length; k++) {
        const u = poly[k],
          v = poly[(k + 1) % poly.length]
        const inside = sign * (u[0] - edge) >= 0,
          next = sign * (v[0] - edge) >= 0
        if (inside) result.push(u)
        if (inside !== next) {
          const t = (edge - u[0]) / (v[0] - u[0])
          result.push([edge, u[1] + t * (v[1] - u[1]), u[2] + t * (v[2] - u[2])])
        }
      }
      poly = result
    }
    for (let i = 1; i < poly.length - 1; i++) {
      const corners = [poly[0], poly[i], poly[i + 1], poly[i + 1]]
      target.quad(
        corners[0],
        corners[1],
        corners[2],
        corners[3],
        color,
        corners.map((p) => [(p[0] + p[1]) * 0.61, p[2] * 0.62])
      )
    }
  }
  for (let i = -2; i < 8; i++) {
    const x = westEnd + i * pitch
    const sections = [-side, -side + 1.15, side - 1.15, side]
    for (let j = 0; j < soffit.length; j++) {
      const shade = new THREE.Color().setScalar([0.88, 1.03, 1.08, 0.88, 0.93, 0.77][j])
      for (let k = 0; k < sections.length - 1; k++)
        strip(f, x, soffit[j], soffit[(j + 1) % soffit.length], sections[k], sections[k + 1], shade)
    }
    strip(
      lights,
      x,
      [ribWidth, easternLip - 0.032],
      [pitch, roofTop - 0.032],
      -side,
      side,
      new THREE.Color(0xffffff)
    )
    const alloy = new THREE.Color(0x857767)
    for (let j = 0; j <= 8; j++) {
      const z = -side + (j * (2 * side)) / 8
      strip(rails, x, [ribWidth, easternLip - 0.065], [pitch, roofTop - 0.065], z - 0.022, z + 0.022, alloy)
      strip(rails, x, [ribWidth, easternLip - 0.11], [pitch, roofTop - 0.11], z - 0.012, z + 0.012, alloy)
    }
    strip(
      rails,
      x,
      [ribWidth - 0.016, easternLip - 0.08],
      [ribWidth + 0.038, easternLip - 0.08],
      -side,
      side,
      alloy
    )
    strip(rails, x, [pitch - 0.05, roofTop - 0.08], [pitch, roofTop - 0.08], -side, side, alloy)
  }
  const block = f.mesh(stone),
    steel = rails.mesh(metal)
  const glazing = lights.mesh(
    new THREE.MeshBasicMaterial({
      color: 0xfff1d3,
      transparent: true,
      opacity: 0.52,
      side: THREE.DoubleSide,
      forceSinglePass: true,
      depthWrite: false,
    })
  )
  for (const m of [block, steel]) {
    m.castShadow = true
    m.receiveShadow = true
    scene.add(m)
  }
  scene.add(glazing)
  return [block, steel, glazing]
}

export function buildLightHall(scene: THREE.Scene, options: RoomBuildOptions): RoomBuild {
  const { mode, wall, manager } = options
  const visit = mode === 'visit',
    overview = mode === 'overview',
    elevation = mode === 'wall'
  const room: RoomBuild = {
    surfaces: [],
    barriers: [],
    walls: new Map(),
    cutawayWalls: [],
    probes: [],
    camera:
      visit && matchMedia('(orientation: portrait)').matches
        ? { start: [5.8, 1.61, 3.96], end: [5.65, 1.62, 3.89], look: [-3.35, 2.84, -2.96] }
        : { start: [5.6, 1.61, 2.94], end: [5.12, 1.62, 2.66], look: [-4.53, 2.79, -1.73] },
  }
  if (mode === 'storage') return room
  lights(scene, visit)
  const sky = visit ? hallExterior(scene, manager) : undefined
  const makeStone = surfaceMaterials(manager, sky)
  const finish = mode === 'floor' ? undefined : makeStone()
  const floorMeshes: THREE.Mesh[] = []
  const metal = new THREE.MeshStandardMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    roughness: 0.44,
    metalness: 0.46,
  })
  const bronze = new THREE.MeshStandardMaterial({ color: 0x746c61, roughness: 0.52, metalness: 0.5 })
  const recess = new THREE.MeshStandardMaterial({ color: 0xa85033, roughness: 0.72 })
  function surface(group: THREE.Group, name: Wall | 'floor', f: Faces, material: THREE.Material) {
    const mesh = f.mesh(material)
    mesh.receiveShadow = true
    mesh.castShadow = name !== 'floor'
    mesh.userData.surface = name
    group.add(mesh)
    room.surfaces.push(mesh)
    room.barriers.push(mesh)
    return mesh
  }
  function support(name: Wall, x: number, z: number) {
    const group = new THREE.Group()
    group.position.set(x, 0, z)
    group.rotation.y = wallAngle[name]
    scene.add(group)
    room.walls.set(name, group)
    if (overview)
      room.cutawayWalls.push({
        group,
        normal: new THREE.Vector3(Math.sin(wallAngle[name]), 0, Math.cos(wallAngle[name])),
      })
    return group
  }
  if (!elevation) {
    const group = new THREE.Group(),
      f = new Faces()
    scene.add(group)
    ashlar(f, [-W / 2, -0.001, side], [east + W / 2, 0, 0], [0, 0, -2 * side], 8, 8, 1, true)
    floorMeshes.push(surface(group, 'floor', f, makeStone('travertine')))
    if (mode !== 'floor') {
      const extension = new Faces()
      ashlar(extension, [westEnd, -0.001, side], [-W / 2 - westEnd, 0, 0], [0, 0, -2 * side], 3, 8, 1, true)
      const m = extension.mesh(makeStone('travertine'))
      m.receiveShadow = true
      scene.add(m)
      floorMeshes.push(m)
    }
  }
  if (!finish) return room
  for (const name of ['north', 'south', 'east'] as const) {
    if (elevation && name !== wall) continue
    const n = name === 'north',
      s = name === 'south',
      g = support(name, n || s ? 0 : W / 2, n ? -D / 2 : s ? D / 2 : 0)
    const half = n || s ? east : side,
      height = visit ? 8.44 : H
    const f = new Faces()
    ashlar(f, [-half, 0, plasterZ], [half * 2, 0, 0], [0, height, 0], n || s ? 8 : 6, visit ? 10 : 5)
    surface(g, name, f, overview ? makeStone() : finish)
    const base = box(g, bronze, 2 * half, 0.012, 0.013, 0, 0.023, plasterZ + 0.007)
    room.barriers.push(base)
    // North and south hangings terminate before the western bay. The tall
    // portal here lies wholly beyond the twelve metres available to artists.
    if (n && !elevation) {
      const ext = new Faces(),
        left = westEnd - 0.08,
        right = -east,
        portalL = -8.54,
        portalR = -6.91,
        head = 3.02
      ashlar(ext, [left, 0, plasterZ], [portalL - left, 0, 0], [0, height, 0], 1, 9)
      ashlar(ext, [portalR, 0, plasterZ], [right - portalR, 0, 0], [0, height, 0], 1, 9)
      ashlar(ext, [portalL, head, plasterZ], [portalR - portalL, 0, 0], [0, height - head, 0], 1, 6)
      const depth = 1.34
      ashlar(ext, [portalL, 0, plasterZ - depth], [0, 0, depth], [0, head, 0], 1, 4, 0.78)
      ashlar(ext, [portalR, 0, plasterZ], [0, 0, -depth], [0, head, 0], 1, 4, 0.82)
      ashlar(ext, [portalL, head, plasterZ - depth], [portalR - portalL, 0, 0], [0, 0, depth], 1, 1, 0.72)
      ashlar(ext, [portalL, 0, plasterZ], [portalR - portalL, 0, 0], [0, 0, -depth], 1, 1, 0.81)
      const m = ext.mesh(finish)
      m.castShadow = true
      m.receiveShadow = true
      g.add(m)
      const inner = box(
        g,
        recess,
        0.055,
        head - 0.03,
        depth * 0.69,
        portalL + 0.027,
        head / 2,
        plasterZ - depth * 0.63
      )
      inner.receiveShadow = true
      room.barriers.push(inner)
      const door = box(
        g,
        recess,
        portalR - portalL,
        head,
        0.055,
        (portalL + portalR) / 2,
        head / 2,
        plasterZ - depth - 0.026
      )
      door.receiveShadow = true
      room.barriers.push(m, door)
      const seam = box(
        g,
        bronze,
        0.01,
        head - 0.12,
        0.015,
        (portalL + portalR) / 2,
        head / 2,
        plasterZ - depth + 0.005
      )
      room.barriers.push(seam)
    }
    if (s && !elevation) {
      for (const cx of [6.41, -westEnd - 0.19]) {
        const pier = new Faces(),
          w = 0.49,
          front = 0.014,
          back = plasterZ - 0.37
        ashlar(pier, [cx - w / 2, 0, front], [w, 0, 0], [0, height, 0], 1, 8, 0.92)
        ashlar(pier, [cx - w / 2, 0, back], [0, 0, front - back], [0, height, 0], 1, 8, 0.86)
        ashlar(pier, [cx + w / 2, 0, front], [0, 0, back - front], [0, height, 0], 1, 8, 0.94)
        const m = pier.mesh(finish)
        m.castShadow = true
        m.receiveShadow = true
        g.add(m)
        room.barriers.push(m)
      }
      const ret = new THREE.Group(),
        width = -east - westEnd
      ret.position.set(east + width / 2, 0, plasterZ - 0.24)
      g.add(ret)
      const sill = new Faces()
      ashlar(sill, [east, -0.002, -0.4], [0, 0, 0.4], [width, 0, 0], 1, 3, 0.87)
      ashlar(sill, [east, height, -0.4], [width, 0, 0], [0, 0, 0.4], 3, 1, 0.85)
      const rebate = sill.mesh(finish)
      rebate.receiveShadow = true
      g.add(rebate)
      const { metal, reflection } = curtain(ret, width, 7.6, 3, visit)
      room.barriers.push(metal)
      if (reflection) room.probes.push(reflection)
    }
  }
  if (!elevation || wall === 'west') {
    const g = support('west', westEnd, 0),
      height = visit ? 7.97 : H
    const { metal, reflection } = curtain(g, 2 * side, height, 6, visit)
    room.barriers.push(metal)
    if (reflection) room.probes.push(reflection)
    if (!visit) {
      const pane = new THREE.Mesh(
        new THREE.PlaneGeometry(D, H),
        new THREE.MeshBasicMaterial({
          color: 0xffffff,
          opacity: 0.17,
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      )
      pane.position.set(0, H / 2, -0.092)
      pane.userData.surface = 'west'
      g.add(pane)
      room.surfaces.push(pane)
    }
  }
  if (visit && sky) {
    const paving = new Faces()
    ashlar(paving, [westEnd - 3.32, -0.082, side + 2.85], [3.32, 0, 0], [0, 0, -(2 * side + 4.15)], 3, 10, 0.83)
    ashlar(paving, [westEnd, -0.082, side + 2.85], [-east - westEnd, 0, 0], [0, 0, -2.85], 3, 2, 0.83)
    const terrace = paving.mesh(finish)
    terrace.receiveShadow = true
    scene.add(terrace)
    room.barriers.push(...roof(scene, makeStone('soffit'), metal))
    room.barriers.push(...suspendedGlass(scene, roofHeight, sky))
    scene.add(polishedFloor(east - westEnd, side * 2, (westEnd + east) / 2, floorMeshes))
  }
  return room
}
