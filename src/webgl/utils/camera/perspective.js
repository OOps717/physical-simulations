const { quat, mat4, vec2, vec3 } = glMatrix;

export default class Camera {
  constructor(gl, canvas, options) {
    // Camera perspective
    this.projectionMatrix = mat4.create();
    mat4.perspective(
      this.projectionMatrix,
      options.fieldOfView,
      options.aspect,
      options.zNear,
      options.zFar,
    );

    this.upVector = options.upVector || vec3.fromValues(0, 1, 0);
    this.forwardSpeed = options.forwardSpeed || 0.35;
    this.maxSpeed = options.maxSpeed || 1;
    this.maxRotationSpeed = options.maxRotationSpeed || 5;
    this.shadow = options.shadow || null;

    this.lightDirection = vec3.fromValues(...options.lightDirection) || null;
    this.lightDirectionColor = options.lightDirectionColor || [1.0, 1.0, 1.0];
    this.lightPosition = options.lightPosition || [30.0, 5.0, 30.0];

    if (this.lightDirection) {
      this.lightWorldMatrix = mat4.lookAt(
        [],
        [this.lightPosition[0], this.lightPosition[1], this.lightPosition[2]],
        [
          this.lightDirection[0],
          this.lightDirection[1],
          this.lightDirection[2],
        ],
        [0, 1, 0],
      );
    }

    this.lightAmbient = options.lightAmbient || null;

    this.shadow = options.shadow || null;

    this.canvas = canvas;

    // View from the camera
    this.viewMatrix = mat4.create();
    if (options.lookAt) {
      mat4.lookAt(
        this.viewMatrix,
        options.position,
        options.lookAt,
        this.upVector,
      );
    } else {
      mat4.translate(this.viewMatrix, this.viewMatrix, options.position);
    }

    this.transformationMatrix = mat4.create();
    mat4.invert(this.transformationMatrix, this.viewMatrix);

    this.position = vec3.create();
    mat4.getTranslation(this.position, this.transformationMatrix);

    this.rotation = quat.create();
    mat4.getRotation(this.rotation, this.transformationMatrix);

    // Get forward and backward vectors of view

    this.forward = vec3.fromValues(
      -this.transformationMatrix[2],
      -this.transformationMatrix[6],
      -this.transformationMatrix[10],
    );
    vec3.transformQuat(this.forward, this.forward, this.rotation);
    vec3.normalize(this.forward, this.forward);
    this.backward = vec3.create();
    vec3.negate(this.backward, this.forward);

    // Create projection-view matrix
    this.projectionViewMatrix = mat4.create();
    mat4.multiply(
      this.projectionViewMatrix,
      this.projectionMatrix,
      this.viewMatrix,
    );
  }

  updateView() {
    this.forward = vec3.fromValues(
      -this.transformationMatrix[2],
      -this.transformationMatrix[6],
      -this.transformationMatrix[10],
    );
    vec3.transformQuat(this.forward, this.forward, this.rotation);
    vec3.normalize(this.forward, this.forward);
    vec3.negate(this.backward, this.forward);
    mat4.getRotation(this.rotation, this.transformationMatrix);
  }

  rotateItself(angle, axis) {
    mat4.rotate(
      this.transformationMatrix,
      this.transformationMatrix,
      (angle * Math.PI) / 180,
      axis,
    );

    // Update things
    this.updateView();
    mat4.invert(this.viewMatrix, this.transformationMatrix);
    mat4.multiply(
      this.projectionViewMatrix,
      this.projectionMatrix,
      this.viewMatrix,
    );
  }

  rotateAboutPoint(angle, axis, distance = 20) {
    let deplacementVector = vec3.scale([], this.forward, distance);

    mat4.translate(
      this.transformationMatrix,
      this.transformationMatrix,
      deplacementVector,
    );
    mat4.rotate(
      this.transformationMatrix,
      this.transformationMatrix,
      (angle * Math.PI) / 180,
      axis,
    );
    mat4.translate(this.transformationMatrix, this.transformationMatrix, [
      -deplacementVector[0],
      -deplacementVector[1],
      -deplacementVector[2],
    ]);

    // Update things
    this.updateView();
    mat4.invert(this.viewMatrix, this.transformationMatrix);
    mat4.multiply(
      this.projectionViewMatrix,
      this.projectionMatrix,
      this.viewMatrix,
    );
  }

  translate(vector) {
    mat4.translate(
      this.transformationMatrix,
      this.transformationMatrix,
      vector,
    );

    // Update things
    mat4.getTranslation(this.position, this.transformationMatrix);
    mat4.invert(this.viewMatrix, this.transformationMatrix);
    mat4.multiply(
      this.projectionViewMatrix,
      this.projectionMatrix,
      this.viewMatrix,
    );
  }

  control() {
    this.mousePosition = null;
    this.canvas.addEventListener("mousemove", (e) => {
      var infoPosition = this.getInfo([vec2.fromValues(e.clientX, e.clientY)]);
      this.mousePosition = infoPosition;
    });

    this.buttonDown = null;
    this.canvas.addEventListener("mousedown", (e) => {
      var infoButton = this.getInfo([
        e.which,
        vec2.fromValues(e.clientX, e.clientY),
      ]);
      this.buttonDown = infoButton;
    });

    this.buttonUp = null;
    this.canvas.addEventListener("mouseup", (e) => {
      var infoButton = this.getInfo([e.which]);
      this.buttonUp = infoButton;
    });

    this.canvas.addEventListener("contextmenu", (e) => e.preventDefault());

    this.mouseIn = this.getInfo([true]);
    this.canvas.addEventListener("mouseleave", (event) => {
      if (this.buttonDown != null && this.buttonDown[0]) {
        var infoMouse = this.getInfo([false]);
        this.mouseIn = infoMouse;
      }
    });
    this.canvas.addEventListener("mouseenter", (event) => {
      var infoMouse = this.getInfo([true]);
      this.mouseIn = infoMouse;
    });

    this.wheel = null;
    window.addEventListener("wheel", (e) => {
      const delta = Math.sign(-e.deltaY);
      var infoWheel = this.getInfo([delta, true]);
      this.wheel = infoWheel;
    });

    this.direction = vec2.create();
  }

  getInfo(elements) {
    let accInfo = { ...elements };
    return accInfo;
  }

  updateControls() {
    if (this.wheel != null && this.wheel[1]) {
      if (this.wheel[0] > 0) {
        this.translate(this.forward);
      }
      if (this.wheel[0] < 0) this.translate(this.backward);
      this.wheel[1] = false;
    }

    if (
      this.buttonDown != null &&
      this.mousePosition != null &&
      this.mouseIn[0]
    ) {
      vec2.subtract(this.direction, this.mousePosition[0], this.buttonDown[1]);
      let acceleration = vec2.length(this.direction) / this.canvas.width;
      if (this.buttonUp == null) {
        switch (this.buttonDown[0]) {
          case 1:
            let rotationSpeed = acceleration * this.maxRotationSpeed;
            if (Math.abs(this.direction[0]) > Math.abs(this.direction[1])) {
              let dir = this.direction[0] > 0 ? 1 : -1;
              this.rotateAboutPoint(rotationSpeed, [0, dir, 0]);
            } else {
              let dir = this.direction[1] > 0 ? 1 : -1;
              this.rotateAboutPoint(rotationSpeed, [dir, 0, 0]);
            }
            break;
          case 3:
            let move = vec2.create();
            vec2.normalize(move, this.direction);
            // move = vec3.fromValues(move[0],0,move[1])

            // let projection =
            //   vec3.subtract([],
            //     move,
            //     vec3.scale([], vec3.fromValues(1,0,1),
            //       vec3.dot(move,vec3.fromValues(1,0,1))/Math.sqrt(2))
            //     )

            // console.log(move, projection)

            this.translate([
              move[0] * acceleration * this.maxSpeed,
              move[1] * acceleration * this.maxSpeed,
              0,
            ]);
            break;
          default:
            break;
        }
      } else {
        this.buttonDown = this.buttonUp = null;
      }
    }
  }

  render(meshes) {
    if (this.shadow) {
      this.shadow.render();
    }

    meshes.forEach((mesh) => {
      mesh.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      mesh.gl.useProgram(mesh.shaderProgram);

      if (mesh.shadow) {
        this.shadow.bindUniforms(mesh.shaderProgram);
        mesh.gl.uniform1f(
          mesh.gl.getUniformLocation(mesh.shaderProgram, "uVertexShadowCheck"),
          1,
        );
      } else {
        mesh.gl.uniform1f(
          mesh.gl.getUniformLocation(mesh.shaderProgram, "uVertexShadowCheck"),
          0,
        );
      }

      mesh.gl.uniform3f(
        mesh.gl.getUniformLocation(mesh.shaderProgram, "uEyePosition"),
        ...this.position,
      );
      if (this.lightDirection) {
        mesh.gl.uniform3f(
          mesh.gl.getUniformLocation(mesh.shaderProgram, "uDirectionalColor"),
          ...this.lightDirectionColor,
        );

        mesh.gl.uniform3f(
          mesh.gl.getUniformLocation(mesh.shaderProgram, "uDirectionalLight"),
          this.lightWorldMatrix[2],
          this.lightWorldMatrix[6],
          this.lightWorldMatrix[10],
        );

        mesh.gl.uniform3f(
          mesh.gl.getUniformLocation(mesh.shaderProgram, "uLightPosition"),
          ...this.lightPosition,
        );
        mesh.gl.uniform1i(
          mesh.gl.getUniformLocation(mesh.shaderProgram, "uSpecActive"),
          mesh.specActive,
        );
      }
      if (this.lightAmbient) {
        mesh.gl.uniform3f(
          mesh.gl.getUniformLocation(mesh.shaderProgram, "uAmbientLight"),
          ...this.lightAmbient,
        );
      }

      if (!mesh.instance) {
        mesh.gl.uniformMatrix4fv(
          mesh.gl.getUniformLocation(
            mesh.shaderProgram,
            "uProjectionViewMatrix",
          ),
          false,
          this.projectionViewMatrix,
        );

        mesh.gl.uniformMatrix4fv(
          mesh.gl.getUniformLocation(mesh.shaderProgram, "uModelMatrix"),
          false,
          mesh.worldMatrix,
        );

        if (mesh.normalsUse) {
          mat4.invert(mesh.normalMatrix, mesh.worldMatrix);
          mat4.transpose(mesh.normalMatrix, mesh.normalMatrix);
          mesh.gl.uniformMatrix4fv(
            mesh.gl.getUniformLocation(mesh.shaderProgram, "uNormalMatrix"),
            false,
            mesh.normalMatrix,
          );
        }

        mesh.bind();

        // if(mesh.drawingRanges.length>1)
        // {
        //   mesh.drawingRanges.forEach(
        //     drawCall =>
        //     {
        //       mesh.bind()
        //       mesh.gl.drawElements(mesh.gl.TRIANGLES, drawCall[2], mesh.drawType, mesh.drawType*drawCall[0])
        //     }
        //   )
        // }
        // else
        //   mesh.drawingRanges.forEach(
        //     drawCall => mesh.gl.drawElements(mesh.gl.TRIANGLES, drawCall[2], mesh.drawType, mesh.drawType*drawCall[0])
        //   )
      }
      if (mesh.instance) {
        if (mesh.normalsUse) {
          mesh.gl.uniformMatrix4fv(
            mesh.gl.getUniformLocation(mesh.shaderProgram, "uNormalMatrix"),
            false,
            mat4.create(),
          );
        }

        mesh.bind(this);
      }
    });
  }
}
