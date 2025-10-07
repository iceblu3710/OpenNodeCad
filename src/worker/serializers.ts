import type Geom3 from '@jscad/modeling/src/geometries/geom3/type'
import { BufferGeometry, Float32BufferAttribute, Mesh, MeshStandardMaterial, Uint32BufferAttribute } from 'three'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
import ioPkg from '@jscad/io'

import { geometryToMeshPayload } from './evaluator'

const { stlSerializer, objSerializer } = ioPkg as unknown as {
  stlSerializer: { serialize: (options: Record<string, unknown>, geometries: Geom3[]) => Array<ArrayBufferView | string> }
  objSerializer: { serialize: (options: Record<string, unknown>, geometries: Geom3[]) => string[] }
}

const meshPayloadToThreeGeometry = (geometry: Geom3): BufferGeometry => {
  const payload = geometryToMeshPayload(geometry)
  const bufferGeometry = new BufferGeometry()
  bufferGeometry.setAttribute('position', new Float32BufferAttribute(payload.positions, 3))
  bufferGeometry.setAttribute('normal', new Float32BufferAttribute(payload.normals, 3))
  bufferGeometry.setIndex(new Uint32BufferAttribute(payload.indices, 1))
  bufferGeometry.computeBoundingBox()
  bufferGeometry.computeBoundingSphere()
  return bufferGeometry
}

export const serializeToSTL = (geometry: Geom3): Blob => {
  const data = stlSerializer.serialize({ binary: true }, [geometry])
  return new Blob(data, { type: 'model/stl' })
}

export const serializeToOBJ = (geometry: Geom3): Blob => {
  const text = objSerializer.serialize({}, [geometry]).join('')
  return new Blob([text], { type: 'model/obj' })
}

export const serializeToGLTF = async (geometry: Geom3): Promise<Blob> => {
  const bufferGeometry = meshPayloadToThreeGeometry(geometry)
  const mesh = new Mesh(
    bufferGeometry,
    new MeshStandardMaterial({
      color: 0xffffff,
      metalness: 0.1,
      roughness: 0.6,
    }),
  )

  const exporter = new GLTFExporter()
  const arrayBuffer = await new Promise<ArrayBuffer>((resolve, reject) => {
    exporter.parse(
      mesh,
      (result) => {
        if (result instanceof ArrayBuffer) {
          resolve(result)
        } else {
          const json = typeof result === 'string' ? result : JSON.stringify(result)
          resolve(new TextEncoder().encode(json).buffer)
        }
      },
      reject,
      { binary: true },
    )
  })

  bufferGeometry.dispose()
  ;(mesh.material as MeshStandardMaterial).dispose()

  return new Blob([arrayBuffer], { type: 'model/gltf-binary' })
}
