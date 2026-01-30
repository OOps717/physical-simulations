export default function onSceneMount() {
  if (!this.frameId) {
    this.frameId = requestAnimationFrame(this.animate);
  }
}
