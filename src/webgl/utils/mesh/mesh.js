import { initShaderProgram } from "../index.js";
import { BasicTex, SkyTexture } from "../textures/index.js";
const { vec2, vec3, mat4, quat } = glMatrix;

export default class Mesh {
  constructor(gl, options) {
    this.gl = gl;
    this.instance = false;

    this.material = options.material || null;
    this.shaderProgram = options.shaderProgram || this.material.shaderProgram;

    this.positions = options.positions;
    this.name = options.name || null;
    this.indices = options.indices;
    this.colors = options.colors || [0.8, 0.6, 0.6, 1.0];
    this.cull = options.cull || gl.BACK;
    this.normalsUse = options.normalsUse || false;
    this.specActive = options.specActive || false;
    this.shadow = options.shadow || false;
    this.textureCoordinates = options.textureCoordinates || null;
    this.textureURL = options.textureURL || null;
    this.parent = options.parent || null;
    this.children = [];

    if (this.parent) {
      this.parent.children.push(this);
    }

    if (this.textureURL) {
      this.texture = new BasicTex(gl, {
        url: this.textureURL,
        texCoord: this.textureCoordinates,
        shaderProgram: this.shaderProgram,
      });
    }

    this.createMatrices();

    this.position = vec3.fromValues(...(options.position || [0.0, 0.0, 0.0]));
    this.translate(this.position);
    this.rotation = options.rotation || null;
    if (this.rotation != null) {
      this.rotate(...this.rotation);
    }

    this.scaling = [1, 1, 1];

    let drawing = this.getDrawType();
    this.indexArray = drawing.array;
    this.drawType = drawing.type;

    this.drawingRanges = [];
    if (this.indexArray.length > 70000) {
      let fractions = this.indexArray.length / 70000;
      let reminder = this.indexArray.length % 70000;
      let current = 0;
      for (let i = 0; i < fractions; i++) {
        this.drawingRanges.push([current, current + 69999, 70000]);
        current += 70000;
      }
      if (reminder != null) {
        this.drawingRanges.push([current, current + reminder - 1, reminder]);
      }
    } else {
      this.drawingRanges.push([
        0,
        this.indexArray.length - 1,
        this.indexArray.length,
      ]);
    }

    this.initializeBuffers();
  }

  getDrawType() {
    if (this.indices.length <= 255)
      return {
        array: new Uint8Array(this.indices),
        type: this.gl.UNSIGNED_BYTE,
      };
    else if (this.indices.length <= 65535)
      return {
        array: new Uint16Array(this.indices),
        type: this.gl.UNSIGNED_SHORT,
      };
    else
      return {
        array: new Uint32Array(this.indices),
        type: this.gl.UNSIGNED_INT,
      };
  }

  initializePositionBuffer() {
    this.positionBuffer = this.gl.createBuffer();
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.positionBuffer);
    this.gl.bufferData(
      this.gl.ARRAY_BUFFER,
      new Float32Array(this.positions),
      this.gl.STATIC_DRAW,
    );
  }

  initializeIndexBuffer() {
    this.indexBuffer = this.gl.createBuffer();
    this.gl.bindBuffer(this.gl.ELEMENT_ARRAY_BUFFER, this.indexBuffer);
    this.gl.bufferData(
      this.gl.ELEMENT_ARRAY_BUFFER,
      this.indexArray,
      this.gl.STATIC_DRAW,
    );
  }

  initializeTextureBuffer() {
    this.textureCoordBuffer = this.gl.createBuffer();
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.textureCoordBuffer);
    this.gl.bufferData(
      this.gl.ARRAY_BUFFER,
      new Float32Array(this.textureCoordinates),
      this.gl.STATIC_DRAW,
    );
  }

  initializeColorBuffer() {
    this.colorBuffer = this.gl.createBuffer();
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.colorBuffer);
    this.gl.bufferData(
      this.gl.ARRAY_BUFFER,
      new Float32Array(this.colors),
      this.gl.STATIC_DRAW,
    );
  }

  initializeNormalBuffer() {
    this.computeVertexNormals();
    this.normalBuffer = this.gl.createBuffer();
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.normalBuffer);
    this.gl.bufferData(
      this.gl.ARRAY_BUFFER,
      new Float32Array(this.normals),
      this.gl.STATIC_DRAW,
    );
  }

  initializeBuffers() {
    this.initializePositionBuffer();
    this.initializeIndexBuffer();
    this.initializeTextureBuffer();

    if (
      this.colors != null &&
      this.colors.length === (this.positions.length * 4) / 3
    ) {
      this.initializeColorBuffer();
    }
    if (this.normalsUse) {
      this.initializeNormalBuffer();
    }
  }

  createMatrices() {
    this.modelMatrix = mat4.create();
    this.normalMatrix = mat4.create();
    this.worldMatrix = mat4.create();
  }

  computeVertexNormals() {
    let preVertNormals = new Array(this.positions.length / 3);
    preVertNormals = preVertNormals.fill(null).map(() => []);
    this.normals = [];

    for (let i = 0; i < this.indices.length; i += 3) {
      let first = vec3.fromValues(
        this.positions[this.indices[i + 1] * 3] -
          this.positions[this.indices[i] * 3],
        this.positions[this.indices[i + 1] * 3 + 1] -
          this.positions[this.indices[i] * 3 + 1],
        this.positions[this.indices[i + 1] * 3 + 2] -
          this.positions[this.indices[i] * 3 + 2],
      );
      let second = vec3.fromValues(
        this.positions[this.indices[i + 2] * 3] -
          this.positions[this.indices[i + 1] * 3],
        this.positions[this.indices[i + 2] * 3 + 1] -
          this.positions[this.indices[i + 1] * 3 + 1],
        this.positions[this.indices[i + 2] * 3 + 2] -
          this.positions[this.indices[i + 1] * 3 + 2],
      );

      let normal = vec3.create();
      vec3.cross(normal, first, second);
      vec3.normalize(normal, normal);

      preVertNormals[this.indices[i]].push(normal);
      preVertNormals[this.indices[i + 1]].push(normal);
      if (typeof preVertNormals[this.indices[i + 2]] === "undefined") {
        console.log(this.indices[i + 2]);
      }
      preVertNormals[this.indices[i + 2]].push(normal);
    }

    preVertNormals.forEach((v, i) => {
      let normal = this.sumArray(v);
      vec3.normalize(normal, normal);
      this.normals.push(...normal);
    });
  }

  sumArray(array) {
    let sum = vec3.create();
    array.forEach((vec) => vec3.add(sum, sum, vec));
    return sum;
  }

  getAttributes(program = null) {
    let shaderProgram = program || this.shaderProgram;
    this.vertexPosition = this.gl.getAttribLocation(
      shaderProgram,
      "aVertexPosition",
    );
    this.texcoordAttributeLocation = this.gl.getAttribLocation(
      shaderProgram,
      "aTextureCoord",
    );
    this.vertexNormal = this.gl.getAttribLocation(
      shaderProgram,
      "aVertexNormal",
    );
    this.vertexColor = this.gl.getAttribLocation(shaderProgram, "aVertexColor");
  }

  // Binding in the beginning
  bindAttributeColor() {
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.colorBuffer);
    this.gl.vertexAttribPointer(
      this.vertexColor,
      4,
      this.gl.FLOAT,
      false,
      0,
      0,
    );
    this.gl.vertexAttribDivisor(this.vertexColor, 0);
    this.gl.enableVertexAttribArray(this.vertexColor);
  }

  bindAttributePosition() {
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.positionBuffer);
    this.gl.vertexAttribPointer(
      this.vertexPosition,
      3,
      this.gl.FLOAT,
      false,
      0,
      0,
    );
    this.gl.vertexAttribDivisor(this.vertexPosition, 0);
    this.gl.enableVertexAttribArray(this.vertexPosition);
  }

  bindAttributeNormals() {
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.normalBuffer);
    this.gl.enableVertexAttribArray(this.vertexNormal);
    this.gl.vertexAttribPointer(
      this.vertexNormal,
      3,
      this.gl.FLOAT,
      false,
      0,
      0,
    );
    this.gl.vertexAttribDivisor(this.vertexNormal, 0);
  }

  bindIndex() {
    this.gl.bindBuffer(this.gl.ELEMENT_ARRAY_BUFFER, this.indexBuffer);
  }

  bindTexture() {
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.textureCoordBuffer);
    this.gl.vertexAttribPointer(
      this.texcoordAttributeLocation,
      2,
      this.gl.FLOAT,
      false,
      0,
      0,
    );
    this.gl.vertexAttribDivisor(this.texcoordAttributeLocation, 0);
    this.gl.enableVertexAttribArray(this.texcoordAttributeLocation);
  }

  bind() {
    if (this.parent == null) {
      this.worldMatrix = this.modelMatrix;
    } else {
      mat4.multiply(
        this.worldMatrix,
        this.parent.worldMatrix,
        this.modelMatrix,
      );
    }
    this.gl.cullFace(this.cull);

    this.getAttributes();
    this.bindAttributePosition();
    if (this.normalsUse) {
      this.bindAttributeNormals();
    }

    if (this.texture) {
      this.bindTexture();
      this.texture.bind();
    } else if (this.colors) {
      if (this.colors.length === (this.positions.length * 4) / 3) {
        this.gl.uniform1f(
          this.gl.getUniformLocation(this.shaderProgram, "uVertexColorCheck"),
          1,
        );
        this.bindAttributeColor();
      } else {
        this.gl.uniform1f(
          this.gl.getUniformLocation(this.shaderProgram, "uVertexColorCheck"),
          0,
        );
        this.gl.uniform4f(
          this.gl.getUniformLocation(this.shaderProgram, "uColor"),
          ...this.colors,
        );
      }
    } else {
      alert("Wrong coloring");
    }

    this.bindIndex();
    this.gl.drawElements(
      this.gl.TRIANGLES,
      this.indexArray.length,
      this.drawType,
      0,
    );
  }

  unbind() {
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, null);
  }

  rotate(angle, axis) {
    mat4.rotate(this.modelMatrix, this.modelMatrix, angle, axis);
  }

  translate(vector) {
    mat4.translate(this.modelMatrix, this.modelMatrix, vector);
  }

  getAbsolutePos() {
    return mat4.getTranslation([], this.worldMatrix);
  }

  setDirection(direction, axis = [0, 1, 0]) {
    if (typeof this.prevAngle !== "undefined") {
      this.rotate(-this.prevAngle, axis);
    }

    let angle =
      -Math.acos(direction[0] / vec2.length(direction)) ||
      -Math.asin(direction[1] / vec2.length(direction)) ||
      0;
    this.prevAngle = angle;

    this.rotate(angle, axis);
  }

  scale(scaleFactors) {
    for (let i = 0; i < this.positions.length; i += 3) {
      this.positions[i] *= scaleFactors[0] / this.scaling[0];
      this.positions[i + 1] *= scaleFactors[1] / this.scaling[1];
      this.positions[i + 2] *= scaleFactors[2] / this.scaling[2];
    }
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.positionBuffer);
    this.gl.bufferData(
      this.gl.ARRAY_BUFFER,
      new Float32Array(this.positions),
      this.gl.STATIC_DRAW,
    );
    this.scaling = scaleFactors;
  }
}
