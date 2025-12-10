import * as THREE from 'three';

export type ParticleData = {
  position: THREE.Vector3; // The target position (tree shape)
  currentPosition: THREE.Vector3; // The actual current position (animation)
  velocity: THREE.Vector3;
  rotation: THREE.Euler;
  scale: number;
  color: THREE.Color;
  type: 'sphere' | 'cube';
};

export const COLORS = {
  GOLD: '#FFD700',
  RED: '#C41E3A',
  GREEN: '#004225',
  DARK_GREEN: '#013220',
};
