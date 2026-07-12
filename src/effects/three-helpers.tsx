import { useLayoutEffect, useRef } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import type { PerspectiveCamera } from 'three';

/**
 * Deterministic react-three-fiber canvas.
 *
 * frameloop="never" disables R3F's RAF loop; instead we render the GL scene
 * SYNCHRONOUSLY in a layout effect every time `frame` changes. Because the
 * three objects' props (rotation/position derived from `frame`) are applied
 * during React commit and the layout effect runs right after — before paint —
 * the canvas always shows the correct frame. Deterministic in the viewer AND
 * in the headless Remotion render (no async RAF timing).
 *
 * The capture stage is CSS-transform-scaled, which makes R3F's auto-measure
 * latch a half-size, top-left-pinned canvas. We force the canvas to fill its
 * container (CSS) and lock the drawing buffer + camera aspect to the real
 * client size each frame, so the scene stays centred and full-frame.
 */
const SyncRender = ({ frame }: { frame: number }) => {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera);
  const last = useRef({ w: 0, h: 0 });

  useLayoutEffect(() => {
    const canvas = gl.domElement;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (w > 0 && h > 0 && (w !== last.current.w || h !== last.current.h)) {
      gl.setSize(w, h, false);
      const perspective = camera as PerspectiveCamera;
      if (perspective.isPerspectiveCamera) {
        perspective.aspect = w / h;
        perspective.updateProjectionMatrix();
      }
      last.current = { w, h };
    }
    gl.render(scene, camera);
  });

  void frame;
  return null;
};

const FILL_CANVAS_CSS =
  '.bx3d-canvas-root > div, .bx3d-canvas-root canvas { width: 100% !important; height: 100% !important; display: block; }';

export const DeterministicCanvas = ({
  frame,
  children,
  cameraPosition = [0, 0, 6],
  fov = 40,
  style,
}: {
  frame: number;
  children: ReactNode;
  cameraPosition?: [number, number, number];
  fov?: number;
  style?: CSSProperties;
}) => (
  <div className="bx3d-canvas-root" style={{ position: 'absolute', inset: 0, ...style }}>
    <style>{FILL_CANVAS_CSS}</style>
    <Canvas
      frameloop="never"
      camera={{ position: cameraPosition, fov }}
      gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}
      style={{ width: '100%', height: '100%' }}
    >
      {children}
      <SyncRender frame={frame} />
    </Canvas>
  </div>
);
