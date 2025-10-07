import {
  AmbientLight,
  AxesHelper,
  BufferGeometry,
  Color,
  DirectionalLight,
  Float32BufferAttribute,
  GridHelper,
  LineBasicMaterial,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  Uint32BufferAttribute,
  Vector3,
  WebGLRenderer,
} from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

import type { WorkerMeshPayload } from '../core/graph'

export interface ViewerOptions {
  background?: number
}

export class Viewer {
  private readonly container: HTMLElement
  private readonly renderer: WebGLRenderer
  private readonly scene: Scene
  private readonly camera: PerspectiveCamera
  private readonly controls: OrbitControls
  private readonly resizeObserver: ResizeObserver
  private mesh: Mesh | null = null
  private frameHandle: number | null = null

  constructor(container: HTMLElement, options: ViewerOptions = {}) {
    this.container = container

    this.renderer = new WebGLRenderer({ antialias: true, alpha: false })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.setClearColor(new Color(options.background ?? 0x10131a))
    this.container.appendChild(this.renderer.domElement)

    this.scene = new Scene()
    this.camera = new PerspectiveCamera(45, 1, 0.1, 1000)
    this.controls = new OrbitControls(this.camera, this.renderer.domElement)
    this.controls.enableDamping = true
    this.controls.dampingFactor = 0.1

    this.addLights()
    this.addHelpers()

    this.resizeObserver = new ResizeObserver(() => this.handleResize())
    this.resizeObserver.observe(this.container)
    this.handleResize()

    this.start()
  }

  dispose(): void {
    this.stop()
    this.resizeObserver.disconnect()
    this.controls.dispose()
    if (this.mesh) {
      this.scene.remove(this.mesh)
      this.mesh.geometry.dispose()
      ;(this.mesh.material as MeshStandardMaterial).dispose()
      this.mesh = null
    }
    this.renderer.dispose()
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement)
    }
  }

  setMesh(payload: WorkerMeshPayload): void {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(payload.positions, 3))
    geometry.setAttribute('normal', new Float32BufferAttribute(payload.normals, 3))
    geometry.setIndex(new Uint32BufferAttribute(payload.indices, 1))
    geometry.computeBoundingSphere()

    if (!this.mesh) {
      const material = new MeshStandardMaterial({
        color: 0x4f8cff,
        metalness: 0.1,
        roughness: 0.6,
      })
      this.mesh = new Mesh(geometry, material)
      this.scene.add(this.mesh)
    } else {
      this.mesh.geometry.dispose()
      this.mesh.geometry = geometry
    }

    this.fitCameraToBounds(payload.bounds.min, payload.bounds.max)
  }

  private start(): void {
    if (this.frameHandle !== null) return
    const renderLoop = () => {
      this.controls.update()
      this.renderer.render(this.scene, this.camera)
      this.frameHandle = requestAnimationFrame(renderLoop)
    }
    this.frameHandle = requestAnimationFrame(renderLoop)
  }

  private stop(): void {
    if (this.frameHandle !== null) {
      cancelAnimationFrame(this.frameHandle)
      this.frameHandle = null
    }
  }

  private addLights(): void {
    const ambient = new AmbientLight(0xffffff, 0.6)
    const key = new DirectionalLight(0xffffff, 0.6)
    const fill = new DirectionalLight(0xffffff, 0.25)

    key.position.set(5, 8, 10)
    fill.position.set(-6, -4, -8)

    this.scene.add(ambient)
    this.scene.add(key)
    this.scene.add(fill)
  }

  private addHelpers(): void {
    const grid = new GridHelper(200, 20, 0x1f8ef1, 0x1f232b)
    const gridMaterial = grid.material as LineBasicMaterial
    gridMaterial.opacity = 0.15
    gridMaterial.transparent = true
    this.scene.add(grid)

    const axes = new AxesHelper(50)
    this.scene.add(axes)
  }

  private handleResize(): void {
    const width = this.container.clientWidth || 1
    const height = this.container.clientHeight || 1

    this.renderer.setSize(width, height, false)
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
  }

  private fitCameraToBounds(min: [number, number, number], max: [number, number, number]): void {
    const center = new Vector3(
      (min[0] + max[0]) / 2,
      (min[1] + max[1]) / 2,
      (min[2] + max[2]) / 2,
    )
    const size = new Vector3(max[0] - min[0], max[1] - min[1], max[2] - min[2])
    const radius = Math.max(size.length() * 0.5, 0.5)
    const distance = radius / Math.sin(MathUtils.degToRad(this.camera.fov) / 2)

    this.controls.target.copy(center)
    this.camera.near = Math.max(distance * 0.01, 0.1)
    this.camera.far = distance * 4

    const offset = new Vector3(distance, distance, distance)
    this.camera.position.copy(center.clone().add(offset))
    this.camera.lookAt(center)
    this.controls.update()
  }
}
