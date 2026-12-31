/* =====================================================================
   js/scene.js — Unified Three.js Midnight Gala 3D Scene
   - Hero "2027" golden particle formation (morphed from cosmic cloud)
   - Floating jewel crystals (ruby, emerald, sapphire, champagne gold)
   - Rising champagne bubbles & falling gold dust
   - Scroll-driven 3D star tunnel for Section 4 (Journey)
   - Interactive 3D click/tap fireworks in WebGL space
   Graceful fallback if Three.js / WebGL is unavailable.
   ===================================================================== */
(function () {
  'use strict';

  class GalaScene {
    constructor(canvasId) {
      this.canvas = document.getElementById(canvasId);
      if (!this.canvas || typeof THREE === 'undefined') return;

      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.isMobile = this.width < 768;
      this.lastYearWidth = this.width;
      this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.mouseX = 0;
      this.mouseY = 0;
      this.targetMouseX = 0;
      this.targetMouseY = 0;
      this.scrollY = window.scrollY || 0;
      this.morphProgress = 0;
      this.morphStarted = false;
      this.tunnelWeight = 0;
      this.tunnelProgress = 0;
      this.heroFade = 1;
      this.bursts3D = [];

      try {
        this.renderer = new THREE.WebGLRenderer({
          canvas: this.canvas,
          antialias: !this.isMobile,
          alpha: true,
          powerPreference: 'high-performance'
        });
      } catch (e) {
        return; // WebGL unavailable — graceful CSS fallback remains visible
      }

      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.5 : 2));
      this.renderer.setSize(this.width, this.height, false);
      this.renderer.setClearColor(0x000000, 0);

      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(52, this.width / this.height, 0.1, 200);
      this.camera.position.set(0, 0, 26);

      // Shared soft glowing radial sprite texture + crisp pinpoint texture for "2027"
      this.glowTexture = this.createGlowTexture();
      this.pinpointTexture = this.createPinpointTexture();

      // Lighting for faceted jewel crystals
      const ambient = new THREE.AmbientLight(0xd8b4fe, 0.85);
      this.scene.add(ambient);
      const keyLight = new THREE.PointLight(0xffe9b0, 2.4, 90);
      keyLight.position.set(12, 14, 18);
      this.scene.add(keyLight);
      const rubyLight = new THREE.PointLight(0xf43f5e, 1.8, 70);
      rubyLight.position.set(-18, -6, 12);
      this.scene.add(rubyLight);
      const sapphLight = new THREE.PointLight(0x60a5fa, 1.8, 70);
      sapphLight.position.set(16, -12, 10);
      this.scene.add(sapphLight);

      // Build scene layers
      this.buildBackgroundStars();
      this.buildFallingGoldDust();
      this.buildChampagneBubbles();
      this.buildFloatingCrystals();
      this.buildStarTunnel();
      this.buildYear2027Particles();

      document.body.classList.add('webgl-year-active');

      // Bind events
      window.addEventListener('resize', () => this.onResize());
      window.addEventListener('mousemove', (e) => {
        this.targetMouseX = (e.clientX / this.width - 0.5) * 2;
        this.targetMouseY = (e.clientY / this.height - 0.5) * 2;
      }, { passive: true });
      window.addEventListener('scroll', () => {
        this.scrollY = window.scrollY || 0;
      }, { passive: true });

      this.clock = new THREE.Clock();
      this.animate();

      // Re-sample "2027" once display serif font finishes loading for razor-sharp letterforms
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => {
          if (this.yearParticles && this.scene) {
            const wasStarted = this.morphStarted;
            const prevProgress = this.morphProgress;
            this.scene.remove(this.yearParticles);
            this.yearParticles.geometry.dispose();
            this.yearMat.dispose();
            this.buildYear2027Particles();
            if (wasStarted) {
              this.morphStarted = true;
              this.morphProgress = Math.max(prevProgress, 0.72);
            }
          }
        }).catch(() => {});
      }
    }

    createPinpointTexture() {
      const size = 64;
      const c = document.createElement('canvas');
      c.width = c.height = size;
      const ctx = c.getContext('2d');
      const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      g.addColorStop(0, 'rgba(255, 255, 255, 1)');
      g.addColorStop(0.26, 'rgba(255, 244, 206, 0.96)');
      g.addColorStop(0.52, 'rgba(244, 208, 118, 0.45)');
      g.addColorStop(0.75, 'rgba(212, 175, 55, 0.08)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
      return new THREE.CanvasTexture(c);
    }

    createGlowTexture() {
      const size = 64;
      const c = document.createElement('canvas');
      c.width = c.height = size;
      const ctx = c.getContext('2d');
      const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      g.addColorStop(0, 'rgba(255, 255, 255, 1)');
      g.addColorStop(0.28, 'rgba(255, 240, 200, 0.85)');
      g.addColorStop(0.6, 'rgba(244, 213, 141, 0.25)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
      const tex = new THREE.CanvasTexture(c);
      return tex;
    }

    buildBackgroundStars() {
      const count = this.isMobile ? 420 : 950;
      const pos = new Float32Array(count * 3);
      const col = new Float32Array(count * 3);
      const palette = [
        new THREE.Color('#fff6dc'),
        new THREE.Color('#f4d58d'),
        new THREE.Color('#93c5fd'),
        new THREE.Color('#d8b4fe'),
        new THREE.Color('#fda4af')
      ];

      for (let i = 0; i < count; i++) {
        pos[i * 3] = (Math.random() - 0.5) * 90;
        pos[i * 3 + 1] = (Math.random() - 0.5) * 65;
        pos[i * 3 + 2] = -10 - Math.random() * 55;
        const c = palette[Math.floor(Math.random() * palette.length)];
        col[i * 3] = c.r;
        col[i * 3 + 1] = c.g;
        col[i * 3 + 2] = c.b;
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));

      const mat = new THREE.PointsMaterial({
        size: this.isMobile ? 0.28 : 0.34,
        map: this.glowTexture,
        vertexColors: true,
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });

      this.stars = new THREE.Points(geo, mat);
      this.scene.add(this.stars);
    }

    buildFallingGoldDust() {
      const count = this.isMobile ? 90 : 220;
      const pos = new Float32Array(count * 3);
      const speeds = new Float32Array(count);

      for (let i = 0; i < count; i++) {
        pos[i * 3] = (Math.random() - 0.5) * 44;
        pos[i * 3 + 1] = (Math.random() - 0.5) * 32;
        pos[i * 3 + 2] = (Math.random() - 0.5) * 18;
        speeds[i] = 0.014 + Math.random() * 0.025;
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));

      const mat = new THREE.PointsMaterial({
        color: 0xf4d58d,
        size: this.isMobile ? 0.22 : 0.26,
        map: this.glowTexture,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });

      this.goldDust = new THREE.Points(geo, mat);
      this.goldDustSpeeds = speeds;
      this.scene.add(this.goldDust);
    }

    buildChampagneBubbles() {
      const count = this.isMobile ? 45 : 105;
      const pos = new Float32Array(count * 3);
      const speeds = new Float32Array(count);

      for (let i = 0; i < count; i++) {
        pos[i * 3] = (Math.random() - 0.5) * 40;
        pos[i * 3 + 1] = (Math.random() - 0.5) * 30;
        pos[i * 3 + 2] = -4 + Math.random() * 14;
        speeds[i] = 0.018 + Math.random() * 0.032;
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));

      const mat = new THREE.PointsMaterial({
        color: 0xfff5d6,
        size: this.isMobile ? 0.34 : 0.42,
        map: this.glowTexture,
        transparent: true,
        opacity: 0.48,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });

      this.bubbles = new THREE.Points(geo, mat);
      this.bubbleSpeeds = speeds;
      this.scene.add(this.bubbles);
    }

    buildFloatingCrystals() {
      this.crystalGroup = new THREE.Group();
      const colors = [0xf4d58d, 0xf43f5e, 0x10b981, 0x60a5fa, 0xc084fc];
      const count = this.isMobile ? 8 : 14;
      this.crystals = [];

      const octGeo = new THREE.OctahedronGeometry(0.72, 0);
      const icoGeo = new THREE.IcosahedronGeometry(0.56, 0);
      const octEdges = new THREE.EdgesGeometry(octGeo);
      const icoEdges = new THREE.EdgesGeometry(icoGeo);

      for (let i = 0; i < count; i++) {
        const col = colors[i % colors.length];
        const isOct = i % 2 === 0;
        const mat = new THREE.MeshPhysicalMaterial({
          color: col,
          emissive: col,
          emissiveIntensity: 0.18,
          metalness: 0.85,
          roughness: 0.12,
          transparent: true,
          opacity: 0.42,
          flatShading: true
        });
        const mesh = new THREE.Mesh(isOct ? octGeo : icoGeo, mat);

        // Faceted diamond edge highlights so crystals shimmer like cut jewels
        const edgeMat = new THREE.LineBasicMaterial({
          color: col === 0xf4d58d ? 0xfff6dc : col,
          transparent: true,
          opacity: 0.78,
          blending: THREE.AdditiveBlending
        });
        const edges = new THREE.LineSegments(isOct ? octEdges : icoEdges, edgeMat);
        mesh.add(edges);

        // Keep crystals elegantly framing the outer flanks away from center hero text
        const side = i % 2 === 0 ? -1 : 1;
        const xSpread = this.isMobile ? (6.8 + Math.random() * 4.5) : (10.5 + Math.random() * 11);
        mesh.position.set(
          side * xSpread,
          (Math.random() - 0.5) * (this.isMobile ? 20 : 19),
          -4 - Math.random() * 14
        );
        const scale = (this.isMobile ? 0.38 : 0.62) + Math.random() * (this.isMobile ? 0.42 : 0.72);
        mesh.scale.set(scale * 0.78, scale * 1.38, scale * 0.78);
        mesh.userData = {
          baseY: mesh.position.y,
          phase: Math.random() * Math.PI * 2,
          rotX: (Math.random() - 0.5) * 0.008,
          rotY: 0.005 + Math.random() * 0.009
        };
        this.crystals.push(mesh);
        this.crystalGroup.add(mesh);
      }

      this.scene.add(this.crystalGroup);
    }

    buildStarTunnel() {
      this.tunnelGroup = new THREE.Group();
      this.tunnelGroup.visible = false;

      // Tunnel particles arranged in a cylinder rushing toward viewer
      const count = this.isMobile ? 420 : 980;
      const pos = new Float32Array(count * 3);
      const col = new Float32Array(count * 3);
      const palette = [
        new THREE.Color('#60a5fa'),
        new THREE.Color('#f4d58d'),
        new THREE.Color('#c084fc'),
        new THREE.Color('#f43f5e'),
        new THREE.Color('#10b981')
      ];

      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const radius = 5.5 + Math.random() * 12;
        pos[i * 3] = Math.cos(angle) * radius;
        pos[i * 3 + 1] = Math.sin(angle) * radius;
        pos[i * 3 + 2] = -Math.random() * 110 + 18;
        const c = palette[i % palette.length];
        col[i * 3] = c.r;
        col[i * 3 + 1] = c.g;
        col[i * 3 + 2] = c.b;
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));

      this.tunnelMat = new THREE.PointsMaterial({
        size: this.isMobile ? 0.42 : 0.5,
        map: this.glowTexture,
        vertexColors: true,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });

      this.tunnelPoints = new THREE.Points(geo, this.tunnelMat);
      this.tunnelGroup.add(this.tunnelPoints);

      // Luminous concentric portal rings along the tunnel
      this.tunnelRings = [];
      const ringGeo = new THREE.TorusGeometry(6.8, 0.045, 8, this.isMobile ? 36 : 64);
      const ringColors = [0xf4d58d, 0x60a5fa, 0x10b981, 0xf43f5e, 0xc084fc];
      for (let i = 0; i < 10; i++) {
        const rMat = new THREE.MeshBasicMaterial({
          color: ringColors[i % ringColors.length],
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending
        });
        const ring = new THREE.Mesh(ringGeo, rMat);
        ring.position.z = -i * 11 + 8;
        this.tunnelRings.push(ring);
        this.tunnelGroup.add(ring);
      }

      this.scene.add(this.tunnelGroup);
    }

    buildYear2027Particles() {
      const { pts: targetPoints, worldW } = this.sampleYear2027Points();
      const count = targetPoints.length;

      const startPos = new Float32Array(count * 3);
      const targetPos = new Float32Array(count * 3);
      const currentPos = new Float32Array(count * 3);
      const colors = new Float32Array(count * 3);

      const goldColors = [
        new THREE.Color('#fff8df'),
        new THREE.Color('#f7da8f'),
        new THREE.Color('#dfb744'),
        new THREE.Color('#fbbf24'),
        new THREE.Color('#fde68a'),
        new THREE.Color('#f9a8d4'), // subtle rose-champagne sparkle
        new THREE.Color('#93c5fd')  // rare sapphire glint
      ];

      for (let i = 0; i < count; i++) {
        const t = targetPoints[i];
        targetPos[i * 3] = t.x;
        targetPos[i * 3 + 1] = t.y;
        targetPos[i * 3 + 2] = t.z;

        // Dispersed cosmic swirl starting position
        const angle = Math.random() * Math.PI * 2;
        const rad = (this.isMobile ? 6 : 10) + Math.random() * (this.isMobile ? 14 : 24);
        startPos[i * 3] = Math.cos(angle) * rad;
        startPos[i * 3 + 1] = Math.sin(angle) * (rad * 0.65);
        startPos[i * 3 + 2] = (Math.random() - 0.5) * 20;

        currentPos[i * 3] = startPos[i * 3];
        currentPos[i * 3 + 1] = startPos[i * 3 + 1];
        currentPos[i * 3 + 2] = startPos[i * 3 + 2];

        const r = Math.random();
        const c = r > 0.08
          ? goldColors[Math.floor(Math.random() * 5)]
          : goldColors[5 + (Math.random() > 0.5 ? 1 : 0)];
        colors[i * 3] = c.r;
        colors[i * 3 + 1] = c.g;
        colors[i * 3 + 2] = c.b;
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(currentPos, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

        // Cap particle size tightly so counters inside "2", "0", "2", "7" remain crystal clear on every screen
        const particleSize = this.isMobile
          ? Math.max(0.085, Math.min(0.13, worldW * 0.0108))
          : Math.max(0.16, Math.min(0.24, worldW * 0.011));

      this.yearMat = new THREE.PointsMaterial({
        size: particleSize,
        map: this.pinpointTexture || this.glowTexture,
        vertexColors: true,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });

      this.yearParticles = new THREE.Points(geo, this.yearMat);
      this.yearStartPos = startPos;
      this.yearTargetPos = targetPos;
      this.yearCount = count;
      this.lastYearWidth = this.width;
      this.scene.add(this.yearParticles);

      this.alignYearWithStage();
    }

    sampleYear2027Points() {
      const c = document.createElement('canvas');
      const ctx = c.getContext('2d');
      const cw = 760;
      const ch = 260;
      c.width = cw;
      c.height = ch;

      ctx.clearRect(0, 0, cw, ch);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 206px "Cinzel", "Cormorant Garamond", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // Draw each digit individually with generous tracking so every counter hole stays razor-clear
      const digits = ['2', '0', '2', '7'];
      const spacing = 166;
      const startX = cw / 2 - (spacing * (digits.length - 1)) / 2;
      digits.forEach((d, idx) => {
        ctx.fillText(d, startX + idx * spacing, ch / 2 + 8);
      });

      const data = ctx.getImageData(0, 0, cw, ch).data;
      const step = this.isMobile ? 4 : 3;
      const pts = [];

      // Calculate world-space width so "2027" fills portrait phones boldly and stays centered on desktop
      const aspect = this.width / Math.max(1, this.height);
      const visibleHeight = 2 * Math.tan((52 * Math.PI) / 360) * 26;
      const visibleWidth = visibleHeight * aspect;
      const maxWidthRatio = aspect < 0.75 ? 0.9 : (this.isMobile ? 0.78 : 0.56);
      const worldW = Math.min(visibleWidth * maxWidthRatio, 21.5);
      const worldH = worldW * (ch / cw);

      for (let y = 0; y < ch; y += step) {
        for (let x = 0; x < cw; x += step) {
          const alpha = data[(y * cw + x) * 4 + 3];
          if (alpha > 165) {
            pts.push({
              x: (x / cw - 0.5) * worldW + (Math.random() - 0.5) * (this.isMobile ? 0.014 : 0.028),
              y: (0.5 - y / ch) * worldH + (Math.random() - 0.5) * (this.isMobile ? 0.014 : 0.028),
              z: (Math.random() - 0.5) * (this.isMobile ? 0.12 : 0.28)
            });
          }
        }
      }

      // Cap total count cleanly for crisp legibility & silky 60fps
      const maxPts = this.isMobile ? 2100 : 4800;
      if (pts.length > maxPts) {
        const ratio = pts.length / maxPts;
        const sampled = [];
        for (let i = 0; i < maxPts; i++) {
          sampled.push(pts[Math.floor(i * ratio)]);
        }
        return { pts: sampled, worldW };
      }
      return { pts, worldW };
    }

    alignYearWithStage() {
      if (!this.yearParticles) return;
      const stage = document.getElementById('hero-year-stage');
      if (!stage) return;
      const rect = stage.getBoundingClientRect();
      const visibleHeight = 2 * Math.tan((52 * Math.PI) / 360) * 26;
      const ndcY = 1 - ((rect.top + rect.height / 2) / this.height) * 2;
      this.yearParticles.position.y = ndcY * (visibleHeight / 2);

      // Gently fade as hero scrolls past viewport
      const heroVisibility = Math.max(0, Math.min(1, rect.bottom / (this.height * 0.72)));
      this.heroFade = heroVisibility;
      this.yearMat.opacity = Math.max(0, heroVisibility * 0.95);
      this.yearParticles.visible = heroVisibility > 0.02;
    }

    startYearMorph() {
      if (!this.yearParticles) return;
      this.morphStarted = true;
      if (this.reducedMotion) {
        this.morphProgress = 1;
      }
    }

    setTunnelState(activeWeight, progress) {
      this.tunnelWeight = Math.max(0, Math.min(1, activeWeight));
      this.tunnelProgress = Math.max(0, Math.min(1, progress));
    }

    spawn3DFirework(clientX, clientY) {
      if (!this.scene || this.reducedMotion) return;
      const ndcX = (clientX / this.width) * 2 - 1;
      const ndcY = -(clientY / this.height) * 2 + 1;
      const vec = new THREE.Vector3(ndcX, ndcY, 0.5).unproject(this.camera);
      const dir = vec.sub(this.camera.position).normalize();
      const origin = this.camera.position.clone().add(dir.multiplyScalar(22));

      const count = this.isMobile ? 42 : 76;
      const pos = new Float32Array(count * 3);
      const vels = [];
      const colors = new Float32Array(count * 3);
      const palette = [
        new THREE.Color('#fff6dc'),
        new THREE.Color('#f4d58d'),
        new THREE.Color('#f43f5e'),
        new THREE.Color('#60a5fa'),
        new THREE.Color('#10b981')
      ];
      const baseColor = palette[Math.floor(Math.random() * palette.length)];

      for (let i = 0; i < count; i++) {
        pos[i * 3] = origin.x;
        pos[i * 3 + 1] = origin.y;
        pos[i * 3 + 2] = origin.z;

        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const speed = 0.08 + Math.random() * 0.22;
        vels.push({
          x: Math.sin(phi) * Math.cos(theta) * speed,
          y: Math.sin(phi) * Math.sin(theta) * speed,
          z: Math.cos(phi) * speed
        });

        const c = Math.random() > 0.35 ? baseColor : palette[0];
        colors[i * 3] = c.r;
        colors[i * 3 + 1] = c.g;
        colors[i * 3 + 2] = c.b;
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      const mat = new THREE.PointsMaterial({
        size: this.isMobile ? 0.48 : 0.55,
        map: this.glowTexture,
        vertexColors: true,
        transparent: true,
        opacity: 1,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      const pts = new THREE.Points(geo, mat);
      this.scene.add(pts);
      this.bursts3D.push({ pts, vels, life: 1.0 });
    }

    onResize() {
      const nextW = window.innerWidth;
      const nextH = window.innerHeight;
      const widthChanged = Math.abs(nextW - (this.lastYearWidth || 0)) > 24;
      this.width = nextW;
      this.height = nextH;
      this.isMobile = this.width < 768;
      this.camera.aspect = this.width / this.height;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(this.width, this.height, false);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.5 : 2));

      // Skip rebuilding "2027" on mobile URL-bar height-only resizes to prevent jank
      if (this.yearParticles && widthChanged) {
        this.scene.remove(this.yearParticles);
        this.yearParticles.geometry.dispose();
        this.yearMat.dispose();
        this.buildYear2027Particles();
        if (this.morphStarted) this.morphProgress = 1;
      }
    }

    animate() {
      requestAnimationFrame(() => this.animate());
      if (!this.renderer) return;

      const t = this.clock.getElapsedTime();

      // Smooth mouse parallax
      this.mouseX += (this.targetMouseX - this.mouseX) * 0.05;
      this.mouseY += (this.targetMouseY - this.mouseY) * 0.05;

      this.camera.position.x = this.mouseX * 1.45;
      this.camera.position.y = -this.mouseY * 0.9;
      this.camera.lookAt(0, 0, -4);

      // Slowly rotate background starfield
      if (this.stars) {
        this.stars.rotation.y = t * 0.015;
        this.stars.rotation.x = Math.sin(t * 0.08) * 0.03;
      }

      // Falling gold dust
      if (this.goldDust && !this.reducedMotion) {
        const arr = this.goldDust.geometry.attributes.position.array;
        for (let i = 0; i < this.goldDustSpeeds.length; i++) {
          arr[i * 3 + 1] -= this.goldDustSpeeds[i];
          arr[i * 3] += Math.sin(t * 0.6 + i) * 0.004;
          if (arr[i * 3 + 1] < -16) {
            arr[i * 3 + 1] = 16;
            arr[i * 3] = (Math.random() - 0.5) * 44;
          }
        }
        this.goldDust.geometry.attributes.position.needsUpdate = true;
      }

      // Rising champagne bubbles
      if (this.bubbles && !this.reducedMotion) {
        const arr = this.bubbles.geometry.attributes.position.array;
        for (let i = 0; i < this.bubbleSpeeds.length; i++) {
          arr[i * 3 + 1] += this.bubbleSpeeds[i];
          arr[i * 3] += Math.cos(t * 0.8 + i * 0.7) * 0.006;
          if (arr[i * 3 + 1] > 16) {
            arr[i * 3 + 1] = -16;
            arr[i * 3] = (Math.random() - 0.5) * 40;
          }
        }
        this.bubbles.geometry.attributes.position.needsUpdate = true;
      }

      // Floating crystals
      if (this.crystals) {
        this.crystals.forEach((m) => {
          m.rotation.x += m.userData.rotX;
          m.rotation.y += m.userData.rotY;
          m.position.y = m.userData.baseY + Math.sin(t * 0.7 + m.userData.phase) * 0.65;
        });
        this.crystalGroup.visible = this.tunnelWeight < 0.85;
      }

      // Hero "2027" Golden Particle Morph (frame-rate independent dt), Traveling Shimmer Wave & Ambient Sway
      if (this.yearParticles) {
        this.alignYearWithStage();
        const nowPerf = performance.now();
        const dtSec = this._lastYearTime ? Math.min(0.1, (nowPerf - this._lastYearTime) / 1000) : 0.016;
        this._lastYearTime = nowPerf;
        if (this.morphStarted && this.morphProgress < 1) {
          this.morphProgress = Math.min(1, this.morphProgress + dtSec * 0.78);
        }
        const ease = 1 - Math.pow(1 - this.morphProgress, 3);
        const arr = this.yearParticles.geometry.attributes.position.array;
        const disperse = Math.max(0, 1 - this.heroFade) * 1.4;
        const waveAmp = this.isMobile ? 0.06 : 0.1;

        for (let i = 0; i < this.yearCount; i++) {
          const sx = this.yearStartPos[i * 3];
          const sy = this.yearStartPos[i * 3 + 1];
          const sz = this.yearStartPos[i * 3 + 2];
          const tx = this.yearTargetPos[i * 3];
          const ty = this.yearTargetPos[i * 3 + 1];
          const tz = this.yearTargetPos[i * 3 + 2];

          const wave = Math.sin(t * 2.1 - tx * 0.55) * waveAmp;
          arr[i * 3]     = sx + (tx - sx) * ease + (sx * disperse * 0.12);
          arr[i * 3 + 1] = sy + (ty - sy) * ease + wave * 0.35;
          arr[i * 3 + 2] = sz + (tz - sz) * ease + wave;
        }
        this.yearParticles.geometry.attributes.position.needsUpdate = true;

        // Smooth ambient 3D sway on mobile/touch where mouse parallax is inactive
        const swayY = Math.sin(t * 0.6) * (this.isMobile ? 0.14 : 0.04);
        const swayX = Math.cos(t * 0.45) * (this.isMobile ? 0.055 : 0.015);
        this.yearParticles.rotation.y = this.mouseX * 0.14 + swayY;
        this.yearParticles.rotation.x = this.mouseY * 0.06 + swayX;
      }

      // Scroll-Driven 3D Star Tunnel
      if (this.tunnelGroup) {
        this.tunnelGroup.visible = this.tunnelWeight > 0.02;
        if (this.tunnelGroup.visible) {
          this.tunnelMat.opacity = this.tunnelWeight * 0.92;
          const speedZ = this.tunnelProgress * 95 + t * 10;
          const pos = this.tunnelPoints.geometry.attributes.position.array;
          for (let i = 0; i < pos.length / 3; i++) {
            let z = pos[i * 3 + 2] + 0.18 + this.tunnelWeight * 0.35;
            if (z > 22) z = -88;
            pos[i * 3 + 2] = z;
          }
          this.tunnelPoints.geometry.attributes.position.needsUpdate = true;
          this.tunnelPoints.rotation.z = t * 0.06 + this.tunnelProgress * 1.8;

          this.tunnelRings.forEach((ring, idx) => {
            const loopZ = ((speedZ + idx * 11) % 110) - 88;
            ring.position.z = loopZ;
            const depthFade = Math.max(0, Math.min(1, 1 - Math.abs(loopZ + 20) / 68));
            ring.material.opacity = this.tunnelWeight * depthFade * 0.38;
            ring.rotation.z = t * 0.2 * (idx % 2 === 0 ? 1 : -1);
          });
        }
      }

      // Interactive 3D Fireworks bursts
      for (let i = this.bursts3D.length - 1; i >= 0; i--) {
        const b = this.bursts3D[i];
        b.life -= 0.018;
        if (b.life <= 0) {
          this.scene.remove(b.pts);
          b.pts.geometry.dispose();
          b.pts.material.dispose();
          this.bursts3D.splice(i, 1);
          continue;
        }
        const arr = b.pts.geometry.attributes.position.array;
        for (let j = 0; j < b.vels.length; j++) {
          arr[j * 3] += b.vels[j].x;
          arr[j * 3 + 1] += b.vels[j].y;
          arr[j * 3 + 2] += b.vels[j].z;
          b.vels[j].x *= 0.96;
          b.vels[j].y = b.vels[j].y * 0.96 - 0.0028;
          b.vels[j].z *= 0.96;
        }
        b.pts.geometry.attributes.position.needsUpdate = true;
        b.pts.material.opacity = b.life;
      }

      this.renderer.render(this.scene, this.camera);
    }
  }

  window.GalaScene = new GalaScene('three-canvas');
})();
