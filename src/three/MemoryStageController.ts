import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import {
  AtmospherePreset,
  MemorySlot,
  TemplateConfig,
  TIMELINE_DURATIONS,
  WarmthTone,
} from '../types/template';
import {
  BrassLanternHandle,
  createBotanicalVaseGroup,
  createBrassLanternGroup,
  createPortraitMonumentGroup,
  createProceduralTextureSet,
  PortraitMonumentHandle,
  ProceduralTextureSet,
} from './proceduralAssets';
import { drawMemoryOverlayToCanvas } from '../utils/canvasOverlayCompositor';

export type StageViewMode = 'portrait_9_16' | 'orbit_3d';

// Module-scope reusable scratch math objects (Zero GC inside rAF)
const _scratchPos = new THREE.Vector3();
const _scratchTarget = new THREE.Vector3();
const _scratchMatrix = new THREE.Matrix4();
const _scratchQuat = new THREE.Quaternion();
const _scratchScale = new THREE.Vector3(1, 1, 1);
const _scratchColor = new THREE.Color();

interface MediaBinding {
  url: string;
  mediaType: 'image' | 'video';
  texture: THREE.Texture | null;
  videoEl: HTMLVideoElement | null;
}

interface DustParticle {
  baseX: number;
  baseY: number;
  baseZ: number;
  speed: number;
  phase: number;
  scale: number;
}

function detectSoftwareWebGL(): boolean {
  const probe = document.createElement('canvas');
  const gl = probe.getContext('webgl2');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param) || '');
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function applyCoverFit(texture: THREE.Texture, mediaW: number, mediaH: number): void {
  const targetAspect = 0.92 / 1.24; // 3:4 portrait window
  const srcAspect = mediaW / Math.max(1, mediaH);
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  if (srcAspect > targetAspect) {
    const scaleX = targetAspect / srcAspect;
    texture.repeat.set(scaleX, 1);
    texture.offset.set((1 - scaleX) / 2, 0);
  } else {
    const scaleY = srcAspect / targetAspect;
    texture.repeat.set(1, scaleY);
    texture.offset.set(0, (1 - scaleY) / 2);
  }
  texture.needsUpdate = true;
}

export class MemoryStageController {
  private container: HTMLElement;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private textures: ProceduralTextureSet;

  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private monuments: PortraitMonumentHandle[] = [];
  private lanterns: BrassLanternHandle[] = [];
  private dustInstanced: THREE.InstancedMesh;
  private dustParticles: DustParticle[] = [];

  private mediaBindings: MediaBinding[] = [];
  private frameId = 0;
  private disposed = false;
  private lastClockMs = performance.now();

  // Playback & view state
  private currentTime = 0;
  private isPlaying = false;
  private viewMode: StageViewMode = 'portrait_9_16';
  private userControllingOrbit = false;
  private atmosphere: AtmospherePreset = 'golden_dusk';
  private isExporting = false;

  // Callbacks to React
  private onContextLostCb?: (lost: boolean) => void;

  constructor(
    container: HTMLElement,
    initialConfig: TemplateConfig,
    onContextLost?: (lost: boolean) => void,
  ) {
    this.container = container;
    this.onContextLostCb = onContextLost;
    this.isSoftwareGl = detectSoftwareWebGL();

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';

    container.appendChild(this.renderer.domElement);

    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener(
      'webglcontextrestored',
      this.handleContextRestored,
    );

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x17120e);
    this.scene.fog = new THREE.FogExp2(0x17120e, 0.078);

    // Mandatory studio environment reflection on every device
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.scene.environment = pmremGenerator.fromScene(roomEnv, 0.04).texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Camera
    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 60);
    this.camera.position.set(0.25, 2.02, 5.2);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.minDistance = 1.8;
    this.controls.maxDistance = 10.5;
    this.controls.maxPolarAngle = Math.PI * 0.495;
    this.controls.minPolarAngle = Math.PI * 0.18;
    this.controls.target.set(0, 1.85, 1.4);
    this.controls.enabled = false; // enabled in orbit_3d mode

    this.controls.addEventListener('start', () => {
      this.userControllingOrbit = true;
    });

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextureSet(maxAniso);

    // 3-Point Warm/Cool Lighting Rig
    this.hemiLight = new THREE.HemisphereLight(0xc9d6ea, 0x3b2a1e, 0.68);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xffdfb8, 2.35);
    this.keyLight.position.set(4.8, 7.2, 5.4);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.camera.near = 1.0;
    this.keyLight.shadow.camera.far = 22.0;
    this.keyLight.shadow.camera.left = -6.5;
    this.keyLight.shadow.camera.right = 6.5;
    this.keyLight.shadow.camera.top = 6.5;
    this.keyLight.shadow.camera.bottom = -6.5;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0xffbe7d, 1.15);
    this.rimLight.position.set(-4.5, 4.2, -5.2);
    this.scene.add(this.rimLight);

    if (!this.isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softbox = new THREE.RectAreaLight(0xffe7c9, 2.2, 4.8, 2.4);
      softbox.position.set(0, 4.2, 4.5);
      softbox.lookAt(0, 1.8, 0);
      this.scene.add(softbox);
    }

    // Grounded architectural limestone gallery floor + subtle warm rug plinth
    const floorGeo = new THREE.CircleGeometry(26, 64);
    const floorMat = new THREE.MeshStandardMaterial({
      map: this.textures.floorMap,
      roughnessMap: this.textures.floorRoughness,
      roughness: 0.84,
      metalness: 0.05,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = 0;
    floorMesh.receiveShadow = true;
    this.scene.add(floorMesh);

    // Subtle raised warm travertine sanctuary dais (offset >= 0.02 on Y to prevent Z-fighting)
    const daisMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(4.4, 4.55, 0.032, 64),
      new THREE.MeshStandardMaterial({
        color: 0x2a221c,
        roughness: 0.88,
        metalness: 0.04,
      }),
    );
    daisMesh.position.y = 0.016;
    daisMesh.receiveShadow = true;
    this.scene.add(daisMesh);

    // Curved sanctuary backdrop wall (open outdoor-style warm horizon arc, never a tight box)
    const archWallGeo = new THREE.CylinderGeometry(
      11.5,
      11.5,
      7.2,
      48,
      1,
      true,
      Math.PI * 0.65,
      Math.PI * 0.7,
    );
    const archWallMat = new THREE.MeshStandardMaterial({
      color: 0x241d17,
      roughness: 0.94,
      metalness: 0.02,
      side: THREE.BackSide,
    });
    const archWall = new THREE.Mesh(archWallGeo, archWallMat);
    archWall.position.y = 3.5;
    this.scene.add(archWall);

    // Build the 4 composite portrait monuments in an intimate semi-circular sanctuary
    const placements: { pos: [number, number, number]; rotY: number }[] = [
      { pos: [0.0, 0.032, 1.4], rotY: 0.0 },        // Slot 0: Intro / Remembered anchor
      { pos: [-2.35, 0.032, -0.35], rotY: 0.34 },   // Slot 1: Story 1
      { pos: [0.0, 0.032, -1.65], rotY: 0.0 },      // Slot 2: Story 2
      { pos: [2.35, 0.032, -0.35], rotY: -0.34 },   // Slot 3: Story 3 / Combined Ending
    ];

    placements.forEach((p, idx) => {
      const monument = createPortraitMonumentGroup(this.textures, this.isSoftwareGl);
      monument.group.position.set(p.pos[0], p.pos[1], p.pos[2]);
      monument.group.rotation.y = p.rotY;
      this.scene.add(monument.group);
      this.monuments.push(monument);
      this.mediaBindings.push({
        url: '',
        mediaType: 'image',
        texture: null,
        videoEl: null,
      });
      this.syncSlotMedia(idx, initialConfig.slots[idx]);
    });

    // Two composite brass memorial lanterns grounded on the dais
    const lanternPositions: [number, number, number][] = [
      [-1.08, 0.032, 1.25],
      [1.15, 0.032, -1.3],
    ];
    lanternPositions.forEach((lp) => {
      const lantern = createBrassLanternGroup(this.textures, this.isSoftwareGl);
      lantern.group.position.set(lp[0], lp[1], lp[2]);
      this.scene.add(lantern.group);
      this.lanterns.push(lantern);
    });

    // Composite ceramic olive-branch keepsake vase grounded beside the opening monument
    const vase = createBotanicalVaseGroup(this.textures);
    vase.position.set(1.06, 0.032, 1.22);
    this.scene.add(vase);

    // Floating gentle golden dust motes (InstancedMesh > 20 items)
    const particleCount = 52;
    const dustGeo = new THREE.PlaneGeometry(0.055, 0.055);
    const dustMat = new THREE.MeshBasicMaterial({
      map: this.textures.bokehDustMap,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    this.dustInstanced = new THREE.InstancedMesh(dustGeo, dustMat, particleCount);
    this.dustInstanced.frustumCulled = false;
    for (let i = 0; i < particleCount; i++) {
      this.dustParticles.push({
        baseX: (Math.random() - 0.5) * 8.5,
        baseY: 0.4 + Math.random() * 3.4,
        baseZ: (Math.random() - 0.5) * 7.5,
        speed: 0.2 + Math.random() * 0.35,
        phase: Math.random() * Math.PI * 2,
        scale: 0.65 + Math.random() * 1.15,
      });
    }
    this.scene.add(this.dustInstanced);

    this.applyAtmosphere(initialConfig.atmosphere);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    window.addEventListener('resize', this.handleResize);
    this.startLoop();
  }

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.onContextLostCb?.(true);
  };

  private handleContextRestored = (): void => {
    this.onContextLostCb?.(false);
  };

  public handleResize = (): void => {
    if (this.disposed || this.isExporting) return;
    const width = Math.max(this.container.clientWidth, 320);
    const height = Math.max(this.container.clientHeight, 320);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  public setPlaybackState(playing: boolean, time: number): void {
    this.isPlaying = playing;
    this.currentTime = time;
    this.mediaBindings.forEach((b) => {
      if (b.videoEl) {
        if (playing) {
          void b.videoEl.play().catch(() => undefined);
        } else {
          b.videoEl.pause();
        }
      }
    });
  }

  public setTimelineTime(time: number): void {
    this.currentTime = time;
  }

  public setViewMode(mode: StageViewMode): void {
    this.viewMode = mode;
    this.controls.enabled = mode === 'orbit_3d';
    if (mode === 'portrait_9_16') {
      this.userControllingOrbit = false;
    }
  }

  public updateFromConfig(config: TemplateConfig): void {
    if (config.atmosphere !== this.atmosphere) {
      this.applyAtmosphere(config.atmosphere);
    }
    config.slots.forEach((slot, idx) => {
      if (idx < this.monuments.length) {
        this.syncSlotMedia(idx, slot);
      }
    });
  }

  private applyAtmosphere(preset: AtmospherePreset): void {
    this.atmosphere = preset;
    if (preset === 'golden_dusk') {
      _scratchColor.setHex(0x17120e);
      this.scene.background = _scratchColor.clone();
      (this.scene.fog as THREE.FogExp2).color.setHex(0x17120e);
      (this.scene.fog as THREE.FogExp2).density = 0.074;
      this.keyLight.color.setHex(0xffdfb8);
      this.keyLight.intensity = 2.35;
      this.hemiLight.color.setHex(0xc9d6ea);
      this.hemiLight.groundColor.setHex(0x3b2a1e);
      this.rimLight.color.setHex(0xffbe7d);
      this.renderer.toneMappingExposure = 1.08;
    } else if (preset === 'candlelight') {
      _scratchColor.setHex(0x110c09);
      this.scene.background = _scratchColor.clone();
      (this.scene.fog as THREE.FogExp2).color.setHex(0x110c09);
      (this.scene.fog as THREE.FogExp2).density = 0.088;
      this.keyLight.color.setHex(0xffc38a);
      this.keyLight.intensity = 1.85;
      this.hemiLight.color.setHex(0x8fa3c4);
      this.hemiLight.groundColor.setHex(0x2d1d12);
      this.rimLight.color.setHex(0xff9f55);
      this.renderer.toneMappingExposure = 1.02;
    } else {
      // morning_mist
      _scratchColor.setHex(0x232120);
      this.scene.background = _scratchColor.clone();
      (this.scene.fog as THREE.FogExp2).color.setHex(0x232120);
      (this.scene.fog as THREE.FogExp2).density = 0.065;
      this.keyLight.color.setHex(0xfff1dc);
      this.keyLight.intensity = 2.45;
      this.hemiLight.color.setHex(0xdce6f2);
      this.hemiLight.groundColor.setHex(0x4a423a);
      this.rimLight.color.setHex(0xffe1be);
      this.renderer.toneMappingExposure = 1.14;
    }
  }

  private applyWarmthTone(mat: THREE.MeshStandardMaterial, tone: WarmthTone): void {
    if (tone === 'archival') {
      mat.color.setHex(0xf2e3cf);
      mat.emissive.setHex(0x251a12);
      mat.emissiveIntensity = 0.25;
    } else if (tone === 'natural') {
      mat.color.setHex(0xffffff);
      mat.emissive.setHex(0x1f1d1b);
      mat.emissiveIntensity = 0.22;
    } else {
      mat.color.setHex(0xffe9d0);
      mat.emissive.setHex(0x291c11);
      mat.emissiveIntensity = 0.27;
    }
  }

  private syncSlotMedia(index: number, slot: MemorySlot): void {
    const monument = this.monuments[index];
    const binding = this.mediaBindings[index];
    if (!monument || !binding) return;

    this.applyWarmthTone(monument.photoMaterial, slot.warmthTone);

    if (binding.url === slot.mediaUrl && binding.mediaType === slot.mediaType) {
      return;
    }

    // Cleanup old texture/video
    if (binding.videoEl) {
      binding.videoEl.pause();
      binding.videoEl.removeAttribute('src');
      binding.videoEl.load();
      binding.videoEl = null;
    }
    if (binding.texture) {
      binding.texture.dispose();
      binding.texture = null;
    }

    binding.url = slot.mediaUrl;
    binding.mediaType = slot.mediaType;

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();

    if (slot.mediaType === 'video') {
      const video = document.createElement('video');
      video.src = slot.mediaUrl;
      video.crossOrigin = 'anonymous';
      video.loop = true;
      video.muted = true;
      video.playsInline = true;
      video.addEventListener('loadedmetadata', () => {
        if (this.disposed) return;
        const vTex = new THREE.VideoTexture(video);
        vTex.colorSpace = THREE.SRGBColorSpace;
        vTex.anisotropy = maxAniso;
        applyCoverFit(vTex, video.videoWidth || 1080, video.videoHeight || 1440);
        binding.texture = vTex;
        monument.photoMaterial.map = vTex;
        monument.photoMaterial.needsUpdate = true;
        if (this.isPlaying) {
          void video.play().catch(() => undefined);
        }
      });
      binding.videoEl = video;
      void video.load();
    } else {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (this.disposed) return;
        const tex = new THREE.Texture(img);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = maxAniso;
        tex.generateMipmaps = true;
        applyCoverFit(tex, img.naturalWidth || 900, img.naturalHeight || 1200);
        binding.texture = tex;
        monument.photoMaterial.map = tex;
        monument.photoMaterial.needsUpdate = true;
      };
      img.src = slot.mediaUrl;
    }
  }

  /**
   * Computes exact choreographed camera position & look-at target for t in [0..60s]
   * with gentle, natural optical movement and zero jarring jumps.
   */
  private evaluateCameraChoreography(
    t: number,
    outPos: THREE.Vector3,
    outTarget: THREE.Vector3,
  ): void {
    if (t < 10.0) {
      // 10s Introduction: calm slow dolly-in to Slot 0 opening portrait
      const p = smoothstep(0.0, 10.0, t);
      outPos.set(
        THREE.MathUtils.lerp(0.24, 0.0, p),
        THREE.MathUtils.lerp(2.04, 1.9, p),
        THREE.MathUtils.lerp(5.25, 3.65, p),
      );
      outTarget.set(0.0, THREE.MathUtils.lerp(1.82, 1.88, p), 1.4);
    } else if (t < 16.6) {
      // Story 1 (10 - 16.6s): gentle arc glide to Left Remembered Monument
      const enter = smoothstep(10.0, 12.2, t);
      const drift = smoothstep(12.2, 16.6, t);
      const startPosX = 0.0;
      const startPosY = 1.9;
      const startPosZ = 3.65;

      const focusPosX = THREE.MathUtils.lerp(-1.58, -1.78, drift);
      const focusPosY = THREE.MathUtils.lerp(1.94, 1.88, drift);
      const focusPosZ = THREE.MathUtils.lerp(2.05, 1.68, drift);

      outPos.set(
        THREE.MathUtils.lerp(startPosX, focusPosX, enter),
        THREE.MathUtils.lerp(startPosY, focusPosY, enter),
        THREE.MathUtils.lerp(startPosZ, focusPosZ, enter),
      );
      outTarget.set(
        THREE.MathUtils.lerp(0.0, -2.35, enter),
        1.88,
        THREE.MathUtils.lerp(1.4, -0.35, enter),
      );
    } else if (t < 23.3) {
      // Story 2 (16.6 - 23.3s): gentle pan to Center Living Monument
      const enter = smoothstep(16.6, 18.8, t);
      const drift = smoothstep(18.8, 23.3, t);

      const focusPosX = THREE.MathUtils.lerp(-0.14, 0.14, drift);
      const focusPosY = THREE.MathUtils.lerp(1.92, 1.89, drift);
      const focusPosZ = THREE.MathUtils.lerp(0.85, 0.52, drift);

      outPos.set(
        THREE.MathUtils.lerp(-1.78, focusPosX, enter),
        THREE.MathUtils.lerp(1.88, focusPosY, enter),
        THREE.MathUtils.lerp(1.68, focusPosZ, enter),
      );
      outTarget.set(
        THREE.MathUtils.lerp(-2.35, 0.0, enter),
        1.88,
        THREE.MathUtils.lerp(-0.35, -1.65, enter),
      );
    } else if (t < 30.0) {
      // Story 3 (23.3 - 30.0s): gentle arc to Right Combined Generations Monument
      const enter = smoothstep(23.3, 25.5, t);
      const drift = smoothstep(25.5, 30.0, t);

      const focusPosX = THREE.MathUtils.lerp(1.58, 1.78, drift);
      const focusPosY = THREE.MathUtils.lerp(1.92, 1.89, drift);
      const focusPosZ = THREE.MathUtils.lerp(2.05, 1.68, drift);

      outPos.set(
        THREE.MathUtils.lerp(0.14, focusPosX, enter),
        THREE.MathUtils.lerp(1.89, focusPosY, enter),
        THREE.MathUtils.lerp(0.52, focusPosZ, enter),
      );
      outTarget.set(
        THREE.MathUtils.lerp(0.0, 2.35, enter),
        1.88,
        THREE.MathUtils.lerp(-1.65, -0.35, enter),
      );
    } else {
      // 30s Ending Sequence (30 - 60s): serene pull-back uniting all 4 frames together
      const pull = smoothstep(30.0, 42.0, t);
      const settle = smoothstep(42.0, 60.0, t);

      const midX = THREE.MathUtils.lerp(1.78, 0.0, pull);
      const midY = THREE.MathUtils.lerp(1.89, 2.42, pull);
      const midZ = THREE.MathUtils.lerp(1.68, 5.95, pull);

      outPos.set(
        THREE.MathUtils.lerp(midX, -0.18, settle),
        THREE.MathUtils.lerp(midY, 2.68, settle),
        THREE.MathUtils.lerp(midZ, 6.75, settle),
      );
      outTarget.set(
        THREE.MathUtils.lerp(2.35, 0.0, pull),
        THREE.MathUtils.lerp(1.88, 1.72, pull),
        THREE.MathUtils.lerp(-0.35, -0.1, pull),
      );
    }
  }

  private updateAnimatedProps(elapsedSec: number, dt: number): void {
    // Gentle candle flame breath & warm light flicker
    this.lanterns.forEach((lantern, idx) => {
      const flicker =
        1 +
        Math.sin(elapsedSec * 5.2 + idx * 1.9) * 0.06 +
        Math.sin(elapsedSec * 11.4 + idx) * 0.03;
      lantern.flameMesh.scale.set(1, flicker, 1);
      lantern.pointLight.intensity = 1.25 * flicker;
    });

    // Peaceful floating dust motes
    for (let i = 0; i < this.dustParticles.length; i++) {
      const p = this.dustParticles[i];
      const yOffset = Math.sin(elapsedSec * p.speed + p.phase) * 0.28;
      const xOffset = Math.cos(elapsedSec * p.speed * 0.65 + p.phase) * 0.18;
      _scratchPos.set(p.baseX + xOffset, p.baseY + yOffset, p.baseZ);
      _scratchQuat.copy(this.camera.quaternion);
      _scratchScale.setScalar(p.scale);
      _scratchMatrix.compose(_scratchPos, _scratchQuat, _scratchScale);
      this.dustInstanced.setMatrixAt(i, _scratchMatrix);
    }
    this.dustInstanced.instanceMatrix.needsUpdate = true;

    // Choreographed camera update unless user manually dragged OrbitControls
    if (this.viewMode === 'portrait_9_16' || !this.userControllingOrbit) {
      this.evaluateCameraChoreography(this.currentTime, _scratchPos, _scratchTarget);
      const dampAlpha = 1 - Math.exp(-5.2 * Math.min(dt, 0.1));
      this.camera.position.lerp(_scratchPos, dampAlpha);
      this.controls.target.lerp(_scratchTarget, dampAlpha);
      this.camera.lookAt(this.controls.target);
    } else {
      this.controls.update();
    }
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      const dt = Math.min((now - this.lastClockMs) / 1000, 0.1);
      this.lastClockMs = now;

      if (!this.isExporting) {
        this.updateAnimatedProps(now / 1000, dt);
        this.renderer.render(this.scene, this.camera);
      }

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };
    tick();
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

  /**
   * Captures a high-resolution 1080x1920 vertical 9:16 video with Web Audio soundtrack
   * and returns the recorded Blob ready for download & CapCut/TikTok sharing.
   */
  public async exportVerticalVideo(options: {
    config: TemplateConfig;
    audioStream: MediaStream | null;
    onProgress: (progress01: number, currentSec: number) => void;
    onFrameTime: (sec: number) => void;
    abortSignal: AbortSignal;
  }): Promise<Blob> {
    const { config, audioStream, onProgress, onFrameTime, abortSignal } = options;

    this.isExporting = true;
    const exportW = 1080;
    const exportH = 1920;

    const compCanvas = document.createElement('canvas');
    compCanvas.width = exportW;
    compCanvas.height = exportH;
    const compCtx = compCanvas.getContext('2d')!;

    // Temporarily configure renderer buffer to crisp 1080x1920 (without mutating CSS display size)
    const prevPixelRatio = this.renderer.getPixelRatio();
    const prevAspect = this.camera.aspect;

    this.renderer.setPixelRatio(1);
    this.renderer.setSize(exportW, exportH, false);
    this.camera.aspect = exportW / exportH;
    this.camera.updateProjectionMatrix();

    // Combine 1080x1920 video stream + procedural Web Audio stream
    const videoStream = compCanvas.captureStream(30);
    const combinedStream = new MediaStream();
    videoStream.getVideoTracks().forEach((tr) => combinedStream.addTrack(tr));
    if (audioStream) {
      audioStream.getAudioTracks().forEach((tr) => combinedStream.addTrack(tr));
    }

    const mimeCandidates = [
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm',
      'video/mp4',
    ];
    const chosenMime =
      mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';

    const recorder = new MediaRecorder(
      combinedStream,
      chosenMime
        ? { mimeType: chosenMime, videoBitsPerSecond: 8_000_000 }
        : { videoBitsPerSecond: 8_000_000 },
    );

    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    const stoppedPromise = new Promise<Blob>((resolve, reject) => {
      recorder.onstop = () => {
        resolve(new Blob(chunks, { type: chosenMime || 'video/webm' }));
      };
      recorder.onerror = () => reject(new Error('Video recording failed.'));
    });

    const totalSec = TIMELINE_DURATIONS.TOTAL;
    const startWall = performance.now();

    recorder.start(250);

    try {
      await new Promise<void>((resolve, reject) => {
        const renderStep = () => {
          if (abortSignal.aborted) {
            reject(new DOMException('Export cancelled', 'AbortError'));
            return;
          }
          const elapsed = (performance.now() - startWall) / 1000;
          const clamped = Math.min(elapsed, totalSec);

          this.currentTime = clamped;
          onFrameTime(clamped);

          // Snap camera cleanly along choreography during export
          this.evaluateCameraChoreography(clamped, _scratchPos, _scratchTarget);
          this.camera.position.copy(_scratchPos);
          this.controls.target.copy(_scratchTarget);
          this.camera.lookAt(this.controls.target);

          // Update particles & candle flame gently
          this.lanterns.forEach((lantern, idx) => {
            const flicker = 1 + Math.sin(clamped * 5.2 + idx * 1.9) * 0.06;
            lantern.flameMesh.scale.set(1, flicker, 1);
            lantern.pointLight.intensity = 1.25 * flicker;
          });
          for (let i = 0; i < this.dustParticles.length; i++) {
            const p = this.dustParticles[i];
            const yOffset = Math.sin(clamped * p.speed + p.phase) * 0.28;
            const xOffset = Math.cos(clamped * p.speed * 0.65 + p.phase) * 0.18;
            _scratchPos.set(p.baseX + xOffset, p.baseY + yOffset, p.baseZ);
            _scratchQuat.copy(this.camera.quaternion);
            _scratchScale.setScalar(p.scale);
            _scratchMatrix.compose(_scratchPos, _scratchQuat, _scratchScale);
            this.dustInstanced.setMatrixAt(i, _scratchMatrix);
          }
          this.dustInstanced.instanceMatrix.needsUpdate = true;

          this.renderer.render(this.scene, this.camera);
          compCtx.clearRect(0, 0, exportW, exportH);
          compCtx.drawImage(this.renderer.domElement, 0, 0, exportW, exportH);
          drawMemoryOverlayToCanvas(compCtx, exportW, exportH, clamped, config);

          onProgress(clamped / totalSec, clamped);

          if (elapsed >= totalSec) {
            resolve();
          } else {
            window.setTimeout(renderStep, 33);
          }
        };
        renderStep();
      });
    } finally {
      if (recorder.state !== 'inactive') {
        recorder.stop();
      }
      // Restore viewport renderer size cleanly
      this.renderer.setPixelRatio(prevPixelRatio);
      this.camera.aspect = prevAspect;
      this.camera.updateProjectionMatrix();
      const w = Math.max(this.container.clientWidth, 320);
      const h = Math.max(this.container.clientHeight, 320);
      this.renderer.setSize(w, h);
      this.isExporting = false;
    }

    return stoppedPromise;
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);

    this.renderer.domElement.removeEventListener(
      'webglcontextlost',
      this.handleContextLost,
    );
    this.renderer.domElement.removeEventListener(
      'webglcontextrestored',
      this.handleContextRestored,
    );

    this.mediaBindings.forEach((b) => {
      if (b.videoEl) {
        b.videoEl.pause();
        b.videoEl.removeAttribute('src');
      }
      if (b.texture) b.texture.dispose();
    });

    Object.values(this.textures).forEach((t) => t.dispose());
    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });
    this.controls.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
