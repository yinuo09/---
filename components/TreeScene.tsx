import React, { useState, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Environment, ContactShadows, Float } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import { TreeParticles } from './TreeParticles';
import * as THREE from 'three';

// Shim for missing Three types in JSX environment
declare global {
  namespace JSX {
    interface IntrinsicElements {
      group: any;
      mesh: any;
      instancedMesh: any;
      sphereGeometry: any;
      meshStandardMaterial: any;
      boxGeometry: any;
      meshBasicMaterial: any;
      ambientLight: any;
      spotLight: any;
      pointLight: any;
      color: any;
      octahedronGeometry: any;
    }
  }
}

const SnowParticles: React.FC<{ count?: number }> = ({ count = 1500 }) => {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  // Generate random initial data for snow particles
  const particles = useMemo(() => {
    const temp = [];
    for (let i = 0; i < count; i++) {
      temp.push({
        // Spread wide enough to cover the view
        x: (Math.random() - 0.5) * 30,
        y: Math.random() * 20 - 5,
        z: (Math.random() - 0.5) * 30,
        // Random fall speed
        speed: Math.random() * 0.02 + 0.01,
        // Random offset for the sway animation
        factor: Math.random() * 10,
        // Varied sizes
        scale: Math.random() * 0.03 + 0.02,
      });
    }
    return temp;
  }, [count]);

  useFrame((state) => {
    if (!mesh.current) return;
    const time = state.clock.getElapsedTime();

    particles.forEach((particle, i) => {
      // Move particle down
      particle.y -= particle.speed;

      // Reset to top if it falls below a certain threshold
      if (particle.y < -8) {
        particle.y = 15;
        particle.x = (Math.random() - 0.5) * 30; // Randomize X again for variety
        particle.z = (Math.random() - 0.5) * 30; // Randomize Z again
      }

      // Add a gentle sine wave sway to x and z
      const swayX = Math.sin(time + particle.factor) * 0.2;
      const swayZ = Math.cos(time * 0.8 + particle.factor) * 0.2;

      dummy.position.set(
        particle.x + swayX,
        particle.y,
        particle.z + swayZ
      );
      
      dummy.scale.setScalar(particle.scale);
      // Slight rotation for visual interest (though sphere rotation is subtle)
      dummy.rotation.set(time * 0.5, time * 0.3, 0);
      
      dummy.updateMatrix();
      mesh.current.setMatrixAt(i, dummy.matrix);
    });
    
    mesh.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]}>
      <sphereGeometry args={[1, 8, 8]} />
      <meshBasicMaterial 
        color="#ffffff" 
        transparent 
        opacity={0.6} 
        depthWrite={false} // Prevents z-fighting and sorting issues for particles
      />
    </instancedMesh>
  );
};

export const TreeScene: React.FC = () => {
  const [isExploded, setIsExploded] = useState(false);

  return (
    <div 
        className="w-full h-screen cursor-pointer"
        onPointerDown={() => setIsExploded(true)}
        onPointerUp={() => setIsExploded(false)}
        onPointerLeave={() => setIsExploded(false)}
        title="Click and hold to scatter the tree!"
    >
      <Canvas
        shadows
        camera={{ position: [0, 0, 7], fov: 45 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
      >
        <color attach="background" args={['#050505']} />
        
        {/* Environment for shiny reflections */}
        <Environment preset="sunset" blur={0.6} />

        {/* Lighting */}
        <ambientLight intensity={0.5} />
        <spotLight 
          position={[10, 10, 10]} 
          angle={0.15} 
          penumbra={1} 
          intensity={1.5} 
          castShadow 
          shadow-bias={-0.0001}
        />
        <pointLight position={[-10, -10, -10]} intensity={1} color="#FFD700" />

        {/* Snow Effect */}
        <SnowParticles count={1000} />

        {/* The Tree Logic */}
        <group position={[0, -1, 0]}>
            <TreeParticles count={1200} isExploded={isExploded} />
            
            {/* The Topper: Yellow Rhombus/Octahedron */}
            <Float speed={2} rotationIntensity={0.5} floatIntensity={0.5}>
                <mesh position={[0, 2.2, 0]} castShadow>
                    <octahedronGeometry args={[0.3, 0]} />
                    <meshStandardMaterial 
                        color="#FFD700" 
                        emissive="#FFA500"
                        emissiveIntensity={2}
                        roughness={0}
                        metalness={1}
                    />
                </mesh>
            </Float>
        </group>

        {/* Floor Reflections/Shadows */}
        <ContactShadows 
            resolution={1024} 
            scale={20} 
            blur={2} 
            opacity={0.5} 
            far={10} 
            color="#000000" 
        />

        {/* Post Processing for the "Golden Glow" */}
        <EffectComposer disableNormalPass>
            <Bloom 
                luminanceThreshold={0.5} 
                mipmapBlur 
                intensity={1.5} 
                radius={0.4}
            />
            <Vignette eskil={false} offset={0.1} darkness={1.1} />
        </EffectComposer>

        {/* Controls */}
        <OrbitControls 
            enablePan={false} 
            minPolarAngle={Math.PI / 4} 
            maxPolarAngle={Math.PI / 2}
            autoRotate={false} /* We rotate the tree group instead */
        />
      </Canvas>
    </div>
  );
};