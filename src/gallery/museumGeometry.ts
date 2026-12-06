import * as THREE from 'three'

export type V3 = [number, number, number]
export type UV = [number, number]
export const tint = (hex: number, brightness = 1) => new THREE.Color(hex).multiplyScalar(brightness)

// Independent architectural faces use flat normals. Vertices can carry baked
// daylight values and metre-based texture coordinates without extra draw calls.
export class Faces {
  private points: number[] = []
  private uv: number[] = []
  private colors: number[] = []
  private indices: number[] = []

  quad(a: V3, b: V3, c: V3, d: V3, color: THREE.Color | THREE.Color[], uv?: UV[]) {
    const n = this.points.length / 3
    const corners = [a, b, c, d]
    for (let i = 0; i < 4; i++) {
      this.points.push(...corners[i])
      const shade = Array.isArray(color) ? color[i] : color
      this.colors.push(shade.r, shade.g, shade.b)
      this.uv.push(...(uv?.[i] || [corners[i][0], corners[i][2] + corners[i][1]]))
    }
    this.indices.push(n, n + 1, n + 2, n, n + 2, n + 3)
  }

  skin(a: V3[], b: V3[], color: THREE.Color | ((i: number) => THREE.Color)) {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length
      this.quad(a[i], a[j], b[j], b[i], typeof color === 'function' ? color(i) : color)
    }
  }

  mesh(material: THREE.Material, light?: (x: number, y: number, z: number) => number) {
    if (light) {
      for (let i = 0; i < this.points.length; i += 3) {
        const value = light(this.points[i], this.points[i + 1], this.points[i + 2])
        this.colors[i] *= value
        this.colors[i + 1] *= value
        this.colors[i + 2] *= value
      }
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.points, 3))
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2))
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3))
    geometry.setIndex(this.indices)
    geometry.computeVertexNormals()
    return new THREE.Mesh(geometry, material)
  }
}

export function octagon(w: number, d: number, cut: number, y: number): V3[] {
  const x = w / 2, z = d / 2, c = Math.min(cut, x * .8, z * .8)
  return [[-x + c, y, -z], [x - c, y, -z], [x, y, -z + c], [x, y, z - c],
    [x - c, y, z], [-x + c, y, z], [-x, y, z - c], [-x, y, -z + c]]
}

export function cellRect(f: Faces, x0: number, y0: number, x1: number, y1: number, z: number, color: THREE.Color) {
  f.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], color)
}

export function panel(f: Faces, left: number, right: number, bottom: number, top: number, z: number, hex: number) {
  if (right - left < .14 || top - bottom < .12) return
  const corners = (b: number, lift: number): V3[] => [
    [left + b, bottom + b, z + lift], [right - b, bottom + b, z + lift],
    [right - b, top - b, z + lift], [left + b, top - b, z + lift],
  ]
  const profile = [[0, 0], [.012, .01], [.024, .011], [.037, -.005]]
  for (let j = 0; j < profile.length - 1; j++) {
    const [a, az] = profile[j], [b, bz] = profile[j + 1]
    f.skin(corners(a, az), corners(b, bz), i => tint(hex, [1.13, .91, .76, .98][i] * (j === 1 ? 1.02 : 1)))
  }
}

export function course(f: Faces, left: number, right: number, baseY: number, baseZ: number, section: readonly (readonly number[])[], hex: number, closeEnds = false) {
  for (let j = 0; j < section.length - 1; j++) {
    const [y0, z0, light = 1] = section[j], [y1, z1] = section[j + 1]
    f.quad([left, baseY + y0, baseZ + z0], [right, baseY + y0, baseZ + z0],
      [right, baseY + y1, baseZ + z1], [left, baseY + y1, baseZ + z1], tint(hex, light))
    if (closeEnds) {
      for (const x of [left,right]) {
        f.quad([x,baseY+y0,baseZ],[x,baseY+y0,baseZ+z0],[x,baseY+y1,baseZ+z1],[x,baseY+y1,baseZ],
          tint(hex,x === left ? .80 : .88))
      }
    }
  }
}
