import React, { useEffect } from "react";
import { connect } from "react-redux";
import { SizeAware } from "../utils/index.js";

import Tools from "../tools.jsx";

import * as handlers from "./Handlers/index.js";

const styles = {
  root: {
    width: "100%",
    height: "100%",
    display: "flex",
    flexFlow: "row nowrap",
    // position: "relative",
    alignItems: "stretch",
    left: 0,
    top: 0,
    margin: 0,
    padding: 0,
  },
  button: {
    position: "fixed",
    left: 0,
    top: 0,
    width: 150,
    margin: 8,
    zIndex: 1,
    textTransform: "none",
  },
  canvas: {
    flexGrow: 1,
    flexShrink: 1,
    position: "relative",
    width: "100%",
    height: "100%",
    zIndex: 0,
  },
};

class Scene extends React.Component {
  constructor(props) {
    super(props);
    Object.entries(handlers).forEach(([k, m]) => (this[k] = m.bind(this)));
    this.updateSizes = this.updateSizes.bind(this);
  }

  componentDidMount() {
    this.initRenderer();
    this.buildScene().then(() => {
      this.mount.appendChild(this.renderer.domElement);
      this.onSceneMount();
    });
  }

  componentWillUnmount() {
    this.onSceneUnmount();
    this.mount.removeChild(this.renderer.domElement);
  }

  updateSizes(sizes) {
    this.width = sizes.width;
    this.height = sizes.height;
    this.renderScene();
  }

  render() {
    return (
      <SizeAware style={styles.root} setSizes={this.updateSizes}>
        <div ref={(r) => (this.mount = r)} style={styles.canvas} />
        <Tools {...this.props} />
      </SizeAware>
    );
  }
}

export default connect((state) => {
  const {
    temperature,
    moleculesQty,
    moleculesQtyMax,
    h,
    numX,
    numY,
    dt,
    flowVelocity,
    overRelaxation,
    mode,
    showPressure,
    showSmoke,
    showType,
    density,
    colormapType,
    nshades,
    drawingChoice,
    play,
    leftVelocities,
    bottomVelocities,
    topVelocities,
  } = state.params;
  return {
    temperature,
    moleculesQty,
    moleculesQtyMax,

    h,
    numX,
    numY,
    dt,
    flowVelocity,
    overRelaxation,
    mode,
    showPressure,
    showSmoke,
    showType,
    density,
    colormapType,
    nshades,
    drawingChoice,
    play,
    leftVelocities,
    bottomVelocities,
    topVelocities,
  };
})(Scene);
