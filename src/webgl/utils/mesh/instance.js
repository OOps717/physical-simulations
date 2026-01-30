import { initShaderProgram } from "../index.js";

const { vec2, mat4 } = glMatrix;

const vertexShaderSource = `#version 300 es
in vec4 a_position;
in vec4 color;
in vec3 normal;

in mat4 matrix;

uniform mat4 uNormalMatrix;
uniform vec3 uDirectionalLight;
uniform vec3 uDirectionalColor;
uniform vec3 uAmbientLight;
uniform vec3 uEyePosition;
uniform vec3 uLightPosition;
uniform bool uSpecActive;
uniform bool uLightUse;
uniform mat4 view;

out vec4 v_color;
out highp vec3 vLighting;

void main() {
  // Multiply the position by the matrix.
  gl_Position = view * matrix * a_position;


  if (uLightUse)
  {
    highp vec3 ambientLight = uAmbientLight;
    vec3 FragPos = vec3(matrix * a_position);
  
  
    highp vec4 transformedNormal = transpose(inverse(uNormalMatrix)) * vec4(normal, 1.0);
    float spec = 1.0;
    vec3 L = normalize(uLightPosition - FragPos.xyz);
    vec3 V = normalize(uEyePosition - FragPos.xyz);
    vec3 H = normalize(L + V);
  
    if(uSpecActive)
    { 
      spec = pow(max(dot(transformedNormal.xyz,H),0.0),12.0); // shininess is the last float
      highp vec3 specularLight = normalize(uDirectionalColor) * 12.0 * spec;
      vLighting = ambientLight + specularLight;
    }
    else
    {
      highp float directional = max(dot(transformedNormal.xyz, H), 0.0);
      highp vec3 directionalVector = normalize(uDirectionalLight);
      highp vec3 directionalLightColor = normalize(uDirectionalColor);
      vLighting = ambientLight + (directionalLightColor * directional);
    }
  }
  else
  {
    vLighting = vec3(1.0);
  }

  // Pass the vertex color to the fragment shader.
  v_color = color;
}
`;

const fragmentShaderSource = `#version 300 es
precision highp float;

// Passed in from the vertex shader.
in vec4 v_color;
in highp vec3 vLighting;

out vec4 outColor;

void main() {
  outColor = vec4(v_color.rgb * vLighting, v_color.a);
}
`;

export default class Instance {
  constructor(gl, options) {
    this.gl = gl;
    this.instance = true;
    this.originMesh = options.mesh;
    this.lightUse = options.lightUse || false;
    this.numInstances = options.numInstances || 3;
    this.position = options.position || null;
    this.rotation = options.rotation || null;

    this.name = this.originMesh.name + "instance" || null;
    this.positions = new Float32Array(this.originMesh.positions);
    this.indices = this.originMesh.indices;

    this.numVertices = this.positions.length / 3;

    this.indexArray = this.originMesh.indexArray;
    this.drawType = this.originMesh.drawType;

    this.normalsUse = this.originMesh.normalsUse;
    this.normals = this.originMesh.normals;
    this.specActive = this.originMesh.specActive;

    this.cull = this.originMesh.cull;
    this.specActive = this.originMesh.specActive;
    this.parentMatrix =
      options.parentMatrix || this.originMesh.parent != null
        ? [this.originMesh.parent.worldMatrix]
        : null;
    this.childColors = options.childColors || this.colors;

    this.shadow = this.originMesh.shadow;
    this.cull = this.originMesh.cull;

    this.colors = options.colors || [
      1,
      0,
      0,
      1, // red
      0,
      1,
      0,
      1, // green
      0,
      0,
      1,
      1, // blue
      1,
      0,
      1,
      1, // magenta
      0,
      1,
      1,
      1, // cyan
    ];

    // this.textureURL = this.originMesh.textureURL
    // this.shadow = this.originMesh.shadow

    this.gl = gl;
    this.shaderProgram = initShaderProgram(
      gl,
      vertexShaderSource,
      fragmentShaderSource,
    );

    this.positionLoc = gl.getAttribLocation(this.shaderProgram, "a_position");
    this.colorLoc = gl.getAttribLocation(this.shaderProgram, "color");
    this.normalLoc = gl.getAttribLocation(this.shaderProgram, "normal");
    this.matrixLoc = gl.getAttribLocation(this.shaderProgram, "matrix");
    this.viewLoc = gl.getUniformLocation(this.shaderProgram, "view");

    // setup the position attribut
    this.positionBuffer = gl.createBuffer();
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.positionBuffer);
    this.gl.bufferData(
      this.gl.ARRAY_BUFFER,
      this.positions,
      this.gl.STATIC_DRAW,
    );
    this.gl.enableVertexAttribArray(this.positionLoc);
    this.gl.vertexAttribPointer(
      this.positionLoc,
      3,
      this.gl.FLOAT,
      false,
      0,
      0,
    );

    this.indexBuffer = this.gl.createBuffer();
    this.gl.bindBuffer(this.gl.ELEMENT_ARRAY_BUFFER, this.indexBuffer);
    this.gl.bufferData(
      this.gl.ELEMENT_ARRAY_BUFFER,
      this.indexArray,
      this.gl.STATIC_DRAW,
    );

    if (this.normalsUse) {
      this.normalBuffer = this.gl.createBuffer();
      this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.normalBuffer);
      this.gl.bufferData(
        this.gl.ARRAY_BUFFER,
        new Float32Array(this.normals),
        this.gl.STATIC_DRAW,
      );
      this.gl.enableVertexAttribArray(this.normalLoc);
      this.gl.vertexAttribPointer(
        this.normalLoc,
        3,
        this.gl.FLOAT,
        false,
        0,
        0,
      );
    }

    // make a typed array with one view per matrix
    this.matrixData = new Float32Array(this.numInstances * 16);
    this.matrices = [];
    this.initMatrices = [];
    for (let i = 0; i < this.numInstances; ++i) {
      const byteOffsetToMatrix = i * 16 * 4;
      const numFloatsForView = 16;
      this.matrices.push(
        new Float32Array(
          this.matrixData.buffer,
          byteOffsetToMatrix,
          numFloatsForView,
        ),
      );
      this.initMatrices.push(mat4.create());
    }

    // positioning
    for (let i = 0; i < this.initMatrices.length; i++) {
      if (this.rotation != null) this.rotate(i, ...this.rotation);
      if (this.position != null) this.translate(i, this.position);
    }

    this.matrixBuffer = this.gl.createBuffer();
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.matrixBuffer);
    this.gl.bufferData(
      this.gl.ARRAY_BUFFER,
      this.matrixData.byteLength,
      this.gl.DYNAMIC_DRAW,
    );

    // set all 4 attributes for matrix
    const bytesPerMatrix = 4 * 16;
    for (let i = 0; i < 4; ++i) {
      const loc = this.matrixLoc + i;
      this.gl.enableVertexAttribArray(loc);
      // note the stride and offset
      const offset = i * 16; // 4 floats per row, 4 bytes per float
      this.gl.vertexAttribPointer(
        loc, // location
        4, // size (num values to pull from buffer per iteration)
        this.gl.FLOAT, // type of data in buffer
        false, // normalize
        bytesPerMatrix, // stride, num bytes to advance to get to next set of values
        offset, // offset in buffer
      );
      // this line says this attribute only changes for each 1 instance
      this.gl.vertexAttribDivisor(loc, 1);
    }

    // setup colors, one per instance
    this.colorBuffer = gl.createBuffer();
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.colorBuffer);
    this.gl.bufferData(
      this.gl.ARRAY_BUFFER,
      new Float32Array(this.colors),
      this.gl.STATIC_DRAW,
    );

    // set attribute for color
    this.gl.enableVertexAttribArray(this.colorLoc);
    this.gl.vertexAttribPointer(this.colorLoc, 4, this.gl.FLOAT, false, 0, 0);

    if (this.colors.length / 4 === this.positions.length / 3) {
      this.gl.vertexAttribDivisor(this.colorLoc, 0);
    } else if (this.numInstances <= this.colors.length) {
      this.gl.vertexAttribDivisor(this.colorLoc, 1);
    } else {
      this.gl.vertexAttribDivisor(this.colorLoc, this.numInstances);
    }

    // if (this.originMesh.parent)
    // {
    //   this.originMesh.parent.children.push(this)
    // }

    this.children = [];
    if (this.originMesh.children) {
      this.originMesh.children.forEach((c) => {
        this.children.push(
          new Instance(gl, {
            mesh: c,
            numInstances: c.instance
              ? this.initMatrices.length * c.numInstances
              : this.initMatrices.length,
            parentMatrix: this.matrices,
            colors: this.colors,
          }),
        );
      });
    }
  }

  rotate(i, angle, axis) {
    mat4.rotate(this.initMatrices[i], this.initMatrices[i], angle, axis);
  }

  translate(i, vector) {
    mat4.translate(this.initMatrices[i], this.initMatrices[i], vector);
  }

  setColors(colors) {
    this.colors = colors;
    this.colorBuffer = this.gl.createBuffer();
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.colorBuffer);
    this.gl.bufferData(
      this.gl.ARRAY_BUFFER,
      new Float32Array(this.colors),
      this.gl.STATIC_DRAW,
    );

    // set attribute for color
    this.gl.enableVertexAttribArray(this.colorLoc);
    this.gl.vertexAttribPointer(this.colorLoc, 4, this.gl.FLOAT, false, 0, 0);

    if (this.colors.length / 4 >= this.positions.length / 3) {
      this.gl.vertexAttribDivisor(this.colorLoc, 0);
    } else if (this.numInstances <= this.colors.length) {
      this.gl.vertexAttribDivisor(this.colorLoc, 1);
    } else {
      this.gl.vertexAttribDivisor(this.colorLoc, this.numInstances);
    }

    this.children.forEach((c) => c.setColors(colors));
  }

  bind(camera) {
    this.gl.useProgram(this.shaderProgram);
    if (this.parentMatrix != null) {
      let i = 0;
      for (let j = 1; j <= this.initMatrices.length; j++) {
        mat4.multiply(
          this.matrices[j - 1],
          this.parentMatrix[i],
          mat4.multiply(
            [],
            this.originMesh.modelMatrix,
            this.initMatrices[j - 1],
          ),
        );
        if (j % (this.initMatrices.length / this.parentMatrix.length) === 0) {
          i++;
        }
      }
    } else {
      for (let i = 0; i < this.initMatrices.length; i++) {
        mat4.copy(this.matrices[i], this.initMatrices[i]);
      }
    }
    this.gl.cullFace(this.cull);

    this.gl.uniform1f(
      this.gl.getUniformLocation(this.shaderProgram, "uLightUse"),
      this.lightUse,
    );

    this.gl.uniformMatrix4fv(this.viewLoc, false, camera.projectionViewMatrix);

    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.positionBuffer);
    this.gl.vertexAttribPointer(
      this.positionLoc,
      3,
      this.gl.FLOAT,
      false,
      0,
      0,
    );
    this.gl.bindBuffer(this.gl.ELEMENT_ARRAY_BUFFER, this.indexBuffer);

    if (this.normalsUse) {
      this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.normalBuffer);
      this.gl.vertexAttribPointer(
        this.normalLoc,
        3,
        this.gl.FLOAT,
        false,
        0,
        0,
      );
    }

    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.colorBuffer);
    this.gl.vertexAttribPointer(this.colorLoc, 4, this.gl.FLOAT, false, 0, 0);
    if (this.colors.length / 4 === this.positions.length / 3) {
      this.gl.vertexAttribDivisor(this.colorLoc, 0);
    } else if (this.numInstances <= this.colors.length) {
      this.gl.vertexAttribDivisor(this.colorLoc, 1);
    } else {
      this.gl.vertexAttribDivisor(this.colorLoc, this.numInstances);
    }

    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.matrixBuffer);
    this.gl.bufferSubData(this.gl.ARRAY_BUFFER, 0, this.matrixData);
    for (let i = 0; i < 4; ++i) {
      this.gl.vertexAttribPointer(
        this.matrixLoc + i, // location
        4, // size (num values to pull from buffer per iteration)
        this.gl.FLOAT, // type of data in buffer
        false, // normalize
        4 * 16, // stride, num bytes to advance to get to next set of values
        i * 16, // offset in buffer
      );
      this.gl.vertexAttribDivisor(this.matrixLoc + i, 1);
    }

    this.gl.drawElementsInstanced(
      this.gl.TRIANGLES,
      this.indices.length,
      this.drawType,
      0,
      this.numInstances,
    );

    if (this.children.length !== 0) {
      this.children.forEach((c) => {
        c.parentMatrix = this.matrices;
        c.bind(camera);
      });
    }
  }
}
