import { vsPBR } from "../shaders/vertexShaders.js";
import { fsPBR } from "../shaders/fragmentShaders.js";
import { initShaderProgram } from "../index.js"

export default class Material {
  constructor(gl, options)
  {
    this.gl = gl
    this.constant  = options.constant || 1.0;
    this.linear    = options.linear || 0.007;
    this.quadratic = options.quadratic || 0.0002;	    
    this.albedo    = options.albedo || [0.05,0.05,0.05];
    this.ao        = options.ao || 0.9;
    this.metallic  = options.metallic || 0.13;
    this.roughness = options.roughness || 0.13;
    this.ior       = options.ior || 1.13;

    this.shaderProgram = initShaderProgram(gl, vsPBR, fsPBR)
    this.gl.useProgram(this.shaderProgram)
    this.gl.uniform1f(this.gl.getUniformLocation(this.shaderProgram, "uConstant"), this.constant);
    this.gl.uniform1f(this.gl.getUniformLocation(this.shaderProgram, "uLinear"), this.linear);
    this.gl.uniform1f(this.gl.getUniformLocation(this.shaderProgram, "uQuadratic"), this.quadratic);
    this.gl.uniform3f(this.gl.getUniformLocation(this.shaderProgram, "uAlbedo"), ...this.albedo);
    this.gl.uniform1f(this.gl.getUniformLocation(this.shaderProgram, "uAO"), this.ao);
    this.gl.uniform1f(this.gl.getUniformLocation(this.shaderProgram, "uMetallic"), this.metallic);
    this.gl.uniform1f(this.gl.getUniformLocation(this.shaderProgram, "uRoughness"), this.roughness);
    this.gl.uniform1f(this.gl.getUniformLocation(this.shaderProgram, "uIOR"), this.ior);
  }
}