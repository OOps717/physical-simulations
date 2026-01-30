import Cube from "./cube.js";
import Cylinder from "./cylinder.js";
const { vec3 } = glMatrix;

export default class Arrow {
  constructor(gl, options) {
    this.widthScale = options.baseWidthScale || 3.5;
    this.heightScale = options.baseHeightScale || 0.2;
    this.depthScale = options.baseDepthScale || 0.2;
    this.parentBase = options.parentBase || null;
    this.positionBase = options.positionBase || [0.0, 0.0, -10.0];
    this.base = new Cube(gl, {
      widthScale: this.widthScale,
      heightScale: this.heightScale,
      depthScale: this.depthScale,
      parent: this.parentBase,
      rotation: [Math.PI / 2, [1, 0, 0]],
      position: this.positionBase,
      ...options,
    });

    this.baseTopRadius = 0.0001 || options.baseTopRadius;
    this.baseBotRadius = 0.4 || options.baseBotRadius;
    this.height = 0.5 || options.height;

    this.head = new Cylinder(gl, {
      parent: this.base,
      topRadius: this.baseTopRadius,
      botRadius: this.baseBotRadius,
      sectorCount: 15,
      height: this.height,
      position: [-this.widthScale / 2, 0.0, 0.0],
      rotation: [Math.PI / 2, [0, 1, 0]],
      ...options,
    });

    // this.base.scale(this.scaleFactors)
  }

  bind() {
    this.base.bind();
    this.head.bind();
  }
}
