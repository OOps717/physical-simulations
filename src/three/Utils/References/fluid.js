import colormap from "colormap";
import * as THREE from "three";

var simHeight = 1.1;

var U_FIELD = 0;
var V_FIELD = 1;
var S_FIELD = 2;

class Field {
  constructor(nx, ny) {
    this.nx = nx;
    this.ny = ny;
    this.size = nx * ny;
    this.data = new Float32Array(nx * ny).fill(0.0);
    this.newData = new Float32Array(nx * ny).fill(0.0);
  }

  at(i, j) {
    return this.data[i * this.ny + j];
  }

  fill(value) {
    this.data.fill(value);
  }

  write(i, j, value) {
    this.data[i * this.ny + j] = value;
  }

  atNew(i, j) {
    return this.newData[i * this.ny + j];
  }

  writeNew(i, j, value) {
    this.newData[i * this.ny + j] = value;
  }
}

export default class Fluid {
  constructor(options = {}) {
    this.simulationNr = options.mode || 1;
    this.h = options.h || 20.0; // cell size
    this.numX = options.numX + 2 || 270 / 2 + 2; // cell number on x
    this.numY = options.numY + 2 || 180 / 2 + 2; // cell number on y

    this.prevScale = { x: 1, y: 1 };
    this.scale = {
      x: 1500 / (this.numX * this.h),
      y: 1000 / (this.numY * this.h),
    };

    this.density = options.density;
    this.simulation = {
      gravity: -9.81,
      flowVelocity: options.flowVelocity || 2000,
      dt: options.dt || 1.0 / 60,
      overRelaxation: options.overRelaxation || 1.9,
      numIters: 50,
      frameNr: 0,
      obstacleX: 0.0,
      obstacleY: 0.0,
      obstacleRadius: 75,
      paused: false,
      sceneNr: 0,
      showObstacle: true,
      showStreamlines: false,
      showVelocities: false,
      showPressure: options.showPressure || false,
      showSmoke: options.showSmoke || false,
      choice: "p",
      height: this.numY * this.h,
      width: this.numX * this.h,
      leftVelocities: options.leftVelocities,
      topVelocities: options.topVelocities,
      bottomVelocities: options.bottomVelocities,
    };

    this.u = new Field(this.numX, this.numY); // horizontal vector
    this.v = new Field(this.numX, this.numY); // vertical vector
    this.p = new Field(this.numX, this.numY); // pression
    this.s = new Field(this.numX, this.numY); // obstacles
    this.m = new Field(this.numX, this.numY); // Smoke advection
    this.m.fill(1.0);

    this.nshades = options.nshades;
    this.colormapType = options.colormapType;
    this.lut = colormap({
      colormap: this.colormapType,
      nshades: this.nshades,
      format: "float",
      alpha: 1,
    });
  }

  // --------------------------------------- Calcul -------------------------------------------------
  integrate(dt, gravity) {
    /**
     * Adding gravity to the vertical velocity for each cell
     */

    for (var i = 1; i < this.numX; i++) {
      for (var j = 1; j < this.numY - 1; j++) {
        if (this.s.at(i, j) != 0.0 && this.s.at(i, j) != 0.0) {
          this.v.write(i, j, this.v.at(i, j) + gravity * dt);
        }
      }
    }
  }

  solveIncompressibility(numIters, dt) {
    /**
     *  Solve p = p + d/s ⋅ ρ⋅h/Δt and update velocity vectors
     *  ρ⋅h/dt - common part
     */

    var n = this.numY;
    var cp = (this.density * this.h) / dt; // common part for each cell

    // Iteration for each cell n times
    for (var iter = 0; iter < numIters; iter++) {
      for (var i = 1; i < this.numX - 1; i++) {
        for (var j = 1; j < this.numY - 1; j++) {
          // If the cell is an obstacle we skip the calculations
          if (this.s.at(i, j) == 0.0) continue;
          var sx0 = this.s.at(i - 1, j);
          var sx1 = this.s.at(i + 1, j);
          var sy0 = this.s.at(i, j - 1);
          var sy1 = this.s.at(i, j + 1);
          var s = sx0 + sx1 + sy0 + sy1;

          // If the cell is rounded by obstacles
          if (s == 0.0) continue;
          var div =
            this.u.at(i + 1, j) -
            this.u.at(i, j) +
            this.v.at(i, j + 1) -
            this.v.at(i, j);

          var p = -div / s; // p = - d/s
          p *= this.simulation.overRelaxation; // p = - o ⋅ d/s

          this.p.write(i, j, this.p.at(i, j) + cp * p);
          this.u.write(i, j, this.u.at(i, j) - sx0 * p);
          this.u.write(i + 1, j, this.u.at(i + 1, j) + sx1 * p);
          this.v.write(i, j, this.v.at(i, j) - sy0 * p);
          this.v.write(i, j + 1, this.v.at(i, j + 1) + sy1 * p);
        }
      }
    }
  }

  extrapolate() {
    /**
     * Give values to the border cells
     */
    var n = this.numY;
    for (var i = 0; i < this.numX; i++) {
      this.u.write(i, 0, this.u.at(i, 1));
      this.u.write(i, n - 1, this.u.at(i, n - 2));
    }
    for (var j = 0; j < this.numY; j++) {
      this.v.write(0, j, this.v.at(1, j));
      this.v.write(this.numX - 1, j, this.v.at(this.numX - 2, j));
    }
  }

  sampleField(x, y, field) {
    /**
     * Interpolation part
     */
    var n = this.numY;
    var h = this.h;
    var h1 = 1.0 / h;
    var h2 = 0.5 * h;

    // Find correct coordinates within the field
    x = Math.max(Math.min(x, this.numX * h), h);
    y = Math.max(Math.min(y, this.numY * h), h);

    var dx = 0.0;
    var dy = 0.0;

    var f;

    switch (field) {
      case U_FIELD:
        f = this.u;
        dy = h2;
        break;
      case V_FIELD:
        f = this.v;
        dx = h2;
        break;
      case S_FIELD:
        f = this.m;
        dx = h2;
        dy = h2;
        break;
    }

    var x0 = Math.min(Math.floor((x - dx) * h1), this.numX - 1);
    var tx = (x - dx - x0 * h) * h1;
    var x1 = Math.min(x0 + 1, this.numX - 1);

    var y0 = Math.min(Math.floor((y - dy) * h1), this.numY - 1);
    var ty = (y - dy - y0 * h) * h1;
    var y1 = Math.min(y0 + 1, this.numY - 1);

    var sx = 1.0 - tx;
    var sy = 1.0 - ty;

    var val =
      sx * sy * f.at(x0, y0) +
      tx * sy * f.at(x1, y0) +
      tx * ty * f.at(x1, y1) +
      sx * ty * f.at(x0, y1);

    return val;
  }

  avgU(i, j) {
    var n = this.numY;
    var u =
      (this.u.at(i, j - 1) +
        this.u.at(i, j) +
        this.u.at(i + 1, j - 1) +
        this.u.at(i + 1, j)) *
      0.25;
    return u;
  }

  avgV(i, j) {
    var n = this.numY;
    var v =
      (this.v.at(i - 1, j) +
        this.v.at(i, j) +
        this.v.at(i - 1, j + 1) +
        this.v.at(i, j + 1)) *
      0.25;
    return v;
  }

  advectVel(dt) {
    this.u.newData.set(this.u.data);
    this.v.newData.set(this.v.data);

    var n = this.numY;
    var h = this.h;
    var h2 = 0.5 * h;

    for (var i = 1; i < this.numX; i++) {
      for (var j = 1; j < this.numY; j++) {
        if (
          this.s.at(i, j) != 0.0 &&
          this.s.at(i - 1, j) != 0.0 &&
          j < this.numY - 1
        ) {
          var u = this.u.at(i, j);
          var v = this.avgV(i, j);
          var x = i * h - dt * u;
          var y = j * h + h2 - dt * v;
          u = this.sampleField(x, y, U_FIELD);
          this.u.writeNew(i, j, u);
        }
        if (
          this.s.at(i, j) != 0.0 &&
          this.s.at(i, j - 1) != 0.0 &&
          i < this.numX - 1
        ) {
          var u = this.avgU(i, j);
          var v = this.v.at(i, j);
          var x = i * h + h2 - dt * u;
          var y = j * h - dt * v;
          v = this.sampleField(x, y, V_FIELD);
          this.v.writeNew(i, j, v);
        }
      }
    }

    this.u.data.set(this.u.newData);
    this.v.data.set(this.v.newData);
    // this.u.set(this.newU);
    // this.v.set(this.newV);
  }

  advectSmoke(dt) {
    // this.newM.set(this.m);
    this.m.newData.set(this.m.data);
    var n = this.numY;
    var h = this.h;
    var h2 = 0.5 * h;

    // loop on fluid domain (exclude boundaries)
    for (var i = 1; i < this.numX - 1; i++) {
      for (var j = 1; j < this.numY - 1; j++) {
        if (this.s.at(i, j) != 0.0) {
          var u = (this.u.at(i, j) + this.u.at(i + 1, j)) * 0.5;
          var v = (this.v.at(i, j) + this.v.at(i, j + 1)) * 0.5;
          var x = i * h + h2 - dt * u;
          var y = j * h + h2 - dt * v;
          this.m.writeNew(i, j, this.sampleField(x, y, S_FIELD));
        }
      }
    }
    this.m.data.set(this.m.newData);
  }

  simulate(dt, gravity, numIters) {
    this.integrate(dt, gravity);

    this.p.fill(0.0);
    this.solveIncompressibility(numIters, dt);

    this.extrapolate();
    this.advectVel(dt);
    this.advectSmoke(dt);
  }

  // ------------------------------- Affichage ---------------------------------------------
  getColor(value, minV, maxV, lut) {
    let alpha = Math.min(Math.max(value, minV), maxV);
    alpha = (alpha - minV) / (maxV - minV) || 0;
    const colorPosition = Math.round(alpha * (this.nshades - 1));
    const color = lut[colorPosition];
    return [color[0], color[1], color[2]];
  }

  setObstacle(x, y, reset) {
    var vx = 0.0;
    var vy = 0.0;
    var r = this.simulation.obstacleRadius;

    if (!this.obstacle) {
      let geometryC = new THREE.CircleGeometry(
        Math.round((r * this.simulation.stepX) / this.h) * 1.3,
        32,
      );
      this.obstacle = new THREE.Mesh(
        geometryC,
        new THREE.MeshBasicMaterial({ color: 0xffffff }),
      );
      this.obstacle.name = "obstacle";
      this.plane.add(this.obstacle);
    } else {
      let geometryC = new THREE.CircleGeometry(
        Math.round((r * this.simulation.stepX) / this.h) * 1.3,
        32,
      );
      this.obstacle.geometry = geometryC;
    }
    this.obstacle.position.x = Math.round((x * this.simulation.stepX) / this.h);
    this.obstacle.position.y =
      this.simulation.height - Math.round((y * this.simulation.stepY) / this.h);
    this.obstacle.position.z = 1;

    if (!reset) {
      vx = (x - this.simulation.obstacleX) / this.simulation.dt;
      vy = (y - this.simulation.obstacleY) / this.simulation.dt;
    }

    this.simulation.obstacleX = x;
    this.simulation.obstacleY = y;
    var n = this.numY;

    for (var i = 1; i < this.numX - 1; i++) {
      for (var j = 1; j < this.numY - 1; j++) {
        this.s.write(i, j, 1.0);
        let dx = (i + 0.5) * this.h - x;
        let dy = (j + 0.5) * this.h - y;

        if (dx * dx + dy * dy < r * r) {
          this.s.write(i, j, 0.0);

          if (this.simulation.simulationNr == 2)
            this.m.write(
              i,
              j,
              0.5 + 0.5 * Math.sin(0.1 * this.simulation.frameNr),
            );
          else this.m.write(i, j, 1.0);

          this.u.write(i, j, vx);
          this.u.write(i + 1, j, vx);
          this.v.write(i, j, vy);
          this.v.write(i, j + 1, vy);
        }
      }
    }

    // for (var i = 1; i < this.numX-1; i++) {
    //   for (var j = 1; j < this.numY-1; j++) {

    //     this.s[i*n + j] = 1.0;
    //     let dx = (i - 0.5) * this.h - x;
    //     let dy = (j - 0.5) * this.h - y;

    //     if (dx * dx + dy * dy < r * r) {

    //       this.s[(i-1)*n + j] = 0.0;
    //       this.s[i*n + j] = 0.0;
    //       this.s[(i-1)*n + j-1] = 0.0;
    //       this.s[i*n + j-1] = 0.0;

    //       if (this.simulation.simulationNr == 2) this.m[i*n + j] = 0.5 + 0.5 * Math.sin(0.1 * this.simulation.frameNr)
    //       else this.m[i*n + j] = 1.0;

    //       this.u[i*n + j] = vx;
    //       this.u[(i-1)*n + j] = vx;
    //       this.v[i*n + j] = vy;
    //       this.v[i*n + j-1] = vy;
    //     }
    //   }
    // }
    this.simulation.showObstacle = true;
  }

  startSimulate(choice) {
    this.simulate(
      this.simulation.dt,
      this.simulation.gravity,
      this.simulation.numIters,
    );
    this.simulation.frameNr++;
    switch (choice) {
      case "cell":
        this.drawByCell();
        break;
      case "point":
        this.draw();
        break;
      default:
        break;
    }
  }

  setupSimulation(scene) {
    if (!this.plane) {
      let geometry = new THREE.PlaneGeometry(
        this.simulation.width,
        this.simulation.height,
        this.numX - 1,
        this.numY - 1,
      ).toNonIndexed();
      geometry.translate(
        this.simulation.width / 2,
        this.simulation.height / 2,
        0,
      );
      this.plane = new THREE.Mesh(
        geometry,
        new THREE.MeshBasicMaterial({ vertexColors: true, wireframe: false }),
      );
      scene.add(this.plane);
    } else {
      let geometry = new THREE.PlaneGeometry(
        this.simulation.width,
        this.simulation.height,
        this.numX - 1,
        this.numY - 1,
      ).toNonIndexed();
      geometry.translate(
        this.simulation.width / 2,
        this.simulation.height / 2,
        0,
      );
      this.plane.geometry = geometry;
    }
    this.simulation.stepX = this.simulation.width / (this.numX - 1);
    this.simulation.stepY = this.simulation.height / (this.numY - 1);
    this.plane.scale.x = this.scale.x;
    this.plane.scale.y = this.scale.y;
    this.plane.position.x = (-this.simulation.width / 2) * this.scale.x;
    this.plane.position.y = (-this.simulation.height / 2) * this.scale.y;

    /*
      // fluid domain
      for (var i = 0; i < this.numX; i++) {
        for (var j = 0; j < this.numY; j++) {
          this.s[i*n + j] = 1.
        }
      }
      // left boundary condition
      for (var j = 0; j < this.numY; j++) {
        let i = 0
        this.s[i*n + j] = left.s
        this.s[i*n + j] = left.u
        this.s[i*n + j] = left.v
      }
      // left boundary condition
      for (var j = 0; j < this.numY; j++) {
        let i = this.numY
        this.s[i*n + j] = left.s
        this.s[i*n + j] = left.u
        this.s[i*n + j] = left.v
      }
    */

    var n = this.numY;
    if (this.simulationNr == 1 || this.simulationNr == 3) {
      // vortex shedding
      for (var i = 0; i < this.numX; i++) {
        for (var j = 0; j < this.numY; j++) {
          var s = 1.0; // fluid
          if (i === 0 || j === 0 || j === this.numY - 1) s = 0.0; // solid
          this.s.write(i, j, s);
          // LEFT
          if (i === 1) {
            this.u.write(i, j, this.simulation.flowVelocity);
            this.v.write(i, j, 0.0);
          }
          // TOP
          if (j === 1) {
            this.u.write(i, j, 0.0);
            this.v.write(i, j, 1000);
          }
          // BOTTOM
          if (j === this.numY - 1) {
            this.u.write(i, j, 0);
            this.v.write(i, j, -500);
          }
        }
      }

      // Defining pipes on the Left and Right
      var pipeH = 0.1 * this.numY;
      var minJ = Math.floor(0.5 * this.numY - 0.5 * pipeH);
      var maxJ = Math.floor(0.5 * this.numY + 0.5 * pipeH);
      for (var j = minJ; j < maxJ; j++) this.m.write(0, j, 0.0);

      // Defining pipes on the Top and Bottom
      pipeH = 0.1 * this.numX;
      minJ = Math.floor(0.5 * this.numX - 0.5 * pipeH);
      maxJ = Math.floor(0.5 * this.numX + 0.5 * pipeH);
      for (var i = minJ; i < maxJ; i++) this.m.write(i, 0, 0.0);
      for (var i = minJ; i < maxJ; i++) this.m.write(i, this.numY - 1, 0.0);

      this.setObstacle(
        (this.numX / 2) * this.h,
        (this.numY / 2) * this.h,
        true,
      );
      this.simulation.gravity = 0.0;

      if (this.simulationNr == 3) {
        this.simulation.numIters = 100;
      }
    }
    // else if (this.simulationNr == 0) {  // tank
    //   for (var i = 0; i < this.numX; i++) {
    //     for (var j = 0; j < this.numY; j++) {
    //       var s = 1.0;	// fluid
    //       if (i == 0 || i == this.numX-1 || j == 0 || j == this.numY-1 ) s = 0.0;	// solid bords
    //       this.s[i*n + j] = s
    //     }
    //   }
    //   this.simulation.gravity = -9.81;
    // }

    // else if (this.simulationNr == 2) { // paint
    //   this.simulation.gravity = 0.0;
    //   this.simulation.overRelaxation = 1.0;
    //   this.simulation.obstacleRadius = 0.1;
    // }
    this.simulation.simulationNr = this.simulationNr;
  }

  draw() {
    let n = this.numY;
    let points = this.plane.geometry.getAttribute("position").array;
    let planeColors = [];
    let Min, Max;

    switch (this.simulation.choice) {
      case "p":
        Min = Math.min(...this.p.data);
        Max = Math.max(...this.p.data);
        break;
      case "u":
        Min = Math.min(...this.u.data);
        Max = Math.max(...this.u.data);
        break;
      case "v":
        Min = Math.min(...this.v.data);
        Max = Math.max(...this.v.data);
        break;
      default:
        break;
    }

    for (let i = 0; i < points.length; i += 3) {
      let color = [];
      let x = Math.round(points[i] / this.simulation.stepX);
      let y =
        this.simulation.height / this.simulation.stepY -
        Math.round(points[i + 1] / this.simulation.stepY);

      if (this.simulation.showPressure) {
        var s = this.m.at(x, y);
        var value;
        switch (this.simulation.choice) {
          case "p":
            value = this.p.at(x, y);
            break;
          case "u":
            value = this.u.at(x, y);
            break;
          case "v":
            value = this.v.at(x, y);
            break;
          default:
            break;
        }

        color = this.getColor(value, Min, Max, this.lut);
        if (this.s.at(x, y) == 0.0) color = [1, 1, 1];
        if (this.simulation.showSmoke) {
          color[0] = Math.max(0.0, color[0] - s);
          color[1] = Math.max(0.0, color[1] - s);
          color[2] = Math.max(0.0, color[2] - s);
        }
      } else if (this.simulation.showSmoke) {
        var s = this.m.at(x, y);
        color = [s, s, s];
        if (this.simulation.simulationNr == 2)
          color = this.getColor(s, 0.0, 1.0, this.lut);
      } else if (this.s.at(x, y) == 0.0) color = [0, 0, 0];

      planeColors.push(...color);
    }
    this.plane.geometry.setAttribute(
      "color",
      new THREE.Float32BufferAttribute(planeColors, 3),
    );
  }

  drawByCell() {
    let n = this.numY;

    let Min, Max;
    switch (this.simulation.choice) {
      case "p":
        Min = Math.min(...this.p.data);
        Max = Math.max(...this.p.data);
        break;
      case "u":
        Min = Math.min(...this.u.data);
        Max = Math.max(...this.u.data);
        break;
      case "v":
        Min = Math.min(...this.v.data);
        Max = Math.max(...this.v.data);
        break;
      default:
        break;
    }

    let points = this.plane.geometry.getAttribute("position").array;
    let planeColors = [];

    for (let i = 0; i < points.length; i += 18) {
      let color = [];
      let x = Math.round(points[i] / this.simulation.stepX);
      let y =
        this.simulation.height / this.simulation.stepY -
        Math.round(points[i + 1] / this.simulation.stepY);

      if (this.simulation.showPressure) {
        var s = this.m.at(x, y);
        var value;
        switch (this.simulation.choice) {
          case "p":
            value = this.p.at(x, y);
            break;
          case "u":
            value = this.u.at(x, y);
            break;
          case "v":
            value = this.v.at(x, y);
            break;
          default:
            break;
        }

        color = this.getColor(value, Min, Max, this.lut);
        if (this.s.at(x, y) == 0.0) color = [1, 1, 1];
        if (this.simulation.showSmoke) {
          color[0] = Math.max(0.0, color[0] - s);
          color[1] = Math.max(0.0, color[1] - s);
          color[2] = Math.max(0.0, color[2] - s);
        }
      } else if (this.simulation.showSmoke) {
        var s = this.m.at(x, y);
        color = [s, s, s];
        if (this.simulation.simulationNr == 2)
          color = this.getColor(s, 0.0, 1.0, this.lut);
      } else if (this.s.at(x, y) == 0.0) color = [0, 0, 0];

      for (let j = 0; j < 6; j++) {
        planeColors.push(...color);
      }
    }

    this.plane.geometry.setAttribute(
      "color",
      new THREE.Float32BufferAttribute(planeColors, 3),
    );
  }

  reset(options, scene, showType) {
    if (options.simulationNr) this.simulationNr = options.mode;

    this.density = options.density;
    this.h = options.h;
    this.numX = options.numX + 2;
    this.numY = options.numY + 2;

    this.simulation.width = this.numX * this.h;
    this.simulation.height = this.numY * this.h;
    this.scale = {
      x: 1500 / (this.numX * this.h),
      y: 1000 / (this.numY * this.h),
    };

    this.u = new Field(this.numX, this.numY); // horizontal vector
    this.v = new Field(this.numX, this.numY); // vertical vector
    this.p = new Field(this.numX, this.numY); // pression
    this.s = new Field(this.numX, this.numY); // obstacles
    this.m = new Field(this.numX, this.numY); // Smoke advection
    this.m.fill(1.0);

    this.setupSimulation(scene);
    this.startSimulate(showType);
  }

  changeFieldMode(options) {
    this.simulation.showSmoke = options.showSmoke;
    this.simulation.showPressure = options.showPressure;
  }

  changeOtherParameters(options) {
    this.simulation.dt = options.dt;
    this.simulation.flowVelocity = options.flowVelocity;
    this.simulation.overRelaxation = options.overRelaxation;
    this.simulation.choice = options.drawingChoice;

    if (this.simulationNr == 1 || this.simulationNr == 3) {
      // vortex shedding
      for (var j = 0; j < this.numY; j++) {
        this.u.write(1, j, this.simulation.flowVelocity);
      }
    }

    this.colormapType = options.colormapType;
    this.nshades = options.nshades;
    this.lut = colormap({
      colormap: this.colormapType,
      nshades: this.nshades,
      format: "float",
      alpha: 1,
    });
  }
}
