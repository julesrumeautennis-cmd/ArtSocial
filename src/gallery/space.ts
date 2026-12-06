import * as THREE from 'three'
import { surfaceSize } from '../core/layout.ts'
import { ROOM, type Surface, type Wall } from '../core/types.ts'

export const W = ROOM.width / 100
export const D = ROOM.depth / 100
export const H = ROOM.height / 100
// Architectural finish depths are behind the mounting plane.
export const plasterZ = -.065
export const wallAngle: Record<Wall, number> = { north: 0, east: -Math.PI / 2, south: Math.PI, west: Math.PI / 2 }
export function surfaceWidth(surface: Surface) {
  return surfaceSize(surface).width / 100
}
export function surfacePoint(surface: Surface, x: number, y: number, inset = 0) {
  const u = x / 100 - surfaceWidth(surface) / 2
  const v = y / 100
  switch (surface) {
    case 'north': return new THREE.Vector3(u, v, -D / 2 + inset)
    case 'east': return new THREE.Vector3(W / 2 - inset, v, u)
    case 'south': return new THREE.Vector3(-u, v, D / 2 - inset)
    case 'west': return new THREE.Vector3(-W / 2 + inset, v, -u)
    case 'floor': return new THREE.Vector3(u, inset, v - D / 2)
  }
}
export function surfaceCoordinates(surface: Surface, point: THREE.Vector3): [number, number] {
  const { x, y, z } = point
  const local = surface === 'west' ? -z : surface === 'east' ? z : surface === 'south' ? -x : x
  return [Math.round((local + surfaceWidth(surface) / 2) * 100), Math.round((surface === 'floor' ? z + D / 2 : y) * 100)]
}
export function box(parent: THREE.Object3D, material: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material)
  mesh.position.set(x, y, z)
  parent.add(mesh)
  return mesh
}
export function disposeObject(root: THREE.Object3D) {
  const materials = new Set<THREE.Material>()
  const geometries = new Set<THREE.BufferGeometry>()
  const textures = new Set<THREE.Texture>()
  root.traverse(node => {
    const mesh = node as THREE.Mesh
    if (mesh.geometry) geometries.add(mesh.geometry)
    if (mesh.material) {
      for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) materials.add(material)
    }
    if ((node as THREE.SkinnedMesh).isSkinnedMesh) (node as THREE.SkinnedMesh).skeleton.dispose()
  })
  for (const mat of materials) {
    for (const value of Object.values(mat)) if (value instanceof THREE.Texture) textures.add(value)
    mat.dispose()
  }
  for (const tex of textures) { tex.dispose(); if (typeof ImageBitmap !== 'undefined' && tex.image instanceof ImageBitmap) tex.image.close() }
  for (const geo of geometries) geo.dispose()
  root.clear()
}
