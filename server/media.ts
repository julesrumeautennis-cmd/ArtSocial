import { RequestError } from './contract.ts'
export const mime: Record<string, string> = {
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary',
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.ico': 'image/x-icon', '.svg': 'image/svg+xml',
  '.wasm': 'application/wasm', '.avif': 'image/avif', '.hdr': 'application/octet-stream', '.bin': 'application/octet-stream', '.ktx2': 'image/ktx2',
  '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8',
}

export function extension(bytes: Buffer): string {
  if (bytes.length >= 16 && bytes.subarray(0, 3).equals(Buffer.from([255,216,255]))) return '.jpg'
  if (bytes.length >= 24 && bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) return '.png'
  const signature = bytes.toString('ascii', 0, 4)
  if (bytes.length >= 20 && signature === 'RIFF' && bytes.toString('ascii',8,12) === 'WEBP') return '.webp'
  if (signature === 'glTF') {
    if (bytes.length < 24 || bytes.readUInt32LE(4) !== 2 || bytes.readUInt32LE(8) !== bytes.length ||
        bytes.toString('ascii',16,20) !== 'JSON' || bytes.readUInt32LE(12) > bytes.length - 20) {
      throw new RequestError(422, 'Choose a valid GLB 2.0 model.')
    }
    try {
      const doc = JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)))
      const resources = [...(doc.buffers ?? []), ...(doc.images ?? [])]
      if (doc.asset?.version !== '2.0' || !doc.meshes?.length || resources.some(r => r.uri && !/^data:/i.test(r.uri))) {
        throw new Error()
      }
    } catch {
      throw new RequestError(422, 'Export a GLB 2.0 with its meshes and textures embedded.')
    }
    return '.glb'
  }
  throw new RequestError(415, 'Choose a JPEG, PNG, WebP image or a GLB model.')
}
