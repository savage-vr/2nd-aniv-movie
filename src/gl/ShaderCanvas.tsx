import React, {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {continueRender, delayRender, staticFile, useVideoConfig} from 'remotion';

type UniformValue = number | readonly number[];

type Props = {
  /** Fragment shader body (GLSL ES 3.00, without the #version line). */
  frag: string;
  uniforms?: Record<string, UniformValue>;
  /** sampler name -> file in public/. `<name>Res` (vec2) is set automatically. */
  textures?: Record<string, string>;
  style?: React.CSSProperties;
};

const VERT = `#version 300 es
void main(){
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const HEADER = `#version 300 es
precision highp float;
precision highp int;
uniform vec2 uRes;
out vec4 outColor;
`;

type Tex = {tex: WebGLTexture; w: number; h: number};
type State = {
  gl: WebGL2RenderingContext;
  program: WebGLProgram;
  locs: Map<string, WebGLUniformLocation | null>;
  textures: Map<string, Tex>;
  loading: Set<string>;
};

const compile = (gl: WebGL2RenderingContext, type: number, src: string) => {
  const sh = gl.createShader(type)!;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(sh);
    throw new Error(`GLSL compile error:\n${log}`);
  }
  return sh;
};

/**
 * Full-screen fragment shader that is a pure function of its props, so it is
 * frame-accurate under Remotion's out-of-order, multi-tab rendering.
 * Textures are loaded lazily and block the frame via delayRender().
 */
export const ShaderCanvas: React.FC<Props> = ({frag, uniforms, textures, style}) => {
  const {width, height} = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<State | null>(null);
  const drawRef = useRef<() => void>(() => undefined);

  // Bumping this swaps in a fresh <canvas>, which is the only way to get a new context after a loss.
  const [generation, setGeneration] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // The browser can take a context away (it caps live WebGL contexts, and the Studio creates
    // many while scrubbing). Start over on a new canvas instead of drawing into a dead one.
    const onLost = (e: Event) => {
      e.preventDefault();
      stateRef.current = null;
      setGeneration((g) => g + 1);
    };
    canvas.addEventListener('webglcontextlost', onLost);
    return () => {
      canvas.removeEventListener('webglcontextlost', onLost);
      const s = stateRef.current;
      // Free the context only on a real unmount. In the Studio, React re-runs effects on a
      // canvas that stays mounted (Strict Mode / Fast Refresh); killing its context there
      // made the next shader compile fail with a null info log.
      setTimeout(() => {
        if (s && !canvas.isConnected) {
          s.gl.getExtension('WEBGL_lose_context')?.loseContext();
        }
      }, 0);
    };
  }, [generation]);

  drawRef.current = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let s = stateRef.current;
    if (s && (s.gl.canvas !== canvas || s.gl.isContextLost())) {
      s = null;
      stateRef.current = null;
    }
    if (!s) {
      const gl = canvas.getContext('webgl2', {
        preserveDrawingBuffer: true,
        antialias: false,
        alpha: false,
      });
      if (!gl) throw new Error('WebGL2 unavailable (render with --gl=angle)');
      if (gl.isContextLost()) {
        // dead canvas: replace it and draw on the next commit
        setGeneration((g) => g + 1);
        return;
      }
      const program = gl.createProgram()!;
      gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERT));
      gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, HEADER + frag));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        throw new Error(`GLSL link error: ${gl.getProgramInfoLog(program)}`);
      }
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      s = {gl, program, locs: new Map(), textures: new Map(), loading: new Set()};
      stateRef.current = s;
    }
    const {gl, program} = s;
    const st = s;
    const loc = (name: string) => {
      if (!st.locs.has(name)) st.locs.set(name, gl.getUniformLocation(program, name));
      return st.locs.get(name) ?? null;
    };

    // Kick off any texture that is not on the GPU yet; redraw when it lands.
    let missing = false;
    for (const src of Object.values(textures ?? {})) {
      if (st.textures.has(src)) continue;
      missing = true;
      if (st.loading.has(src)) continue;
      st.loading.add(src);
      const handle = delayRender(`texture ${src}`);
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (stateRef.current !== st || gl.isContextLost()) {
          // this context was replaced while the image loaded; the new one loads its own copy
          continueRender(handle);
          return;
        }
        const tex = gl.createTexture()!;
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
        st.textures.set(src, {tex, w: img.naturalWidth, h: img.naturalHeight});
        st.loading.delete(src);
        drawRef.current();
        continueRender(handle);
      };
      img.onerror = () => {
        throw new Error(`Could not load texture ${src}`);
      };
      img.src = staticFile(src);
    }
    if (missing) return;

    gl.viewport(0, 0, width, height);
    gl.useProgram(program);
    gl.uniform2f(loc('uRes'), width, height);
    for (const [name, v] of Object.entries(uniforms ?? {})) {
      const l = loc(name);
      if (l === null) continue;
      if (typeof v === 'number') gl.uniform1f(l, v);
      else if (v.length === 2) gl.uniform2f(l, v[0], v[1]);
      else if (v.length === 3) gl.uniform3f(l, v[0], v[1], v[2]);
      else gl.uniform4f(l, v[0], v[1], v[2], v[3]);
    }
    let unit = 0;
    for (const [name, src] of Object.entries(textures ?? {})) {
      const t = st.textures.get(src)!;
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t.tex);
      gl.uniform1i(loc(name), unit);
      gl.uniform2f(loc(`${name}Res`), t.w, t.h);
      unit++;
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  // Draw synchronously after every commit: the frame is ready before Remotion screenshots it.
  useLayoutEffect(() => {
    drawRef.current();
  });

  return (
    <canvas
      key={generation}
      ref={canvasRef}
      width={width}
      height={height}
      style={{position: 'absolute', inset: 0, width: '100%', height: '100%', ...style}}
    />
  );
};
