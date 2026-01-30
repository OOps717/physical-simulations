import Mesh from "./mesh.js";

export default class Sphere extends Mesh {
  constructor(gl, options) {
    let sectorCount = options.sectorCount || 100;
    let stackCount = options.stackCount || 100;
    let radius = options.radius || 1;
    let colors = options.colors || [0.1, 0.2, 0.8, 1.0];
    super(gl, {
      colors: colors,
      indices: calculateIndices(sectorCount, stackCount),
      ...calculatePosText(radius, sectorCount, stackCount),
      ...options,
    });

    this.widthScale = options.widthScale || 1;
    this.heightScale = options.heightScale || 1;
    this.depthScale = options.depthScale || 1;
    this.scale([this.widthScale, this.heightScale, this.depthScale]);
  }
}

function calculatePosText(radius, sectorCount, stackCount) {
  let x, y, z, xy;
  let s, t;

  let positions = [];
  let texCoord = [];

  let sectorStep = (2 * Math.PI) / sectorCount;
  let stackStep = Math.PI / stackCount;
  let sectorAngle, stackAngle;
  for (let i = 0; i <= stackCount; ++i) {
    stackAngle = Math.PI / 2 - i * stackStep; // starting from pi/2 to -pi/2
    xy = radius * Math.cos(stackAngle); // r * cos(u)
    z = radius * Math.sin(stackAngle); // r * sin(u)
    // add (sectorCount+1) vertices per stack
    // the first and last vertices have same position and normal, but different tex coords
    for (let j = 0; j <= sectorCount; ++j) {
      sectorAngle = j * sectorStep; // starting from 0 to 2pi
      // vertex position
      x = xy * Math.cos(sectorAngle); // r * cos(u) * cos(v)
      y = xy * Math.sin(sectorAngle); // r * cos(u) * sin(v)
      positions.push(x, y, z);

      // vertex tex coord between [0, 1]
      s = j / sectorCount;
      t = i / stackCount;
      texCoord.push(s, t);
    }
  }
  return { positions: positions, textureCoordinates: texCoord };
}

function calculateIndices(sectorCount, stackCount) {
  let k1, k2;
  let indices = [];
  for (let i = 0; i < stackCount; ++i) {
    k1 = i * (sectorCount + 1); // beginning of current stack
    k2 = k1 + sectorCount + 1; // beginning of next stack
    for (let j = 0; j < sectorCount; ++j, ++k1, ++k2) {
      // 2 triangles per sector excluding 1st and last stacks
      if (i !== 0) {
        indices.push(k1, k2, k1 + 1); // k1---k2---k1+1
      }
      if (i !== stackCount - 1) {
        indices.push(k1 + 1, k2, k2 + 1); // k1+1---k2---k2+1
      }
    }
  }

  return indices;
}
