import { initShaderProgram } from "../index.js"
import {vsShadowLight} from "../shaders/vertexShaders.js"
import {fsShadowLight} from "../shaders/fragmentShaders.js"
const { vec3, mat4 } = glMatrix

export default class Light {
  constructor (gl, options)
  {
    this.gl = gl
    this.lightPos = options.lightPos
    this.lightDir = options.lightDir
    this.fieldOfView = options.fieldOfView
    this.projWidth = options.projWidth
    this.projHeight = options.projHeight
    this.shaderProgram = initShaderProgram(gl, vsShadowLight, fsShadowLight)

    const depthTexture = this.gl.createTexture();
    const depthTextureSize = 512;
    this.gl.bindTexture(gl.TEXTURE_2D, depthTexture);
    this.gl.texImage2D(
      this.gl.TEXTURE_2D,   // target
      0,                    // mip level
      this.gl.DEPTH_COMPONENT32F, // internal format
      depthTextureSize,     // width
      depthTextureSize,     // height
      0,                    // border
      this.gl.DEPTH_COMPONENT, // format
      this.gl.FLOAT,           // type
      null                  // data
    );              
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
      depthTexture,         // texture
      0);                   // mip level

    this.lightWorldMatrix = mat4.create()
    mat4.lookAt(
      this.lightWorldMatrix,
      this.lightPos,          // position
      this.lightDir,          // target
      [0, 1, 0],              // up
    );

    this.lightProjectionMatrix = mat4.create()
    mat4.perspective(
      this.lightProjectionMatrix,
      this.fieldOfView,
      this.projWidth / this.projHeight,
      0.1,  
      1000
    );

    this.projectionViewMatrix = mat4.create()
    mat4.multiply(this.projectionViewMatrix, this.lightProjectionMatrix, this.lightWorldMatrix)

    this.reverseLightDirection = vec3.create()
    mat4.getTranslation(this.reverseLightDirection,this.lightWorldMatrix)
    console.log(this.lightDir)
  }


  draw (mesh)
  {

    // draw to the depth texture
    this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, this.depthFramebuffer);
    this.gl.viewport(0, 0, this.depthTextureSize, this.depthTextureSize);
    this.gl.clear(this.gl.COLOR_BUFFER_BIT | this.gl.DEPTH_BUFFER_BIT);

    mesh.gl.useProgram(mesh.shaderProgram)
    mesh.bind()

    this.gl.useProgram(this.shaderProgram)

    mesh.gl.uniformMatrix4fv(
      mesh.gl.getUniformLocation(this.shaderProgram, 'uProjectionViewMatrix'),
      false,
      this.projectionViewMatrix
    );

    mesh.gl.uniformMatrix4fv(
      mesh.gl.getUniformLocation(this.shaderProgram, 'uModelMatrix'),
      false,
      mesh.modelMatrix
    );

    mat4.invert(mesh.normalMatrix, mesh.modelMatrix);
    mat4.transpose(mesh.normalMatrix, mesh.normalMatrix);
    mesh.gl.uniformMatrix4fv(
      mesh.gl.getUniformLocation(this.shaderProgram, 'uNormalMatrix'),
      false,
      mesh.normalMatrix
    );

    mesh.gl.uniformMatrix4fv(
      mesh.gl.getUniformLocation(this.shaderProgram, 'uTextureMatrix'),
      false,
      mat4.create(),
    );

    mesh.gl.activeTexture(mesh.gl.TEXTURE1);
    mesh.gl.bindTexture(mesh.gl.TEXTURE_2D, mesh.depthTexture);
    mesh.gl.uniform1i(mesh.gl.getUniformLocation(this.shaderProgram, 'uProjectedTexture'), 1);
    
    mesh.gl.uniform3fv(
      mesh.gl.getUniformLocation(this.shaderProgram, 'uReverseLightDirection'),
      this.lightDir
    );
    
    mesh.gl.drawElements(mesh.gl.TRIANGLES, mesh.indices.length , mesh.drawType, 0);
    // meshes.foreach(mesh => {
    // })
  }
}