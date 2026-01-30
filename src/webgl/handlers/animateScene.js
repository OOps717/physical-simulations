import { enableMapSet } from "immer";

export default function animateScene(gl, canvas, mesh, camera, wind, lut) {
  const { vec2, vec3, mat4 } = glMatrix;

  var time_old = 0;
  var updatePositionTime = 0.5;
  var animate = function (time) {
    gl.clearColor(1.0, 1.0, 1.0, 1.0);
    gl.clearDepth(1.0);
    gl.viewport(0.0, 0.0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    time *= 0.001;
    var dt = time - time_old;
    const fps = 1 / dt;

    let windVector = wind.interpolateWindVelocity(
      vec2.fromValues(mesh[0].getAbsolutePos()[0], mesh[0].getAbsolutePos()[2]),
    );
    mesh[2].setDirection(
      vec2.normalize([], vec2.fromValues(windVector[0], -windVector[1])),
    );

    let alpha = 0.5 * (1 + Math.abs(Math.cos((Math.PI / 2) * time)));
    wind.applyInterpolation(alpha);

    camera.render(mesh);

    wind.computeVelocityField(lut);
    if (time - updatePositionTime >= 0.1) {
      let colors = [];
      let pos = mesh[4].positions;
      let temp = vec3.transformMat4([], vec3.create(), mesh[4].matrices[0]);
      let p = 0;
      while (p < pos.length) {
        let point = vec3.fromValues(pos[p], pos[p + 1], pos[p + 2]);
        let V = vec3.transformMat4([], point, mesh[4].matrices[0]);
        vec3.subtract(V, V, temp);
        vec3.cross(V, V, vec3.fromValues(0, 0, 5));
        vec3.add(V, V, vec3.fromValues(windVector[0], windVector[1], 0));
        if (Math.round(vec3.length(V)) > lut.length - 1) {
          colors.push(...lut[lut.length - 1]);
        } else {
          colors.push(...lut[Math.round(vec3.length(V))]);
        }
        p += 3;
      }
      mesh[4].setColors(colors);
      updatePositionTime = time;
    }

    camera.updateControls();
    time_old = time;
    window.requestAnimationFrame(animate);
  };
  animate(0);
  gl.flush();
}
