import * as THREE from "three";

export default function (scene, options) {
  const lut = options.lut;
  const size = options.size || [50, 6200];
  const scale = options.scale || 1 / 8;
  const position =
    options.position || new THREE.Vector3(-260, -this.width / 4, 225);

  const canvasColormap = new THREE.CanvasTexture(lut.createCanvas());
  const mapMaterial = new THREE.MeshBasicMaterial({ map: canvasColormap });
  const geometry = new THREE.PlaneGeometry(size[0], size[1]);

  let colorMap = new THREE.Mesh(geometry, mapMaterial);
  colorMap.scale.y *= scale;
  colorMap.position.x = position.x;
  colorMap.position.y = position.y;
  colorMap.position.z = position.z;
  colorMap.layers.set(1);
  scene.attach(colorMap);

  return colorMap;
}
