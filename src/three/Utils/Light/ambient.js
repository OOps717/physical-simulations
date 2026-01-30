import * as THREE from "three"

export default function (scene, options)
{
  let color = options.color || "#EEDD82"
  let intensity = options.intensity || 0.6

  let light = new THREE.AmbientLight( color, intensity );
  
  scene.add( light )
  return light
}