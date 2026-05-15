import React, { useRef, useEffect } from 'react';
import * as THREE from 'three';

const ThreeBackground = () => {
  const mountRef = useRef(null);

  useEffect(() => {
    // 1. Setup Scene, Camera, Renderer
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      75,
      window.innerWidth / window.innerHeight,
      1,
      1000
    );
    camera.position.z = 200;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    mountRef.current.appendChild(renderer.domElement);

    // 2. Create Particles
    const particleCount = 2500;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);

    const purple = new THREE.Color('#7c3aed');
    const cyan = new THREE.Color('#06b6d4');

    for (let i = 0; i < particleCount; i++) {
      // Spread particles over a large volume
      positions[i * 3] = (Math.random() - 0.5) * 800; // x
      positions[i * 3 + 1] = (Math.random() - 0.5) * 800; // y
      positions[i * 3 + 2] = (Math.random() - 0.5) * 800; // z

      // Mix purple and cyan
      const color = Math.random() > 0.5 ? purple : cyan;
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const material = new THREE.PointsMaterial({
      size: 2,
      vertexColors: true,
      transparent: true,
      opacity: 0.8,
    });

    const particles = new THREE.Points(geometry, material);
    scene.add(particles);

    // 3. Create Neural Network Lines
    // Instead of computing all O(N^2) distances each frame, which is slow for 2500 particles,
    // we'll draw lines only between a subset or use a distance threshold dynamically.
    // For performance, we'll recreate line segments based on proximity in the animation loop.
    const lineMaterial = new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.1,
    });
    
    // Create an empty buffer for lines
    const lineGeometry = new THREE.BufferGeometry();
    // Max lines we'll draw to keep performance reasonable
    const maxLines = 4000; 
    const linePositions = new Float32Array(maxLines * 3 * 2); // 2 vertices per line, 3 coords per vertex
    lineGeometry.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
    const lines = new THREE.LineSegments(lineGeometry, lineMaterial);
    scene.add(lines);

    // 4. Mouse Interaction
    let mouseX = 0;
    let mouseY = 0;
    const target = new THREE.Vector2();
    const windowHalfX = window.innerWidth / 2;
    const windowHalfY = window.innerHeight / 2;

    const onDocumentMouseMove = (event) => {
      mouseX = (event.clientX - windowHalfX) * 0.1;
      mouseY = (event.clientY - windowHalfY) * 0.1;
    };
    document.addEventListener('mousemove', onDocumentMouseMove, false);

    const onWindowResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', onWindowResize, false);

    // 5. Animation Loop
    let animationFrameId;

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);

      // Smooth camera movement towards mouse
      target.x = mouseX;
      target.y = mouseY;
      camera.position.x += (target.x - camera.position.x) * 0.02;
      camera.position.y += (-target.y - camera.position.y) * 0.02;
      camera.lookAt(scene.position);

      // Rotate particle system slowly
      particles.rotation.y += 0.001;
      particles.rotation.x += 0.0005;

      // Update lines based on proximity (optimizing by only checking a subset or using a spatial grid if needed, 
      // but for simplicity and demonstration, we'll check distances for the first N particles)
      const connectThreshold = 40;
      let lineIndex = 0;
      const positionsArray = particles.geometry.attributes.position.array;
      
      // Update global rotation for line calculation logic
      lines.rotation.copy(particles.rotation);

      // Check distance for a subset to save CPU cycles (e.g., first 500 particles)
      const subsetCount = 500;
      for (let i = 0; i < subsetCount; i++) {
        for (let j = i + 1; j < subsetCount; j++) {
          const dx = positionsArray[i * 3] - positionsArray[j * 3];
          const dy = positionsArray[i * 3 + 1] - positionsArray[j * 3 + 1];
          const dz = positionsArray[i * 3 + 2] - positionsArray[j * 3 + 2];
          const distSq = dx * dx + dy * dy + dz * dz;

          if (distSq < connectThreshold * connectThreshold) {
            if (lineIndex < maxLines) {
              linePositions[lineIndex * 6] = positionsArray[i * 3];
              linePositions[lineIndex * 6 + 1] = positionsArray[i * 3 + 1];
              linePositions[lineIndex * 6 + 2] = positionsArray[i * 3 + 2];
              
              linePositions[lineIndex * 6 + 3] = positionsArray[j * 3];
              linePositions[lineIndex * 6 + 4] = positionsArray[j * 3 + 1];
              linePositions[lineIndex * 6 + 5] = positionsArray[j * 3 + 2];
              lineIndex++;
            }
          }
        }
      }

      lineGeometry.setDrawRange(0, lineIndex * 2);
      lineGeometry.attributes.position.needsUpdate = true;

      renderer.render(scene, camera);
    };

    animate();

    // 6. Cleanup
    return () => {
      cancelAnimationFrame(animationFrameId);
      document.removeEventListener('mousemove', onDocumentMouseMove);
      window.removeEventListener('resize', onWindowResize);
      
      if (mountRef.current && renderer.domElement) {
        mountRef.current.removeChild(renderer.domElement);
      }
      
      geometry.dispose();
      material.dispose();
      lineGeometry.dispose();
      lineMaterial.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div 
      ref={mountRef} 
      style={{ 
        position: 'fixed', 
        top: 0, 
        left: 0, 
        width: '100%', 
        height: '100%', 
        zIndex: -1,
        background: '#0a0a0f',
        overflow: 'hidden'
      }} 
    />
  );
};

export default ThreeBackground;
