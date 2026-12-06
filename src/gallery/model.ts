import { LoadingManager } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import decoderWasm from 'three/examples/jsm/libs/draco/gltf/draco_decoder.wasm?url'
import decoderWrapper from 'three/examples/jsm/libs/draco/gltf/draco_wasm_wrapper.js?url'

export async function loadModel(url: string, manager: LoadingManager) {
  const draco = new DRACOLoader(manager)
  draco.setDecoderPath({ wasm: decoderWasm, js: decoderWrapper })
  draco.setWorkerLimit(1)
  try {
    return await new GLTFLoader(manager).setDRACOLoader(draco).setMeshoptDecoder(MeshoptDecoder).loadAsync(url)
  } finally { draco.dispose() }
}
