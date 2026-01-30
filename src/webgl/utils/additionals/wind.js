import { Arrow, Instance } from "../mesh/index.js";

const { vec2, vec3 } = glMatrix;

function range(start, stop, step) {
  if ((step > 0 && start >= stop) || (step < 0 && start <= stop)) {
    return [];
  }

  var result = [];
  for (var i = start; step > 0 ? i <= stop : i >= stop; i += step) {
    result.push(i);
  }

  result.push(stop);

  return result;
}

export default class Wind {
  constructor(gl, options) {
    this.gl = gl;
    this.shaderProgram = options.shaderProgram;
    this.Nx = options.Nx || 10;
    this.Ny = options.Ny || 10;
    this.floorSize = options.floorSize || 100.0;
    this.windVelocity = options.velocity || 25.0;
    this.fluctuation = options.fluctuation || Math.PI / 3;

    this.windDirectionEast = vec2.scale([], options.east, this.windVelocity);
    this.windDirectionNorth = vec2.scale([], options.north, this.windVelocity);
    this.windDirectionWest = vec2.scale([], options.west, this.windVelocity);
    this.windDirectionSouth = vec2.scale([], options.south, this.windVelocity);

    this.positionsX = range(
      -this.floorSize / 2 + 100,
      this.floorSize / 2 - 100,
      (this.floorSize - 200) / (this.Nx - 1),
    );
    this.positionsY = range(
      -this.floorSize / 2 + 100,
      this.floorSize / 2 - 100,
      (this.floorSize - 200) / (this.Ny - 1),
    );

    let prot = new Arrow(gl, {
      shaderProgram: this.shaderProgram,
      positionBase: [0.0, 25.0, 0.0],
      scaleFactors: [2, 2, 2],
    });

    this.colors = new Array(this.Nx * this.Ny * 4).fill(1);
    this.arrowsRepres = new Instance(gl, {
      mesh: prot.base,
      numInstances: this.Nx * this.Ny,
      colors: this.colors,
    });

    this.arrows = [];
    this.angles = new Array(this.Nx * this.Ny).fill(0);
    for (let i = 0; i < this.Nx; i++) {
      for (let j = 0; j < this.Ny; j++) {
        //  position                // destination
        this.arrowsRepres.translate(j + i * this.Nx, [
          this.positionsX[i],
          25.0,
          this.positionsY[j],
        ]);
        this.arrows.push([
          vec3.fromValues(this.positionsX[i], this.positionsY[j], 25),
          vec3.fromValues(0, 0, 25),
        ]);
      }
    }
  }

  initVelocities() {
    this.vArray = new Array(this.Nx * this.Ny).fill(vec2.create());
    this.vArrayFluctVert1 = new Array(this.Ny * 2).fill(vec2.create());
    this.vArrayFluctVert2 = new Array(this.Ny * 2).fill(vec2.create());
    this.vArrayFluctHor1 = new Array(this.Nx * 2).fill(vec2.create());
    this.vArrayFluctHor2 = new Array(this.Nx * 2).fill(vec2.create());

    console.log(this.windDirectionNorth);

    for (let i = 0; i < this.Nx; i++) {
      this.vArray[i * this.Nx] = this.windDirectionSouth;
      this.vArray[i * this.Nx + this.Ny - 1] = this.windDirectionNorth;

      this.setDirection(i * this.Nx, this.windDirectionSouth);
      this.setDirection(i * this.Nx + this.Ny - 1, this.windDirectionNorth);
    }
    for (let j = 0; j < this.Ny; j++) {
      this.vArray[j] = this.windDirectionEast;
      this.vArray[j + this.Nx * (this.Ny - 1)] = this.windDirectionWest;

      this.setDirection(j, this.windDirectionEast);
      this.setDirection(j + this.Nx * (this.Ny - 1), this.windDirectionEast);
    }

    for (let i = 0; i < this.Nx; i++) {
      for (let j = 0; j < this.Ny; j++) {
        vec3.normalize(
          this.arrows[j + i * this.Nx][1],
          vec3.fromValues(
            this.vArray[j + i * this.Nx][0],
            this.vArray[j + i * this.Nx][1],
            0,
          ),
        );
      }
    }
  }

  reinit(directions, velocity) {
    this.windVelocity = velocity;
    vec2.scale(this.windDirectionEast, directions.east, this.windVelocity);
    vec2.scale(this.windDirectionNorth, directions.north, this.windVelocity);
    vec2.scale(this.windDirectionWest, directions.west, this.windVelocity);
    vec2.scale(this.windDirectionSouth, directions.south, this.windVelocity);

    this.initVelocities();
    this.initFluctuation();
  }

  initFluctuation() {
    for (let i = 0; i < this.Nx; i++) {
      let tempX1 =
        this.vArray[i * this.Nx][0] * Math.cos(this.fluctuation) -
        this.vArray[i * this.Nx][1] * Math.sin(this.fluctuation);
      let tempY1 =
        this.vArray[i * this.Nx][0] * Math.sin(this.fluctuation) +
        this.vArray[i * this.Nx][1] * Math.cos(this.fluctuation);
      let tempX2 =
        this.vArray[i * this.Nx][0] * Math.cos(-this.fluctuation) -
        this.vArray[i * this.Nx][1] * Math.sin(-this.fluctuation);
      let tempY2 =
        this.vArray[i * this.Nx][0] * Math.sin(-this.fluctuation) +
        this.vArray[i * this.Nx][1] * Math.cos(-this.fluctuation);
      this.vArrayFluctHor1[i] = vec2.fromValues(tempX1, tempY1);
      this.vArrayFluctHor2[i] = vec2.fromValues(tempX2, tempY2);

      tempX1 =
        this.vArray[i * this.Nx + this.Ny - 1][0] * Math.cos(this.fluctuation) -
        this.vArray[i * this.Nx + this.Ny - 1][1] * Math.sin(this.fluctuation);
      tempY1 =
        this.vArray[i * this.Nx + this.Ny - 1][0] * Math.sin(this.fluctuation) +
        this.vArray[i * this.Nx + this.Ny - 1][1] * Math.cos(this.fluctuation);
      tempX2 =
        this.vArray[i * this.Nx + this.Ny - 1][0] *
          Math.cos(-this.fluctuation) -
        this.vArray[i * this.Nx + this.Ny - 1][1] * Math.sin(-this.fluctuation);
      tempY2 =
        this.vArray[i * this.Nx + this.Ny - 1][0] *
          Math.sin(-this.fluctuation) +
        this.vArray[i * this.Nx + this.Ny - 1][1] * Math.cos(-this.fluctuation);
      this.vArrayFluctHor1[i + this.Nx] = vec2.fromValues(tempX1, tempY1);
      this.vArrayFluctHor2[i + this.Nx] = vec2.fromValues(tempX2, tempY2);
    }
    for (let j = 0; j < this.Ny; j++) {
      let tempX1 =
        this.vArray[j][0] * Math.cos(this.fluctuation) -
        this.vArray[j][1] * Math.sin(this.fluctuation);
      let tempY1 =
        this.vArray[j][0] * Math.sin(this.fluctuation) +
        this.vArray[j][1] * Math.cos(this.fluctuation);
      let tempX2 =
        this.vArray[j][0] * Math.cos(-this.fluctuation) -
        this.vArray[j][1] * Math.sin(-this.fluctuation);
      let tempY2 =
        this.vArray[j][0] * Math.sin(-this.fluctuation) +
        this.vArray[j][1] * Math.cos(-this.fluctuation);
      this.vArrayFluctVert1[j] = vec2.fromValues(tempX1, tempY1);
      this.vArrayFluctVert2[j] = vec2.fromValues(tempX2, tempY2);

      tempX1 =
        this.vArray[j + this.Nx * (this.Ny - 1)][0] *
          Math.cos(this.fluctuation) -
        this.vArray[j + this.Nx * (this.Ny - 1)][1] *
          Math.sin(this.fluctuation);
      tempY1 =
        this.vArray[j + this.Nx * (this.Ny - 1)][0] *
          Math.sin(this.fluctuation) +
        this.vArray[j + this.Nx * (this.Ny - 1)][1] *
          Math.cos(this.fluctuation);
      tempX2 =
        this.vArray[j + this.Nx * (this.Ny - 1)][0] *
          Math.cos(-this.fluctuation) -
        this.vArray[j + this.Nx * (this.Ny - 1)][1] *
          Math.sin(-this.fluctuation);
      tempY2 =
        this.vArray[j + this.Nx * (this.Ny - 1)][0] *
          Math.sin(-this.fluctuation) +
        this.vArray[j + this.Nx * (this.Ny - 1)][1] *
          Math.cos(-this.fluctuation);
      this.vArrayFluctVert1[j + this.Ny] = vec2.fromValues(tempX1, tempY1);
      this.vArrayFluctVert2[j + this.Ny] = vec2.fromValues(tempX2, tempY2);
    }
  }

  get4Nearest(point) {
    let points = this.arrows.map((p) => vec2.fromValues(p[0][0], p[0][1]));

    let rx = range(0, this.Nx, this.Nx / (this.floorSize - 2));
    let ry = range(0, this.Ny, this.Ny / (this.floorSize - 2));
    let i1 = Math.floor(rx[Math.floor(point[0] + this.floorSize / 2)]);
    let i2 = i1 + 1;
    let j1 = Math.floor(ry[Math.floor(point[1] + this.floorSize / 2)]);
    let j2 = j1 + 1;

    const eps = 1e-6;
    let dist1 = 1 / (vec2.distance(point, points[i1 * this.Nx + j1]) + eps);
    let dist2 = 1 / (vec2.distance(point, points[i2 * this.Nx + j1]) + eps);
    let dist3 = 1 / (vec2.distance(point, points[i1 * this.Nx + j2]) + eps);
    let dist4 = 1 / (vec2.distance(point, points[i2 * this.Nx + j2]) + eps);

    let distSum = dist1 + dist2 + dist3 + dist4;

    let result = [
      { coef: dist1 / distSum, index: [i1, j1] },
      { coef: dist2 / distSum, index: [i2, j1] },
      { coef: dist3 / distSum, index: [i1, j2] },
      { coef: dist4 / distSum, index: [i2, j2] },
    ];
    return result;
  }

  interpolateWindVelocity(vec) {
    let res = this.get4Nearest(vec);
    return res.reduce(
      (V, { coef, index }) => {
        let Vwind2 = this.vArray[index[0] * this.Nx + index[1]];
        vec3.add(V, V, vec3.fromValues(Vwind2[0] * coef, Vwind2[1] * coef, 0));
        return V;
      },
      vec3.fromValues(0, 0, 0),
    );
  }

  interpolateWindDirection(alpha, v0, v1) {
    return vec2.fromValues(
      alpha * v1[0] + (1 - alpha) * v0[0],
      alpha * v1[1] + (1 - alpha) * v0[1],
    );
  }

  applyInterpolation(alpha) {
    for (let i = 0; i < this.Nx; i++) {
      this.vArray[i * this.Nx] = this.interpolateWindDirection(
        alpha,
        this.vArrayFluctHor1[i],
        this.vArrayFluctHor2[i],
      );
      this.vArray[i * this.Ny + this.Nx - 1] = this.interpolateWindDirection(
        alpha,
        this.vArrayFluctHor1[i + this.Nx],
        this.vArrayFluctHor2[i + this.Nx],
      );
    }
    for (let j = 0; j < this.Ny; j++) {
      this.vArray[j] = this.interpolateWindDirection(
        alpha,
        this.vArrayFluctVert1[j],
        this.vArrayFluctVert2[j],
      );
      this.vArray[j + this.Nx * (this.Ny - 1)] = this.interpolateWindDirection(
        alpha,
        this.vArrayFluctVert1[j + this.Ny],
        this.vArrayFluctVert2[j + this.Ny],
      );
    }
  }

  computeVelocityField(lut) {
    let residuals;
    let convergence = 1e-3;
    do {
      residuals = 0;
      for (let j = 1; j < this.Nx - 1; j++) {
        for (let i = 1; i < this.Ny - 1; i++) {
          if (i !== 0 && j !== 0 && i !== this.Nx - 1 && j !== this.Ny - 1) {
            let Vprev = vec2.clone(this.vArray[i + j * this.Nx]);

            let Vleft = this.vArray[i - 1 + j * this.Nx];
            let Vright = this.vArray[i + 1 + j * this.Nx];
            let Vtop = this.vArray[i + (j + 1) * this.Nx];
            let Vbot = this.vArray[i + (j - 1) * this.Nx];

            let Vavg = vec2.fromValues(
              (Vleft[0] + Vright[0] + Vtop[0] + Vbot[0]) / 4,
              (Vleft[1] + Vright[1] + Vtop[1] + Vbot[1]) / 4,
            );

            residuals +=
              Math.abs(Vprev[0] - Vavg[0]) + Math.abs(Vprev[1] - Vavg[1]);

            this.vArray[i + j * this.Nx] = Vavg;
          }
        }
      }
      residuals /= this.Nx * this.Ny;
    } while (residuals > convergence);

    for (let j = 0; j < this.Nx; j++) {
      for (let i = 0; i < this.Ny; i++) {
        let V = vec3.fromValues(
          this.vArray[i + j * this.Nx][0],
          this.vArray[i + j * this.Nx][1],
          0,
        );
        let magnitude = vec3.length(V);
        this.setDirection(i + j * this.Nx, [
          this.vArray[i + j * this.Nx][0],
          this.vArray[i + j * this.Nx][1],
        ]);
        this.arrowsRepres.setColors(lut[Math.round(magnitude)]);
        vec3.scale(this.arrows[i + j * this.Nx][1], V, 1 / magnitude);
      }
    }
  }

  setDirection(i, direction) {
    this.arrowsRepres.rotate(i, -this.angles[i], [0, 1, 0]);
    let angle =
      Math.acos(direction[0] / vec2.length(direction)) ||
      Math.asin(direction[1] / vec2.length(direction));
    this.angles[i] = angle;
    this.arrowsRepres.rotate(i, this.angles[i], [0, 1, 0]);
  }
}
