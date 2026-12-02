import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { audioEngine } from '../../audio/audioEngine';
import { computeAudioBandEnergy } from '../../utils/omniaMotion';

interface ThreeAmbientBackdropProps {
  mode: 'liquid-glass-orb' | 'aurora-3d';
  accentHex: string;
  intensityPct: number;
  parallaxPct: number;
  soundReactive: boolean;
  soundSensitivity: number;
  hasAudioActive: boolean;
}

export const ThreeAmbientBackdrop: React.FC<ThreeAmbientBackdropProps> = ({
  mode,
  accentHex,
  intensityPct,
  parallaxPct,
  soundReactive,
  soundSensitivity,
  hasAudioActive,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const propsRef = useRef({
    mode,
    accentHex,
    intensityPct,
    parallaxPct,
    soundReactive,
    soundSensitivity,
    hasAudioActive,
  });
  propsRef.current = {
    mode,
    accentHex,
    intensityPct,
    parallaxPct,
    soundReactive,
    soundSensitivity,
    hasAudioActive,
  };

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2') || probe.getContext('webgl');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(42, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 100);
    camera.position.set(0, 0.3, 9.2);

    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x0f172a, 0.85);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff1e0, 1.8);
    key.position.set(5, 6, 6);
    scene.add(key);

    const rim = new THREE.DirectionalLight(0x38bdf8, 1.2);
    rim.position.set(-5, -3, 3);
    scene.add(rim);

    const cluster = new THREE.Group();
    cluster.position.set(2.4, 0.2, 0);
    scene.add(cluster);

    const knotGeo = new THREE.TorusKnotGeometry(1.35, 0.34, isSoftwareGl ? 64 : 110, isSoftwareGl ? 14 : 24);
    const knotMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(propsRef.current.accentHex || '#2563eb'),
      metalness: 0.25,
      roughness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      iridescence: 0.85,
      transparent: true,
      opacity: mode === 'aurora-3d' ? 0.55 : 0.78,
      transmission: isSoftwareGl ? 0 : 0.65,
      ior: 1.52,
      thickness: 1.2,
    });
    const knotMesh = new THREE.Mesh(knotGeo, knotMat);
    cluster.add(knotMesh);

    const haloGeo = new THREE.TorusGeometry(2.35, 0.045, 16, 64);
    const haloMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      metalness: 0.85,
      roughness: 0.16,
      clearcoat: 1.0,
    });
    const haloMesh = new THREE.Mesh(haloGeo, haloMat);
    haloMesh.rotation.x = Math.PI / 3;
    cluster.add(haloMesh);

    const orbGeo = new THREE.SphereGeometry(0.32, 24, 24);
    const orbMat = new THREE.MeshPhysicalMaterial({
      color: 0xf59e0b,
      metalness: 0.9,
      roughness: 0.12,
      clearcoat: 1.0,
    });
    const satA = new THREE.Mesh(orbGeo, orbMat);
    satA.position.set(2.35, 0, 0);
    cluster.add(satA);

    const satB = new THREE.Mesh(orbGeo, haloMat);
    satB.scale.setScalar(0.68);
    satB.position.set(-2.1, 0.6, 0.4);
    cluster.add(satB);

    // Instanced subtle crystalline nodes (zero draw-call bloat)
    const shardGeo = new THREE.OctahedronGeometry(0.11, 0);
    const shardMat = new THREE.MeshStandardMaterial({
      color: 0x93c5fd,
      roughness: 0.2,
      metalness: 0.7,
      transparent: true,
      opacity: 0.48,
    });
    const shardCount = 32;
    const shards = new THREE.InstancedMesh(shardGeo, shardMat, shardCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < shardCount; i++) {
      const a = (i / shardCount) * Math.PI * 2;
      const rad = 2.9 + (i % 4) * 0.65;
      dummy.position.set(Math.cos(a) * rad - 0.6, Math.sin(a * 1.4) * 1.9, ((i % 5) - 2) * 0.6);
      dummy.rotation.set(i * 0.3, i * 0.5, 0);
      dummy.scale.setScalar(0.75 + (i % 3) * 0.25);
      dummy.updateMatrix();
      shards.setMatrixAt(i, dummy.matrix);
    }
    shards.computeBoundingSphere();
    scene.add(shards);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const pointer = { x: 0, y: 0 };
    const onPointerMove = (e: MouseEvent) => {
      pointer.x = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      pointer.y = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    };
    const onResize = () => {
      camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('mousemove', onPointerMove, { passive: true });
    window.addEventListener('resize', onResize);

    let frameId = 0;
    let disposed = false;
    const startMs = performance.now();
    let prevMs = startMs;

    const afterDraw = (cb: () => void) => {
      try {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (!gl.fenceSync) {
          frameId = window.setTimeout(cb, 85);
          return;
        }
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 8);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 85);
          }
        };
        frameId = window.setTimeout(poll, 8);
      } catch {
        frameId = window.setTimeout(cb, 90);
      }
    };

    const tick = () => {
      if (disposed) return;
      const nowMs = performance.now();
      const dt = Math.min(0.1, Math.max(0.001, (nowMs - prevMs) / 1000));
      prevMs = nowMs;
      const t = (nowMs - startMs) / 1000;
      const cfg = propsRef.current;
      const speed = 0.28 * Math.max(0.2, cfg.intensityPct / 100);
      const pxScale = (cfg.parallaxPct / 100) * 1.15;

      let audioScale = 1;
      if (cfg.soundReactive && cfg.hasAudioActive) {
        const bars = audioEngine.getFrequencyBars(24);
        const energy = computeAudioBandEnergy(bars, cfg.soundSensitivity);
        audioScale = 1 + energy.bass * 0.24;
      }

      knotMesh.rotation.y += dt * speed;
      knotMesh.rotation.x += dt * speed * 0.55;
      knotMesh.scale.setScalar(audioScale);

      haloMesh.rotation.z += dt * speed * 0.9;
      satA.position.set(Math.cos(t * 0.65) * 2.35, Math.sin(t * 0.65) * 0.45, Math.sin(t * 0.65) * 0.8);
      satB.position.set(Math.cos(-t * 0.45) * 2.0, Math.cos(t * 0.5) * 0.9, Math.sin(-t * 0.45) * 0.9);
      shards.rotation.y = t * 0.06;

      const targetCamX = pointer.x * pxScale;
      const targetCamY = 0.3 - pointer.y * pxScale * 0.65 - Math.min(1.4, (window.scrollY || 0) * 0.0012);
      camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamX, 4, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamY, 4, dt);
      camera.lookAt(0.7, 0, 0);

      renderer.render(scene, camera);
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('mousemove', onPointerMove);
      window.removeEventListener('resize', onResize);
      knotGeo.dispose();
      knotMat.dispose();
      haloGeo.dispose();
      haloMat.dispose();
      orbGeo.dispose();
      orbMat.dispose();
      shardGeo.dispose();
      shardMat.dispose();
      envTarget.dispose();
      renderer.dispose();
      container.innerHTML = '';
    };
  }, [mode]);

  return (
    <div
      ref={hostRef}
      data-testid="three-ambient-backdrop"
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none opacity-80"
    />
  );
};
