import Mesh from "./mesh.js";
import { range, getImageData, getPixelGray } from "../functions/index.js";

export default class Plane extends Mesh {
  constructor(gl, options) {
    let width = options.width || 1;
    let depth = options.depth || 1;
    let height = options.height || 1;
    let cellW = options.cellW || 1;
    let cellH = options.cellH || 1;
    var data = options.data;
    let x = range(-width / 2, width / 2, cellW);
    let y = range(-depth / 2, depth / 2, cellH);
    let adaptedRangeX = range(0, data.width, data.width / x.length);
    let adaptedRangeY = range(0, data.height, data.height / y.length);

    let positions = [];
    let indices = [];
    let v = 0;
    for (let i = 0; i < x.length; i++) {
      for (let j = 0; j < y.length; j++) {
        positions.push(
          x[i],
          y[j],
          getPixelGray(
            data,
            Math.floor(adaptedRangeX[i]),
            Math.floor(adaptedRangeY[j]),
          ) * height,
        );

        if (i !== x.length - 1 && j !== y.length - 1) {
          indices.push(v, v + y.length, v + y.length + 1);
          indices.push(v, v + y.length + 1, v + 1);
        }
        v += 1;
      }
    }

    super(gl, {
      positions: positions,
      indices: indices,
      textureCoordinates: getTextureCoordinates(
        width / cellW,
        height / cellH,
        1,
      ),
      ...options,
    });

    this.widthScale = options.widthScale || 1;
    this.heightScale = options.heightScale || 1;
    this.scale([this.widthScale, this.heightScale, 1]);
  }

  addColorAttribute(colors) {
    this.colors = colors;
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.colorBuffer);
    this.gl.bufferData(
      this.gl.ARRAY_BUFFER,
      new Float32Array(this.colors),
      this.gl.STATIC_DRAW,
    );
  }
}

function getTextureCoordinates(u, v, repetitions) {
  let coord = [];

  for (let i = 0; i <= u; i++) {
    for (let j = 0; j <= v; j++) {
      coord.push(i * repetitions, j * repetitions);
    }
  }

  return coord;
}
