import { ROOM, type RoomVersion, type Surface } from './types.ts'

export const ROOM_OPTIONS: { value: RoomVersion; label: string }[] = [
  { value: 'dulwich', label: 'Dulwich Gallery' },
  { value: 'light-hall', label: 'Light Hall' },
  { value: 'salon', label: 'Garden Salon' },
]

export function isRoomVersion(value: unknown): value is RoomVersion {
  return ROOM_OPTIONS.some(room => room.value === value)
}

export function hasWindowWall(version: RoomVersion | undefined, surface: Surface) {
  return (version === 'light-hall' || version === 'salon') && surface === 'west'
}

// Floor coordinates in centimetres, measured from the west and north mounting planes.
export const SALON_PLANTERS = [
  { x: 100, y: 115, width: 100, depth: 100, height: 205 },
  { x: 100, y: 735, width: 100, depth: 100, height: 205 },
] as const

// Beyond the measured hanging floor, a 3.6 m visitor bay leads to the glass facade.
export const LIGHT_HALL_BAY_CM = 360

// As built, in metres about the room centre. Angles are Y rotation, then local X tilt.
export const LIGHT_HALL_GLASS = [
  { x: -3.56, y: 4.24, z: .93, width: 3.30, height: 2.13, yaw: 68, tilt: 0 },
  { x: -2.12, y: 4.43, z: .09, width: 2.42, height: 2.72, yaw: -43, tilt: 0 },
  { x: -4.00, y: 3.51, z: -.27, width: 3.18, height: 1.61, yaw: -64, tilt: 0 },
  { x: -2.54, y: 3.32, z: .67, width: 2.51, height: 1.77, yaw: 24, tilt: 0 },
  { x: -4.47, y: 3.37, z: 1.06, width: 2.11, height: 1.87, yaw: -9, tilt: 0 },
  { x: -2.49, y: 3.58, z: -.86, width: 2.16, height: 1.57, yaw: 72, tilt: 0 },
  { x: -3.22, y: 3.84, z: .45, width: 2.44, height: 1.63, yaw: 34, tilt: 77 },
] as const

export const SALON_PENDANT_X = [-2.8, 2.8] as const

export function insideNewRoom(version: RoomVersion, x: number, z: number) {
  const radius = 18
  const px = x * 100 + ROOM.width / 2, py = z * 100 + ROOM.depth / 2
  const westLimit = version === 'light-hall' ? -LIGHT_HALL_BAY_CM : 0
  if (px < westLimit + radius || py < radius || px > ROOM.width - radius || py > ROOM.depth - radius) return false
  return version !== 'salon' || !SALON_PLANTERS.some(p =>
    Math.abs(px - p.x) < p.width / 2 + radius && Math.abs(py - p.y) < p.depth / 2 + radius)
}
