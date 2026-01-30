import Mesh from "./mesh.js";
import { range } from "../functions/index.js";
export default class Capsule extends Mesh {
  constructor(gl, options) {
    let colors = options.colors || [0.1, 0.2, 0.8, 1.0];
    const height = options.height || 4;
    const radiusTop = options.radiusTop || 1.5;
    const radiusBottom = options.radiusBottom || 1.0;
    const radialSegments = options.radialSegments || 150;
    const sphereTopSubs = options.sphereTopSubs || 15;
    const sphereBotSubs = options.sphereBotSubs || 15;

    let result = calculatePosText(
      height,
      radialSegments,
      sphereTopSubs,
      sphereBotSubs,
      radiusTop,
      radiusBottom,
    );

    let indices = calculateIndices(
      sphereTopSubs,
      sphereBotSubs,
      radialSegments,
      result.positions.length / 3 - 2,
      result.positions.length / 3 - 1,
    );

    super(gl, {
      colors: colors,
      ...result,
      indices: indices,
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
    unitCircleVertices.push(Math.cos(sectorAngle), Math.sin(sectorAngle));
  }
  return unitCircleVertices;
}

function degreeDist(divisions) {
  let sectorStep = (2 * Math.PI) / divisions;
  let angles = [];
  for (let i = 0; i < divisions; i++) {
    angles.push(i * sectorStep);
  }
  return angles;
}

function calculatePosText(
  height,
  radialSegments,
  sphereTopSubs,
  sphereBotSubs,
  topRadius,
  botRadius,
) {
  let unitVerticesTop = getUnitCircleVertices(sphereTopSubs);
  let heightTop = height / 2;

  let unitVerticesBot = getUnitCircleVertices(sphereBotSubs);
  let heightBot = -height / 2;

  let distributions = degreeDist(radialSegments + 1);
  let vertices = [];
  let texCoords = [];

  for (let i = 0; i < radialSegments; i++) {
    for (let j = 0, k = 0; j < sphereTopSubs; j++, k += 2) {
      let ux = unitVerticesTop[k];
      let uy = unitVerticesTop[k + 1];
      // position vector
      vertices.push(ux * (topRadius * Math.abs(Math.cos(distributions[i])))); // vx
      vertices.push(uy * (topRadius * Math.abs(Math.cos(distributions[i])))); // vy
      vertices.push(
        heightTop + topRadius * Math.abs(Math.sin(distributions[i])),
      );
    }

    for (let j = 0, k = 0; j < sphereBotSubs; j++, k += 2) {
      let ux = unitVerticesBot[k];
      let uy = unitVerticesBot[k + 1];
      // position vector
      vertices.push(ux * (botRadius * Math.abs(Math.cos(distributions[i])))); // vx
      vertices.push(uy * (botRadius * Math.abs(Math.cos(distributions[i])))); // vy
      vertices.push(
        heightBot - botRadius * Math.abs(Math.sin(distributions[i])),
      );
    }
  }
  vertices.push(0, 0, heightTop + topRadius);
  texCoords.push(0.5, 0.5);

  vertices.push(0, 0, heightBot - botRadius);
  texCoords.push(0.5, 0.5);
  return { positions: vertices, textureCoordinates: texCoords };
}

function calculateIndices(
  sphereTopSubs,
  sphereBotSubs,
  radialSegments,
  lastTop,
  lastBot,
) {
  let indices = [];
  // Cylinder
  if (sphereTopSubs > sphereBotSubs) {
    let adaptedRange = range(
      0,
      sphereTopSubs - 1,
      sphereBotSubs / (sphereTopSubs - 1),
    );
    for (let i = 0; i < sphereTopSubs; i++) {
      if (i === sphereTopSubs - 1) {
        indices.push(i, sphereTopSubs + Math.round(adaptedRange[0]), 0);
        indices.push(
          i,
          sphereTopSubs + Math.round(adaptedRange[i]),
          sphereTopSubs + Math.round(adaptedRange[0]),
        );
      } else {
        indices.push(i, sphereTopSubs + Math.round(adaptedRange[i + 1]), i + 1);
        indices.push(
          i,
          sphereTopSubs + Math.round(adaptedRange[i]),
          sphereTopSubs + Math.round(adaptedRange[i + 1]),
        );
      }
    }
  } else {
    let adaptedRange = range(
      0,
      sphereBotSubs - 1,
      sphereTopSubs / sphereBotSubs,
    );
    for (let i = 0; i < sphereTopSubs; i++) {
      if (i !== sphereTopSubs - 1) {
        indices.push(
          Math.round(adaptedRange[i]),
          sphereTopSubs + i + 1,
          Math.round(adaptedRange[i + 1]),
        );
        indices.push(
          Math.round(adaptedRange[i]),
          sphereTopSubs + i,
          sphereTopSubs + i + 1,
        );
      } else {
        indices.push(
          Math.round(adaptedRange[i]),
          sphereTopSubs,
          Math.round(adaptedRange[0]),
        );
        indices.push(
          sphereTopSubs + i,
          sphereTopSubs,
          Math.round(adaptedRange[i]),
        );
      }
    }
  }

  // Hemi spheres
  for (let i = 0; i < radialSegments; i++) {
    for (let j = 0; j < sphereTopSubs; j++) {
      if (i !== radialSegments - 1) {
        if (j === sphereTopSubs - 1) {
          indices.push(
            (sphereTopSubs + sphereBotSubs) * i,
            j + (sphereTopSubs + sphereBotSubs) * (i + 1),
            j + i * (sphereTopSubs + sphereBotSubs),
          );
          indices.push(
            (sphereTopSubs + sphereBotSubs) * i,
            (sphereTopSubs + sphereBotSubs) * (i + 1),
            j + (sphereTopSubs + sphereBotSubs) * (i + 1),
          );
        } else {
          indices.push(
            j + 1 + (sphereTopSubs + sphereBotSubs) * i,
            j + (sphereTopSubs + sphereBotSubs) * (i + 1),
            j + (sphereTopSubs + sphereBotSubs) * i,
          );
          indices.push(
            j + 1 + (sphereTopSubs + sphereBotSubs) * i,
            j + 1 + (sphereTopSubs + sphereBotSubs) * (i + 1),
            j + (sphereTopSubs + sphereBotSubs) * (i + 1),
          );
        }
      } else {
        if (j === sphereTopSubs - 1) {
          indices.push(
            j + i * (sphereTopSubs + sphereBotSubs),
            lastTop,
            (sphereTopSubs + sphereBotSubs) * i,
          );
        } else {
          indices.push(
            j + i * (sphereTopSubs + sphereBotSubs),
            lastTop,
            j + 1 + (sphereTopSubs + sphereBotSubs) * i,
          );
        }
      }
    }

    for (let j = sphereTopSubs; j < sphereTopSubs + sphereBotSubs; j++) {
      if (i === radialSegments - 1) {
        if (j === sphereTopSubs + sphereBotSubs - 1) {
          indices.push(
            j + i * (sphereTopSubs + sphereBotSubs),
            lastBot,
            sphereTopSubs + (sphereTopSubs + sphereBotSubs) * i,
          );
        } else {
          indices.push(
            j + i * (sphereTopSubs + sphereBotSubs),
            lastBot,
            j + 1 + (sphereTopSubs + sphereBotSubs) * i,
          );
        }
      } else {
        if (j === sphereTopSubs + sphereBotSubs - 1) {
          indices.push(
            j + i * (sphereTopSubs + sphereBotSubs),
            j + (sphereTopSubs + sphereBotSubs) * (i + 1),
            sphereTopSubs + (sphereTopSubs + sphereBotSubs) * i,
          );
          indices.push(
            j + (sphereTopSubs + sphereBotSubs) * (i + 1),
            sphereTopSubs + (sphereTopSubs + sphereBotSubs) * (i + 1),
            sphereTopSubs + (sphereTopSubs + sphereBotSubs) * i,
          );
        } else {
          indices.push(
            j + i * (sphereTopSubs + sphereBotSubs),
            j + (sphereTopSubs + sphereBotSubs) * (i + 1),
            j + 1 + (sphereTopSubs + sphereBotSubs) * i,
          );
          indices.push(
            j + (sphereTopSubs + sphereBotSubs) * (i + 1),
            j + 1 + (sphereTopSubs + sphereBotSubs) * (i + 1),
            j + 1 + (sphereTopSubs + sphereBotSubs) * i,
          );
        }
      }
    }
  }

  return indices;
}
