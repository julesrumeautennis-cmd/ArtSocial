import * as THREE from 'three'
import type { RoomBuild, RoomBuildOptions } from '../roomContract'
import type { Wall } from '../../core/types'
import { box, D, H, plasterZ, W, wallAngle } from '../space'
import { Faces } from '../museumGeometry'
import { dressedPier, dressedWall, portal, stoneReveal } from './masonry'
import { roof, roofHeight } from './roof'
import { polishedFloor } from './polish'
import { ashlar, surfaceMaterials } from './stone'
import { curtain, hallExterior, sunward, suspendedGlass, westEnd } from './glazing'

const east = W / 2 - plasterZ,
  side = D / 2 - plasterZ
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
    const northStart = n ? westEnd - 0.08 : undefined
    dressedWall(f, -half, half, height, n ? 21 : s ? 302 : 609, northStart)
    surface(g, name, f, overview ? makeStone() : finish)
    const base = box(g, bronze, 2 * half, 0.012, 0.013, 0, 0.023, plasterZ + 0.007)
    room.barriers.push(base)
    // North and south hangings terminate before the western bay. The tall
    // portal here lies wholly beyond the twelve metres available to artists.
    if (n && !elevation) {
      const ext = new Faces(),
        { left: portalL, right: portalR, head, depth } = portal
      dressedWall(ext, westEnd - 0.08, -east, height, 21, northStart)
      stoneReveal(ext, 21)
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
        dressedPier(pier, cx, w, front, back, height, cx * 67)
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
