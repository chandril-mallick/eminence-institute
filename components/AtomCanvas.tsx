"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

/** Interactive 3D atom — Three.js. Mouse-responsive, reduced-motion aware. */
export default function AtomCanvas({ className = "h-[280px] w-full min-[420px]:h-[340px] sm:h-[440px] lg:h-[520px]" }: { className?: string }) {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      mount.innerHTML =
        '<div style="display:grid;place-items:center;height:100%;font-size:7rem;color:#0D9488" aria-hidden="true">∑</div>';
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.z = 9;

    const group = new THREE.Group();
    scene.add(group);

    // Nucleus: clustered protons (amber) + neutrons (teal)
    const nucleus = new THREE.Group();
    const protonMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35 });
    const neutronMat = new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.35 });
    const sphere = new THREE.SphereGeometry(0.34, 24, 24);
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(sphere, i % 2 ? protonMat : neutronMat);
      const r = 0.55 * Math.cbrt(Math.random());
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      m.position.set(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.sin(phi) * Math.sin(theta),
        r * Math.cos(phi)
      );
      nucleus.add(m);
    }
    group.add(nucleus);

    // Orbits + electrons
    const electrons: { mesh: THREE.Mesh; radius: number; speed: number; phase: number; tilt: THREE.Euler }[] = [];
    const orbitColors = [0x0d9488, 0xf8fafc, 0xf59e0b];
    for (let i = 0; i < 3; i++) {
      const radius = 2.1 + i * 0.55;
      const tilt = new THREE.Euler(
        (i * Math.PI) / 3.2,
        (i * Math.PI) / 4.5,
        (i * Math.PI) / 2.6
      );
      const points: THREE.Vector3[] = [];
      for (let j = 0; j <= 128; j++) {
        const a = (j / 128) * Math.PI * 2;
        points.push(new THREE.Vector3(Math.cos(a) * radius, Math.sin(a) * radius, 0));
      }
      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(points),
        new THREE.LineBasicMaterial({ color: orbitColors[i], transparent: true, opacity: 0.55 })
      );
      line.rotation.copy(tilt);
      group.add(line);

      const electron = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 20, 20),
        new THREE.MeshStandardMaterial({
          color: orbitColors[i],
          emissive: orbitColors[i],
          emissiveIntensity: 0.7,
          roughness: 0.2,
        })
      );
      group.add(electron);
      electrons.push({ mesh: electron, radius, speed: 0.9 - i * 0.18, phase: i * 2.1, tilt });
    }

    // Particle field
    const particleCount = 260;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const r = 3.6 + Math.random() * 2.4;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = r * Math.cos(phi);
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const particles = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({ color: 0xf8fafc, size: 0.045, transparent: true, opacity: 0.7 })
    );
    scene.add(particles);

    scene.add(new THREE.AmbientLight(0xffffff, 0.75));
    const key = new THREE.PointLight(0xffffff, 60);
    key.position.set(5, 6, 7);
    scene.add(key);
    const rim = new THREE.PointLight(0x0d9488, 40);
    rim.position.set(-6, -3, 4);
    scene.add(rim);

    let mouseX = 0;
    let mouseY = 0;
    const onMouse = (e: MouseEvent) => {
      mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("mousemove", onMouse);

    const resize = () => {
      const w = mount.clientWidth || 400;
      const h = mount.clientHeight || 400;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(mount);

    const clock = new THREE.Clock();
    let raf = 0;
    const tmp = new THREE.Vector3();
    const animate = () => {
      raf = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      if (!reduced) {
        group.rotation.y = t * 0.18 + mouseX * 0.35;
        group.rotation.x = Math.sin(t * 0.25) * 0.12 + mouseY * 0.22;
        nucleus.rotation.y = -t * 0.4;
        particles.rotation.y = t * 0.03;
        for (const e of electrons) {
          const a = t * e.speed + e.phase;
          tmp.set(Math.cos(a) * e.radius, Math.sin(a) * e.radius, 0).applyEuler(e.tilt);
          e.mesh.position.copy(tmp);
        }
      }
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("mousemove", onMouse);
      renderer.dispose();
      mount.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div
      ref={mountRef}
      role="img"
      aria-label="Interactive 3D atom model representing The Eminence Institute"
      className={className}
    />
  );
}
