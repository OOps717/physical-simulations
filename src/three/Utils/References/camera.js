import * as THREE from "three";
import { Vector2 } from "three";

export class Camera {
  constructor(options) {
    let {
      type = "orthographic",
      fov = 50,
      aspect = 2560 / 1323,
      left = -50,
      right = 50,
      top = 50,
      bottom = -50,
      near = 0.1,
      far = 10000,
      position = new THREE.Vector3(0, 0, 1000),
    } = options;

    let _camera = null;
    switch (type) {
      case "perspective":
        _camera = new THREE.PerspectiveCamera(fov, aspect, near, far);
        break;
      case "orthographic":
        _camera = new THREE.OrthographicCamera(
          left,
          right,
          top,
          bottom,
          near,
          far,
        );
        break;
      default:
        _camera = new THREE.PerspectiveCamera(fov, aspect, near, far);
    }

    // _camera.position.set(position.x, position.y, position.z)

    this.iX = -1;
    this.iY = -1;
    this.iZ = 1;
    _camera.position.x = position.x;
    _camera.position.y = position.y;
    _camera.position.z = position.z;
    _camera.up.set(0, 0, 1);

    this.scene3D = null;
    this.renderer = null;
    this.fluid = null;
    this.camera = _camera;

    this.picker = new PickHelper();
    this.pickPosition = new THREE.Vector2(-100000, -100000);

    this.mouse = new THREE.Vector2();
    this.mouseDown = new THREE.Vector2();
    this.clicked = false;

    this.isMouseDown = false;
    this.isMouseMoving = false;

    document.addEventListener(
      "mousedown",
      (event) => {
        this.onMouseDown(event);
      },
      false,
    );
    document.addEventListener(
      "mousemove",
      (event) => {
        this.onMouseMove(event);
      },
      false,
    );
    document.addEventListener(
      "mouseup",
      (event) => {
        this.onMouseUp(event);
      },
      false,
    );
  }

  get value() {
    return this.camera;
  }

  getCanvasRelativePosition(event) {
    const canvas = this.renderer.domElement;
    const rect = canvas.getBoundingClientRect();
    return new THREE.Vector3(
      event.clientX - rect.left,
      event.clientY - rect.top,
      0,
    );
  }

  onMouseDown(event) {
    switch (event.which) {
      case 1:
        this.isMouseDown = true;

        this.mouseDown.x = event.clientX;
        this.mouseDown.y = event.clientY;

        if (!this.isMouseMoving) {
          const canvas = this.renderer.domElement;
          const pos = this.getCanvasRelativePosition(event);
          let pickPosition = new THREE.Vector2(-100000, -100000);
          pickPosition.x = (pos.x / canvas.clientWidth) * 2 - 1;
          pickPosition.y = (pos.y / canvas.clientHeight) * -2 + 1; // note we flip Y
          this.picker.pickToMove(pickPosition, this.scene3D, this.camera);
        }
        break;
      default:
        break;
    }
  }

  onMouseUp(event) {
    this.isMouseDown = false;
    this.picker.pickToMoveObjects = null;
    let timeout;
    clearTimeout(timeout);
    timeout = setTimeout(() => {
      this.isMouseMoving = false;
    }, 100);
  }

  onMouseMove(event) {
    if (this.isMouseDown && this.picker.pickToMoveObjects?.length >= 2) {
      this.isMouseMoving = true;
      this.mouse = this.getCanvasRelativePosition(event);

      this.fluid.setObstacle(
        ((this.mouse.x -
          this.renderer.domElement.width / 2 +
          this.fluid.simulation.width / 2) *
          this.fluid.h) /
          this.fluid.simulation.stepX,
        ((this.mouse.y -
          this.renderer.domElement.height / 2 +
          this.fluid.simulation.height / 2) *
          this.fluid.h) /
          this.fluid.simulation.stepY,
        true,
      );
    }
  }
}

class PickHelper {
  constructor() {
    this.raycaster = new THREE.Raycaster();
    this.pickToMoveObjects = null;
  }

  pickToMove(normalizedPosition, scene, camera) {
    this.raycaster.setFromCamera(normalizedPosition, camera);
    const intersectedObjects = this.raycaster
      .intersectObjects(scene.children)
      .filter((m) => m.object.type === "Mesh");

    if (intersectedObjects.length) {
      this.pickToMoveObjects = intersectedObjects;
    }
  }
}
