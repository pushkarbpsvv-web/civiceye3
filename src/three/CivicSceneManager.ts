import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildHazardSceneAssembly, type HazardModelId } from './hazardModels';
import { createProceduralTextures, type ProceduralTextureSet } from './proceduralTextures';

export type CameraPresetId = 'isometric' | 'street' | 'top';
export type LightingPresetId = 'daylight' | 'dusk';

interface CameraPose {
  position: [number, number, number];
  target: [number, number, number];
}

const CAMERA_POSES: Record<CameraPresetId, CameraPose> = {
  isometric: { position: [5.8, 4.4, 6.2], target: [-0.8, 0.8, 0] },
  street: { position: [2.8, 1.45, 4.6], target: [-1.4, 0.9, 0] },
  top: { position: [-0.8, 8.6, 0.8], target: [-0.8, 0.2, 0] },
};

// Pre-allocated scratch vectors to avoid per-frame GC allocations
const _targetCamPos = new THREE.Vector3();
const _targetCtrl = new THREE.Vector3();
const _tmpOffset = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  const probeCanvas = document.createElement('canvas');
  const gl = probeCanvas.getContext('webgl2');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

function disposeObjectResources(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh) {
      obj.geometry.dispose();
      if (Array.isArray(obj.material)) {
        obj.material.forEach((m) => m.dispose());
      } else {
        obj.material.dispose();
      }
    }
  });
}

export class CivicSceneManager {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private textures: ProceduralTextureSet;
  private envRT: THREE.WebGLRenderTarget;
  private currentAssembly: THREE.Group | null = null;
  private isSoftwareGl: boolean;

  private frameId = 0;
  private renderBusy = false;
  private renderDirty = false;
  private disposed = false;

  private explodeCurrent = 0;
  private explodeTarget = 0;
  private cameraTransitionActive = false;
  private activePreset: CameraPresetId = 'isometric';
  private lastTickTime = performance.now();

  private onContextLostCb?: (lost: boolean) => void;
  private resizeObserver: ResizeObserver;

  constructor(
    container: HTMLElement,
    initialModel: HazardModelId,
    onContextLost?: (lost: boolean) => void
  ) {
    this.container = container;
    this.onContextLostCb = onContextLost;
    this.isSoftwareGl = detectSoftwareWebGL();

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xeaf0f6);
    this.scene.fog = new THREE.FogExp2(0xeaf0f6, 0.024);

    // Mandatory studio environment reflection map on every device
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    pmremGenerator.dispose();

    this.camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 120);
    const initialPose = CAMERA_POSES.isometric;
    this.camera.position.set(...initialPose.position);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(...initialPose.target);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.minDistance = 2.6;
    this.controls.maxDistance = 16;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.04;
    this.controls.update();

    this.controls.addEventListener('start', this.handleControlsStart);
    this.controls.addEventListener('change', this.handleControlsChange);

    // Warm key directional shadow light + cool hemisphere fill + subtle rim light
    this.keyLight = new THREE.DirectionalLight(0xfff1db, 2.2);
    this.keyLight.position.set(7.5, 11, 6.5);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 32;
    this.keyLight.shadow.camera.left = -9;
    this.keyLight.shadow.camera.right = 9;
    this.keyLight.shadow.camera.top = 9;
    this.keyLight.shadow.camera.bottom = -9;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;

    this.hemiLight = new THREE.HemisphereLight(0xc7e0ff, 0x475569, 0.85);
    this.rimLight = new THREE.DirectionalLight(0xbfe0ff, 0.75);
    this.rimLight.position.set(-8, 5, -7);

    this.scene.add(this.keyLight, this.hemiLight, this.rimLight);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);

    this.setModel(initialModel);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.requestRender();
  }

  private handleContextLost = (event: Event) => {
    event.preventDefault();
    this.onContextLostCb?.(true);
  };

  private handleContextRestored = () => {
    this.onContextLostCb?.(false);
    this.requestRender();
  };

  private handleControlsStart = () => {
    // Cancel scripted camera glide immediately so it never fights user drag
    this.cameraTransitionActive = false;
  };

  private handleControlsChange = () => {
    this.requestRender();
  };

  private handleResize() {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 320);
    const height = Math.max(this.container.clientHeight, 320);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.requestRender();
  }

  public setModel(modelId: HazardModelId): void {
    if (this.currentAssembly) {
      this.scene.remove(this.currentAssembly);
      disposeObjectResources(this.currentAssembly);
    }
    this.currentAssembly = buildHazardSceneAssembly(modelId, this.textures);
    this.scene.add(this.currentAssembly);
    this.applyExplodeToAssembly(this.explodeCurrent);
    this.requestRender();
  }

  public setExplodeFactor(value0to1: number): void {
    this.explodeTarget = THREE.MathUtils.clamp(value0to1, 0, 1);
    this.requestRender();
  }

  public setCameraPreset(preset: CameraPresetId): void {
    this.activePreset = preset;
    this.cameraTransitionActive = true;
    this.requestRender();
  }

  public setLightingPreset(preset: LightingPresetId): void {
    if (preset === 'daylight') {
      this.scene.background = new THREE.Color(0xeaf0f6);
      this.scene.fog = new THREE.FogExp2(0xeaf0f6, 0.024);
      this.keyLight.color.setHex(0xfff1db);
      this.keyLight.intensity = 2.2;
      this.hemiLight.color.setHex(0xc7e0ff);
      this.hemiLight.groundColor.setHex(0x475569);
      this.hemiLight.intensity = 0.85;
      this.rimLight.intensity = 0.75;
    } else {
      this.scene.background = new THREE.Color(0x131c2e);
      this.scene.fog = new THREE.FogExp2(0x131c2e, 0.032);
      this.keyLight.color.setHex(0xfdba74);
      this.keyLight.intensity = 1.45;
      this.hemiLight.color.setHex(0x3b82f6);
      this.hemiLight.groundColor.setHex(0x1e293b);
      this.hemiLight.intensity = 0.65;
      this.rimLight.intensity = 0.95;
    }
    this.requestRender();
  }

  private applyExplodeToAssembly(factor: number): void {
    if (!this.currentAssembly) return;
    this.currentAssembly.traverse((obj) => {
      const base = obj.userData.basePosition as THREE.Vector3 | undefined;
      const offset = obj.userData.explodeOffset as THREE.Vector3 | undefined;
      if (base && offset) {
        _tmpOffset.copy(offset).multiplyScalar(factor);
        obj.position.copy(base).add(_tmpOffset);
      }
    });
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  public requestRender(): void {
    if (this.disposed) return;
    if (this.renderBusy) {
      this.renderDirty = true;
      return;
    }
    this.renderBusy = true;

    this.frameId = requestAnimationFrame(() => {
      if (this.disposed) return;
      this.renderDirty = false;

      const now = performance.now();
      const dt = Math.min((now - this.lastTickTime) / 1000, 0.1);
      this.lastTickTime = now;

      let needsAnotherFrame = false;

      // Smooth exponential damping on explode cutaway
      if (Math.abs(this.explodeCurrent - this.explodeTarget) > 0.002) {
        const alpha = this.isSoftwareGl ? 0.45 : 1 - Math.exp(-8 * dt);
        this.explodeCurrent = THREE.MathUtils.lerp(
          this.explodeCurrent,
          this.explodeTarget,
          alpha
        );
        this.applyExplodeToAssembly(this.explodeCurrent);
        needsAnotherFrame = true;
      } else if (this.explodeCurrent !== this.explodeTarget) {
        this.explodeCurrent = this.explodeTarget;
        this.applyExplodeToAssembly(this.explodeCurrent);
      }

      // Smooth exponential damping on camera presets
      if (this.cameraTransitionActive) {
        const pose = CAMERA_POSES[this.activePreset];
        _targetCamPos.set(...pose.position);
        _targetCtrl.set(...pose.target);

        const alpha = this.isSoftwareGl ? 0.5 : 1 - Math.exp(-6.5 * dt);
        this.camera.position.lerp(_targetCamPos, alpha);
        this.controls.target.lerp(_targetCtrl, alpha);

        if (
          this.camera.position.distanceTo(_targetCamPos) < 0.03 &&
          this.controls.target.distanceTo(_targetCtrl) < 0.03
        ) {
          this.camera.position.copy(_targetCamPos);
          this.controls.target.copy(_targetCtrl);
          this.cameraTransitionActive = false;
        } else {
          needsAnotherFrame = true;
        }
      }

      const controlsStillMoving = this.controls.update();
      if (controlsStillMoving && !this.isSoftwareGl) {
        needsAnotherFrame = true;
      }

      this.renderer.render(this.scene, this.camera);

      const finishFrame = () => {
        this.renderBusy = false;
        if (this.renderDirty || needsAnotherFrame) {
          this.requestRender();
        }
      };

      if (this.isSoftwareGl) {
        this.afterDraw(finishFrame);
      } else {
        finishFrame();
      }
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    this.controls.removeEventListener('start', this.handleControlsStart);
    this.controls.removeEventListener('change', this.handleControlsChange);
    this.controls.dispose();

    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener(
      'webglcontextrestored',
      this.handleContextRestored
    );

    if (this.currentAssembly) {
      disposeObjectResources(this.currentAssembly);
      this.currentAssembly = null;
    }
    this.textures.dispose();
    this.envRT.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
