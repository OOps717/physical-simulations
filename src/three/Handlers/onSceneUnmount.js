export default function onSceneUnmount() {
  cancelAnimationFrame(this.frameId);
  this.scene.remove.apply(this.scene, this.scene.children);
  this.scene.clear();
}
