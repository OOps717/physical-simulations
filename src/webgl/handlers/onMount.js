import onResize from "./onResize.js";
import colormap from "colormap";

import {
  Skybox,
  Cube,
  Ground,
  Sphere,
  Cylinder,
  Capsule,
  Blade,
  Arrow,
} from "../utils/mesh/index.js";

import { Wind } from "../utils/additionals/index.js";

import { Perspective } from "../utils/camera/index.js";
import { initShaderProgram } from "../utils/index.js";

import { getImageData, getPixel, range } from "../utils/functions/index.js";

import {
  vsBase,
  vsLight,
  vsTexture,
  vsLightTexture,
  vsSkybox,
  vsRefract,
  vsInstance,
  vsShadow,
} from "../utils/shaders/vertexShaders.js";
import {
  fsBase,
  fsLight,
  fsLightTexture,
  fsSkybox,
  fsRefract,
  fsShadow,
} from "../utils/shaders/fragmentShaders.js";

import { PBR } from "../utils/materials/index.js";

import { Instance } from "../utils/mesh/index.js";

import { Shadow } from "../utils/light/index.js";
const { vec3, vec4, mat4 } = glMatrix;

/**
 * on scene mount
 * @param {WebGL} gl
 * @param {object} props
 */

export default async function onMount(gl, canvas, props) {
  props.dispatch({ type: "WEBGL_LOADED" });

  var colors = [
    [1.0, 0.5, 0.5, 1.0], // Front face: white
    [1.0, 0.0, 0.0, 1.0], // Back face: red
    [0.0, 1.0, 0.0, 1.0], // Top face: green
    [0.0, 0.0, 1.0, 1.0], // Bottom face: blue
    [1.0, 1.0, 0.0, 1.0], // Right face: yellow
    [1.0, 0.0, 1.0, 1.0], // Left face: purple
  ];
  var generatedColors = [];
  for (let j = 0; j < 6; j++) {
    var c = colors[j];

    for (let i = 0; i < 4; i++) {
      generatedColors = generatedColors.concat(c);
    }
  }

  colors = [
    [0.5, 0.5, 0.5, 1.0], // Front face: white
    [1.0, 0.0, 1.0, 1.0], // Back face: red
    [1.0, 1.0, 0.0, 1.0], // Top face: green
    [0.8, 0.7, 1.0, 1.0], // Bottom face: blue
    [1.0, 0.6, 0.4, 1.0], // Right face: yellow
    [1.0, 0.7, 1.0, 1.0], // Left face: purple
  ];
  var generatedColors2 = [];
  for (let j = 0; j < 6; j++) {
    let c = colors[j];

    for (let i = 0; i < 4; i++) {
      generatedColors2 = generatedColors2.concat(c);
    }
  }

  var data;
  var myImg = new Image();
  myImg.crossOrigin = "Anonymous";
  myImg.src =
    "https://raw.githubusercontent.com/OOps717/textures/main/Rolling%20Hills%20Height%20Map.png";
  await new Promise((resolve) => {
    myImg.onload = () => {
      data = getImageData(myImg);
      resolve(data);
    };
  });

  var shaderProgramBase = initShaderProgram(gl, vsBase, fsBase);
  var shaderProgramSkybox = initShaderProgram(gl, vsSkybox, fsSkybox);
  var shaderProgramLight = initShaderProgram(gl, vsLight, fsLight);
  var shaderProgramLightTexture = initShaderProgram(
    gl,
    vsLightTexture,
    fsLightTexture,
  );
  var shaderProgramFresnel = initShaderProgram(gl, vsRefract, fsRefract);
  var shaderProgramShadow = initShaderProgram(gl, vsShadow, fsShadow);

  var camera = new Perspective(gl, canvas, {
    fieldOfView: (45 * Math.PI) / 180, // en radians
    aspect: canvas.width / canvas.height,
    zNear: 0.05,
    zFar: 5000.0,
    lookAt: vec3.fromValues(0.0, 0.0, 0.0),
    position: vec3.fromValues(20, 40, 80),
    lightPosition: [46.0, 100.0, -15.0],
    lightDirectionColor: [50.0, 50.0, 50.0],
    lightDirection: [0.0, 5.0, 1.0],
    lightAmbient: [0.03, 0.03, 0.03],
  });

  const textureLink =
    "https://raw.githubusercontent.com/OOps717/textures/main/Daylight_Box";
  var skyBox = new Skybox(gl, {
    shaderProgram: shaderProgramSkybox,
    urls: createPathStrings(textureLink, ".jpg"),
    colors: null,
    cull: gl.FRONT,
    position: [0.0, 0.0, 0.0],
  });
  skyBox.scale([1000, 1000, 1000]);

  //Calculate texture coordinates for the ground
  let rangeHM = range(0, data.width, data.width / (1000 - 2));

  var ground = new Ground(gl, {
    shaderProgram: shaderProgramLightTexture,
    normalsUse: true,
    textureURL:
      "https://raw.githubusercontent.com/OOps717/textures/main/Stylized_Grass_003_basecolor.jpg",
    data: data,
    name: "ground",
    shadow: true,
    width: 1000,
    depth: 1000,
    height: 1000,
    cellW: 5,
    cellH: 5,
    position: [0.0, -100.0, 0.0],
    receiveShadows: true,
  });
  ground.rotate((-90 * Math.PI) / 180, [1, 0, 0]);

  let newZ =
    (getPixel(
      data,
      Math.round(rangeHM[Math.round(50.0 + 1000 / 2 - 1)]),
      Math.round(rangeHM[Math.round(15.0 + 1000 / 2 - 1)]),
    ).r /
      255) *
    1000;

  // Turbine
  let pbr = new PBR(gl, {});
  var tower = new Cylinder(gl, {
    material: pbr,
    sectorCount: 50,
    height: 20,
    topRadius: 0.75,
    botRadius: 1,
    colors: [1.0, 1.0, 1.0, 1.0],
    position: [50.0, newZ - 100 + 10, 15.0],
    rotation: [Math.PI / 2, [1, 0, 0]],
    normalsUse: true,
    specActive: true,
    parent: null,
  });

  var nacelle = new Capsule(gl, {
    shaderProgram: shaderProgramLight,
    colors: [1.0, 1.0, 1.0, 1.0],
    position: [0.0, 0.0, -10.0],
    rotation: [Math.PI / 2, [1, 0, 0]],
    normalsUse: true,
    parent: tower,
  });

  var blade = new Blade(gl, {
    shaderProgram: shaderProgramLight,
    colors: [1.0, 1.0, 1.0, 1.0],
    position: [0.0, 0.0, 2.0],
    rotation: [Math.PI / 2, [1, 0, 0]],
    normalsUse: true,
    parent: nacelle,
  });

  var instancedBlades = new Instance(gl, {
    mesh: blade,
    position: [0.0, 0.0, 0],
    lightUse: false,
  });
  instancedBlades.matrices.forEach((mat, i) => {
    instancedBlades.rotate(
      i,
      (2 * Math.PI * i) / instancedBlades.numInstances,
      [0, 1, 0],
    );
  });

  let wind = new Wind(gl, {
    shaderProgram: shaderProgramBase,
    east: [1.0, -0.8],
    north: [1.0, 1.0],
    west: [1.0, 1.0],
    south: [-0.8, 1.0],
    floorSize: 1000,
  });
  wind.initVelocities();
  wind.initFluctuation();

  var windDirection = new Arrow(gl, {
    shaderProgram: shaderProgramBase,
    parentBase: tower,
    positionBase: [0.0, 0.0, -25.0],
    scaleFactors: [2, 2, 2],
  });

  let lut = colormap({
    colormap: "rainbow",
    nshades: Math.round(50),
    format: "float",
    alpha: 1,
  });

  var cube = new Cube(gl, {
    shaderProgram: shaderProgramLightTexture,
    normalsUse: true,
    textureURL:
      "https://raw.githubusercontent.com/OOps717/textures/main/Stylized_Grass_003_basecolor.jpg",
    colors: [0.2, 0.4, 0.6, 1.0],
    position: [0.0, 5.0, -5.0],
  });

  var cube2 = new Cube(gl, {
    shaderProgram: shaderProgramLight,
    normalsUse: true,
    colors: generatedColors,
    position: [0.0, 5.0, 5.0],
  });

  var cube3 = new Cube(gl, {
    shaderProgram: shaderProgramLight,
    normalsUse: true,
    colors: [0.7, 0.7, 0.0, 1.0],
    specActive: true,
    position: [0.0, 5.0, 10.0],
  });

  var cube4 = new Cube(gl, {
    material: pbr,
    normalsUse: true,
    colors: [0.8, 0.2, 0.2, 1.0],
    position: [0.0, 5.0, 15.0],
  });

  var sphere = new Sphere(gl, {
    material: pbr,
    normalsUse: true,
    colors: [0.8, 0.2, 0.2, 1.0],
    specActive: false,
    position: [0.0, 0.0, 5.0],
    parent: cube4,
  });
  var instancedCube = new Instance(gl, {
    mesh: cube,
    numInstances: 2,
    colors: generatedColors2.concat(generatedColors),
    position: [0.0, 0.0, 0.0],
  });

  instancedCube.matrices.forEach((mat, i) => {
    instancedCube.translate(i, [-7 + i * 3, 0, 0]);
  });

  var sphere2 = new Sphere(gl, {
    shaderProgram: shaderProgramFresnel,
    normalsUse: true,
    colors: null,
    position: [0.0, 10.0, 0.0],
  });

  var cubeShadow = new Cube(gl, {
    shaderProgram: shaderProgramShadow,
    normalsUse: true,
    shadow: true,
    colors: [0.7, 0.4, 0.2, 1.0],
    position: [0.0, 0.5, 5.0],
  });

  var ShadowMap = new Shadow(gl, {
    camera: camera,
    mesh: [cubeShadow, ground],
  });

  camera.shadow = ShadowMap;

  gl.flush();
  return {
    mesh: [
      // cube,cube2,cube3,cube4,
      // sphere,
      tower,
      nacelle,
      windDirection.base,
      windDirection.head,
      instancedBlades,
      // instancedCube,
      skyBox,
      sphere2,
      ground,
      wind.arrowsRepres,
      // cubeShadow,
      // planeShadow
    ],
    camera: camera,
    wind: wind,
    lut: lut,
  };
}

function createPathStrings(baseFilename, fileType) {
  const sides = ["px", "nx", "py", "ny", "pz", "nz"];
  const pathStings = sides.map((side) => {
    return baseFilename + "_" + side + fileType;
  });
  return pathStings;
}
