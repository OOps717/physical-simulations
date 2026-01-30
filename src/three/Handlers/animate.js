let then = 0;
let MS = 0;

export default function animate(now) {
  now *= 0.001; // convert to seconds
  then = now; // remember time for next frame

  if (
    this.prevOptions.showType !== this.props.showType ||
    this.prevOptions.h !== this.props.h ||
    this.prevOptions.numX !== this.props.numX ||
    this.prevOptions.numY !== this.props.numY ||
    this.prevOptions.density !== this.props.density
  ) {
    this.fluid.reset(this.props, this.scene, this.props.showType);

    this.prevOptions.showType = this.props.showType;
    this.prevOptions.h = this.props.h;
    this.prevOptions.numX = this.props.numX;
    this.prevOptions.numY = this.props.numY;
    this.prevOptions.density = this.props.density;
  }

  if (
    this.prevOptions.showPressure !== this.props.showPressure ||
    this.prevOptions.showSmoke !== this.props.showSmoke
  ) {
    this.fluid.changeFieldMode(this.props);

    this.prevOptions.showPressure = this.props.showPressure;
    this.prevOptions.showSmoke = this.props.showSmoke;
  }

  if (
    this.prevOptions.dt !== this.props.dt ||
    this.prevOptions.flowVelocity !== this.props.flowVelocity ||
    this.prevOptions.overRelaxation !== this.props.overRelaxation ||
    this.prevOptions.nshades !== this.props.nshades ||
    this.prevOptions.colormapType !== this.props.colormapType ||
    this.prevOptions.drawingChoice !== this.props.drawingChoice
  ) {
    this.fluid.changeOtherParameters(this.props);

    this.prevOptions.dt = this.props.dt;
    this.prevOptions.flowVelocity = this.props.flowVelocity;
    this.prevOptions.overRelaxation = this.props.overRelaxation;
    this.prevOptions.nshades = this.props.nshades;
    this.prevOptions.colormapType = this.props.colormapType;
    this.prevOptions.drawingChoice = this.props.drawingChoice;
  }

  if (this.props.play) this.fluid.startSimulate(this.props.showType);

  this.renderScene();
  this.frameId = window.requestAnimationFrame(this.animate);

  MS = Date.now();
}
