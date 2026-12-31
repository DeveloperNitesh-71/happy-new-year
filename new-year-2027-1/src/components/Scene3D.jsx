import React, { useMemo, useRef, useEffect, useState, Component } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, Float, Sparkles } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette, ToneMapping } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { FontLoader } from 'three/examples/jsm/loaders/FontLoader.js';
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js';
import optimerBold from 'three/examples/fonts/optimer_bold.typeface.json';
import { onCelebration } from '../utils/celebrationBus.js';

// Error boundary so WebGL hiccups never blank the experience
class WebGLErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div
          className="webgl-stage"
          style={{
            background:
              'radial-gradient(circle at 50% 42%, rgba(124,58,237,0.34), rgba(236,72,153,0.14) 36%, rgba(4,3,10,0.96) 72%)',
          }}
        />
      );
    }
    return this.props.children;
  }
}

// =========================================================
// Volumetric God-Ray Shader Cone
// =========================================================
function VolumetricBeam({ position, rotation, color, height = 18, radius = 3.2, opacity = 0.14 }) {
  const matRef = useRef();

  const shaderArgs = useMemo(
    () => ({
      uniforms: {
        uColor: { value: new THREE.Color(color) },
        uOpacity: { value: opacity },
        uTime: { value: 0 },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vUv = uv;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mvPos.xyz;
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uOpacity;
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vec3 viewDir = normalize(vViewPos);
          float fresnel = pow(abs(dot(vNormal, viewDir)), 1.85);
          float verticalFade = smoothstep(0.0, 0.42, vUv.y) * smoothstep(1.0, 0.55, vUv.y);
          float wave = 0.85 + 0.15 * sin(vUv.y * 8.0 - uTime * 0.9);
          float alpha = fresnel * verticalFade * wave * uOpacity;
          gl_FragColor = vec4(uColor, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    }),
    [color, opacity]
  );

  useFrame((_, delta) => {
    if (matRef.current) {
      matRef.current.uniforms.uTime.value += delta;
    }
  });

  return (
    <mesh position={position} rotation={rotation}>
      <cylinderGeometry args={[0.25, radius, height, 32, 1, true]} />
      <shaderMaterial ref={matRef} args={[shaderArgs]} />
    </mesh>
  );
}

// =========================================================
// Extruded 3D Beveled "2027" Monumental Sculpture
// =========================================================
function HeroSculpture2027({ pointerRef, reducedMotion, isLowPower }) {
  const groupRef = useRef();
  const ring1Ref = useRef();
  const ring2Ref = useRef();
  const ring3Ref = useRef();
  const sweepLightRef = useRef();
  const { size } = useThree();

  // Keep the extruded "2027" sculpture AND orbiting rings cleanly framed on every screen size
  const responsiveScale = useMemo(() => {
    const aspect = size.width / Math.max(1, size.height);
    if (aspect < 0.56) return 0.41;
    if (aspect < 0.72) return 0.47;
    if (aspect < 1.0) return 0.62;
    if (aspect < 1.35) return 0.78;
    return 0.9;
  }, [size.width, size.height]);

  const { geometry, outlineGeo } = useMemo(() => {
    const loader = new FontLoader();
    const font = loader.parse(optimerBold);

    const geo = new TextGeometry('2027', {
      font,
      size: 2.15,
      depth: 0.52,
      curveSegments: isLowPower ? 8 : 22,
      bevelEnabled: true,
      bevelThickness: 0.14,
      bevelSize: 0.06,
      bevelOffset: 0,
      bevelSegments: isLowPower ? 2 : 6,
    });
    geo.computeBoundingBox();
    geo.center();

    // Slightly larger wireframe halo silhouette for futuristic depth
    const edgeGeo = new THREE.EdgesGeometry(geo, 38);
    return { geometry: geo, outlineGeo: edgeGeo };
  }, [isLowPower]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      outlineGeo.dispose();
    };
  }, [geometry, outlineGeo]);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    const dt = Math.min(delta, 0.05);

    if (groupRef.current) {
      const targetRotY = reducedMotion ? 0 : pointerRef.current.x * 0.24 + Math.sin(t * 0.38) * 0.09;
      const targetRotX = reducedMotion ? 0 : -pointerRef.current.y * 0.16 + Math.cos(t * 0.28) * 0.04;
      groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, targetRotY, dt * 3.5);
      groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, targetRotX, dt * 3.5);
      groupRef.current.position.y = Math.sin(t * 0.72) * (reducedMotion ? 0 : 0.1) - 0.55;
    }

    if (!reducedMotion) {
      if (ring1Ref.current) {
        ring1Ref.current.rotation.z += dt * 0.16;
        ring1Ref.current.rotation.x = 0.65 + Math.sin(t * 0.35) * 0.1;
      }
      if (ring2Ref.current) {
        ring2Ref.current.rotation.y -= dt * 0.2;
        ring2Ref.current.rotation.z = Math.PI * 0.2 + Math.cos(t * 0.28) * 0.12;
      }
      if (ring3Ref.current) {
        ring3Ref.current.rotation.x += dt * 0.14;
        ring3Ref.current.rotation.y += dt * 0.09;
      }
    }

    // Traveling metallic sheen highlight sweeping across the "2027" bevels
    if (sweepLightRef.current) {
      sweepLightRef.current.position.x = Math.sin(t * 0.85) * 5.8;
      sweepLightRef.current.position.y = Math.cos(t * 0.65) * 1.8 + 0.6;
    }
  });

  // Orbiting jewel nodes mounted on the primary armillary ring
  const ringJewels = useMemo(() => {
    const arr = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      arr.push({
        pos: [Math.cos(a) * 4.45, Math.sin(a) * 4.45, 0],
        color: i % 3 === 0 ? '#f5d796' : i % 3 === 1 ? '#22d3ee' : '#ec4899',
      });
    }
    return arr;
  }, []);

  return (
    <group ref={groupRef} position={[0, -0.55, 0]} scale={responsiveScale}>
      {/* Sweeping specular highlight light */}
      <pointLight
        ref={sweepLightRef}
        position={[0, 1.2, 3.4]}
        intensity={22}
        distance={16}
        decay={2}
        color="#fff0c4"
      />

      {/* Anamorphic horizontal champagne/cyan lens streak behind 2027 */}
      <mesh position={[0, 0, -1.15]} scale={[12.5, 0.085, 1]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          color="#67e8f9"
          transparent
          opacity={0.34}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[0, 0, -1.2]} scale={[7.2, 0.22, 1]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          color="#f5d796"
          transparent
          opacity={0.22}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Primary solid extruded "2027" metallic chrome-gold sculpture */}
      <mesh geometry={geometry} castShadow={!isLowPower} receiveShadow={!isLowPower}>
        {isLowPower ? (
          <meshStandardMaterial
            color="#f5d796"
            metalness={0.94}
            roughness={0.18}
            emissive="#4c1d95"
            emissiveIntensity={0.28}
            envMapIntensity={1.5}
          />
        ) : (
          <meshPhysicalMaterial
            color="#f5d796"
            metalness={0.96}
            roughness={0.14}
            clearcoat={1}
            clearcoatRoughness={0.08}
            iridescence={0.85}
            iridescenceIOR={1.85}
            emissive="#4c1d95"
            emissiveIntensity={0.22}
            envMapIntensity={1.65}
          />
        )}
      </mesh>

      {/* Luminous razor-thin wireframe neon accent cage */}
      <lineSegments geometry={outlineGeo} scale={[1.008, 1.008, 1.008]}>
        <lineBasicMaterial color="#67e8f9" transparent opacity={0.38} blending={THREE.AdditiveBlending} />
      </lineSegments>

      {/* Inner warm golden halo backdrop ring */}
      <mesh position={[0, 0, -0.8]} rotation={[0, 0, 0]}>
        <ringGeometry args={[2.55, 2.63, 96]} />
        <meshBasicMaterial
          color="#f5d796"
          transparent
          opacity={0.48}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Outer Armillary Ring 1 — Brushed Champagne Gold */}
      <group ref={ring1Ref}>
        <mesh>
          <torusGeometry args={[4.45, 0.042, 24, 128]} />
          <meshStandardMaterial
            color="#f5d796"
            metalness={1}
            roughness={0.16}
            emissive="#d4af37"
            emissiveIntensity={0.35}
          />
        </mesh>
        {ringJewels.map((j, i) => (
          <mesh key={i} position={j.pos}>
            <octahedronGeometry args={[0.14, 0]} />
            <meshStandardMaterial
              color={j.color}
              emissive={j.color}
              emissiveIntensity={2.2}
              toneMapped={false}
            />
          </mesh>
        ))}
      </group>

      {/* Armillary Ring 2 — Electric Cyan Filament */}
      <group ref={ring2Ref}>
        <mesh rotation={[Math.PI * 0.35, 0.25, 0]}>
          <torusGeometry args={[5.15, 0.024, 16, 128]} />
          <meshStandardMaterial
            color="#67e8f9"
            emissive="#22d3ee"
            emissiveIntensity={1.65}
            toneMapped={false}
            metalness={0.8}
            roughness={0.1}
          />
        </mesh>
      </group>

      {/* Armillary Ring 3 — Neon Rose Arc */}
      <group ref={ring3Ref}>
        <mesh rotation={[Math.PI * 0.48, -0.35, 0.2]}>
          <torusGeometry args={[5.85, 0.02, 16, 128, Math.PI * 1.45]} />
          <meshStandardMaterial
            color="#f9a8d4"
            emissive="#ec4899"
            emissiveIntensity={1.85}
            toneMapped={false}
          />
        </mesh>
      </group>
    </group>
  );
}

// =========================================================
// Floating Crystal Formations, Chrome & Glass Orbs
// =========================================================
function CrystalCluster({ position, scale = 1, color = '#a855f7', rot = [0, 0, 0], isLowPower }) {
  return (
    <Float speed={1.4} rotationIntensity={0.45} floatIntensity={0.65}>
      <group position={position} rotation={rot} scale={scale}>
        <mesh>
          <octahedronGeometry args={[0.62, 0]} />
          {isLowPower ? (
            <meshStandardMaterial
              color={color}
              metalness={0.35}
              roughness={0.16}
              transparent
              opacity={0.82}
              emissive={color}
              emissiveIntensity={0.38}
            />
          ) : (
            <meshPhysicalMaterial
              color={color}
              metalness={0.18}
              roughness={0.05}
              transparent
              opacity={0.76}
              clearcoat={1}
              clearcoatRoughness={0.04}
              iridescence={1}
              iridescenceIOR={2.0}
              envMapIntensity={1.9}
              emissive={color}
              emissiveIntensity={0.32}
            />
          )}
        </mesh>
        <mesh position={[0.42, -0.25, 0.22]} rotation={[0.4, 0.2, -0.55]} scale={[0.42, 0.95, 0.42]}>
          <octahedronGeometry args={[0.55, 0]} />
          <meshStandardMaterial
            color="#67e8f9"
            metalness={0.25}
            roughness={0.14}
            transparent
            opacity={0.84}
            emissive="#22d3ee"
            emissiveIntensity={0.45}
          />
        </mesh>
        <mesh position={[-0.38, -0.32, -0.18]} rotation={[-0.3, 0.5, 0.6]} scale={[0.35, 0.85, 0.35]}>
          <octahedronGeometry args={[0.55, 0]} />
          <meshStandardMaterial
            color="#f5d796"
            metalness={0.95}
            roughness={0.14}
            emissive="#d4af37"
            emissiveIntensity={0.28}
          />
        </mesh>
      </group>
    </Float>
  );
}

function FloatingSculptures({ pointerRef, reducedMotion, isLowPower }) {
  const clusterRef = useRef();
  const knotRef = useRef();

  const glassOrbs = useMemo(
    () => [
      { pos: [-5.8, 2.2, -2.5], r: 0.58, core: '#22d3ee' },
      { pos: [6.2, -1.6, -2.2], r: 0.72, core: '#ec4899' },
      { pos: [-4.4, -2.8, 1.4], r: 0.44, core: '#f5d796' },
      { pos: [4.9, 3.0, -0.8], r: 0.5, core: '#a855f7' },
      { pos: [-8.5, 0.4, -9.5], r: 1.05, core: '#3b82f6' },
      { pos: [8.4, 2.2, -11.5], r: 0.92, core: '#f5d796' },
      { pos: [0.5, 5.2, -14.0], r: 0.85, core: '#ec4899' },
      { pos: [-4.2, -6.2, -18.0], r: 1.25, core: '#22d3ee' },
    ],
    []
  );

  const chromeSpheres = useMemo(
    () => [
      { pos: [7.6, 0.4, -4.5], r: 0.68 },
      { pos: [-7.4, -1.1, -4.2], r: 0.52 },
      { pos: [3.2, -3.5, -1.8], r: 0.34 },
      { pos: [-3.4, 3.5, -2.8], r: 0.3 },
      { pos: [6.8, -5.2, -14.5], r: 0.88 },
      { pos: [-6.6, 4.8, -16.5], r: 0.74 },
    ],
    []
  );

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    const dt = Math.min(delta, 0.05);

    if (clusterRef.current && !reducedMotion) {
      clusterRef.current.position.x = THREE.MathUtils.lerp(
        clusterRef.current.position.x,
        pointerRef.current.x * -0.55,
        dt * 2
      );
      clusterRef.current.position.y = THREE.MathUtils.lerp(
        clusterRef.current.position.y,
        pointerRef.current.y * -0.35,
        dt * 2
      );
    }

    if (knotRef.current && !reducedMotion) {
      knotRef.current.rotation.x = t * 0.25;
      knotRef.current.rotation.y = t * 0.18;
    }
  });

  return (
    <group ref={clusterRef}>
      {/* Floating iridescent crystal clusters positioned cleanly around the frame */}
      <CrystalCluster position={[-6.8, 2.7, -3.4]} scale={1.15} color="#a855f7" rot={[0.2, 0.4, 0.35]} isLowPower={isLowPower} />
      <CrystalCluster position={[7.0, -2.2, -3.8]} scale={1.2} color="#ec4899" rot={[-0.25, -0.5, -0.3]} isLowPower={isLowPower} />
      {!isLowPower && <CrystalCluster position={[-7.8, -3.5, -11.5]} scale={1.7} color="#3b82f6" rot={[0.1, 0.7, 0.2]} isLowPower={false} />}
      <CrystalCluster position={[8.2, 3.6, -13.0]} scale={1.55} color="#a855f7" rot={[0.35, -0.4, 0.1]} isLowPower={isLowPower} />
      <CrystalCluster position={[0, -5.8, -15.5]} scale={1.85} color="#f5d796" rot={[0.2, 0.2, 0]} isLowPower={isLowPower} />

      {/* Liquid chrome spheres reflecting the colorful studio lightformers */}
      {chromeSpheres.slice(0, isLowPower ? 3 : chromeSpheres.length).map((s, i) => (
        <Float key={i} speed={1.1 + i * 0.15} floatIntensity={0.7} rotationIntensity={0.3}>
          <mesh position={s.pos}>
            <sphereGeometry args={[s.r, isLowPower ? 18 : 48, isLowPower ? 18 : 48]} />
            {isLowPower ? (
              <meshStandardMaterial color="#f8fafc" metalness={0.96} roughness={0.08} envMapIntensity={1.6} />
            ) : (
              <meshPhysicalMaterial
                color="#f8fafc"
                metalness={1}
                roughness={0.04}
                clearcoat={1}
                envMapIntensity={1.9}
                iridescence={0.65}
              />
            )}
          </mesh>
        </Float>
      ))}

      {/* Iridescent glass spheres with glowing neon inner cores */}
      {glassOrbs.slice(0, isLowPower ? 4 : glassOrbs.length).map((g, i) => (
        <Float key={i} speed={1.25 + (i % 3) * 0.2} floatIntensity={0.85} rotationIntensity={0.2}>
          <group position={g.pos}>
            <mesh>
              <sphereGeometry args={[g.r, isLowPower ? 16 : 36, isLowPower ? 16 : 36]} />
              {isLowPower ? (
                <meshStandardMaterial
                  color="#c7d2fe"
                  metalness={0.25}
                  roughness={0.14}
                  transparent
                  opacity={0.34}
                  envMapIntensity={1.4}
                />
              ) : (
                <meshPhysicalMaterial
                  color="#e0e7ff"
                  metalness={0.08}
                  roughness={0.06}
                  transparent
                  opacity={0.28}
                  clearcoat={1}
                  clearcoatRoughness={0.04}
                  iridescence={1}
                  iridescenceIOR={1.65}
                  envMapIntensity={2.0}
                />
              )}
            </mesh>
            <mesh>
              <sphereGeometry args={[g.r * 0.24, 10, 10]} />
              <meshBasicMaterial color={g.core} toneMapped={false} />
            </mesh>
          </group>
        </Float>
      ))}

      {/* Sculptural liquid chrome torus knot floating in deeper nebula corridor */}
      <mesh ref={knotRef} position={[-0.2, 1.4, -19.5]} scale={1.85}>
        <torusKnotGeometry args={[1.35, 0.26, isLowPower ? 64 : 160, isLowPower ? 10 : 24, 2, 3]} />
        {isLowPower ? (
          <meshStandardMaterial
            color="#e2e8f0"
            metalness={0.95}
            roughness={0.14}
            emissive="#5b21b6"
            emissiveIntensity={0.28}
            envMapIntensity={1.5}
          />
        ) : (
          <meshPhysicalMaterial
            color="#e2e8f0"
            metalness={1}
            roughness={0.07}
            iridescence={1}
            iridescenceIOR={2.0}
            emissive="#5b21b6"
            emissiveIntensity={0.22}
            envMapIntensity={1.85}
          />
        )}
      </mesh>

      {/* Distant monumental golden ring portal for scroll depth */}
      <mesh position={[0, 0, -24]} rotation={[0.1, 0, 0]}>
        <torusGeometry args={[10.2, 0.08, 24, 140]} />
        <meshStandardMaterial
          color="#f5d796"
          emissive="#d4af37"
          emissiveIntensity={1.25}
          toneMapped={false}
          metalness={1}
          roughness={0.18}
        />
      </mesh>
    </group>
  );
}

// =========================================================
// Custom GLSL Iridescent Stardust Galaxy Field
// =========================================================
function CosmicStarfield({ count = 1600, reducedMotion }) {
  const pointsRef = useRef();

  const { geometry, material } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);

    const palette = [
      new THREE.Color('#f5d796'),
      new THREE.Color('#fff7d6'),
      new THREE.Color('#a855f7'),
      new THREE.Color('#22d3ee'),
      new THREE.Color('#ec4899'),
      new THREE.Color('#60a5fa'),
    ];

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const radius = 5 + Math.random() * 44;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      positions[i3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i3 + 1] = radius * Math.sin(phi) * Math.sin(theta) * 0.72;
      positions[i3 + 2] = -radius * Math.cos(phi) - 6;

      const c = palette[Math.floor(Math.random() * palette.length)];
      colors[i3] = c.r;
      colors[i3 + 1] = c.g;
      colors[i3 + 2] = c.b;

      sizes[i] = 0.8 + Math.pow(Math.random(), 2.2) * 3.8;
      phases[i] = Math.random() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
      },
      vertexShader: `
        attribute vec3 aColor;
        attribute float aSize;
        attribute float aPhase;
        uniform float uTime;
        varying vec3 vColor;
        varying float vTwinkle;
        void main() {
          vColor = aColor;
          vTwinkle = 0.52 + 0.48 * sin(uTime * 1.9 + aPhase);
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * (165.0 / max(-mvPosition.z, 1.0));
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vTwinkle;
        void main() {
          float d = length(gl_PointCoord - vec2(0.5));
          if (d > 0.5) discard;
          float glow = pow(1.0 - d * 2.0, 2.2);
          gl_FragColor = vec4(vColor, glow * vTwinkle * 0.92);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    return { geometry: geo, material: mat };
  }, [count]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    material.uniforms.uTime.value += dt;
    if (pointsRef.current && !reducedMotion) {
      pointsRef.current.rotation.y += dt * 0.018;
      pointsRef.current.rotation.x += dt * 0.004;
    }
  });

  return <points ref={pointsRef} geometry={geometry} material={material} />;
}

// =========================================================
// Real 3D Depth Firework Bursts (Additive Instanced Points)
// =========================================================
function DepthFireworks3D({ reducedMotion, isLowPower }) {
  const MAX_PARTICLES = isLowPower ? 260 : reducedMotion ? 160 : 520;
  const geomRef = useRef();
  const stateRef = useRef({
    positions: new Float32Array(MAX_PARTICLES * 3),
    velocities: new Float32Array(MAX_PARTICLES * 3),
    colors: new Float32Array(MAX_PARTICLES * 3),
    life: new Float32Array(MAX_PARTICLES),
    cursor: 0,
  });

  const colorObj = useMemo(() => new THREE.Color(), []);

  useEffect(() => {
    // Initialize all particles offscreen/dead
    stateRef.current.life.fill(0);

    const spawnBurst3D = (cx, cy, cz, hex = '#f5d796', count = 64) => {
      const s = stateRef.current;
      colorObj.set(hex);
      const n = isLowPower ? Math.floor(count * 0.5) : count;

      for (let i = 0; i < n; i++) {
        const idx = s.cursor % MAX_PARTICLES;
        s.cursor += 1;
        const i3 = idx * 3;

        // Fibonacci sphere-like scatter with natural randomness
        const u = Math.random();
        const v = Math.random();
        const theta = u * Math.PI * 2;
        const phi = Math.acos(2 * v - 1);
        const speed = 2.6 + Math.random() * 4.4;

        s.positions[i3] = cx;
        s.positions[i3 + 1] = cy;
        s.positions[i3 + 2] = cz;

        s.velocities[i3] = Math.sin(phi) * Math.cos(theta) * speed;
        s.velocities[i3 + 1] = Math.sin(phi) * Math.sin(theta) * speed;
        s.velocities[i3 + 2] = Math.cos(phi) * speed * 0.7;

        const mixGold = Math.random() > 0.65;
        s.colors[i3] = mixGold ? 1.0 : colorObj.r;
        s.colors[i3 + 1] = mixGold ? 0.88 : colorObj.g;
        s.colors[i3 + 2] = mixGold ? 0.62 : colorObj.b;

        s.life[idx] = 0.75 + Math.random() * 0.55;
      }
    };

    const unsub = onCelebration('burstImpact', ({ nx = 0, ny = 0, color = '#f5d796' }) => {
      const cx = nx * 8.5 + (Math.random() - 0.5) * 3.2;
      const cy = ny * 4.5 + (Math.random() - 0.5) * 2.0;
      const cz = -7.5 - Math.random() * 8.5;
      spawnBurst3D(cx, cy, cz, color, 68);
    });

    return unsub;
  }, [MAX_PARTICLES, colorObj, isLowPower]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const s = stateRef.current;
    const geom = geomRef.current;
    if (!geom) return;

    const posAttr = geom.getAttribute('position');
    const colAttr = geom.getAttribute('color');

    for (let i = 0; i < MAX_PARTICLES; i++) {
      const i3 = i * 3;
      if (s.life[i] > 0) {
        s.life[i] -= dt * 0.58;
        const drag = Math.pow(0.28, dt);
        s.velocities[i3] *= drag;
        s.velocities[i3 + 1] = s.velocities[i3 + 1] * drag - dt * 1.45;
        s.velocities[i3 + 2] *= drag;

        s.positions[i3] += s.velocities[i3] * dt;
        s.positions[i3 + 1] += s.velocities[i3 + 1] * dt;
        s.positions[i3 + 2] += s.velocities[i3 + 2] * dt;

        const fade = Math.max(0, s.life[i]);
        posAttr.array[i3] = s.positions[i3];
        posAttr.array[i3 + 1] = s.positions[i3 + 1];
        posAttr.array[i3 + 2] = s.positions[i3 + 2];

        colAttr.array[i3] = s.colors[i3] * fade;
        colAttr.array[i3 + 1] = s.colors[i3 + 1] * fade;
        colAttr.array[i3 + 2] = s.colors[i3 + 2] * fade;
      } else {
        colAttr.array[i3] = 0;
        colAttr.array[i3 + 1] = 0;
        colAttr.array[i3 + 2] = 0;
      }
    }

    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
  });

  return (
    <points frustumCulled={false}>
      <bufferGeometry ref={geomRef}>
        <bufferAttribute
          attach="attributes-position"
          count={MAX_PARTICLES}
          array={stateRef.current.positions}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-color"
          count={MAX_PARTICLES}
          array={stateRef.current.colors}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.22}
        vertexColors
        transparent
        opacity={0.95}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
        sizeAttenuation
      />
    </points>
  );
}

// =========================================================
// Dynamic 3D Firework Impact Flash Light + Distant 3D Burst
// =========================================================
function ReactiveBurstLights({ cameraShakeRef }) {
  const lightRef = useRef();
  const flashState = useRef({ intensity: 0, x: 0, y: 2, z: 2, color: new THREE.Color('#f5d796') });

  useEffect(() => {
    const unsub = onCelebration('burstImpact', ({ nx = 0, ny = 0, color = '#f5d796', power = 1 }) => {
      flashState.current.intensity = Math.min(48, 28 * power);
      flashState.current.x = nx * 6.5;
      flashState.current.y = ny * 3.8 + 1;
      flashState.current.z = 2.8;
      flashState.current.color.set(color);

      if (cameraShakeRef) {
        cameraShakeRef.current = Math.min(0.18, cameraShakeRef.current + 0.055 * power);
      }
    });
    return unsub;
  }, [cameraShakeRef]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    flashState.current.intensity = THREE.MathUtils.lerp(flashState.current.intensity, 0, dt * 4.5);
    if (lightRef.current) {
      lightRef.current.intensity = flashState.current.intensity;
      lightRef.current.position.set(flashState.current.x, flashState.current.y, flashState.current.z);
      lightRef.current.color.copy(flashState.current.color);
    }
  });

  return <pointLight ref={lightRef} distance={28} decay={2} intensity={0} color="#f5d796" />;
}

// =========================================================
// Scroll-Choreographed Camera Rig
// =========================================================
function CameraRig({ scrollProgressRef, pointerRef, cameraShakeRef, reducedMotion }) {
  const { camera } = useThree();
  const lookTarget = useMemo(() => new THREE.Vector3(), []);

  // 5 Keyframe stops mapping seamlessly to sections 1 -> 5
  const keyframes = useMemo(
    () => [
      { pos: new THREE.Vector3(0, 0.25, 12.6), look: new THREE.Vector3(0, -0.45, 0) },     // Section 1: Hero
      { pos: new THREE.Vector3(-4.2, 2.5, 14.5), look: new THREE.Vector3(0.4, 0.4, -3) }, // Section 2: Celebration
      { pos: new THREE.Vector3(5.6, 0.6, 7.2), look: new THREE.Vector3(-1.2, -0.2, -10) },// Section 3: Beginnings
      { pos: new THREE.Vector3(0, 2.6, 12.6), look: new THREE.Vector3(0, -0.8, -14) },    // Section 4: Three Wishes
      { pos: new THREE.Vector3(0, 0.8, -6.2), look: new THREE.Vector3(0, 0.4, -26) },     // Section 5: Finale Zenith
    ],
    []
  );

  const desiredPos = useMemo(() => new THREE.Vector3(), []);
  const desiredLook = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const p = THREE.MathUtils.clamp(scrollProgressRef.current, 0, 1);
    const maxIdx = keyframes.length - 1;
    const scaled = p * maxIdx;
    const idx = Math.min(Math.floor(scaled), maxIdx - 1);
    const localT = scaled - idx;
    // Smoothstep interpolation between section keyframes
    const ease = localT * localT * (3 - 2 * localT);

    desiredPos.lerpVectors(keyframes[idx].pos, keyframes[idx + 1].pos, ease);
    desiredLook.lerpVectors(keyframes[idx].look, keyframes[idx + 1].look, ease);

    // Subtle pointer parallax
    if (!reducedMotion) {
      desiredPos.x += pointerRef.current.x * 1.15;
      desiredPos.y += pointerRef.current.y * 0.72;
    }

    // Subtle impact micro-shake on big firework bursts
    let sx = 0;
    let sy = 0;
    if (cameraShakeRef.current > 0.001) {
      sx = (Math.random() - 0.5) * cameraShakeRef.current;
      sy = (Math.random() - 0.5) * cameraShakeRef.current;
      cameraShakeRef.current *= Math.pow(0.08, dt);
    }

    camera.position.x = THREE.MathUtils.lerp(camera.position.x, desiredPos.x + sx, dt * 3.8);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, desiredPos.y + sy, dt * 3.8);
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, desiredPos.z, dt * 3.8);

    lookTarget.lerp(desiredLook, dt * 4.2);
    camera.lookAt(lookTarget);
  });

  return null;
}

// =========================================================
// Main Scene Composition
// =========================================================
function UniverseContent({ scrollProgressRef, pointerRef, cameraShakeRef, reducedMotion, isLowPower }) {
  return (
    <>
      <color attach="background" args={['#04030a']} />
      <fogExp2 attach="fog" args={['#060414', 0.026]} />

      {/* Base Ambient & Cinematic Three-Point + Colored Rim Lighting */}
      <ambientLight intensity={0.28} color="#c4b5fd" />
      <directionalLight position={[6, 8, 10]} intensity={2.2} color="#fff0c4" />
      <directionalLight position={[-8, 3, 6]} intensity={1.8} color="#22d3ee" />
      <pointLight position={[0, -5, 5]} intensity={14} distance={24} decay={2} color="#ec4899" />
      <pointLight position={[0, 6, -12]} intensity={26} distance={36} decay={2} color="#7c3aed" />

      {/* Dynamic flash lighting reactive to firework explosions */}
      <ReactiveBurstLights cameraShakeRef={cameraShakeRef} />

      {/* True 3D deep-space firework bursts behind the sculptures */}
      <DepthFireworks3D reducedMotion={reducedMotion} isLowPower={isLowPower} />

      {/* Procedural Studio Lightformers for realistic liquid chrome & crystal reflections */}
      <Environment resolution={isLowPower ? 128 : 256} frames={1}>
        <Lightformer form="ring" intensity={2.6} color="#f5d796" scale={12} position={[0, 8, 2]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={3.2} color="#22d3ee" scale={[14, 2.5, 1]} position={[-10, 2, 4]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={2.8} color="#ec4899" scale={[12, 3, 1]} position={[10, -2, 3]} target={[0, 0, 0]} />
        <Lightformer form="circle" intensity={3.4} color="#a855f7" scale={8} position={[0, 0, -12]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={2.1} color="#3b82f6" scale={[20, 4, 1]} position={[0, -9, 0]} rotation={[-Math.PI / 2, 0, 0]} />
        <Lightformer form="rect" intensity={1.8} color="#ffffff" scale={[8, 1.5, 1]} position={[0, 4, 10]} target={[0, 0, 0]} />
      </Environment>

      {/* Volumetric God-Ray Aurora Cones */}
      <VolumetricBeam position={[-3.8, 5.5, -5.5]} rotation={[0.12, 0, -0.32]} color="#7c3aed" height={22} radius={3.8} opacity={0.14} />
      <VolumetricBeam position={[4.2, 5.2, -6.5]} rotation={[0.1, 0, 0.34]} color="#22d3ee" height={22} radius={3.4} opacity={0.12} />
      {!isLowPower && <VolumetricBeam position={[0, 6.2, -16]} rotation={[0.08, 0, 0]} color="#f5d796" height={26} radius={5.2} opacity={0.11} />}
      {!isLowPower && <VolumetricBeam position={[-2.5, 4.5, -21]} rotation={[0.14, 0, -0.22]} color="#ec4899" height={24} radius={4.2} opacity={0.11} />}

      {/* Centerpiece Beveled 3D "2027" Sculpture */}
      <HeroSculpture2027 pointerRef={pointerRef} reducedMotion={reducedMotion} isLowPower={isLowPower} />

      {/* Orbiting Crystals, Chrome Spheres, Glass Orbs & Portal */}
      <FloatingSculptures pointerRef={pointerRef} reducedMotion={reducedMotion} isLowPower={isLowPower} />

      {/* Custom GLSL Iridescent Stardust Galaxy */}
      <CosmicStarfield count={isLowPower ? 520 : reducedMotion ? 900 : 1750} reducedMotion={reducedMotion} />

      {/* Delicate floating gold ambient sparkles (desktop only) */}
      {!reducedMotion && !isLowPower && (
        <Sparkles
          count={110}
          scale={[22, 12, 24]}
          size={2.8}
          speed={0.28}
          color="#f5d796"
          opacity={0.7}
        />
      )}

      {/* Smooth scroll & cursor camera rig */}
      <CameraRig
        scrollProgressRef={scrollProgressRef}
        pointerRef={pointerRef}
        cameraShakeRef={cameraShakeRef}
        reducedMotion={reducedMotion}
      />

      {/* Cinematic Selective Bloom & ACES ToneMapping */}
      {!isLowPower && (
        <EffectComposer multisampling={0}>
          <Bloom
            mipmapBlur
            luminanceThreshold={0.78}
            intensity={0.75}
            radius={0.68}
          />
          <Vignette eskil={false} offset={0.28} darkness={0.42} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        </EffectComposer>
      )}
    </>
  );
}

export default function Scene3D({ scrollProgressRef, reducedMotion = false, isLowPower = false }) {
  const pointerRef = useRef({ x: 0, y: 0 });
  const cameraShakeRef = useRef(0);
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    const onMove = (e) => {
      pointerRef.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerRef.current.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  if (contextLost) {
    return (
      <div
        className="webgl-stage"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(124,58,237,0.34), rgba(236,72,153,0.14) 36%, rgba(4,3,10,0.96) 72%)',
        }}
      />
    );
  }

  return (
    <WebGLErrorBoundary>
      <div className="webgl-stage" aria-hidden="true">
        <Canvas
          dpr={isLowPower ? 1 : [1, 1.75]}
          camera={{ position: [0, 0.25, 12.6], fov: 42, near: 0.1, far: 120 }}
          gl={{
            antialias: !isLowPower,
            powerPreference: 'high-performance',
            alpha: false,
            stencil: false,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.05,
          }}
          onCreated={({ gl }) => {
            gl.domElement.addEventListener('webglcontextlost', (e) => {
              e.preventDefault();
              setContextLost(true);
            });
          }}
        >
          <UniverseContent
            scrollProgressRef={scrollProgressRef}
            pointerRef={pointerRef}
            cameraShakeRef={cameraShakeRef}
            reducedMotion={reducedMotion}
            isLowPower={isLowPower}
          />
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
}
