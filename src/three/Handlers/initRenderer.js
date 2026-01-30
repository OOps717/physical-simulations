import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls";
import { Camera } from "../Utils/References/camera";

/**
 * @returns {void}
 */
export default function initRenderer() {
  this.width = this.width || this.mount.clientWidth;
  this.height = this.height || this.mount.clientHeight;

  this.camera = new Camera({
    left: this.width / -2,
    right: this.width / 2,
    top: this.height / 2,
    bottom: this.height / -2,
  });

  this.renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
  });

  this.oldTime = new Date().getTime() / 1000;
  this.timer = new Date().getTime() / 1000;

  this.renderer.autoClear = false;
  this.renderer.setSize(this.width, this.height);
  this.renderer.outputEncoding = THREE.sRGBEncoding;
}
