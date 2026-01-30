export function loadShader(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
}

export function initShaderProgram(gl, vsSource, fsSource) {
  let ext = gl.getExtension("KHR_parallel_shader_compile");

  const vertexShader = loadShader(gl, gl.VERTEX_SHADER, vsSource);
  const fragmentShader = loadShader(gl, gl.FRAGMENT_SHADER, fsSource);

  // Créer le programme shader

  const shaderProgram = gl.createProgram();
  gl.attachShader(shaderProgram, vertexShader);
  gl.attachShader(shaderProgram, fragmentShader);
  gl.linkProgram(shaderProgram);

  if (ext) {
    if (gl.getProgramParameter(shaderProgram, ext.COMPLETION_STATUS_KHR)) {
      alert("An error occurred compiling the shaders");
      gl.deleteShader(shaderProgram);
      return null;
    }
  } else {
    return shaderProgram;
  }
}
