import * as T from 'three'
import type { SALON_PLANTERS } from '../../core/rooms'
import { loadModel } from '../model'
import { disposeObject, surfacePoint } from '../space'

type Planter = (typeof SALON_PLANTERS)[number]

export function botanical(
  scene: T.Scene,
  manager: T.LoadingManager,
  planter: Planter,
  file: string,
  barriers: T.Mesh[]
) {
  const group = new T.Group()
  group.position.copy(surfacePoint('floor', planter.x, planter.y))
  scene.add(group)
  const contact = new T.Mesh(
    new T.PlaneGeometry(0.98, 0.98).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 st;void main(){
      st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
      fragmentShader: `varying vec2 st;void main(){
      float nearFoot=1.-smoothstep(.13,.36,length(st-.5));
      float soft=1.-smoothstep(.10,.52,length((st-vec2(.55,.48))*vec2(.95,1.1)));
      gl_FragColor=vec4(.027,.021,.016,.46*nearFoot+.22*soft);
    }`,
    })
  )
  contact.position.y = 0.002
  contact.raycast = () => {}
  group.add(contact)

  const url = import.meta.env.BASE_URL + 'gallery/salon/' + file
  const assembly = url + '#assembly'
  manager.itemStart(assembly)
  void loadModel(url, manager)
    .then(({ scene: model }) => {
      if (group.parent !== scene) {
        disposeObject(model)
        return
      }
      const bounds = new T.Box3().setFromObject(model)
      const size = bounds.getSize(new T.Vector3()),
        centre = bounds.getCenter(new T.Vector3())
      const scale = Math.min(
        (planter.width - 3) / 100 / size.x,
        (planter.depth - 3) / 100 / size.z,
        (planter.height - 3) / 100 / size.y
      )
      model.scale.setScalar(scale)
      model.position.set(-centre.x * scale, -bounds.min.y * scale, -centre.z * scale)
      model.traverse((node) => {
        if (!(node instanceof T.Mesh)) return
        node.castShadow = true
        node.receiveShadow = true
        barriers.push(node)
      })
      group.add(model)
    })
    .catch(() => manager.itemError(url))
    .finally(() => manager.itemEnd(assembly))
}
