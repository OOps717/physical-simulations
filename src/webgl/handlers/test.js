import { initShaderProgram } from "../utils/index.js";
import { Plane, Cube, Sphere } from "../utils/mesh/index.js";

const { mat4 } = glMatrix;

("use strict");

const vsShadow = `#version 300 es
in vec4 aVertexPosition;

uniform mat4 u_projection;
uniform mat4 u_view;
uniform mat4 u_world;

uniform mat4 u_textureMatrix;


out vec4 v_projectedTexcoord;

void main() {

  vec4 worldPosition = u_world * aVertexPosition;
  gl_Position = u_projection * u_view * worldPosition;
  
  v_projectedTexcoord = u_textureMatrix * worldPosition;
}
`;

const fsShadow = `#version 300 es
precision highp float;

in vec4 v_projectedTexcoord;

uniform vec4 u_color;
uniform sampler2D u_projectedTexture;

out vec4 outColor;

void main() {

  // Shadow part
  vec3 projectedTexcoord = v_projectedTexcoord.xyz / v_projectedTexcoord.w;
  float currentDepth = projectedTexcoord.z - 0.006;
  bool inRange =
      projectedTexcoord.x >= 0.0 &&
      projectedTexcoord.x <= 1.0 &&
      projectedTexcoord.y >= 0.0 &&
      projectedTexcoord.y <= 1.0;
  float projectedDepth = texture(u_projectedTexture, projectedTexcoord.xy).r;
  float shadowLight = (inRange && projectedDepth <= currentDepth) ? 0.0 : 1.0;
  
  outColor = vec4( u_color.rgb * shadowLight, u_color.a);

}
`;

const vsColor = `#version 300 es
in vec4 aVertexPosition;

uniform mat4 u_projection;
uniform mat4 u_view;
uniform mat4 u_world;

void main() {
  // Multiply the position by the matrices.
  gl_Position = u_projection * u_view * u_world * aVertexPosition;
}
`;

const fsColor = `#version 300 es
precision highp float;

uniform vec4 u_color;
out vec4 outColor;

void main() {
  outColor = u_color;
}
`;

export default function main(gl, canvas, camera) {
  const textureProgramInfo = initShaderProgram(gl, vsShadow, fsShadow);
  const colorProgramInfo = initShaderProgram(gl, vsColor, fsColor);

  // Cube --------------------------
  var cube = new Cube(gl, {
    shaderProgram: textureProgramInfo,
    normalsUse: true,
    colors: [0.2, 0.4, 0.6, 1.0],
    position: [0.0, 1.0, 5.0],
    rotation: [Math.PI / 3, [0, 0, 1]],
  });

  // Plane --------------------------
  var plane = new Plane(gl, {
    shaderProgram: textureProgramInfo,
    normalsUse: true,
    width: 20,
    depth: 20,
    colors: [0.6, 0.4, 0.2, 1.0],
    position: [0.0, 0.0, 0.0],
    rotation: [-Math.PI / 2, [1, 0, 0]],
  });

  const depthTexture = gl.createTexture();
  const depthTextureSize = 512;
  gl.bindTexture(gl.TEXTURE_2D, depthTexture);
  gl.texImage2D(
    gl.TEXTURE_2D, // target
    0, // mip level
    gl.DEPTH_COMPONENT32F, // internal format
    depthTextureSize, // width
    depthTextureSize, // height
    0, // border
    gl.DEPTH_COMPONENT, // format
    gl.FLOAT, // type
    null,
  ); // data
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const depthFramebuffer = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, depthFramebuffer);
  gl.framebufferTexture2D(
    gl.FRAMEBUFFER, // target
    gl.DEPTH_ATTACHMENT, // attachment point
    gl.TEXTURE_2D, // texture target
    depthTexture, // texture
    0,
  ); // mip level

  const settings = {
    cameraX: 6,
    cameraY: 12,
    posX: 2.5,
    posY: 4.8,
    posZ: 7,
    targetX: 3.5,
    targetY: 0,
    targetZ: 3.5,
    projWidth: 2,
    projHeight: 2,
  };

  function drawScene(
    projectionMatrix,
    cameraMatrix,
    textureMatrix,
    lightWorldMatrix,
    program,
  ) {
    // Make a view matrix from the camera matrix.

    gl.useProgram(program);

    gl.uniformMatrix4fv(
      gl.getUniformLocation(program, "u_view"),
      false,
      cameraMatrix,
    );

    gl.uniformMatrix4fv(
      gl.getUniformLocation(program, "u_projection"),
      false,
      projectionMatrix,
    );

    gl.uniformMatrix4fv(
      gl.getUniformLocation(program, "u_textureMatrix"),
      false,
      textureMatrix,
    );

    gl.uniform1i(
      gl.getUniformLocation(program, "u_projectedTexture"),
      depthTexture,
    );

    // ------ Draw the cube --------

    cube.getAttributes(program);

    cube.bindAttributePosition();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, cube.indexBuffer);
    cube.bindAttributeNormals();

    gl.uniformMatrix4fv(
      gl.getUniformLocation(program, "u_world"),
      false,
      cube.modelMatrix,
    );
    gl.uniform4f(
      gl.getUniformLocation(program, "u_color"),
      ...[0.5, 1, 0.5, 1],
    );

    gl.drawElements(gl.TRIANGLES, cube.indexArray.length, cube.drawType, 0);

    // ------ Draw the plane --------

    plane.getAttributes(program);

    plane.bindAttributePosition();
    plane.bindIndex();
    plane.bindAttributeNormals();

    gl.uniformMatrix4fv(
      gl.getUniformLocation(program, "u_world"),
      false,
      plane.modelMatrix,
    );
    gl.uniform4f(
      gl.getUniformLocation(program, "u_color"),
      ...[0.5, 0.5, 1, 1],
    );

    gl.drawElements(gl.TRIANGLES, plane.indexArray.length, plane.drawType, 0);
  }

  const lightWorldMatrix = mat4.lookAt(
    [],
    [camera.lightPosition[0], camera.lightPosition[1], camera.lightPosition[2]], // position
    [settings.targetX, settings.targetY, settings.targetZ], // target
    [0, 1, 0], // up
  );
  const lightProjectionMatrix = mat4.ortho(
    [],
    -settings.projWidth / 2, // left
    settings.projWidth / 2, // right
    -settings.projHeight / 2, // bottom
    settings.projHeight / 2, // top
    0.5, // near
    10,
  ); // far

  let textureMatrix = mat4.create();
  mat4.translate(textureMatrix, textureMatrix, [0.5, 0.5, 0.5]);
  mat4.scale(textureMatrix, textureMatrix, [0.5, 0.5, 0.5]);
  mat4.multiply(textureMatrix, textureMatrix, lightProjectionMatrix);
  mat4.multiply(textureMatrix, textureMatrix, lightWorldMatrix);

  function render(time) {
    gl.enable(gl.CULL_FACE);
    gl.enable(gl.DEPTH_TEST);

    // first draw from the POV of the light

    // draw to the depth texture
    gl.bindFramebuffer(gl.FRAMEBUFFER, depthFramebuffer);
    gl.viewport(0, 0, depthTextureSize, depthTextureSize);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    // drawScene(
    //     lightProjectionMatrix,
    //     lightWorldMatrix,
    //     mat4.create(),
    //     lightWorldMatrix,
    //     colorProgramInfo);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    // Compute the camera's matrix using look at.
    drawScene(
      camera.projectionMatrix,
      camera.viewMatrix,
      textureMatrix,
      lightWorldMatrix,
      textureProgramInfo,
    );

    // cube.rotate(0.006,[0, 1, 1])

    window.requestAnimationFrame(render);
  }
  render(0);
}
