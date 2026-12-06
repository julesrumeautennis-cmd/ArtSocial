import * as T from 'three'

/** Faint forward scattering through the three clerestory lights. The same
 * direction drives the shadow map, so the shafts follow the projected oculi. */
export const sunDirection = new T.Vector3(12, -6.5, 3.9).normalize()

export function clerestoryLight(scene: T.Scene) {
  const positions: number[] = [],
    profile: number[] = [],
    indices: number[] = []
  const radii: number[] = [],
    strengths: number[] = []
  for (const z of [-2.76, 0, 2.76])
    for (const clerestory of [true, false]) {
      const start = new T.Vector3(-5.96, clerestory ? 3.93 : 2.35, z)
      const length = (start.y - 0.08) / -sunDirection.y
      const n = positions.length / 3
      for (const t of [0, 1])
        for (const side of [-1, 1]) {
          positions.push(
            ...start
              .clone()
              .addScaledVector(sunDirection, t * length)
              .toArray()
          )
          profile.push(side, t)
          radii.push(clerestory ? 0.32 : 0.78)
          strengths.push(clerestory ? 0.34 : 0.14)
        }
      indices.push(n, n + 1, n + 2, n + 2, n + 1, n + 3)
    }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(profile, 2))
  geometry.setIndex(indices)
  geometry.setAttribute('radius', new T.Float32BufferAttribute(radii, 1))
  geometry.setAttribute('strength', new T.Float32BufferAttribute(strengths, 1))
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    uniforms: { axis: { value: sunDirection } },
    vertexShader: `uniform vec3 axis;
    attribute float radius;attribute float strength;
    varying vec2 profile; varying float density;
    void main(){
      profile=uv;density=strength;
      vec3 tangent=cross(axis,normalize(cameraPosition-position));
      vec3 displaced=position+normalize(tangent+vec3(0.000001))*uv.x*radius*(1.+.44*uv.y);
      gl_Position=projectionMatrix*viewMatrix*vec4(displaced,1.);
    }`,
    fragmentShader: `varying vec2 profile; varying float density;
    void main(){
      float scatter=(1.-smoothstep(0.,1.,abs(profile.x)))*(1.-smoothstep(.12,1.,profile.y));
      scatter*=smoothstep(0.,.025,profile.y);
      gl_FragColor=vec4(.96,.90,.70,density*scatter);
      #include <colorspace_fragment>
    }`,
  })
  const air = new T.Mesh(geometry, material)
  air.renderOrder = 3
  air.raycast = () => {}
  scene.add(air)
}
