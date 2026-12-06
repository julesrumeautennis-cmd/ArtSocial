import * as THREE from 'three'
import { Faces, type V3, type UV } from '../museumGeometry'
import { glassUniforms, rayCode, westEnd } from './glazing'

// A slab's field and its narrow arris meet edge-to-edge. The orientation and
// cut through the travertine vary from slab to slab while the map stays at metre scale.
export function ashlar(
  f: Faces,
  origin: V3,
  u: V3,
  v: V3,
  cols: number,
  rows: number,
  value = 1,
  floor = false
) {
  const lu = Math.hypot(...u),
    lv = Math.hypot(...v)
  const normal = new THREE.Vector3(...u).cross(new THREE.Vector3(...v)).normalize()
  const point = (s: number, t: number, lift: number): V3 => [
    origin[0] + s * u[0] + t * v[0] + normal.x * lift,
    origin[1] + s * u[1] + t * v[1] + normal.y * lift,
    origin[2] + s * u[2] + t * v[2] + normal.z * lift,
  ]
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const salt = Math.sin(76.17 * (i + origin[0]) + 39.18 * (j + origin[2])) * 823.15
      const random = salt - Math.floor(salt),
        cell = Math.min(35, Math.floor(random * 36))
      const x = i / cols,
        y = j / rows,
        w = 1 / cols,
        h = 1 / rows
      const c = new THREE.Color().setScalar(value * (0.95 + 0.092 * random))
      const coords = (inset: number): UV[] => [
        [x + inset / lu, y + inset / lv],
        [x + w - inset / lu, y + inset / lv],
        [x + w - inset / lu, y + h - inset / lv],
        [x + inset / lu, y + h - inset / lv],
      ]
      const tex = (coords: UV[]): UV[] =>
        coords.map(([s, t]) => {
          if (floor) {
            const angle = [-0.32, 1.42, 0.17, 0.79][cell % 4],
              a = Math.cos(angle),
              b = Math.sin(angle)
            return [
              (s * lu * a + t * lv * b) / 1.65 + random * 6,
              (t * lv * a - s * lu * b) / 1.65 + salt * 0.015,
            ]
          }
          // Choose an individual limestone block from the six-by-six scanned atlas.
          const px = random > 0.5 ? 1 - (s - x) / w : (s - x) / w,
            py = (t - y) / h
          return [((cell % 6) + 0.026 + px * 0.948) / 6, (Math.floor(cell / 6) + 0.026 + py * 0.948) / 6]
        })
      const outer = coords(0),
        inner = coords(0.0026)
      const bed = outer.map(([s, t]) => point(s, t, -0.0014))
      const top = inner.map(([s, t]) => point(s, t, 0))
      f.quad(top[0], top[1], top[2], top[3], c, tex(inner))
      for (let k = 0; k < 4; k++) {
        const next = (k + 1) % 4
        f.quad(
          bed[k],
          bed[next],
          top[next],
          top[k],
          c.clone().multiplyScalar([0.79, 0.84, 0.94, 0.81][k]),
          tex([outer[k], outer[next], inner[next], inner[k]])
        )
      }
    }
}

export function surfaceMaterials(manager: THREE.LoadingManager, sky?: THREE.Texture) {
  const textures = new Map<string, THREE.Texture>()
  const tex = (file: string, srgb = false) => {
    const cached = textures.get(file)
    if (cached) return cached
    const source = file === 'limestone' && matchMedia('(pointer: coarse)').matches ? 'limestone-mobile' : file
    const t = new THREE.TextureLoader(manager).load(
      import.meta.env.BASE_URL + 'gallery/light-hall/' + source + '.webp'
    )
    textures.set(file, t)
    if (srgb) t.colorSpace = THREE.SRGBColorSpace
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.anisotropy = 4
    return t
  }
  return (kind: 'limestone' | 'travertine' | 'soffit' = 'limestone') => {
    const floor = kind === 'travertine'
    const material = new THREE.MeshStandardMaterial({
      map: tex(kind, true),
      normalMap: tex(kind + '-normal'),
      normalScale: new THREE.Vector2(0.44, 0.44),
      roughnessMap: kind === 'soffit' ? null : tex(kind + '-roughness'),
      roughness: floor ? 0.55 : 0.88,
      metalness: 0,
      vertexColors: true,
      side: THREE.DoubleSide,
      shadowSide: THREE.DoubleSide,
    })
    material.onBeforeCompile = (shader) => {
      const v = 'varying vec3 hallPoint;\n'
      shader.vertexShader =
        v +
        shader.vertexShader.replace(
          '#include <worldpos_vertex>',
          '#include <worldpos_vertex>\nhallPoint=(modelMatrix*vec4(transformed,1.)).xyz;'
        )
      shader.fragmentShader = v + (sky ? rayCode : '') + shader.fragmentShader
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
        vec3 mineral=texture2D(map,vMapUv).rgb;
        diffuseColor.rgb*=vec3(${floor ? '0.29,0.237,0.165' : kind === 'soffit' ? '0.320,0.255,0.18' : '0.345,0.312,0.257'})+mineral*${floor ? '.37' : kind === 'soffit' ? '.78' : '.65'};
      `
      )
      if (!sky) return
      Object.assign(shader.uniforms, glassUniforms())
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        float nearFloor=exp(-abs(hallPoint.y)/.36);
        float nearSide=exp(-abs(abs(hallPoint.z)-4.31)/.25);
        float nearEnd=exp(-min(abs(hallPoint.x-6.06),abs(hallPoint.x-(${westEnd.toFixed(3)})))/.32);
        reflectedLight.indirectDiffuse *= 1.-.29*nearFloor*max(nearSide,nearEnd)-.13*nearSide*nearEnd;
        reflectedLight.directDiffuse*=filteredRay(hallPoint,toSun,.028,55.);
      `
      )
    }
    material.customProgramCacheKey = () => 'light-hall-stone-' + kind + (sky ? '-sun' : '')
    return material
  }
}
