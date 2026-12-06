import type * as THREE from 'three'
import type { GalleryProps, Wall } from '../core/types'
import type { WindowProbe } from './museumGlass'

export interface RoomBuildOptions {
  mode: GalleryProps['mode']
  wall: Wall
  manager: THREE.LoadingManager
  closed: Set<Wall>
}
type Point = [number, number, number]
export interface RoomBuild {
  surfaces: THREE.Mesh[]
  barriers: THREE.Mesh[]
  walls: Map<Wall, THREE.Group>
  cutawayWalls: { group: THREE.Group; normal: THREE.Vector3 }[]
  probes: WindowProbe[]
  camera?: { start: Point; end: Point; look: Point }
  walkable?: (x: number, z: number) => boolean
}
export type RoomBuilder = (scene: THREE.Scene, options: RoomBuildOptions) => RoomBuild
