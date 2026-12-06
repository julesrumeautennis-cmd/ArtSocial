import * as T from 'three'
import { SALON_PENDANT_X } from '../../core/rooms'
import { Faces, tint, type V3 } from '../museumGeometry'
import { Joinery, turn } from './joinery'

const spring = 4.54,
  half = 6.07,
  rise = 1.66
const curve = (angle: number, z: number, inset = 0): V3 => [
  (half - inset) * Math.cos(angle),
  spring + (rise - inset) * Math.sin(angle),
  z,
]

export function vaultedSalon(
  scene: T.Object3D,
  wood: T.Material,
  brass: T.Material,
  manager: T.LoadingManager
) {
  const panels = new Faces(),
    b = new Joinery()
  const ribs = [-4.3, -2.83, -1.42, 0, 1.42, 2.83, 4.3]
  for (let k = 0; k < ribs.length - 1; k++) {
    for (let i = 0; i < 72; i++) {
      const a = (i * Math.PI) / 72,
        c = ((i + 1) * Math.PI) / 72
      const colour = (theta: number, z: number) => {
        const [x] = curve(theta, z)
        const ribDistance = Math.min(z - ribs[k], ribs[k + 1] - z)
        const shadow = 1 - 0.36 * Math.exp(-Math.max(0, ribDistance) / 0.12)
        const window = Math.exp(-(x + 6.1) / 3.1) * (0.68 + 0.32 * Math.cos((z * Math.PI) / 1.38))
        const lampDistance = (Math.abs(x) - 2.8) ** 2 + z * z
        const lamp = 0.36 * Math.exp(-lampDistance / 1.32)
        const occlusion = 0.34 * Math.exp(-lampDistance / 0.06)
        const hue = new T.Color(0x6a7454)
        hue.r *= shadow * (0.65 + 1.1 * window + lamp * 1.65 - occlusion)
        hue.g *= shadow * (0.7 + 0.92 * window + lamp * 0.9 - occlusion)
        hue.b *= shadow * (0.69 + 0.83 * window + lamp * 0.4 - occlusion)
        return hue
      }
      for (let j = 0; j < 8; j++) {
        const za = T.MathUtils.lerp(ribs[k], ribs[k + 1], j / 8),
          zb = T.MathUtils.lerp(ribs[k], ribs[k + 1], (j + 1) / 8)
        panels.quad(curve(a, za), curve(a, zb), curve(c, zb), curve(c, za), [
          colour(a, za),
          colour(a, zb),
          colour(c, zb),
          colour(c, za),
        ])
      }
    }
  }
  for (const z of ribs) {
    for (const [width, depth, color] of [
      [0.14, 0.1, 0x433528],
      [0.092, 0.115, 0x60503a],
      [0.05, 0.125, 0x756244],
    ]) {
      for (let i = 0; i < 64; i++) {
        const a = (i * Math.PI) / 64,
          c = ((i + 1) * Math.PI) / 64
        panels.quad(
          curve(a, z - width / 2, depth),
          curve(c, z - width / 2, depth),
          curve(c, z + width / 2, depth),
          curve(a, z + width / 2, depth),
          tint(color)
        )
        for (const s of [-1, 1])
          panels.quad(
            curve(a, z + (s * width) / 2, depth),
            curve(a, z + (s * width) / 2),
            curve(c, z + (s * width) / 2),
            curve(c, z + (s * width) / 2, depth),
            tint(color, 0.67)
          )
      }
    }
  }
  for (let n = 1; n < 12; n++) {
    const [x, y] = curve((n * Math.PI) / 12, 0, 0.04)
    b.box(wood, 0.055, 0.045, 8.56, x, y, 0)
    b.box(brass, 0.012, 0.009, 8.56, x, y - 0.025, 0)
  }
  const wash = new T.TextureLoader(manager).load(import.meta.env.BASE_URL + 'gallery/plaster-wash.webp')
  wash.colorSpace = T.SRGBColorSpace
  wash.wrapS = wash.wrapT = T.RepeatWrapping
  wash.repeat.set(0.34, 0.34)
  const skin = panels.mesh(
    new T.MeshStandardMaterial({ map: wash, vertexColors: true, side: T.DoubleSide, roughness: 0.69 })
  )
  skin.castShadow = skin.receiveShadow = true
  scene.add(skin)
  // Two low-profile Art Deco pendants occupy the ceiling, above the sightline to the art.
  for (const x of SALON_PENDANT_X) {
    const y = spring + rise * Math.sqrt(1 - (x / half) ** 2)
    turn(
      b,
      brass,
      [
        [0.01, y - 0.015],
        [0.19, y - 0.015],
        [0.17, y - 0.045],
        [0.12, y - 0.06],
        [0.07, y - 0.13],
        [0.025, y - 0.14],
        [0.018, 4.32],
        [0.095, 4.29],
        [0.11, 4.24],
      ],
      x,
      0
    )
    for (const a of [0, 2.094, 4.189])
      b.rod(
        brass,
        [x + 0.07 * Math.cos(a), 4.28, 0.07 * Math.sin(a)],
        [x + 0.35 * Math.cos(a), 4.02, 0.35 * Math.sin(a)],
        0.009
      )
    const opal = new T.MeshStandardMaterial({
      color: 0xffedc2,
      emissive: 0xffc978,
      emissiveIntensity: 0.45,
      roughness: 0.27,
      side: T.DoubleSide,
    })
    turn(
      b,
      opal,
      [
        [0.018, 3.78],
        [0.13, 3.81],
        [0.24, 3.86],
        [0.31, 3.92],
        [0.35, 3.99],
        [0.35, 4.005],
      ],
      x,
      0,
      64
    )
    turn(
      b,
      brass,
      [
        [0.34, 3.981],
        [0.366, 3.991],
        [0.369, 4.013],
        [0.355, 4.03],
        [0.335, 4.017],
      ],
      x,
      0
    )
    turn(
      b,
      brass,
      [
        [0.008, 3.72],
        [0.039, 3.75],
        [0.032, 3.781],
        [0.088, 3.803],
      ],
      x,
      0
    )
  }
  b.finish(scene)
}

export function gable(group: T.Group, green: T.Material) {
  const field = new Faces()
  for (let i = 0; i < 96; i++) {
    const a = (i * Math.PI) / 96,
      b = ((i + 1) * Math.PI) / 96
    for (let j = 0; j < 8; j++) {
      const sample = (theta: number, t: number): V3 => [
        half * Math.cos(theta),
        spring + t * (rise * Math.sin(theta) + 0.018),
        -0.071,
      ]
      const corners = [sample(a, j / 8), sample(b, j / 8), sample(b, (j + 1) / 8), sample(a, (j + 1) / 8)]
      const colours = corners.map(([x, y]) => {
        const fromWest = group.position.z < 0 ? x + half : half - x
        const crown = spring + rise * Math.sqrt(Math.max(0, 1 - (x / half) ** 2))
        const shade =
          1 - 0.34 * Math.exp(-Math.max(0, crown - y) / 0.13) - 0.15 * Math.exp(-(y - spring) / 0.17)
        return tint(0x819474, shade * (0.64 + 0.68 * Math.exp(-fromWest / 3.2)))
      })
      field.quad(corners[0], corners[1], corners[2], corners[3], colours)
    }
  }
  group.add(field.mesh(green))
  const traces = new Faces()
  for (const inset of [0.17, 0.215]) {
    const profile = (angle: number, offset: number): V3 => [
      (half - inset) * Math.cos(angle),
      spring + (rise - inset + offset) * Math.sin(angle),
      -0.063,
    ]
    for (let i = 0; i < 72; i++) {
      const a = (i * Math.PI) / 72,
        b = ((i + 1) * Math.PI) / 72
      traces.quad(profile(a, 0), profile(b, 0), profile(b, 0.012), profile(a, 0.012), tint(0x95876a))
    }
  }
  group.add(
    traces.mesh(new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.55 }))
  )
}
