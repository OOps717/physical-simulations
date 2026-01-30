import Cube from "./cube.js";
import SkyTexture from "../textures/skybox.js";

export default class Skybox extends Cube {
  constructor(gl, options) {
    let texture = new SkyTexture(gl, options);
    super(gl, { texture: texture, ...options });
  }
}
