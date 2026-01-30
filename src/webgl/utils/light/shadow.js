import { ConstructionOutlined } from "@mui/icons-material";
import { initShaderProgram } from "../index.js"

const { quat, mat4, vec2, vec3 } = glMatrix

const vsColor = `#version 300 es
in vec4 aVertexPosition;

uniform mat4 uProjectionViewMatrix;
uniform mat4 uModelMatrix;

void main() {
  // Multiply the position by the matrices.
  gl_Position = uProjectionViewMatrix * uModelMatrix * aVertexPosition;
}
`;

const fsColor = `#version 300 es
precision highp float;

uniform vec4 uColor;
out vec4 outColor;

void main() {
  outColor = uColor;
}
`;


export default class ShadowMap 
{ 
  constructor(gl, options)
  {
    this.gl = gl
    this.camera = options.camera
    this.mesh = options.mesh 
    this.program = initShaderProgram(this.gl, vsColor, fsColor);

    this.depthTextureSize = options.shadowSize || 1024;
    this.depthTexture = this.gl.createTexture();
    this.gl.bindTexture(this.gl.TEXTURE_2D, this.depthTexture);
    this.gl.texImage2D(
      this.gl.TEXTURE_2D,      // target
      0,                  // mip level
      this.gl.DEPTH_COMPONENT32F, // internal format
      this.depthTextureSize,   // width
      this.depthTextureSize,   // height
      0,                  // border
      this.gl.DEPTH_COMPONENT, // format
      this.gl.FLOAT,           // type
      null);              // data
    this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_MAG_FILTER, this.gl.NEAREST);
    this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_MIN_FILTER, this.gl.NEAREST);
    this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_WRAP_S, this.gl.CLAMP_TO_EDGE);
    this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_WRAP_T, this.gl.CLAMP_TO_EDGE);

    this.depthFramebuffer = this.gl.createFramebuffer();
    this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, this.depthFramebuffer);
    this.gl.framebufferTexture2D(
      this.gl.FRAMEBUFFER,       // target
      this.gl.DEPTH_ATTACHMENT,  // attachment point
      this.gl.TEXTURE_2D,        // texture target
      this.depthTexture,         // texture
      0
    ); 
    

    this.lightWorldMatrix = mat4.lookAt([],
      [this.camera.lightPosition[0], this.camera.lightPosition[1], this.camera.lightPosition[2]], 
      [this.camera.lightDirection[0], this.camera.lightDirection[1], this.camera.lightDirection[2]],
      [0, 1, 0],
    );

    this.projWidth = options.projWidth || 4
    this.projHeight = options.projHeight || 4
    this.near = options.near || 0.5
    this.far = options.far || 100

    this.lightProjectionMatrix =  mat4.ortho([],
            -this.projWidth / 2,  
            this.projWidth / 2, 
            -this.projHeight / 2, 
            this.projHeight / 2, 
            this.near,                  
            this.far
    );
    

    this.lightProjectionViewMatrix = mat4.multiply([], this.lightProjectionMatrix, this.lightWorldMatrix)
  }


  draw()
  {
    this.gl.useProgram(this.program);

    this.gl.uniformMatrix4fv(
      this.gl.getUniformLocation(this.program, 'uProjectionViewMatrix'),
      false,
      this.lightProjectionViewMatrix
    );

    this.mesh.forEach(m => {
      m.vertexPosition = this.gl.getAttribLocation(this.program, 'aVertexPosition')
      m.bindAttributePosition()

      this.gl.bindBuffer(this.gl.ELEMENT_ARRAY_BUFFER, m.indexBuffer);

      this.gl.uniformMatrix4fv(
        this.gl.getUniformLocation(this.program, 'uModelMatrix'),
        false,
        m.worldMatrix
      );
      this.gl.uniform4f(this.gl.getUniformLocation(this.program, "uColor"), ...m.colors);

      this.gl.drawElements(this.gl.TRIANGLES, m.indexArray.length , m.drawType, 0);
    });
  }

  bindUniforms(program)
  {
    this.textureMatrix = mat4.create();
    mat4.translate(this.textureMatrix, this.textureMatrix, [0.5, 0.5, 0.5]);
    mat4.scale(this.textureMatrix, this.textureMatrix, [0.5, 0.5, 0.5]);
    mat4.multiply(this.textureMatrix, this.textureMatrix, this.lightProjectionMatrix);
    mat4.multiply(this.textureMatrix, this.textureMatrix, this.lightWorldMatrix);

    this.gl.uniformMatrix4fv(
      this.gl.getUniformLocation(program, 'uTextureMatrix'),
      false,
      this.textureMatrix
    );

    this.gl.uniform1i(this.gl.getUniformLocation(program, 'uProjectedTexture'), this.depthTexture);
  }

  render() 
  {
    // draw to the depth texture
    this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, this.depthFramebuffer);
    this.gl.viewport(0, 0, this.depthTextureSize, this.depthTextureSize);
    this.gl.clear(this.gl.COLOR_BUFFER_BIT | this.gl.DEPTH_BUFFER_BIT);
  
    this.draw ();

    this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, null);
    this.gl.viewport(0, 0, this.gl.canvas.width, this.gl.canvas.height);
    this.gl.clearColor(0, 0, 0, 1);
    this.gl.clear(this.gl.COLOR_BUFFER_BIT | this.gl.DEPTH_BUFFER_BIT);
  }
}