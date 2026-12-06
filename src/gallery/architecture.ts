import * as THREE from 'three'
import { WALLS, type GalleryProps, type Wall } from '../core/types'
import { vaultedCeiling } from './museumCeiling'
import { floorMaterials, galleryTexture, parquetFloor, threshold } from './museumFloor'
import { chambers, reveal } from './museumPlan'
import { wallSection } from './museumWalls'
import { garden, gardenView } from './museumGarden'
import { diffusingRoofGlass, type WindowProbe } from './museumGlass'
import { box, wallAngle } from './space'

interface BuildOptions {
  mode: GalleryProps['mode']
  wall: Wall
  manager: THREE.LoadingManager
  closed: Set<Wall>
}

export function buildRoom(scene: THREE.Scene, { mode, wall, manager, closed }: BuildOptions) {
  const surfaces: THREE.Mesh[] = [], barriers: THREE.Mesh[] = []
  const walls = new Map<Wall, THREE.Group>()
  const cutawayWalls: { group: THREE.Group, normal: THREE.Vector3 }[] = []
  const probes: WindowProbe[] = []
  const result = { surfaces, barriers, walls, cutawayWalls, probes }
  if (mode === 'storage') return result
  const overview = mode === 'overview', elevation = mode === 'wall'
  const wood = elevation ? undefined : floorMaterials(manager)
  const plinth = new THREE.MeshBasicMaterial({ color: overview ? 0xc4b79f : 0x806a4d })
  const wash = mode === 'floor' ? undefined : galleryTexture(manager, 'plaster-wash', true)
  const painted = (roughness: number, diffuseContribution: number, map?: THREE.Texture, normalMap?: THREE.Texture) => {
    const m = new THREE.MeshStandardMaterial({ map: map ?? null, normalMap: normalMap ?? null,
      normalScale: new THREE.Vector2(.24,.24), roughness, vertexColors: true, side: THREE.DoubleSide })
    // The architectural vertex colours already contain diffuse daylight. Add
    // a small directional response from the genuine normal and moulding profiles.
    m.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>',
        'outgoingLight = diffuseColor.rgb * ' + diffuseContribution.toFixed(2) + ' + outgoingLight * ' +
        (1.13 - diffuseContribution).toFixed(2) + ';\n#include <opaque_fragment>')
    }
    m.customProgramCacheKey = () => 'museum-painted-' + diffuseContribution
    return m
  }
  const plasterRelief = mode === 'visit' ? galleryTexture(manager,'plaster-normal') : undefined
  const plaster = !wash ? undefined : mode === 'visit' ? painted(.90,.64,wash,plasterRelief)
    : new THREE.MeshBasicMaterial({ map: wash, vertexColors: true, side: THREE.DoubleSide })
  const joinery = mode === 'visit' ? painted(.65,.64,wash,plasterRelief) : new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })
  const timber = mode === 'visit' ? painted(.56,.56,wood?.border.map ?? undefined) : joinery
  if (timber instanceof THREE.MeshStandardMaterial && timber.map) {
    const finish = timber.onBeforeCompile
    timber.onBeforeCompile = function(shader, renderer) {
      finish.call(this, shader, renderer)
      shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>',
        'float fibre = dot(texture2D(map, vMapUv).rgb, vec3(0.21, 0.72, 0.07)); diffuseColor.rgb *= 0.91 + 0.21 * smoothstep(0.04, 0.42, fibre);')
    }
  }
  const contact = new THREE.ShaderMaterial({
    vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true,
    vertexShader: `
      varying float shade;
      void main() {
        shade = 1.0 - color.r;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
      }`,
    fragmentShader: `
      varying float shade;
      void main() {
        gl_FragColor = vec4(0.030,0.023,0.016,0.82*shade);
        #include <colorspace_fragment>
      }`,
  })
  const outside = mode === 'visit' ? garden(manager) : undefined
  const roofGlass = outside ? diffusingRoofGlass(outside.material.map!) : undefined
  if (outside) scene.add(outside)
  for (const room of chambers) {
    const main = room.name === 'gallery'
    if (room.name !== 'gallery' && (elevation || mode === 'floor' || closed.has(room.name))) continue
    if (wood) {
      const { floor, meshes } = parquetFloor(room, wood, !!roofGlass)
      scene.add(floor)
      // The floor reaches under the plaster and the stepped skirting.
      box(scene, plinth, room.width + .14, .14, room.depth + .14, room.cx, -.073, room.cz)
      if (main) {
        for (const mesh of meshes) {
          mesh.userData.surface = 'floor'
          if (overview) mesh.material = mesh.material.clone()
          surfaces.push(mesh)
        }
      }
    }
    if (!plaster) continue
    if (roofGlass) scene.add(vaultedCeiling(room, plaster, joinery, roofGlass))
    for (const side of WALLS) {
      if (elevation && side !== wall) continue
      const surfaceMaterial = main && overview ? plaster.clone() : plaster
      const { group, face, opening, probe } = wallSection(room, side, closed, surfaceMaterial, joinery, timber, contact, overview)
      scene.add(group)
      if (probe && outside) {
        probes.push(probe)
        gardenView(group, outside.material.map!, side === 'west' || side === 'east' ? room.depth : room.width, room.spring)
      }
      if (overview) cutawayWalls.push({ group, normal: new THREE.Vector3(Math.sin(wallAngle[side]), 0, Math.cos(wallAngle[side])) })
      if (mode === 'visit') barriers.push(face, group.children[1] as THREE.Mesh)
      if (!main) continue
      face.userData.surface = side
      walls.set(side, group)
      surfaces.push(face)
      if (!opening) continue
      if (wood) {
        const sill = threshold(opening.radius * 2, reveal, wood.border)
        sill.position.x = opening.center
        group.add(sill)
      } else {
        // In elevation the dark reveal describes the opening at the same
        // scale as the hanging surface, without drawing the far room.
        const back = new THREE.Mesh(new THREE.PlaneGeometry(opening.radius * 2 + .01, opening.height + .01),
          new THREE.MeshBasicMaterial({ color: 0x958c7a }))
        back.position.set(opening.center, opening.height / 2, -reveal - .01)
        group.add(back)
      }
    }
  }
  return result
}

export function lightRoom(scene: THREE.Scene) {
  scene.add(new THREE.HemisphereLight(0xfffdf8, 0xcfc4b1, 1.90))
  const sky = new THREE.DirectionalLight(0xfff5df, 1.36)
  sky.position.set(-2.9, 6.3, -1.32)
  scene.add(sky)
}
