export default function renderScene() {
  this.renderer.clear();

  this.camera.value.layers.set(0);
  this.renderer.render(this.scene, this.camera.value);
  this.renderer.clearDepth();
}
