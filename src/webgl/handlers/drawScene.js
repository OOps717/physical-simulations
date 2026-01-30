export default function drawScene(gl, canvas, props, mesh, camera) {
  gl.viewport(0.0, 0.0, canvas.width, canvas.height);
  gl.enable(gl.CULL_FACE);
  gl.enable(gl.DEPTH_TEST);
  gl.depthMask(true);
  gl.depthRange(0.0, 1.0);
  gl.depthFunc(gl.LEQUAL);

  camera.control();
}
