import * as THREE from "three"

export default function (scene, options)
{
  let color = options.color || "#EEDD82"
  let intensity = options.intensity || 1
  let position = options.positions || [0, 100, -3000]
  let mapW = options.mapW || 10192
  let mapH = options.mapH || 10192
  let far = options.far || 7500
  let floorSize = options.floorSize || 10000
  
  var light = new THREE.DirectionalLight( color, intensity );
  light.position.set( ...position );
  light.castShadow = true;
  light.shadow.mapSize.width = mapW;
  light.shadow.mapSize.height = mapH;
  light.shadow.camera.far = far;

  light.shadow.camera.left = -floorSize/2;
  light.shadow.camera.right = floorSize/2;
  light.shadow.camera.top = floorSize/2;
  light.shadow.camera.bottom = -floorSize/2;
  
  scene.add( light )
  return light
}