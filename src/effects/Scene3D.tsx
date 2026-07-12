import { useEffect } from 'react';
import type { CSSProperties } from 'react';
import { Canvas, useThree } from '@react-three/fiber';

/**
 * Frame-driven 3D via react-three-fiber. All motion derives from the `frame`
 * prop (no useFrame/RAF), and the canvas renders on demand and is invalidated
 * whenever `frame` changes, keeping it deterministic for scrubbing.
 *
 * Verified in the dev viewer. For a bulletproof headless render, drive it via
 * @remotion/three's <ThreeCanvas> (ties GL paint to Remotion's frame) or render
 * with chromiumOptions: { gl: 'angle' }.
 */

const Invalidate = ({ frame }: { frame: number }) => {
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    invalidate();
  }, [frame, invalidate]);
  return null;
};

const Knot = ({ frame, color, emissive }: { frame: number; color: string; emissive: string }) => {
  const r = frame * 0.03;
  return (
    <mesh rotation={[r * 0.8, r, r * 0.3]}>
      <torusKnotGeometry args={[1.1, 0.36, 240, 36]} />
      <meshStandardMaterial
        color={color}
        emissive={emissive}
        emissiveIntensity={0.55}
        metalness={0.85}
        roughness={0.18}
      />
    </mesh>
  );
};

export const Scene3D = ({
  frame,
  color = '#7af7ff',
  emissive = '#1b4cff',
  style,
}: {
  frame: number;
  color?: string;
  emissive?: string;
  style?: CSSProperties;
}) => (
  <div style={{ position: 'absolute', inset: 0, ...style }}>
    <Canvas
      frameloop="demand"
      camera={{ position: [0, 0, 4.2], fov: 45 }}
      gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}
      style={{ background: 'transparent' }}
    >
      <ambientLight intensity={0.6} />
      <directionalLight position={[3, 4, 5]} intensity={2.6} color="#ffffff" />
      <directionalLight position={[-4, -2, 2]} intensity={1.4} color={color} />
      <Knot frame={frame} color={color} emissive={emissive} />
      <Invalidate frame={frame} />
    </Canvas>
  </div>
);
