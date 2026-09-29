import React, { useEffect, useRef } from "react";
import * as THREE from "three";

export default function LogoCoin({ size = 36, className = "" }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvasRef.current, alpha: true, antialias: true });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(size, size, false);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 50);
    camera.position.set(0, 0, 5.1);
    scene.add(new THREE.AmbientLight(0xffffff, 0.55));
    const key = new THREE.DirectionalLight(0xfff1d6, 0.7);
    key.position.set(3, 4, 5);
    scene.add(key);
    const red = new THREE.PointLight(0xff3d52, 1.1, 14);
    red.position.set(-4, -1, 3);
    scene.add(red);
    const gold = new THREE.PointLight(0xffc766, 0.9, 14);
    gold.position.set(4, 1.5, 2);
    scene.add(gold);

    const coin = new THREE.Group();
    const disposables = [];
    const add = (geo, mat) => { disposables.push(geo, mat); const m = new THREE.Mesh(geo, mat); coin.add(m); return m; };
    add(new THREE.TorusGeometry(1.5, 0.14, 32, 140), new THREE.MeshStandardMaterial({ color: 0xd9a94f, metalness: 1, roughness: 0.26 }));
    add(new THREE.CylinderGeometry(1.5, 1.5, 0.2, 110), new THREE.MeshStandardMaterial({ color: 0x2a0b12, metalness: 0.6, roughness: 0.4 })).rotation.x = Math.PI / 2;
    scene.add(coin);

    const texture = new THREE.TextureLoader().load("/aurak-logo.png", (tex) => {
      tex.anisotropy = 8;
      const faceMat = new THREE.MeshStandardMaterial({ map: tex, metalness: 0, roughness: 0.85, transparent: true });
      const faceGeo = new THREE.CircleGeometry(1.46, 96);
      disposables.push(faceMat, faceGeo);
      const front = new THREE.Mesh(faceGeo, faceMat);
      front.position.z = 0.106;
      const back = new THREE.Mesh(faceGeo, faceMat);
      back.position.z = -0.106;
      back.rotation.y = Math.PI;
      coin.add(front, back);
    });

    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    const onMove = (e) => { mouse.tx = (e.clientX / window.innerWidth - 0.5) * 2; mouse.ty = (e.clientY / window.innerHeight - 0.5) * 2; };
    window.addEventListener("pointermove", onMove, { passive: true });

    const t0 = performance.now();
    let raf = 0;
    const frame = (now) => {
      const t = (now - t0) / 1000;
      mouse.x += (mouse.tx - mouse.x) * 0.06;
      mouse.y += (mouse.ty - mouse.y) * 0.06;
      coin.rotation.y = t * 0.85 + mouse.x * 0.5;
      coin.rotation.x = mouse.y * 0.3 + Math.sin(t * 0.7) * 0.22;
      coin.rotation.z = Math.sin(t * 0.5) * 0.1;
      renderer.render(scene, camera);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      disposables.forEach((d) => d.dispose());
      texture.dispose();
      renderer.dispose();
    };
  }, [size]);

  return <canvas ref={canvasRef} aria-hidden="true" style={{ width: size, height: size }} className={className} />;
}
