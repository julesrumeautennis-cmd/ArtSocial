import * as T from 'three'
import { insideNewRoom, SALON_PLANTERS } from '../../core/rooms'
import type { Wall } from '../../core/types'
import type { RoomBuildOptions, RoomBuild } from '../roomContract'
import { wallAngle } from '../space'
import { clerestoryLight, sunDirection } from './daylight'
import { galleryTexture } from '../museumFloor'
import { Faces, panel, course } from '../museumGeometry'
import { botanical } from './plants'
import { westWindows } from './windows'
import { Joinery, finish, turn } from './joinery'
import { salonFloor } from './floor'
import { vaultedSalon, gable } from './vault'

function wallFinish(group: T.Group, width: number, wood: T.Material, brass: T.Material, west: boolean) {
  const join = new Joinery(),
    f = new Faces(),
    cap = west ? 0.66 : 0.58,
    depth = west ? 0.018 : -0.047
  const dados = finish(0x604632, 0.58)
  dados.map = (wood as T.MeshStandardMaterial).map
  join.box(dados, width, cap, 0.022, 0, cap / 2, depth - 0.026)
  if (!west) {
    const fields = width > 10 ? 3 : 2
    for (let i = 0; i < fields; i++) {
      const left = -width / 2 + (i * width) / fields + 0.12,
        right = left + width / fields - 0.24
      panel(f, left, right, 0.86, 3.98, -0.069, 0xbcb39b)
      panel(f, left + 0.065, right - 0.065, 0.925, 3.915, -0.071, 0xcec4a9)
    }
  }
  const count = Math.round(width / 0.86)
  for (let i = 0; i < count; i++) {
    const x = -width / 2 + (width * i) / count
    panel(f, x + 0.042, x + width / count - 0.042, 0.085, cap - 0.062, depth - 0.01, 0x68523c)
  }
  course(
    f,
    -width / 2,
    width / 2,
    cap,
    depth - 0.014,
    [
      [0, 0],
      [0.011, 0.018],
      [0.027, 0.018],
      [0.045, 0.006],
      [0.052, 0.024],
      [0.065, 0.027],
    ],
    0x6c5039
  )
  course(
    f,
    -width / 2,
    width / 2,
    0,
    depth - 0.014,
    [
      [0, 0.031],
      [0.05, 0.031],
      [0.061, 0.018],
      [0.072, 0.013],
    ],
    0x453b2b
  )
  // Cornice sits above the 4.20 m hanging zone. Longitudinal grain and separate
  // bead, cavetto and fascia catch the lateral light at different angles.
  course(
    f,
    -width / 2,
    width / 2,
    4.225,
    -0.07,
    [
      [0, 0],
      [0.027, 0.043],
      [0.045, 0.047],
      [0.07, 0.02],
      [0.11, 0.031],
      [0.155, 0.083],
      [0.19, 0.12],
      [0.215, 0.12],
      [0.23, 0.14],
      [0.255, 0.15],
      [0.28, 0.18],
      [0.32, 0.18],
    ],
    0x63503b
  )
  join.box(brass, width, 0.009, 0.023, 0, 4.437, 0.058)
  const dentils = Math.round(width / 0.115)
  for (let n = 0; n < dentils; n++)
    join.box(wood, 0.048, 0.054, 0.052, ((n + 0.5) * width) / dentils - width / 2, 4.37, 0.003)
  const mouldings = f.mesh(
    new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.62 })
  )
  mouldings.receiveShadow = true
  mouldings.castShadow = true
  group.add(mouldings)
  if (west) {
    // Pleated silk shades at the piers between the windows.
    for (const x of [-1.38, 1.38]) {
      join.rod(brass, [x, 2.28, -0.025], [x, 2.28, 0.22], 0.022)
      join.rod(brass, [x, 2.25, 0.22], [x, 2.46, 0.22], 0.014)
      turn(
        join,
        brass,
        [
          [0.02, 2.27],
          [0.061, 2.3],
          [0.044, 2.34],
          [0.021, 2.4],
        ],
        x,
        0.22
      )
      const fabric = new Faces()
      for (let i = 0; i < 80; i++) {
        const a = (i * Math.PI) / 40,
          c = ((i + 1) * Math.PI) / 40,
          r = i % 2 ? 0.158 : 0.176,
          q = i % 2 ? 0.176 : 0.158
        fabric.quad(
          [x + r * Math.cos(a), 2.38, 0.22 + r * Math.sin(a)],
          [x + q * Math.cos(c), 2.38, 0.22 + q * Math.sin(c)],
          [x + 0.71 * q * Math.cos(c), 2.61, 0.22 + 0.71 * q * Math.sin(c)],
          [x + 0.71 * r * Math.cos(a), 2.61, 0.22 + 0.71 * r * Math.sin(a)],
          new T.Color(i % 2 ? 0xffcf86 : 0xeac089)
        )
      }
      group.add(
        fabric.mesh(
          new T.MeshStandardMaterial({
            vertexColors: true,
            emissive: 0x644324,
            emissiveIntensity: 0.33,
            side: T.DoubleSide,
          })
        )
      )
    }
  }
  join.finish(group)
}

function illuminate(scene: T.Scene, visit: boolean) {
  scene.add(new T.HemisphereLight(0xfff2dc, 0xc1baa0, 1.42))
  const fill = new T.DirectionalLight(0xdce7e2, 0.8)
  fill.position.set(2, 6, 3)
  scene.add(fill)
  if (!visit) return
  const sun = new T.DirectionalLight(0xffe5b8, 2.38)
  sun.target.position.set(1, 0, 1.1)
  sun.position.copy(sun.target.position).addScaledVector(sunDirection, -14.2)
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(matchMedia('(pointer:coarse)').matches ? 1024 : 2048)
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 6, bottom: -6, near: 0.5, far: 29 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias = 0.009
  sun.shadow.bias = -0.00016
  sun.shadow.radius = 2
  scene.add(sun, sun.target)
}

export function buildSalon(scene: T.Scene, { mode, manager, wall }: RoomBuildOptions): RoomBuild {
  const result: RoomBuild = {
    surfaces: [],
    barriers: [],
    walls: new Map(),
    cutawayWalls: [],
    probes: [],
    camera: { start: [5.1, 1.64, 3.15], end: [4.45, 1.63, 2.85], look: [-3.45, 2.07, -0.55] },
    walkable: (x, z) => insideNewRoom('salon', x, z),
  }
  const visit = mode === 'visit',
    overview = mode === 'overview'
  if (mode === 'storage') return result
  illuminate(scene, visit)
  if (mode !== 'wall') {
    result.surfaces.push(salonFloor(scene, manager))
    SALON_PLANTERS.forEach((planter, index) => {
      botanical(scene, manager, planter, index === 0 ? 'plant-01.glb' : 'plant-02.glb', result.barriers)
    })
  }
  if (mode === 'floor') return result
  const wood = finish(0x87684b, 0.49)
  wood.map = galleryTexture(manager, 'oak-border', true)
  const brass = finish(0xc5a569, 0.38, 0.43)
  const green = finish(0xffffff, 0.86)
  green.vertexColors = true
  if (visit) {
    green.map = galleryTexture(manager, 'plaster-wash', true)
    green.map.repeat.set(0.41, 0.41)
  }
  for (const side of ['west', 'north', 'east', 'south'] as Wall[]) {
    if (mode === 'wall' && wall !== side) continue
    const west = side === 'west',
      long = side === 'north' || side === 'south',
      width = long ? 12.14 : 8.64
    const group = new T.Group()
    group.rotation.y = wallAngle[side]
    group.position.set(
      side === 'west' ? -6 : side === 'east' ? 6 : 0,
      0,
      side === 'north' ? -4.25 : side === 'south' ? 4.25 : 0
    )
    scene.add(group)
    result.walls.set(side, group)
    let face: T.Mesh
    if (west) {
      const windows = westWindows(group, manager, visit, wood, brass)
      face = windows.face
      result.probes.push(...windows.probes)
      result.barriers.push(...windows.trim)
    } else {
      const lime = finish(long ? 0xe4decb : 0xbfc4b1, 0.89)
      lime.map = galleryTexture(manager, 'plaster-wash', true)
      lime.map.repeat.set(width / 3, 1.25)
      if (visit) {
        lime.normalMap = galleryTexture(manager, 'plaster-normal')
        lime.normalMap.repeat.copy(lime.map.repeat)
        lime.normalScale.set(0.33, 0.33)
      }
      const body = new T.BoxGeometry(width, 4.56, 0.19, 72, 36, 1)
      const pos = body.getAttribute('position'),
        tint: number[] = []
      for (let j = 0; j < pos.count; j++) {
        const x = pos.getX(j),
          y = pos.getY(j) + 2.28
        const westDist = long ? width / 2 + (side === 'north' ? x : -x) : 9
        const cornice = Math.max(0, 4.245 - y),
          aboveDado = Math.max(0, y - 0.64)
        const edge = Math.max(0, width / 2 - Math.abs(x))
        const shade =
          (1 - 0.48 * Math.exp(-cornice / 0.19)) *
          (1 - 0.23 * Math.exp(-aboveDado / 0.15)) *
          (1 - 0.25 * Math.exp(-edge / 0.27))
        const pool = Math.exp(-westDist / 4.7) * Math.exp(-((y - 2.35) ** 2) / 2.7)
        const light = 0.65 + 0.8 * pool + 0.15 * Math.exp(-westDist / 5.5)
        const reflected = 0.06 * Math.exp(-aboveDado / 0.6)
        tint.push(
          shade * (light + reflected),
          shade * (light + pool * 0.07),
          shade * (light + pool * 0.09 - reflected)
        )
      }
      body.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
      lime.vertexColors = true
      face = new T.Mesh(body, lime)
      face.position.set(0, 2.28, -0.167)
      face.receiveShadow = face.castShadow = true
      group.add(face)
      if (long && visit) gable(group, green)
    }
    wallFinish(group, width, wood, brass, west)
    result.barriers.push(face)
    face.userData.surface = side
    result.surfaces.push(face)
    if (overview)
      result.cutawayWalls.push({
        group,
        normal: new T.Vector3(Math.sin(wallAngle[side]), 0, Math.cos(wallAngle[side])),
      })
  }
  if (overview)
    for (const mesh of result.surfaces) {
      // The overview hover resets material.color to white. Keep the surface's underlying pigment in its vertices.
      const mat = mesh.material as T.MeshStandardMaterial,
        geo = mesh.geometry
      const existing = geo.getAttribute('color'),
        values: number[] = []
      for (let i = 0; i < geo.getAttribute('position').count; i++)
        values.push(
          mat.color.r * (existing?.getX(i) ?? 1),
          mat.color.g * (existing?.getY(i) ?? 1),
          mat.color.b * (existing?.getZ(i) ?? 1)
        )
      geo.setAttribute('color', new T.Float32BufferAttribute(values, 3))
      mat.vertexColors = true
      mat.color.set(0xffffff)
    }
  if (visit) {
    brass.envMap = scene.environment
    brass.envMapIntensity = 0.94
    vaultedSalon(scene, wood, brass, manager)
    clerestoryLight(scene)
  }
  return result
}
