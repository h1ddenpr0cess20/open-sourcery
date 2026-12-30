/** The little of WebGL 2 the painter needs: programs, targets, meshes. */

/** Bytes a vertex takes: position 3f, normal 4i8, color 4u8, mat 4u8, uv 2f, bone 4u8, weight 4u8. */
export const STRIDE = 40;
/** Floats an instance takes: three rows of its matrix, tint, misc (seed, bone row, washed away, flash). */
export const INSTANCE = 20;

/** `alpha`: whether what is not painted lets through what is behind the canvas (see the page's `cut`). */
export function createGL(canvas, { alpha = false } = {}) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  if (!gl) throw new Error('This game needs WebGL 2, which this browser does not offer.');
  const floats = Boolean(gl.getExtension('EXT_color_buffer_float')) || Boolean(gl.getExtension('EXT_color_buffer_half_float'));
  gl.getExtension('OES_texture_float_linear');

  function shader(type, source, name) {
    const s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    return { s, source, name };
  }
  /** A program from its two sources (with `#version` and precision put before them); its uniforms are set by name. */
  const all = [];
  function program(name, vertex, fragment, defines = '') {
    const head = `#version 300 es\nprecision highp float;\nprecision highp int;\nprecision highp sampler3D;\nprecision highp sampler2DArray;\nprecision highp sampler2DShadow;\n${defines}\n`;
    const v = shader(gl.VERTEX_SHADER, head + vertex, name), f = shader(gl.FRAGMENT_SHADER, head + fragment, name), p = gl.createProgram();
    gl.attachShader(p, v.s); gl.attachShader(p, f.s);
    ['aPos', 'aNor', 'aCol', 'aMat', 'aUv', 'aBone', 'aWeight', 'iX', 'iY', 'iZ', 'iTint', 'iMisc'].forEach((n, i) => gl.bindAttribLocation(p, i, n));
    gl.linkProgram(p);
    const places = new Map();
    let checked = false;
    const check = () => {
      checked = true;
      if (gl.getProgramParameter(p, gl.LINK_STATUS)) return;
      const log = [v, f].map(({ s, source }) => {
        const text = gl.getShaderInfoLog(s) ?? '';
        const line = Number(/ERROR: \d+:(\d+)/.exec(text)?.[1] ?? 0);
        return text ? `${text}\n${source.split('\n').slice(Math.max(0, line - 3), line + 2).join('\n')}` : '';
      }).join('\n');
      throw new Error(`${name}: ${gl.getProgramInfoLog(p)}\n${log}`);
    };
    const made = {
      name, p, check,
      use() { if (!checked) check(); gl.useProgram(p); return this; },
      /** Sets uniforms: a number, an array of 2–4 or 9 or 16, or { tex, unit, target }. */
      set(values) {
        for (const [key, v] of Object.entries(values)) {
          if (!places.has(key)) places.set(key, gl.getUniformLocation(p, key));
          const at = places.get(key);
          if (at === null || v === undefined) continue;
          if (typeof v === 'number') gl.uniform1f(at, v);
          else if (typeof v === 'boolean') gl.uniform1f(at, v ? 1 : 0);
          else if (v.tex !== undefined) { gl.activeTexture(gl.TEXTURE0 + v.unit); gl.bindTexture(v.target ?? gl.TEXTURE_2D, v.tex); gl.uniform1i(at, v.unit); }
          else if (v.list) gl.uniform4fv(at, v.list);
          else if (v.length === 2) gl.uniform2f(at, v[0], v[1]);
          else if (v.length === 3) gl.uniform3f(at, v[0], v[1], v[2]);
          else if (v.length === 4) gl.uniform4f(at, v[0], v[1], v[2], v[3]);
          else if (v.length === 16) gl.uniformMatrix4fv(at, false, v);
        }
        return this;
      },
    };
    all.push(made);
    return made;
  }

  const FORMATS = {
    rgba8: [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE], r8: [gl.R8, gl.RED, gl.UNSIGNED_BYTE], rgba16f: [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT], rg16f: [gl.RG16F, gl.RG, gl.HALF_FLOAT], r16f: [gl.R16F, gl.RED, gl.HALF_FLOAT],
    r32f: [gl.R32F, gl.RED, gl.FLOAT], rgba32f: [gl.RGBA32F, gl.RGBA, gl.FLOAT], depth: [gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT],
  };
  function texture(w, h, format = 'rgba8', { data = null, linear = true, mips = false, wrap = false, compare = false } = {}) {
    const tex = gl.createTexture(), [internal, base, type] = FORMATS[format];
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, base, type, data);
    const near = linear ? gl.LINEAR : gl.NEAREST;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : near);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, near);
    const w0 = wrap ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w0);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w0);
    if (compare) { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); }
    if (mips && data) gl.generateMipmap(gl.TEXTURE_2D);
    return { tex, w, h, format, update(d, x = 0, y = 0, W = w, H = h) { gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, W, H, base, type, d); if (mips) gl.generateMipmap(gl.TEXTURE_2D); }, mip() { gl.bindTexture(gl.TEXTURE_2D, tex); gl.generateMipmap(gl.TEXTURE_2D); }, free: () => gl.deleteTexture(tex) };
  }
  function target(colors, depth = null) {
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    colors.forEach((c, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, c.tex, 0));
    if (depth) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth.tex, 0);
    gl.drawBuffers(colors.length ? colors.map((_, i) => gl.COLOR_ATTACHMENT0 + i) : [gl.NONE]);
    const { w, h } = colors[0] ?? depth;
    return { fbo, w, h, colors, depth, bind() { gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, w, h); }, free: () => gl.deleteFramebuffer(fbo) };
  }

  /** Points the vertex attributes 0–6 of the bound vertex array at the bound buffer. */
  function vertexLayout() {
    const F = gl.FLOAT, B = gl.BYTE, U = gl.UNSIGNED_BYTE;
    [[3, F, false, 0], [4, B, true, 12], [4, U, true, 16], [4, U, false, 20], [2, F, false, 24], [4, U, false, 32], [4, U, true, 36]].forEach(([n, type, norm, at], i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, n, type, norm, STRIDE, at);
    });
  }
  function instanceLayout(offset = 0) {
    for (let i = 0; i < 5; i++) {
      gl.enableVertexAttribArray(7 + i);
      gl.vertexAttribPointer(7 + i, 4, gl.FLOAT, false, INSTANCE * 4, offset + i * 16);
      gl.vertexAttribDivisor(7 + i, 1);
    }
  }
  /** Uploads a mesh ({ vertices: ArrayBuffer, index }); `batch(floats)` gives instances of it a buffer of their own. */
  function mesh({ vertices, index, radius = 1 }) {
    const vbo = gl.createBuffer(), ibo = gl.createBuffer(), type = index instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT;
    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);
    const batch = (capacity = 1) => {
      const vao = gl.createVertexArray(), buffer = gl.createBuffer();
      let room = capacity;
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      vertexLayout();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, room * INSTANCE * 4, gl.DYNAMIC_DRAW);
      instanceLayout();
      gl.bindVertexArray(null);
      return {
        count: 0,
        set(data, count = data.length / INSTANCE) {
          gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
          if (count > room) { room = Math.ceil(count * 1.3); gl.bufferData(gl.ARRAY_BUFFER, room * INSTANCE * 4, gl.DYNAMIC_DRAW); }
          if (count) gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, count * INSTANCE);
          this.count = count;
          return this;
        },
        draw() { if (!this.count) return; gl.bindVertexArray(vao); gl.drawElementsInstanced(gl.TRIANGLES, index.length, type, 0, this.count); },
        free() { gl.deleteVertexArray(vao); gl.deleteBuffer(buffer); },
      };
    };
    return { batch, radius, triangles: index.length / 3, free() { gl.deleteBuffer(vbo); gl.deleteBuffer(ibo); } };
  }
  const empty = gl.createVertexArray();
  return { checkAll: () => all.flatMap((q) => { try { q.check(); return []; } catch (e) { return [e.message]; } }), gl, floats, program, texture, target, mesh, screen() { gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3); }, empty };
}
