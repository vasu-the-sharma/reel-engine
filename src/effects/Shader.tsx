import { useLayoutEffect, useRef } from 'react';
import type { CSSProperties } from 'react';

/**
 * GLSL fragment-shader background. Deterministic: the only time-varying input is
 * the `u_time` uniform = frame / fps, set and drawn synchronously on each frame
 * change (no requestAnimationFrame), so it scrubs and renders identically.
 *
 * Note: WebGL works in the dev viewer out of the box. For the headless Remotion
 * render, enable a GL backend via renderMedia({ chromiumOptions: { gl: 'angle' } }).
 */

const VERT = `
attribute vec2 p;
void main() { gl_Position = vec4(p, 0.0, 1.0); }
`;

const FRAGS = {
  aurora: `
precision highp float;
uniform float u_time; uniform vec2 u_res;
void main() {
  vec2 uv = gl_FragCoord.xy / u_res;
  float t = u_time;
  float w = sin(uv.x * 6.0 + t * 1.3) * 0.18 + sin(uv.x * 11.0 - t * 0.7) * 0.10;
  vec3 col = vec3(0.02, 0.03, 0.09);
  col += vec3(0.15, 0.95, 0.85) * smoothstep(0.16, 0.0, abs(uv.y - 0.46 - w));
  col += vec3(0.65, 0.2, 0.95) * smoothstep(0.13, 0.0, abs(uv.y - 0.60 - w * 0.7)) * 0.9;
  col += vec3(0.10, 0.45, 1.0) * smoothstep(0.10, 0.0, abs(uv.y - 0.34 - w * 1.2)) * 0.7;
  gl_FragColor = vec4(col, 1.0);
}`,
  plasma: `
precision highp float;
uniform float u_time; uniform vec2 u_res;
void main() {
  vec2 uv = gl_FragCoord.xy / u_res;
  float t = u_time;
  float v = sin(uv.x * 10.0 + t) + sin(uv.y * 10.0 + t * 1.1)
          + sin((uv.x + uv.y) * 8.0 + t * 0.7)
          + sin(length(uv - 0.5) * 16.0 - t * 1.3);
  vec3 col = 0.5 + 0.5 * cos(vec3(0.0, 2.0, 4.0) + v * 1.2 + t * 0.2);
  col *= vec3(0.5, 0.8, 1.0);
  gl_FragColor = vec4(col * 0.7, 1.0);
}`,
  warp: `
precision highp float;
uniform float u_time; uniform vec2 u_res;
void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * u_res) / u_res.y;
  float a = atan(uv.y, uv.x);
  float r = length(uv);
  float t = u_time;
  float tunnel = sin(12.0 / (r + 0.25) - t * 2.0);
  float spokes = sin(a * 8.0 + t);
  float v = tunnel * 0.5 + spokes * 0.5;
  vec3 col = 0.5 + 0.5 * cos(vec3(0.0, 2.1, 4.2) + v * 2.0 + t * 0.3);
  col *= smoothstep(0.0, 0.25, r);
  gl_FragColor = vec4(col * 0.8, 1.0);
}`,
};

export type ShaderPreset = keyof typeof FRAGS;

const compile = (gl: WebGLRenderingContext, type: number, src: string) => {
  const shader = gl.createShader(type)!;
  gl.shaderSource(shader, src);
  gl.compileShader(shader);
  return shader;
};

export const Shader = ({
  frame,
  fps = 30,
  preset = 'aurora',
  opacity = 1,
  resolution = [1280, 720],
  style,
}: {
  frame: number;
  fps?: number;
  preset?: ShaderPreset;
  opacity?: number;
  resolution?: [number, number];
  style?: CSSProperties;
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<{
    gl: WebGLRenderingContext;
    program: WebGLProgram;
    timeLoc: WebGLUniformLocation | null;
    preset: ShaderPreset;
  } | null>(null);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let state = stateRef.current;
    if (!state || state.preset !== preset) {
      const gl = canvas.getContext('webgl', { antialias: true, preserveDrawingBuffer: true });
      if (!gl) return;

      const program = gl.createProgram()!;
      gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERT));
      gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGS[preset]));
      gl.linkProgram(program);
      gl.useProgram(program);

      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(program, 'p');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

      gl.uniform2f(gl.getUniformLocation(program, 'u_res'), canvas.width, canvas.height);
      state = { gl, program, timeLoc: gl.getUniformLocation(program, 'u_time'), preset };
      stateRef.current = state;
    }

    const { gl, timeLoc } = state;
    gl.uniform1f(timeLoc, frame / fps);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }, [frame, fps, preset]);

  return (
    <canvas
      ref={canvasRef}
      width={resolution[0]}
      height={resolution[1]}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity, ...style }}
    />
  );
};
