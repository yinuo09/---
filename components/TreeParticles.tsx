import React, { useRef, useMemo, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { COLORS, ParticleData } from '../types';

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

interface TreeParticlesProps {
  count: number;
  isExploded: boolean;
}

const tempObject = new THREE.Object3D();
const tempColor = new THREE.Color();
// Reusable vectors to avoid Garbage Collection
const tempVec3 = new THREE.Vector3();
const tempDir = new THREE.Vector3();
const tempForce = new THREE.Vector3();

export const TreeParticles: React.FC<TreeParticlesProps> = ({ count, isExploded }) => {
  const sphereMeshRef = useRef<THREE.InstancedMesh>(null);
  const cubeMeshRef = useRef<THREE.InstancedMesh>(null);
  const groupRef = useRef<THREE.Group>(null);

  // Generate particle data
  const particles = useMemo(() => {
    const data: ParticleData[] = [];
    
    for (let i = 0; i < count; i++) {
      // Cone distribution logic
      // y goes from -2 to 2 (height 4)
      const y = (Math.random() * 4) - 2; 
      // Radius depends on height (bottom is wide, top is narrow)
      // Normalize y to 0..1 for radius calc (0 is top, 1 is bottom approx)
      const level = (2 - y) / 4; 
      const radius = level * 1.5 * Math.sqrt(Math.random()); // Sqrt for even distribution in disc
      const angle = Math.random() * Math.PI * 2;

      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;

      const position = new THREE.Vector3(x, y, z);
      const currentPosition = position.clone(); // Start at target
      
      // Determine type and color
      const isSphere = Math.random() > 0.5;
      let colorHex = COLORS.GOLD;

      if (isSphere) {
        // Spheres: Gold and Red
        colorHex = Math.random() > 0.6 ? COLORS.GOLD : COLORS.RED;
      } else {
        // Cubes: Gold and Dark Green
        colorHex = Math.random() > 0.6 ? COLORS.GREEN : COLORS.GOLD;
      }

      data.push({
        position,
        currentPosition,
        // Initialize with very slight drift for liveliness
        velocity: new THREE.Vector3(
          (Math.random() - 0.5) * 0.01, 
          (Math.random() - 0.5) * 0.01, 
          (Math.random() - 0.5) * 0.01
        ),
        rotation: new THREE.Euler(Math.random() * Math.PI, Math.random() * Math.PI, 0),
        scale: Math.random() * 0.1 + 0.05,
        color: new THREE.Color(colorHex),
        type: isSphere ? 'sphere' : 'cube'
      });
    }
    return data;
  }, [count]);

  // Separate indices for instanced meshes
  const { sphereIndices, cubeIndices } = useMemo(() => {
    const sIdx: number[] = [];
    const cIdx: number[] = [];
    particles.forEach((p, i) => {
      if (p.type === 'sphere') sIdx.push(i);
      else cIdx.push(i);
    });
    return { sphereIndices: sIdx, cubeIndices: cIdx };
  }, [particles]);

  // Initial color set
  useEffect(() => {
    if (sphereMeshRef.current && cubeMeshRef.current) {
      sphereIndices.forEach((pIndex, i) => {
        tempColor.set(particles[pIndex].color);
        sphereMeshRef.current!.setColorAt(i, tempColor);
      });
      cubeIndices.forEach((pIndex, i) => {
        tempColor.set(particles[pIndex].color);
        cubeMeshRef.current!.setColorAt(i, tempColor);
      });
      sphereMeshRef.current.instanceColor!.needsUpdate = true;
      cubeMeshRef.current.instanceColor!.needsUpdate = true;
    }
  }, [particles, sphereIndices, cubeIndices]);

  useFrame((state, delta) => {
    if (!sphereMeshRef.current || !cubeMeshRef.current || !groupRef.current) return;

    // Slowly rotate the entire tree
    // Slow down rotation when exploded to emphasize the particle chaos
    groupRef.current.rotation.y += delta * (isExploded ? 0.05 : 0.15);
    
    const time = state.clock.elapsedTime;

    // Animation Logic
    particles.forEach((particle, i) => {
      // 1. Calculate Physics Forces
      
      if (isExploded) {
        // --- EXPLOSION STATE ---
        
        // Direction away from the central axis (Y-axis)
        // We assume the tree trunk is along (0, y, 0)
        tempVec3.set(0, particle.currentPosition.y, 0);
        tempDir.subVectors(particle.currentPosition, tempVec3).normalize();
        
        // Edge case: if particle is exactly on axis
        if (tempDir.lengthSq() < 0.001) {
            tempDir.set(Math.random() - 0.5, 0, Math.random() - 0.5).normalize();
        }

        // Force 1: Outward Impulse
        // Particles further out get pushed harder? Or constant acceleration?
        // Let's use constant acceleration + random boost
        const explosionSpeed = 3.0;
        tempForce.copy(tempDir).multiplyScalar(explosionSpeed);

        // Force 2: Turbulence / Noise Field
        // Use time and index to create deterministic but chaotic wave patterns
        const noiseScale = 4.0;
        const noiseX = Math.sin(time * 3.0 + i * 0.1);
        const noiseY = Math.cos(time * 2.5 + i * 0.2); // Vertical drift
        const noiseZ = Math.sin(time * 3.5 + i * 0.3);
        
        tempForce.x += noiseX * noiseScale;
        tempForce.y += noiseY * (noiseScale * 0.5); // Less vertical scattering
        tempForce.z += noiseZ * noiseScale;

        // Apply Force to Velocity (F = ma, assuming m=1)
        particle.velocity.addScaledVector(tempForce, delta);

        // Apply Drag (Air resistance) to prevent infinite acceleration
        // Higher drag = thicker medium
        particle.velocity.multiplyScalar(0.96);

        // Add extra spin during explosion
        particle.rotation.x += delta * 2;
        particle.rotation.z += delta * 2;

      } else {
        // --- RETURN/ASSEMBLE STATE ---
        
        // Calculate vector to target position
        tempDir.subVectors(particle.position, particle.currentPosition);
        const dist = tempDir.length();
        
        // "Magnetic" Return Logic (Spring Physics)
        if (dist > 0.01) {
            const springStrength = 8.0;
            
            // Accelerate towards home
            particle.velocity.addScaledVector(tempDir, springStrength * delta);
            
            // Heavy Damping to stop oscillation (Critically damped feel)
            particle.velocity.multiplyScalar(0.85);
        } else {
            // Snap to position when very close to stop micro-jitters
            particle.currentPosition.copy(particle.position);
            particle.velocity.set(0,0,0);
        }
        
        // Gentle idle rotation
        particle.rotation.x += delta * 0.2;
        particle.rotation.y += delta * 0.2;
      }

      // 2. Update Position based on Velocity
      particle.currentPosition.addScaledVector(particle.velocity, delta);


      // 3. Update Matrix for InstancedMesh
      tempObject.position.copy(particle.currentPosition);
      tempObject.rotation.copy(particle.rotation);
      tempObject.scale.setScalar(particle.scale);
      tempObject.updateMatrix();

      // We need to write to the correct instanced mesh array.
      // Since we iterate through the main particles array, we need to know the index 
      // in the specific instanced mesh.
      // However, maintaining a separate counter is faster than looking up indices.
    });

    // Optimized buffer updates
    let sCount = 0;
    let cCount = 0;

    for(let i=0; i<particles.length; i++) {
      const p = particles[i];
      
      tempObject.position.copy(p.currentPosition);
      tempObject.rotation.copy(p.rotation);
      tempObject.scale.setScalar(p.scale);
      tempObject.updateMatrix();

      if (p.type === 'sphere') {
        sphereMeshRef.current.setMatrixAt(sCount++, tempObject.matrix);
      } else {
        cubeMeshRef.current.setMatrixAt(cCount++, tempObject.matrix);
      }
    }

    sphereMeshRef.current.instanceMatrix.needsUpdate = true;
    cubeMeshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group ref={groupRef}>
      {/* Spheres */}
      <instancedMesh
        ref={sphereMeshRef}
        args={[undefined, undefined, sphereIndices.length]}
        castShadow
        receiveShadow
      >
        <sphereGeometry args={[1, 16, 16]} />
        <meshStandardMaterial 
            roughness={0.1} 
            metalness={0.9} 
            envMapIntensity={1.5}
        />
      </instancedMesh>

      {/* Cubes */}
      <instancedMesh
        ref={cubeMeshRef}
        args={[undefined, undefined, cubeIndices.length]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial 
            roughness={0.15} 
            metalness={0.8} 
            envMapIntensity={1.2}
        />
      </instancedMesh>
    </group>
  );
};