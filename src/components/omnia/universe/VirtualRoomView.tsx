import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Box, ChevronDown, ChevronUp, Lamp, Moon, Sparkles, Sun, Sunset } from 'lucide-react';
import { useUniverse } from '../../../context/OmniaUniverseContext';
import { VirtualRoomConfig } from '../../../types/omniaUniverse';

const CAMERA_PRESETS: Record<
  VirtualRoomConfig['cameraPreset'],
  { pos: [number, number, number]; target: [number, number, number]; label: string }
> = {
  overview: { pos: [5.4, 3.8, 5.8], target: [0, 0.9, 0], label: 'Overview' },
  desk: { pos: [1.9, 2.2, 2.7], target: [0, 1.05, -1.2], label: 'Study Desk' },
  bookshelf: { pos: [1.6, 2.1, 2.2], target: [-2.15, 1.4, -0.5], label: 'Bookshelf' },
  window: { pos: [-1.1, 2.3, 2.8], target: [0.3, 1.8, -2.5], label: 'Window View' },
};

const TIME_PALETTES: Record<
  VirtualRoomConfig['timeOfDay'],
  { sky: string; sunColor: number; sunIntensity: number; hemiIntensity: number; fogHex: number; label: string }
> = {
  morning: { sky: '#93c5fd', sunColor: 0xfff3d6, sunIntensity: 1.85, hemiIntensity: 0.9, fogHex: 0xdbeafe, label: 'Morning' },
  afternoon: { sky: '#38bdf8', sunColor: 0xffffff, sunIntensity: 2.15, hemiIntensity: 1.05, fogHex: 0xe0f2fe, label: 'Afternoon' },
  sunset: { sky: '#fb7185', sunColor: 0xff8c42, sunIntensity: 1.65, hemiIntensity: 0.72, fogHex: 0x4c1d95, label: 'Sunset' },
  night: { sky: '#0f172a', sunColor: 0x93c5fd, sunIntensity: 0.48, hemiIntensity: 0.35, fogHex: 0x090d1b, label: 'Night' },
};

function isSoftwareWebGL(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
    return /SwiftShader|llvmpipe|Software Rasterizer|Microsoft Basic Render/i.test(renderer);
  } catch {
    return false;
  }
}

export const VirtualRoomView: React.FC = () => {
  const { universe, setUniverse } = useUniverse();
  const room = universe.virtualRoom;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [hudCollapsed, setHudCollapsed] = useState(false);
  const [inspectedText, setInspectedText] = useState('Click furniture in the 3D room to inspect your personal study sanctuary.');

  const presetTargetRef = useRef(CAMERA_PRESETS[room.cameraPreset]);
  const animCameraRef = useRef(false);
  const lampLightRef = useRef<THREE.PointLight | null>(null);
  const lampBulbMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const sunLightRef = useRef<THREE.DirectionalLight | null>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight | null>(null);
  const windowPaneMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rugMatRef = useRef<THREE.MeshStandardMaterial | null>(null);

  const updateRoom = (patch: Partial<VirtualRoomConfig>) => {
    setUniverse((prev) => ({ ...prev, virtualRoom: { ...prev.virtualRoom, ...patch } }));
  };

  useEffect(() => {
    presetTargetRef.current = CAMERA_PRESETS[room.cameraPreset];
    animCameraRef.current = true;
  }, [room.cameraPreset]);

  useEffect(() => {
    if (lampLightRef.current) {
      lampLightRef.current.intensity = room.deskLampOn ? 4.2 : 0;
    }
    if (lampBulbMatRef.current) {
      lampBulbMatRef.current.emissiveIntensity = room.deskLampOn ? 2.4 : 0.05;
    }
  }, [room.deskLampOn]);

  useEffect(() => {
    const pal = TIME_PALETTES[room.timeOfDay];
    if (sunLightRef.current) {
      sunLightRef.current.color.setHex(pal.sunColor);
      sunLightRef.current.intensity = pal.sunIntensity;
    }
    if (hemiLightRef.current) {
      hemiLightRef.current.intensity = pal.hemiIntensity;
    }
    if (windowPaneMatRef.current) {
      windowPaneMatRef.current.color.set(pal.sky);
      windowPaneMatRef.current.emissive.set(pal.sky);
      windowPaneMatRef.current.emissiveIntensity = room.timeOfDay === 'night' ? 0.45 : 0.9;
    }
    if (sceneRef.current) {
      sceneRef.current.background = new THREE.Color(pal.fogHex);
    }
  }, [room.timeOfDay]);

  useEffect(() => {
    if (rugMatRef.current) {
      rugMatRef.current.color.set(room.accentHex);
    }
  }, [room.accentHex]);

  // Build & manage Three.js scene
  useEffect(() => {
    if (room.renderMode !== '3d') return;
    const host = containerRef.current;
    if (!host) return;

    const testCanvas = document.createElement('canvas');
    const gl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
    if (!gl) {
      setWebglUnavailable(true);
      return;
    }
    setWebglUnavailable(false);
    const softwareGl = isSoftwareWebGL(gl);

    const width = Math.max(320, host.clientWidth);
    const height = Math.max(360, host.clientHeight);

    const renderer = new THREE.WebGLRenderer({ antialias: !softwareGl, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, softwareGl ? 1 : 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = !softwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    sceneRef.current = scene;
    const initPal = TIME_PALETTES[room.timeOfDay];
    scene.background = new THREE.Color(initPal.fogHex);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.42;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 80);
    const initPreset = CAMERA_PRESETS[room.cameraPreset];
    camera.position.set(...initPreset.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.minDistance = 2.1;
    controls.maxDistance = 11.5;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.target.set(...initPreset.target);
    controls.update();

    // Lighting
    const hemi = new THREE.HemisphereLight(0xf8fafc, 0x475569, initPal.hemiIntensity);
    scene.add(hemi);
    hemiLightRef.current = hemi;

    const sun = new THREE.DirectionalLight(initPal.sunColor, initPal.sunIntensity);
    sun.position.set(4.5, 6.2, 4.2);
    if (!softwareGl) {
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.camera.near = 0.5;
      sun.shadow.camera.far = 20;
    }
    scene.add(sun);
    sunLightRef.current = sun;

    const disposables: Array<{ dispose: () => void }> = [envTarget, pmrem];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      disposables.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      disposables.push(m);
      return m;
    };

    const pickables: THREE.Object3D[] = [];
    const tagInspect = (obj: THREE.Object3D, message: string) => {
      obj.traverse((child) => {
        child.userData.inspectInfo = message;
      });
      pickables.push(obj);
    };

    // Floor + Walls + Rug
    const floorMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3f2e21, roughness: 0.72, metalness: 0.05 }));
    const floor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 0.16, 6.2)), floorMat);
    floor.position.set(0, -0.08, 0);
    floor.receiveShadow = true;
    scene.add(floor);

    const wallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.85 }));
    const backWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 3.6, 0.18)), wallMat);
    backWall.position.set(0, 1.8, -3.0);
    backWall.receiveShadow = true;
    scene.add(backWall);

    const leftWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 3.6, 6.2)), wallMat);
    leftWall.position.set(-3.5, 1.8, 0);
    leftWall.receiveShadow = true;
    scene.add(leftWall);

    const rugMat = trackMat(new THREE.MeshStandardMaterial({ color: room.accentHex, roughness: 0.92 }));
    rugMatRef.current = rugMat;
    const rug = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 0.03, 2.8)), rugMat);
    rug.position.set(0.2, 0.015, 0.35);
    rug.receiveShadow = true;
    scene.add(rug);

    // Window Group
    const windowGroup = new THREE.Group();
    const frameMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.35 }));
    const windowFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.3, 1.65, 0.12)), frameMat);
    const paneMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: initPal.sky,
        emissive: initPal.sky,
        emissiveIntensity: room.timeOfDay === 'night' ? 0.45 : 0.9,
        roughness: 0.15,
      })
    );
    windowPaneMatRef.current = paneMat;
    const pane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.05, 1.42)), paneMat);
    pane.position.z = 0.07;
    const mullionV = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 1.42, 0.04)), frameMat);
    mullionV.position.z = 0.08;
    const mullionH = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.05, 0.06, 0.04)), frameMat);
    mullionH.position.z = 0.08;
    windowGroup.add(windowFrame, pane, mullionV, mullionH);
    windowGroup.position.set(0.4, 2.0, -2.88);
    scene.add(windowGroup);
    tagInspect(windowGroup, `Window Outlook — Sky lit for ${initPal.label} atmosphere.`);

    // Composite Study Desk + Monitor + Books
    const deskGroup = new THREE.Group();
    const oakMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb47b48, roughness: 0.52 }));
    const metalMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.7 }));

    const tabletop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 0.1, 1.15)), oakMat);
    tabletop.position.y = 0.95;
    tabletop.castShadow = true;
    tabletop.receiveShadow = true;
    deskGroup.add(tabletop);

    for (const [lx, lz] of [
      [-1.15, -0.45],
      [1.15, -0.45],
      [-1.15, 0.45],
      [1.15, 0.45],
    ]) {
      const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.035, 0.94, 12)), metalMat);
      leg.position.set(lx, 0.47, lz);
      leg.castShadow = true;
      deskGroup.add(leg);
    }

    // Monitor
    const monStand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.25, 0.12)), metalMat);
    monStand.position.set(0, 1.12, -0.28);
    const monBezel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.12, 0.65, 0.05)), frameMat);
    monBezel.position.set(0, 1.48, -0.26);
    const screenMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x1d4ed8, emissiveIntensity: 0.65, roughness: 0.2 })
    );
    const screen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.02, 0.56)), screenMat);
    screen.position.set(0, 1.48, -0.23);
    const notebook = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.38, 0.035, 0.28)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7 }))
    );
    notebook.position.set(-0.62, 1.02, 0.12);
    deskGroup.add(monStand, monBezel, screen, notebook);
    deskGroup.position.set(0.35, 0, -1.65);
    scene.add(deskGroup);
    tagInspect(deskGroup, 'Study Desk & Display — Command station for deep focus & notebook drafting.');

    // Articulated Desk Lamp with Toggleable PointLight
    const lampGroup = new THREE.Group();
    const brassMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.28, metalness: 0.78 }));
    const lampBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.13, 0.15, 0.04, 18)), brassMat);
    const lampArm = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.48, 10)), brassMat);
    lampArm.position.set(0, 0.24, 0);
    const lampShade = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.16, 0.2, 18)), brassMat);
    lampShade.position.set(0.08, 0.45, 0.04);
    lampShade.rotation.z = -0.35;
    const bulbMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xfde047,
        emissiveIntensity: room.deskLampOn ? 2.4 : 0.05,
      })
    );
    lampBulbMatRef.current = bulbMat;
    const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.055, 14, 14)), bulbMat);
    bulb.position.set(0.08, 0.4, 0.04);

    const lampLight = new THREE.PointLight(0xffedd5, room.deskLampOn ? 4.2 : 0, 5.5, 1.8);
    lampLight.position.set(0.08, 0.36, 0.08);
    lampLightRef.current = lampLight;

    lampGroup.add(lampBase, lampArm, lampShade, bulb, lampLight);
    lampGroup.position.set(1.22, 1.02, -1.85);
    scene.add(lampGroup);
    tagInspect(lampGroup, 'Brass Desk Lamp — Toggle warm study illumination from the HUD.');

    // Chair
    const chairGroup = new THREE.Group();
    const cushionMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75 }));
    const seat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.66, 0.1, 0.62)), cushionMat);
    seat.position.y = 0.56;
    const back = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.64, 0.68, 0.1)), cushionMat);
    back.position.set(0, 0.92, 0.26);
    const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.055, 0.5, 12)), metalMat);
    post.position.y = 0.28;
    const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.04, 18)), metalMat);
    base.position.y = 0.03;
    chairGroup.add(seat, back, post, base);
    chairGroup.position.set(0.35, 0, -0.62);
    scene.add(chairGroup);

    // Tall Bookshelf + Books + Trophies
    const shelfGroup = new THREE.Group();
    const shelfBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 2.3, 1.8)), oakMat);
    shelfBack.position.set(-0.21, 0, 0);
    shelfBack.castShadow = true;
    const shelfSideL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 2.3, 0.06)), oakMat);
    shelfSideL.position.set(0, 0, -0.87);
    const shelfSideR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 2.3, 0.06)), oakMat);
    shelfSideR.position.set(0, 0, 0.87);
    const shelfTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 0.06, 1.8)), oakMat);
    shelfTop.position.set(0, 1.12, 0);
    shelfGroup.add(shelfBack, shelfSideL, shelfSideR, shelfTop);

    const bookColors = [0xef4444, 0x3b82f6, 0x10b981, 0xf59e0b, 0x8b5cf6, 0xec4899];
    for (let level = 0; level < 4; level++) {
      const plankY = -0.92 + level * 0.52;
      const plank = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.05, 1.72)), oakMat);
      plank.position.set(0.01, plankY, 0);
      shelfGroup.add(plank);

      for (let b = 0; b < 7; b++) {
        const bMat = trackMat(
          new THREE.MeshStandardMaterial({ color: bookColors[(level * 2 + b) % bookColors.length], roughness: 0.55 })
        );
        const bookH = 0.28 + ((b + level) % 3) * 0.05;
        const book = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, bookH, 0.09)), bMat);
        book.position.set(0.04, plankY + 0.025 + bookH / 2, -0.68 + b * 0.14);
        shelfGroup.add(book);
      }
    }
    // Collector gold trophy on top-right shelf
    const trophy = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 16, 16)), brassMat);
    trophy.position.set(0.06, 0.77, 0.56);
    shelfGroup.add(trophy);
    shelfGroup.position.set(-2.95, 1.15, -0.8);
    scene.add(shelfGroup);
    tagInspect(shelfGroup, `Personal Bookshelf & Collector Shelf — ${room.unlockedItems.length} unlocked keepsakes.`);

    // Potted Botanical Plant
    const plantGroup = new THREE.Group();
    const potMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.78 }));
    const leafMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.62 }));
    const pot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.16, 0.38, 16)), potMat);
    pot.position.y = 0.19;
    plantGroup.add(pot);
    for (let i = 0; i < 6; i++) {
      const leaf = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.14, 12, 12)), leafMat);
      const ang = (i / 6) * Math.PI * 2;
      leaf.scale.set(1.2, 0.7, 0.9);
      leaf.position.set(Math.cos(ang) * 0.15, 0.48 + (i % 2) * 0.12, Math.sin(ang) * 0.15);
      plantGroup.add(leaf);
    }
    plantGroup.position.set(2.3, 0, -2.15);
    scene.add(plantGroup);
    tagInspect(plantGroup, 'Botanical Corner Planter — Thriving indoor foliage.');

    // Raycast click handler
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downPt = { x: 0, y: 0 };

    const handlePointerDown = (e: PointerEvent) => {
      downPt = { x: e.clientX, y: e.clientY };
    };
    const handlePointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downPt.x, e.clientY - downPt.y);
      if (dist > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(pickables, true);
      if (hits.length > 0) {
        const msg = hits[0].object.userData.inspectInfo as string | undefined;
        if (msg) setInspectedText(msg);
      }
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(300, entry.contentRect.width);
        const h = Math.max(340, entry.contentRect.height);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(host);

    let rafId = 0;
    const targetVec = new THREE.Vector3();
    const posVec = new THREE.Vector3();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (animCameraRef.current) {
        const preset = presetTargetRef.current;
        posVec.set(...preset.pos);
        targetVec.set(...preset.target);
        camera.position.lerp(posVec, 0.08);
        controls.target.lerp(targetVec, 0.08);
        if (camera.position.distanceTo(posVec) < 0.04 && controls.target.distanceTo(targetVec) < 0.04) {
          animCameraRef.current = false;
        }
      }
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      controls.dispose();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [room.renderMode]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Digital Home & Virtual Study Room</h1>
          <p className="text-sm opacity-75">
            Interactive 3D WebGL personal environment (with 2D Cozy Isometric fallback), lighting shifts, desk lamp toggle, and keepsakes.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => updateRoom({ renderMode: room.renderMode === '3d' ? '2d' : '3d' })}
            className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <Box className="h-3.5 w-3.5" />
            {room.renderMode === '3d' ? 'Switch to 2D Cozy Room' : 'Switch to 3D WebGL Room'}
          </button>
        </div>
      </div>

      {/* Main Spatial Viewport */}
      <div className="relative overflow-hidden rounded-3xl border border-slate-500/25 bg-[var(--omnia-card)] shadow-xl backdrop-blur-xl">
        {room.renderMode === '3d' && !webglUnavailable ? (
          <div ref={containerRef} className="h-[480px] w-full sm:h-[540px]" />
        ) : (
          /* Clean 2D Cozy Isometric Room Alternative */
          <div
            className="flex h-[480px] w-full items-center justify-center p-6 sm:h-[540px]"
            style={{
              background:
                room.timeOfDay === 'night'
                  ? 'linear-gradient(180deg, #090d1b, #1e293b)'
                  : room.timeOfDay === 'sunset'
                    ? 'linear-gradient(180deg, #4c1d95, #fb7185)'
                    : 'linear-gradient(180deg, #0ea5e9, #dbeafe)',
            }}
          >
            <svg viewBox="0 0 640 360" className="h-full max-w-2xl drop-shadow-2xl">
              {/* Isometric floor & walls */}
              <polygon points="320,310 560,210 320,120 80,210" fill="#7c5434" stroke="#452715" strokeWidth="2" />
              <polygon points="80,210 320,120 320,25 80,105" fill="#e2e8f0" stroke="#cbd5e1" strokeWidth="2" />
              <polygon points="320,120 560,210 560,105 320,25" fill="#cbd5e1" stroke="#94a3b8" strokeWidth="2" />
              {/* Window */}
              <polygon
                points="390,110 495,148 495,88 390,52"
                fill={TIME_PALETTES[room.timeOfDay].sky}
                stroke="#1e293b"
                strokeWidth="4"
              />
              {/* Accent Rug */}
              <polygon points="320,268 450,218 320,172 190,218" fill={room.accentHex} opacity="0.85" />
              {/* Desk */}
              <polygon points="365,180 465,216 420,236 320,198" fill="#b47b48" stroke="#78350f" strokeWidth="2" />
              {/* Monitor */}
              <rect x="378" y="148" width="44" height="30" rx="4" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
              {/* Desk Lamp Glow */}
              {room.deskLampOn && <circle cx="442" cy="186" r="28" fill="#fde047" opacity="0.32" />}
              <circle cx="442" cy="184" r="6" fill={room.deskLampOn ? '#fde047' : '#64748b'} />
              {/* Plant */}
              <ellipse cx="220" cy="175" rx="18" ry="11" fill="#15803d" />
              <rect x="210" y="182" width="20" height="18" rx="4" fill="#c2410c" />
            </svg>
          </div>
        )}

        {/* Collapsible HUD */}
        <div className="pointer-events-auto absolute bottom-3 left-3 right-3 rounded-2xl border border-white/20 bg-slate-950/75 px-4 py-3 text-white backdrop-blur-xl">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs">
              <Sparkles className="h-3.5 w-3.5 text-sky-400" />
              <span>{webglUnavailable ? 'WebGL unavailable — displaying 2D Cozy Sanctuary.' : inspectedText}</span>
            </div>
            <button
              onClick={() => setHudCollapsed((c) => !c)}
              className="rounded-lg bg-white/10 p-1 hover:bg-white/20"
              aria-label="Toggle Room HUD"
            >
              {hudCollapsed ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
          </div>

          {!hudCollapsed && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-3 text-xs">
              {/* Camera Presets */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="opacity-70">Camera:</span>
                {(Object.keys(CAMERA_PRESETS) as Array<VirtualRoomConfig['cameraPreset']>).map((preset) => (
                  <button
                    key={preset}
                    onClick={() => updateRoom({ cameraPreset: preset })}
                    className={`rounded-lg px-2.5 py-1 font-semibold ${
                      room.cameraPreset === preset ? 'bg-blue-600 text-white' : 'bg-white/10 hover:bg-white/20'
                    }`}
                  >
                    {CAMERA_PRESETS[preset].label}
                  </button>
                ))}
              </div>

              {/* Time & Lamp */}
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    ['morning', Sun],
                    ['afternoon', Sun],
                    ['sunset', Sunset],
                    ['night', Moon],
                  ] as const
                ).map(([tod, Icon]) => (
                  <button
                    key={tod}
                    onClick={() => updateRoom({ timeOfDay: tod })}
                    className={`flex items-center gap-1 rounded-lg px-2.5 py-1 capitalize font-semibold ${
                      room.timeOfDay === tod ? 'bg-amber-500 text-slate-950' : 'bg-white/10 hover:bg-white/20'
                    }`}
                  >
                    <Icon className="h-3 w-3" /> {tod}
                  </button>
                ))}

                <button
                  onClick={() => updateRoom({ deskLampOn: !room.deskLampOn })}
                  className={`flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold ${
                    room.deskLampOn ? 'bg-yellow-400 text-slate-950' : 'bg-white/10'
                  }`}
                >
                  <Lamp className="h-3 w-3" /> {room.deskLampOn ? 'Lamp On' : 'Lamp Off'}
                </button>

                <label className="flex items-center gap-1.5 rounded-lg bg-white/10 px-2 py-0.5">
                  <span>Rug</span>
                  <input
                    type="color"
                    value={room.accentHex}
                    onChange={(e) => updateRoom({ accentHex: e.target.value })}
                    className="h-5 w-5 cursor-pointer border-0 bg-transparent p-0"
                  />
                </label>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Unlocked Room Keepsakes */}
      <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-4 backdrop-blur-xl">
        <div className="text-xs font-bold uppercase tracking-wide opacity-70">Unlocked Room Objects & Keepsakes</div>
        <div className="mt-2 flex flex-wrap gap-2">
          {room.unlockedItems.map((item) => (
            <span key={item} className="rounded-xl border border-slate-500/20 bg-slate-500/10 px-3 py-1.5 text-xs font-semibold">
              {item}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};
