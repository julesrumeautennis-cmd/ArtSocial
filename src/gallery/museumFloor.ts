import * as THREE from 'three'
import { Faces, tint, type V3, type UV } from './museumGeometry'
import { daylight, lightwell, windowLight } from './museumLight'
import type { Chamber } from './museumPlan'

export function galleryTexture(manager: THREE.LoadingManager, file: string, color = false) {
  const t = new THREE.TextureLoader(manager).load(import.meta.env.BASE_URL + 'gallery/' + file + '.webp')
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  if (color) t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

export function floorMaterials(manager: THREE.LoadingManager) {
  const mobile = matchMedia('(pointer: coarse)').matches
  return {
    field: new THREE.MeshStandardMaterial({
      map: galleryTexture(manager, mobile ? 'parquet-mobile' : 'parquet-color', true), normalMap: galleryTexture(manager, 'parquet-normal'),
      normalScale: new THREE.Vector2(.40, .40), roughnessMap: galleryTexture(manager, 'parquet-rough'),
      roughness: .78, vertexColors: true, side: THREE.DoubleSide,
    }),
    border: new THREE.MeshStandardMaterial({ map: galleryTexture(manager, 'oak-border', true), roughness: .62, vertexColors: true, side: THREE.DoubleSide }),
  }
}

export function parquetFloor(room: Chamber, materials: ReturnType<typeof floorMaterials>, reflection: boolean) {
  const floor = new THREE.Group()
  const w = room.width, d = room.depth
  const inset = .31, well = lightwell(room)
  const density = room.name === 'gallery' ? 12 : 8
  const geometry = new THREE.PlaneGeometry(w - 2 * inset, d - 2 * inset, Math.ceil(w * density), Math.ceil(d * density)).rotateX(-Math.PI / 2)
  const positions = geometry.attributes.position, uv = geometry.attributes.uv
  const colors: number[] = []
  const shade = (x: number, z: number) => {
    const edge = Math.max(0, Math.min(w / 2 - Math.abs(x), d / 2 - Math.abs(z)))
    const contact = .22 * Math.exp(-edge / .36)
    const borrowed = .07 * (1 + Math.cos(x / w * Math.PI) * Math.cos(z / d * Math.PI))
    const sun = daylight(x, 0, z, well), window = windowLight(room, x, 0, z)
    return new THREE.Color().setRGB(1.04 - contact + borrowed + 1.56 * sun + .61 * window,
      1.10 - contact + borrowed + 1.40 * sun + .71 * window, 1.17 - contact + borrowed + 1.20 * sun + .80 * window)
  }
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i), z = positions.getZ(i)
    uv.setXY(i, (x + room.cx) / 3.4 + .26, -(z + room.cz) / 3.4 + .13)
    const c = shade(x, z)
    colors.push(c.r, c.g, c.b)
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  const finish = reflection && room.name !== 'gallery' ? materials.field.clone() : materials.field
  if (reflection) {
    finish.onBeforeCompile = shader => {
      shader.uniforms.lantern = { value: new THREE.Vector4(room.cx, room.cz, well.w / 2, well.d / 2) }
      shader.uniforms.glassHeight = { value: well.head }
      const rear = room.name === 'south' ? [0,1,room.depth/2,.80] : room.name === 'gallery' ? [0,0,0,0] : [room.name === 'east' ? 1 : -1,0,room.width/2,.95]
      shader.uniforms.rearWindow = { value: new THREE.Vector4(...rear) }
      shader.vertexShader = 'varying vec3 oakPoint;\n' + shader.vertexShader.replace('#include <worldpos_vertex>',
        '#include <worldpos_vertex>\noakPoint = (modelMatrix * vec4(transformed,1.0)).xyz;')
      shader.fragmentShader = 'varying vec3 oakPoint;\nuniform vec4 lantern;\nuniform float glassHeight;\nuniform vec4 rearWindow;\n' + shader.fragmentShader
      shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
        vec3 ray = reflect(normalize(oakPoint - cameraPosition), vec3(0.0,1.0,0.0));
        vec2 skyPoint = oakPoint.xz + ray.xz * glassHeight / max(0.025, ray.y);
        vec2 edge = abs(skyPoint - lantern.xy) - lantern.zw;
        float blur = 0.45 + roughnessFactor * 2.7;
        float reflectedLantern = 1.0 - smoothstep(-blur, blur, max(edge.x,edge.y));
        float wax = (0.05 + 0.12 * pow(1.0 - max(0.0,ray.y), 3.0)) * (1.0 - roughnessFactor * 0.68);
        outgoingLight += reflectedLantern * wax * vec3(0.89, 0.94, 1.0);
        float towardsWindow = dot(ray.xz, rearWindow.xy);
        if (towardsWindow > 0.005) {
          float t = (rearWindow.z - dot(oakPoint.xz-lantern.xy, rearWindow.xy)) / towardsWindow;
          vec2 hit = oakPoint.xz-lantern.xy + ray.xz*t;
          float lateral = abs(dot(hit,vec2(-rearWindow.y,rearWindow.x)));
          float height = ray.y*t;
          float edgeW = max(lateral-rearWindow.w, max(0.91-height,height-2.9));
          float reflectedWindow = 1.0 - smoothstep(-0.45,0.50,edgeW);
          outgoingLight += reflectedWindow * wax * mix(vec3(0.48,0.58,0.45),vec3(0.84,0.94,1.05),smoothstep(1.1,2.6,height));
        }
        #include <opaque_fragment>
      `)
    }
    finish.customProgramCacheKey = () => 'museum-waxed-oak'
  }
  const field = new THREE.Mesh(geometry, finish)
  const border = new Faces()
  // A mitred oak frieze and two fumed-oak fillets surround the herringbone.
  // The rings meet the field edge to edge on the same floor plane.
  const strips = [[0,.068,.79],[.068,.080,.36],[.080,.251,.92],[.251,.265,.43],[.265,inset,.96]]
  for (const [outer, inner, tone] of strips) {
    function ring(i: number): V3[] {
      return [[-w / 2 + i,0,-d / 2 + i],[w / 2 - i,0,-d / 2 + i],[w / 2 - i,0,d / 2 - i],[-w / 2 + i,0,d / 2 - i]]
    }
    const a = ring(outer), b = ring(inner)
    for (let j = 0; j < 4; j++) {
      const k = (j + 1) % 4
      const points = [a[j], b[j], b[k], a[k]]
      const uvs: UV[] = points.map(([x,,z]) => j % 2 ? [x / 1.83, z / 1.83] : [z / 1.83, x / 1.83])
      border.quad(points[0],points[1],points[2],points[3],points.map(([x,,z]) => shade(x,z).multiplyScalar(tone * .85)),uvs)
    }
  }
  const rim = border.mesh(materials.border)
  floor.add(field, rim)
  floor.position.set(room.cx, 0, room.cz)
  return { floor, meshes: [field, rim] }
}

export function threshold(width: number, thickness: number, material: THREE.Material) {
  const builder = new Faces()
  const l = -width / 2, r = width / 2
  for (const [back, front, shade] of [[-thickness, -thickness + .045, .66],[-thickness + .045,-.045,.91],[-.045,0,.66]]) {
    builder.quad([l,0,back],[l,0,front],[r,0,front],[r,0,back], tint(0xd8d5c1, shade),
      [[back / 1.83,l / 1.83],[front / 1.83,l / 1.83],[front / 1.83,r / 1.83],[back / 1.83,r / 1.83]])
  }
  return builder.mesh(material)
}
