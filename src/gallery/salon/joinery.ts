import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

/** Fixed joinery is welded by finish inside each independently cut-away wall. */
export class Joinery {
  private parts = new Map<T.Material, T.BufferGeometry[]>()
  add(material: T.Material, geometry: T.BufferGeometry) {
    const list = this.parts.get(material)
    if (list) list.push(geometry)
    else this.parts.set(material, [geometry])
  }
  box(m: T.Material, w: number, h: number, d: number, x: number, y: number, z: number) {
    this.add(m, new T.BoxGeometry(w, h, d).translate(x, y, z))
  }
  rod(m: T.Material, a: number[], b: number[], r: number, sides = 8) {
    const start = new T.Vector3(...a),
      end = new T.Vector3(...b)
    const delta = end.clone().sub(start)
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), delta.clone().normalize())
    const g = new T.CylinderGeometry(r, r, delta.length(), sides).applyQuaternion(q)
    const mid = start.lerp(end, 0.5)
    this.add(m, g.translate(mid.x, mid.y, mid.z))
  }
  finish(parent: T.Object3D, cast = true) {
    const meshes: T.Mesh[] = []
    for (const [material, parts] of this.parts) {
      const normalized = parts.map((g) => (g.index ? g.toNonIndexed() : g))
      const geometry = mergeGeometries(normalized)!
      for (const g of new Set([...parts, ...normalized])) g.dispose()
      const mesh = new T.Mesh(geometry, material)
      mesh.castShadow = cast
      mesh.receiveShadow = true
      parent.add(mesh)
      meshes.push(mesh)
    }
    this.parts.clear()
    return meshes
  }
}

export function finish(color: number, roughness = 0.66, metalness = 0) {
  return new T.MeshStandardMaterial({ color, roughness, metalness, side: T.DoubleSide })
}

export function bead(
  batch: Joinery,
  mat: T.Material,
  cx: number,
  cy: number,
  radius: number,
  z: number,
  tube: number,
  angle = Math.PI
) {
  batch.add(mat, new T.TorusGeometry(radius, tube, 8, angle > Math.PI ? 72 : 48, angle).translate(cx, cy, z))
}

export function turn(batch: Joinery, mat: T.Material, profile: number[][], x: number, z: number, slices = 48) {
  const geometry = new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r, y)),
    slices
  )
  batch.add(mat, geometry.translate(x, 0, z))
}
