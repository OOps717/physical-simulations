import * as THREE from "three";
import { AmbientLight } from "../Utils/Light/index.js";
import { Fluid } from "../Utils/References/index.js";
import { earClipping, computeVertexNormals } from "../Utils/Functions/index.js";
import colormap from "colormap";

/**
 * @returns {void}
 */

export default async function buildScene() {
  this.scene = new THREE.Scene();

  this.lut = colormap({
    colormap: "rainbow",
    nshades: 100,
    format: "float",
    alpha: 1,
  });

  this.floorSize = 1000;
  this.velocity = Math.sqrt((8.314 * 3 * this.props.temperature) / 32);
  this.transportCount = this.props.moleculesQty;
  this.transportCountMax = this.props.moleculesQty;
  this.clock = new THREE.Clock();

  this.prevOptions = {
    h: this.props.h,
    dt: this.props.dt,
    numX: this.props.numX,
    numY: this.props.numY,
    flowVelocity: this.props.flowVelocity,
    overRelaxation: this.props.overRelaxation,
    mode: this.props.mode,
    showPressure: this.props.showPressure,
    showSmoke: this.props.showSmoke,
    showType: this.props.showType,
    density: this.props.density,
    nshades: this.props.nshades,
    colormapType: this.props.colormapType,
    drawingChoice: this.props.drawingChoice,
  };

  this.scene = fluidSimulation.call(this);
  this.camera.scene3D = this.scene;
  this.camera.renderer = this.renderer;
  this.camera.boardWidth = this.fluid.simulation.width;
  this.camera.boardHeight = this.fluid.simulation.height;
  this.camera.fluid = this.fluid;

  this.renderer.shadowMap.enabled = true;
  this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
}

var fluidSimulation = function () {
  let scene = new THREE.Scene();
  var ambientLight = AmbientLight(scene, {});

  this.fluid = new Fluid({
    density: this.props.density,
    nshades: this.props.nshades,
    colormapType: this.props.colormapType,
    h: this.props.h,
    dt: this.props.dt,
    numX: this.props.numX,
    numY: this.props.numY,
    flowVelocity: this.props.flowVelocity,
    overRelaxation: this.props.overRelaxation,
    mode: this.props.mode,
    showPressure: this.props.showPressure,
    showSmoke: this.props.showSmoke,
    drawingChoice: this.props.drawingChoice,
    leftVelocities: this.props.leftVelocities,
    topVelocities: this.props.topVelocities,
    bottomVelocities: this.props.bottomVelocities,
  });

  this.fluid.setupSimulation(scene);
  // switch (this.props.showType) {
  //   case "cell":
  //     this.fluid.setupSimulationCell(scene)
  //     break;
  //   case "point":
  //     this.fluid.setupSimulation(scene)
  //     break;
  //   default:
  //     break;
  // }

  return scene;
};
