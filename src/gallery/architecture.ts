import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { WALLS, type GalleryProps, type Surface, type Wall } from '../core/types'
import { box, D, H, W, surfacePoint, surfaceWidth, wallAngle } from './space'

const paint = (color: number, roughness = .82) => new THREE.MeshStandardMaterial({ color, roughness })
const basic = (color: number) => new THREE.MeshBasicMaterial({ color })
type BuildOptions = { mode: GalleryProps['mode'], wall: Wall, manager: THREE.LoadingManager }

// Reverse-project the light path to the two roof lanterns. The widening filter
// models the penumbra from diffuse glass and the shadows of the glazing bars.
function daylight(x: number, y: number, z: number) {
  const travel = H - y
  const sx = x - travel * .67, sz = z + travel * .86
  const edgeX = .435 - Math.min(Math.abs(sx + 1.7), Math.abs(sx - 1.7))
  const edgeZ = (D - 1.48) / 2 - Math.abs(sz)
  const softness = .045 + travel * .045
  const aperture = THREE.MathUtils.smoothstep(Math.min(edgeX, edgeZ), -softness, softness)
  const barDistance = Math.abs(((sz + 8.25) % 1.5 + 1.5) % 1.5 - .75)
  const bars = .50 + .5 * THREE.MathUtils.smoothstep(barDistance, 0, softness + .055)
  return aperture * bars
}
function scaledUV(geometry: THREE.BufferGeometry, width: number, height: number) {
  const uv = geometry.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * width, uv.getY(i) * height)
}
function wallFace(wall: Wall, plaster: THREE.Texture) {
  const width = surfaceWidth(wall)
  const geo = new THREE.PlaneGeometry(width, H, 120, 54)
  const positions = geo.attributes.position
  const colors: number[] = []
  const c = new THREE.Color()
  const falloff = { north: .025, east: -.013, south: -.033, west: -.046 }[wall]
  scaledUV(geo, width, H)
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i), y = positions.getY(i) + H / 2
    const edge = Math.min(width / 2 - Math.abs(x), y)
    const cone = Math.cos((x / width * 3 + .5) * 2 * Math.PI)
    const wash = .052 * Math.pow(Math.max(0, (cone + 1) / 2), 1.4) * Math.exp(-((y - 2.75) ** 2) / 1.55)
    const world = surfacePoint(wall, (x + width / 2) * 100, y * 100)
    const sun = daylight(world.x, y, world.z)
    const ambient = .025 * Math.cos(world.x * .52 - world.z * .68) + .017 * (y / H)
    const beamDistance = Math.min(Math.abs(world.x + 3.35), Math.abs(world.x), Math.abs(world.x - 3.35))
    const junction = .095 * Math.exp(-beamDistance / .15 - (H - y) / .17)
    const shade = .870 + falloff + wash + ambient - junction
      - .13 * Math.exp(-edge / .24) - .065 * Math.exp(-(H - y) / .42)
    c.setRGB(shade + .017 + .16 * sun, shade + .013 + .135 * sun, shade + .095 * sun, THREE.SRGBColorSpace)
    colors.push(c.r, c.g, c.b)
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: plaster, vertexColors: true }))
}

// Static trim and ceiling fittings share draw calls by material.
function batch(group: THREE.Group) {
  const batches = new Map<THREE.Material, THREE.BufferGeometry[]>()
  for (const child of [...group.children]) {
    if (!(child instanceof THREE.Mesh) || Array.isArray(child.material)) continue
    child.updateMatrix()
    child.geometry.applyMatrix4(child.matrix)
    const list = batches.get(child.material) || []
    list.push(child.geometry)
    batches.set(child.material, list)
    group.remove(child)
  }
  for (const [material, parts] of batches) {
    const merged = mergeGeometries(parts)
    if (merged) group.add(new THREE.Mesh(merged, material))
    parts.forEach(g => g.dispose())
  }
}

function ceiling(plaster: THREE.Texture, manager: THREE.LoadingManager) {
  const roof = new THREE.Group()
  const steel = paint(0x736762), housing = paint(0xc1beb6), cable = paint(0x888881)
  const light = basic(0xfffae9), flange = paint(0x82736b)
  const geo = new THREE.PlaneGeometry(W, D, 112, 80).rotateX(Math.PI / 2)
  scaledUV(geo, W, D)
  const normals = new THREE.TextureLoader(manager).load(import.meta.env.BASE_URL + 'gallery/plaster-normal.webp')
  normals.wrapS = normals.wrapT = THREE.RepeatWrapping
  const soffit = new THREE.MeshStandardMaterial({ map: plaster, normalMap: normals, normalScale: new THREE.Vector2(.23, .23),
    emissive: 0xa4a5a1, emissiveIntensity: .70, roughness: .92, vertexColors: true })
  const pos = geo.attributes.position, shades: number[] = []
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i)
    const edge = Math.min(W / 2 - Math.abs(x), D / 2 - Math.abs(z))
    const beam = Math.min(Math.abs(x), Math.abs(x - 3.35), Math.abs(x + 3.35))
    const glow = Math.exp(-((Math.abs(x) - 1.7) ** 2) / .8)
    const v = .94 + .25 * glow - .33 * Math.exp(-beam / .18) - .23 * Math.exp(-edge / .28)
    shades.push(v, v, v)
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(shades, 3))
  const lid = new THREE.Mesh(geo, soffit)
  lid.position.y = H + .001
  // Keep the gridded plaster independent of the small fitting batches.
  const lighting = new THREE.Group()
  lighting.add(lid)
  const grille = paint(0xa5a29a), slit = paint(0x635f58)
  for (const x of [-4.85, 4.85]) {
    for (const z of [-1.95, 1.95]) {
      box(roof, grille, .28, .024, 1.72, x, H - .015, z)
      for (let s = -2; s <= 2; s++) box(roof, slit, .014, .01, 1.57, x + s * .045, H - .031, z)
    }
  }
  // Flanged beam sections and the twin cable suspension are adapted from makeArchitecture.
  for (const x of [-3.35, 0, 3.35]) {
    box(roof, steel, .09, .145, D, x, H - .075, 0)
    box(roof, flange, .145, .025, D, x, H - .152, 0)
    const body = paint(0xc1bfb6, .35), black = paint(0x434440, .54), lens = basic(0xfff2d7)
    for (const end of [-1, 1]) {
      const z = end * 3.34
      box(roof, black, .105, .095, .15, x, H - .195, z)
      box(roof, housing, .026, .12, .042, x + .043, H - .27, z)
      const axis = new THREE.Vector3(.16, -.6, end * .78).normalize()
      const center = new THREE.Vector3(x, H - .34, z)
      for (const [r, length, offset, material] of [
        [.076, .19, 0, body], [.078, .028, .084, black], [.055, .008, .101, lens],
      ] as const) {
        const cylinder = new THREE.Mesh(new THREE.CylinderGeometry(r, r, length, 18), material)
        cylinder.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis)
        cylinder.position.copy(center).addScaledVector(axis, offset)
        roof.add(cylinder)
      }
    }
    for (const z of [-3.05, -1.01, 1.01, 3.05]) {
      box(roof, housing, .046, .041, 1.64, x + .29, H - .245, z)
      box(roof, light, .037, .009, 1.62, x + .29, H - .269, z)
      for (const end of [-.6, .6]) box(roof, cable, .007, .22, .007, x + .29, H - .11, z + end)
    }
  }
  for (const z of [-2.35, 2.35]) box(roof, steel, W, .085, .095, 0, H - .042, z)
  // Deep reveals, glazing beads and a frosted glass gradient give the
  // lanterns distinct structure when viewed obliquely from the floor.
  const reveal = paint(0xc1bdb0), bead = paint(0x6b6f6c), mullion = paint(0xc1c2bb)
  const glassGeometry = new THREE.PlaneGeometry(.82, D - 1.48, 9, 22).rotateX(Math.PI / 2)
  const glassColors: number[] = [], glassPoint = glassGeometry.attributes.position
  for (let i = 0; i < glassPoint.count; i++) {
    const x = glassPoint.getX(i), z = glassPoint.getZ(i)
    const v = .86 + .075 * Math.cos(z * .72 + x * 2.1) + .065 * x
    const clr = new THREE.Color().setRGB(v, v + .023, v + .041, THREE.SRGBColorSpace)
    glassColors.push(clr.r, clr.g, clr.b)
  }
  glassGeometry.setAttribute('color', new THREE.Float32BufferAttribute(glassColors, 3))
  const glassMaterial = new THREE.MeshBasicMaterial({ vertexColors: true })
  for (const x of [-1.7, 1.7]) {
    const glass = new THREE.Mesh(glassGeometry, glassMaterial)
    glass.position.set(x, H - .004, 0)
    lighting.add(glass)
    for (const sign of [-1, 1]) {
      box(roof, reveal, .06, .09, D - 1.35, x + sign * .445, H - .045, 0)
      box(roof, bead, .013, .026, D - 1.46, x + sign * .414, H - .023, 0)
      box(roof, reveal, .90, .09, .065, x, H - .045, sign * (D - 1.43) / 2)
    }
    for (const z of [-2.25, -.75, .75, 2.25]) box(roof, mullion, .86, .06, .035, x, H - .034, z)
    box(roof, mullion, .019, .032, D - 1.48, x, H - .022, 0)
  }
  batch(roof)
  roof.add(lighting)
  return roof
}

function woodFloor(manager: THREE.LoadingManager) {
  const geometry = new THREE.PlaneGeometry(W, D, 120, 86).rotateX(-Math.PI / 2)
  const points = geometry.attributes.position
  const colors: number[] = []
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i), z = points.getZ(i)
    const edge = Math.min(W / 2 - Math.abs(x), D / 2 - Math.abs(z))
    const shade = .89 + .098 * Math.sin(x * .47 - z * .56) - .20 * Math.exp(-edge / .28)
    const sun = daylight(x, 0, z)
    colors.push(shade + .64 * sun, shade + .54 * sun, shade + .40 * sun)
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  const loader = new THREE.TextureLoader(manager)
  const diffuse = loader.load(import.meta.env.BASE_URL + 'gallery/floor-color.webp')
  const normal = loader.load(import.meta.env.BASE_URL + 'gallery/floor-normal.webp')
  diffuse.colorSpace = THREE.SRGBColorSpace
  for (const t of [diffuse, normal]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.repeat.set(W / 1.7, D / 1.7)
    t.anisotropy = 4
  }
  return new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
    map: diffuse, normalMap: normal, normalScale: new THREE.Vector2(.35, .35), roughness: .72, vertexColors: true,
  }))
}

export function buildRoom(scene: THREE.Scene, { mode, wall, manager }: BuildOptions) {
  const surfaces: THREE.Mesh[] = []
  const walls = new Map<Wall, THREE.Group>()
  if (mode === 'storage') return { surfaces, walls }
  if (mode !== 'floor') {
    const plaster = new THREE.TextureLoader(manager).load(import.meta.env.BASE_URL + 'gallery/plaster-wash.webp')
    plaster.colorSpace = THREE.SRGBColorSpace
    plaster.wrapS = plaster.wrapT = THREE.RepeatWrapping
    plaster.anisotropy = 4
    if (mode === 'visit') scene.add(ceiling(plaster, manager))
    for (const side of WALLS) {
      if (mode === 'wall' && wall !== side) continue
      const width = surfaceWidth(side)
      const group = new THREE.Group()
      group.position.copy(surfacePoint(side, width * 50, H * 50))
      group.rotation.y = wallAngle[side]
      const face = wallFace(side, plaster)
      face.userData.surface = side
      group.add(face)
      const lower = -H / 2
      box(group, paint(0xe0ddd5), width, .043, .012, 0, lower + .0215, .006)
      box(group, paint(0xbdb8ad), width, .004, .014, 0, lower + .044, .007)
      if (mode === 'overview') {
        box(group, paint(0xc2bab0), width + .035, .04, .12, 0, H / 2 + .005, -.05)
      }
      scene.add(group)
      walls.set(side, group)
      surfaces.push(face)
    }
  }
  if (mode !== 'wall') {
    const floor = woodFloor(manager)
    floor.userData.surface = 'floor' satisfies Surface
    scene.add(floor)
    surfaces.push(floor)
  }
  if (mode === 'overview') box(scene, paint(0xa99e8e), W + .13, .16, D + .13, 0, -.096, 0)
  return { surfaces, walls }
}

export function lightRoom(scene: THREE.Scene) {
  scene.add(new THREE.HemisphereLight(0xfffdf7, 0xcdc2b3, 1.72))
  const sun = new THREE.DirectionalLight(0xfff4dd, 1.55)
  sun.position.set(-2.6, 6.5, 2.1)
  scene.add(sun)
}
