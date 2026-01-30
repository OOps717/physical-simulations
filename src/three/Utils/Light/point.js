import * as THREE from "three"

export default function (scene, options)
{
  let color = options.color || 0x062d89
  let intensity = options.intensity || 40
  let distance = options.distance || 5000
  let decay = options.decay || 1.7
  let position = options.position || [0,0,3500]

  let light = new THREE.PointLight(color, intensity, distance, decay)
  light.position.set(...position)
  
  scene.add( light )
  return light
}