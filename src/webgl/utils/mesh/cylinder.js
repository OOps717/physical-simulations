import Mesh from "./mesh.js";

export default class Cylinder extends Mesh {
  constructor(gl, options) {
    let sectorCount = options.sectorCount || 4;
    let topRadius = options.topRadius || 1;
    let botRadius = options.botRadius || 1;

    let height = options.height || 10;

    let colors = options.colors || [0.1, 0.2, 0.8, 1.0];
    let res = calculatePosText(height, topRadius, botRadius, sectorCount);
    let indices = calculateIndices(res.length, sectorCount);

    super(gl, {
      colors: colors,
      indices: indices,
      positions: res.positions,
      textureCoordinates: res.textureCoordinates,
      ...options,
    });

    this.widthScale = options.widthScale || 1;
    this.heightScale = options.heightScale || 1;
    this.depthScale = options.depthScale || 1;
    this.scale([this.widthScale, this.heightScale, this.depthScale]);
  }
}

function getUnitCircleVertices(sectorCount) {
  let sectorStep = (2 * Math.PI) / sectorCount;
  let sectorAngle; // radian

  let unitCircleVertices = [];
  for (let i = 0; i < sectorCount; i++) {
    sectorAngle = i * sectorStep;
    unitCircleVertices.push(Math.cos(sectorAngle), Math.sin(sectorAngle), 0);
  }
  return unitCircleVertices;
}

function calculatePosText(height, topRadius, botRadius, sectorCount) {
  let radius = [topRadius, botRadius];
  let unitVertices = getUnitCircleVertices(sectorCount);
  let vertices = [];
  let texCoords = [];

  for (let i = 0; i < 2; i++) {
    let h = -height / 2.0 + i * height; // z value; -h/2 to h/2
    let t = 1.0 - i; // vertical tex coord; 1 to 0
    vertices.push(0, 0, h);
    texCoords.push(0.5, 0.5);

    for (let j = 0, k = 0; j < sectorCount; j++, k += 3) {
      let ux = unitVertices[k];
      let uy = unitVertices[k + 1];
      // position vector
      vertices.push(ux * radius[i]); // vx
      vertices.push(uy * radius[i]); // vy
      vertices.push(h); // vz
      // texture coordinate
      texCoords.push(j / sectorCount);
      texCoords.push(t);
    }
  }
  return { positions: vertices, textureCoordinates: texCoords };
}

function calculateIndices(length, sectorCount) {
  let indices = [];

  // indices for the top base surface
  for (let j = 1; j <= sectorCount; j++) {
    if (j === sectorCount) {
      indices.push(j, 0, 1);
    } else {
      indices.push(j, 0, j + 1);
    }
  }

  for (let j = sectorCount + 2; j <= 2 * sectorCount + 1; j++) {
    if (j === 2 * sectorCount + 1) {
      indices.push(sectorCount + 1, j, sectorCount + 2);
    } else {
      indices.push(sectorCount + 1, j, j + 1);
    }
  }

  // indices for the surface
  for (let j = 1; j <= sectorCount; j++) {
    if (j === sectorCount) {
      indices.push(j + sectorCount + 1, j, sectorCount + 2);
      indices.push(1, sectorCount + 2, j);
    } else {
      indices.push(j + sectorCount + 1, j, j + sectorCount + 2);
      indices.push(j + 1, j + sectorCount + 2, j);
    }
  }

  return indices;
}
