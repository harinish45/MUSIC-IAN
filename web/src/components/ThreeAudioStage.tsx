import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Camera, Eye, Sparkles, Waves } from 'lucide-react';
import { synthEngine } from '../audio/synthEngine';

type CameraPreset = 'orbit' | 'terrain' | 'core';
type VisualPalette = 'harmonic' | 'amber' | 'emerald';

interface ThreeAudioStageProps {
  bpm: number;
  activeChordLabel: string;
  scaleLabel: string;
  isPlaying: boolean;
}

const PALETTES: Record<
  VisualPalette,
  { low: THREE.Color; mid: THREE.Color; high: THREE.Color; knot: number; emissive: number }
> = {
  harmonic: {
    low: new THREE.Color('#0f172a'),
    mid: new THREE.Color('#22d3ee'),
    high: new THREE.Color('#f59e0b'),
    knot: 0x38bdf8,
    emissive: 0x0ea5e9
  },
  amber: {
    low: new THREE.Color('#1c1917'),
    mid: new THREE.Color('#f59e0b'),
    high: new THREE.Color('#f43f5e'),
    knot: 0xf59e0b,
    emissive: 0xd97706
  },
  emerald: {
    low: new THREE.Color('#061a18'),
    mid: new THREE.Color('#10b981'),
    high: new THREE.Color('#a7f3d0'),
    knot: 0x34d399,
    emissive: 0x059669
  }
};

export function ThreeAudioStage({ bpm, activeChordLabel, scaleLabel, isPlaying }: ThreeAudioStageProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('orbit');
  const [palette, setPalette] = useState<VisualPalette>('harmonic');
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) {
      return false;
    }
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [webglError, setWebglError] = useState<string | null>(null);
  const [hudStats, setHudStats] = useState({ peakHz: 0, rmsPercent: 0, voices: 0 });

  const presetRef = useRef<CameraPreset>(cameraPreset);
  const paletteRef = useRef<VisualPalette>(palette);
  const reducedMotionRef = useRef<boolean>(reducedMotion);
  const bpmRef = useRef<number>(bpm);

  useEffect(() => {
    presetRef.current = cameraPreset;
  }, [cameraPreset]);

  useEffect(() => {
    paletteRef.current = palette;
  }, [palette]);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    bpmRef.current = bpm;
  }, [bpm]);

  useEffect(() => {
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!media) {
      return;
    }
    const listener = (event: MediaQueryListEvent) => setReducedMotion(event.matches);
    media.addEventListener('change', listener);
    return () => media.removeEventListener('change', listener);
  }, []);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) {
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      setWebglError('WebGL unavailable in this browser context. Audio synthesis remains active.');
      return;
    }

    const width = Math.max(container.clientWidth, 300);
    const height = Math.max(container.clientHeight, 240);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x05070d, 0.032);

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 140);
    camera.position.set(0, 8.8, 15.5);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxDistance = 30;
    controls.minDistance = 5;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.target.set(0, 1.4, 0);

    // Lighting
    const ambient = new THREE.AmbientLight(0x94a3b8, 0.75);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0x38bdf8, 2.2);
    keyLight.position.set(8, 14, 10);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0xf59e0b, 3.4, 38);
    rimLight.position.set(-7, 6, -6);
    scene.add(rimLight);

    // 1. Audio-Reactive Frequency Terrain
    const terrainGeo = new THREE.PlaneGeometry(24, 24, 52, 52);
    terrainGeo.rotateX(-Math.PI / 2);
    const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
    const baseTerrainY = new Float32Array(posAttr.count);
    const colors = new Float32Array(posAttr.count * 3);
    terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const terrainMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      wireframe: true,
      roughness: 0.35,
      metalness: 0.45
    });
    const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    terrainMesh.position.y = -2.1;
    scene.add(terrainMesh);

    // Subtle solid under-plane for depth
    const basePlaneGeo = new THREE.PlaneGeometry(24, 24, 1, 1);
    basePlaneGeo.rotateX(-Math.PI / 2);
    const basePlaneMat = new THREE.MeshBasicMaterial({
      color: 0x050811,
      transparent: true,
      opacity: 0.75
    });
    const basePlane = new THREE.Mesh(basePlaneGeo, basePlaneMat);
    basePlane.position.y = -2.35;
    scene.add(basePlane);

    // 2. Harmonic Torus Knot Centerpiece
    const knotGeo = new THREE.TorusKnotGeometry(1.85, 0.46, 150, 24, 2, 3);
    const knotMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.45,
      roughness: 0.22,
      metalness: 0.78
    });
    const knotMesh = new THREE.Mesh(knotGeo, knotMat);
    knotMesh.position.set(0, 2.2, 0);
    scene.add(knotMesh);

    const knotWireMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      wireframe: true,
      transparent: true,
      opacity: 0.16
    });
    const knotWire = new THREE.Mesh(knotGeo, knotWireMat);
    knotWire.scale.setScalar(1.03);
    knotMesh.add(knotWire);

    // 3. Orbiting Harmonic Spectrum Ring (64 nodes)
    const ringGroup = new THREE.Group();
    ringGroup.position.set(0, 2.2, 0);
    scene.add(ringGroup);

    const barGeo = new THREE.BoxGeometry(0.14, 0.4, 0.14);
    const barMat = new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x0284c7,
      emissiveIntensity: 0.6,
      roughness: 0.25,
      metalness: 0.6
    });
    const ringCount = 48;
    const ringBars: THREE.Mesh[] = [];
    for (let i = 0; i < ringCount; i++) {
      const bar = new THREE.Mesh(barGeo, barMat);
      const angle = (i / ringCount) * Math.PI * 2;
      const radius = 4.6;
      bar.position.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
      bar.rotation.y = -angle;
      ringGroup.add(bar);
      ringBars.push(bar);
    }

    const tempColor = new THREE.Color();
    const targetCamPos = new THREE.Vector3();
    let lastPreset: CameraPreset = presetRef.current;
    let frameId = 0;
    let lastHudUpdate = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      frameId = window.requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();
      const bins = synthEngine.sampleFrequencyData();
      const telemetry = synthEngine.getTelemetry();
      const pal = PALETTES[paletteRef.current];
      const reduce = reducedMotionRef.current;

      // Aggregate bass, mid, treble + peak bin
      let sumSq = 0;
      let peakVal = 0;
      let peakIdx = 0;
      for (let i = 0; i < bins.length; i++) {
        const v = bins[i] / 255;
        sumSq += v * v;
        if (bins[i] > peakVal) {
          peakVal = bins[i];
          peakIdx = i;
        }
      }
      const rms = Math.sqrt(sumSq / Math.max(1, bins.length));
      const bass = (bins[1] + bins[2] + bins[3] + bins[4]) / (4 * 255);
      const treble = (bins[28] + bins[36] + bins[44] + bins[52]) / (4 * 255);
      const beatHz = bpmRef.current / 60;
      const tempoPulse = reduce ? 0 : Math.sin(elapsed * Math.PI * beatHz) * 0.5 + 0.5;
      const energy = Math.min(1, rms * 1.9 + telemetry.pulseEnergy * 0.45);

      // Camera preset transitions
      if (presetRef.current !== lastPreset) {
        lastPreset = presetRef.current;
        if (lastPreset === 'orbit') {
          targetCamPos.set(0, 8.8, 15.5);
          controls.target.set(0, 1.4, 0);
        } else if (lastPreset === 'terrain') {
          targetCamPos.set(0, 14.5, 9.5);
          controls.target.set(0, -1.2, 0);
        } else {
          targetCamPos.set(4.5, 3.6, 6.8);
          controls.target.set(0, 2.2, 0);
        }
        camera.position.copy(targetCamPos);
      }

      // Displace Frequency Terrain vertices
      const colorAttr = terrainGeo.attributes.color as THREE.BufferAttribute;
      for (let i = 0; i < posAttr.count; i++) {
        const x = posAttr.getX(i);
        const z = posAttr.getZ(i);
        const dist = Math.sqrt(x * x + z * z);
        const binIdx = Math.min(bins.length - 1, Math.floor((dist / 17) * (bins.length * 0.65)));
        const freqAmp = (bins[binIdx] / 255) * 3.8;
        const ripple = reduce
          ? 0
          : Math.sin(dist * 0.9 - elapsed * (2.2 + beatHz * 0.8)) * (0.22 + energy * 0.85);
        const targetY = baseTerrainY[i] + freqAmp + ripple;
        posAttr.setY(i, targetY);

        const normH = Math.max(0, Math.min(1, (targetY + 0.6) / 3.4));
        if (normH < 0.5) {
          tempColor.lerpColors(pal.low, pal.mid, normH * 2);
        } else {
          tempColor.lerpColors(pal.mid, pal.high, (normH - 0.5) * 2);
        }
        colorAttr.setXYZ(i, tempColor.r, tempColor.g, tempColor.b);
      }
      posAttr.needsUpdate = true;
      colorAttr.needsUpdate = true;
      terrainGeo.computeVertexNormals();

      // Update Harmonic Torus Knot
      knotMat.color.setHex(pal.knot);
      knotMat.emissive.setHex(pal.emissive);
      knotMat.emissiveIntensity = 0.35 + energy * 1.4 + tempoPulse * 0.25;
      const knotScale = 0.92 + bass * 0.45 + telemetry.pulseEnergy * 0.24;
      knotMesh.scale.setScalar(knotScale);
      if (!reduce) {
        knotMesh.rotation.y = elapsed * (0.35 + energy * 1.2);
        knotMesh.rotation.x = Math.sin(elapsed * 0.45) * 0.35 + treble * 0.5;
        knotMesh.position.y = 2.2 + Math.sin(elapsed * 1.4) * 0.2 + bass * 0.4;
        ringGroup.rotation.y = -elapsed * (0.22 + energy * 0.65);
      }

      // Update Spectrum Ring Bars
      for (let i = 0; i < ringCount; i++) {
        const bin = bins[(i * 2) % bins.length] / 255;
        const scaleY = 0.35 + bin * 4.2 + tempoPulse * 0.2;
        ringBars[i].scale.y = scaleY;
      }

      controls.update();
      renderer.render(scene, camera);

      if (elapsed - lastHudUpdate > 0.12) {
        lastHudUpdate = elapsed;
        const estimatedPeakHz =
          telemetry.activeNotes.length > 0 && telemetry.lastFrequencyHz > 0
            ? telemetry.lastFrequencyHz
            : peakVal > 8
              ? Math.round((peakIdx / bins.length) * 11000)
              : 0;
        setHudStats({
          peakHz: estimatedPeakHz,
          rmsPercent: Math.round(rms * 100),
          voices: telemetry.activeNotes.length
        });
      }
    };

    animate();

    const resizeObserver = new ResizeObserver(entries => {
      for (const entry of entries) {
        const nextW = Math.max(entry.contentRect.width, 280);
        const nextH = Math.max(entry.contentRect.height, 220);
        camera.aspect = nextW / nextH;
        camera.updateProjectionMatrix();
        renderer.setSize(nextW, nextH);
      }
    });
    resizeObserver.observe(container);

    return () => {
      window.cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      controls.dispose();
      terrainGeo.dispose();
      terrainMat.dispose();
      basePlaneGeo.dispose();
      basePlaneMat.dispose();
      knotGeo.dispose();
      knotMat.dispose();
      knotWireMat.dispose();
      barGeo.dispose();
      barMat.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div className="panel-header" style={{ marginBottom: 0 }}>
        <h2 className="panel-title">
          <Waves size={17} color="#22d3ee" />
          3D Frequency Terrain &amp; Harmonic Torus Core
        </h2>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          <div className="segmented" role="group" aria-label="Camera preset">
            <button
              type="button"
              className={cameraPreset === 'orbit' ? 'active' : ''}
              onClick={() => setCameraPreset('orbit')}
            >
              <Camera size={12} style={{ marginRight: 4, verticalAlign: '-1px' }} />
              Orbit
            </button>
            <button
              type="button"
              className={cameraPreset === 'terrain' ? 'active' : ''}
              onClick={() => setCameraPreset('terrain')}
            >
              Terrain
            </button>
            <button
              type="button"
              className={cameraPreset === 'core' ? 'active' : ''}
              onClick={() => setCameraPreset('core')}
            >
              Core
            </button>
          </div>
          <div className="segmented" role="group" aria-label="Color palette">
            <button
              type="button"
              className={palette === 'harmonic' ? 'active' : ''}
              onClick={() => setPalette('harmonic')}
            >
              Cyan
            </button>
            <button
              type="button"
              className={palette === 'amber' ? 'active' : ''}
              onClick={() => setPalette('amber')}
            >
              Amber
            </button>
            <button
              type="button"
              className={palette === 'emerald' ? 'active' : ''}
              onClick={() => setPalette('emerald')}
            >
              Emerald
            </button>
          </div>
        </div>
      </div>

      <div className="three-viewport-wrap">
        {webglError ? (
          <div
            style={{
              height: '100%',
              display: 'grid',
              placeItems: 'center',
              padding: 24,
              textAlign: 'center',
              color: '#94a3b8'
            }}
          >
            {webglError}
          </div>
        ) : (
          <div ref={hostRef} className="three-canvas-host" />
        )}

        <div className="three-hud-top">
          <div className="three-hud-group">
            <span className="hud-badge">
              SCALE <strong>{scaleLabel}</strong>
            </span>
            <span className="hud-badge">
              CHORD <strong>{activeChordLabel || 'Free'}</strong>
            </span>
          </div>
          <div className="three-hud-group">
            <span className="hud-badge">
              PEAK <strong>{hudStats.peakHz ? `${hudStats.peakHz} Hz` : '--'}</strong>
            </span>
            <span className="hud-badge">
              ENERGY <strong>{hudStats.rmsPercent}%</strong>
            </span>
            <span className="hud-badge">
              VOICES <strong>{hudStats.voices}</strong>
            </span>
          </div>
        </div>

        <div className="three-hud-bottom">
          <span className="hud-badge">
            <Sparkles size={11} style={{ marginRight: 5, verticalAlign: '-1px', color: '#f59e0b' }} />
            Drag to orbit · Scroll to zoom · {isPlaying ? 'Audio-Reactive Live' : 'Play notes to excite mesh'}
          </span>
          <button
            type="button"
            className={`btn ${reducedMotion ? 'btn-active' : ''}`}
            style={{ padding: '4px 9px', fontSize: '0.72rem' }}
            onClick={() => setReducedMotion(prev => !prev)}
            title="Toggle reduced motion mode"
          >
            <Eye size={12} />
            {reducedMotion ? 'Reduced Motion: ON' : 'Motion: Full'}
          </button>
        </div>
      </div>
    </div>
  );
}
