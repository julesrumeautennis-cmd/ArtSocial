import * as T from 'three'
import { galleryTexture } from '../museumFloor'
import { Joinery, finish } from './joinery'

function horizontal(w: number, d: number, mat: T.Material, y = 0) {
  const mesh = new T.Mesh(new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2), mat)
  mesh.position.y = y
  mesh.receiveShadow = true
  return mesh
}

function weave() {
  const size = 64,
    data = new Uint8Array(size * size)
  for (let v = 0; v < size; v++)
    for (let u = 0; u < size; u++) {
      const warp = 0.5 + 0.5 * Math.cos((u * Math.PI) / 4),
        weft = 0.5 + 0.5 * Math.cos((v * Math.PI) / 4)
      const over = ((u >> 3) + (v >> 3)) % 2
      data[v * size + u] = Math.round(28 + 156 * (over ? warp : weft) + 34 * (over ? weft : warp))
    }
  const t = new T.DataTexture(data, size, size, T.RedFormat)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.repeat.set(185, 98)
  t.magFilter = T.LinearFilter
  t.minFilter = T.LinearMipmapLinearFilter
  t.generateMipmaps = true
  t.needsUpdate = true
  return t
}

export function salonFloor(scene: T.Scene, manager: T.LoadingManager) {
  const color = galleryTexture(
    manager,
    matchMedia('(pointer: coarse)').matches ? 'parquet-mobile' : 'parquet-color',
    true
  )
  const rough = galleryTexture(manager, 'parquet-rough'),
    normal = galleryTexture(manager, 'parquet-normal')
  for (const map of [color, rough, normal]) map.repeat.set(12 / 3.4, 8.5 / 3.4)
  const floor = horizontal(
    12.14,
    8.64,
    new T.MeshStandardMaterial({
      color: 0xb7a587,
      map: color,
      roughnessMap: rough,
      roughness: 0.83,
      normalMap: normal,
      normalScale: new T.Vector2(0.31, 0.31),
    })
  )
  const oakSurface = floor.material as T.MeshStandardMaterial
  oakSurface.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <roughnessmap_fragment>',
      '#include <roughnessmap_fragment>\nroughnessFactor = 0.34 + 0.60 * roughnessFactor;'
    )
  }
  scene.add(floor)
  floor.userData.surface = 'floor'
  const b = new Joinery(),
    oak = finish(0x916c45, 0.51)
  oak.map = galleryTexture(manager, 'oak-border', true)
  for (const side of [-1, 1]) {
    b.box(oak, 12.06, 0.012, 0.23, 0, 0.001, side * 4.148)
    b.box(oak, 0.23, 0.012, 8.08, side * 5.898, 0.001, 0)
  }
  b.finish(scene, false)
  const rugMap = new T.TextureLoader(manager).load(import.meta.env.BASE_URL + 'gallery/salon/heriz.webp')
  rugMap.colorSpace = T.SRGBColorSpace
  rugMap.anisotropy = 8
  const rug = horizontal(
    5.9,
    3.1,
    new T.MeshStandardMaterial({ map: rugMap, roughness: 1, bumpMap: weave(), bumpScale: 0.0018 }),
    0.012
  )
  scene.add(rug)
  const edge = new Joinery(),
    warp = finish(0xbfae87, 0.99),
    binding = finish(0x774e3a, 0.94)
  edge.box(binding, 5.9, 0.011, 3.1, 0, 0.0055, 0)
  for (const s of [-1, 1])
    for (let n = 0; n < 218; n++) {
      const z = (n / 217 - 0.5) * 3.06
      const len = 0.034 + 0.022 * (0.5 + 0.5 * Math.sin(n * 6.83))
      edge.rod(warp, [s * 2.95, 0.008, z], [s * (2.95 + len), 0.004, z + 0.006 * Math.cos(n * 2.13)], 0.003, 4)
    }
  edge.finish(scene, false)
  return floor
}
