import { produce } from "immer"

var initialState = {

  floorSize: 10000,
  heightScale: 5000,
  omega: 0.6,

  temperature: 293.15,
  moleculesQty: 100,
  moleculesQtyMax: 1000,


  h: 20.0,
  numX: 70,
  numY: 45,
  dt : 1/60,
  flowVelocity: 2000,
  density: 1000,
  overRelaxation: 1.9,
  showPressure: true, 
  showSmoke: true,
  showType: "cell",
  drawingChoice: "p",
  colormapType: "rainbow",
  nshades: 500,
  play: true,

  leftVelocities: {u: 2000.0, v: 0.0},
  topVelocities: {u: 0.0, v: 1000.0},
  bottomVelocities: {u: 0.0, v: -500.0},
  mode: 1,
}

export default produce((draft, action) => {

  switch (action.type) {

    case "PARAMS_SET_VAR":
      draft[action.key] = action.value
      break

    case "PARAMS_BLADE_NUMBER":
      draft.windTurbine.bladeNumber = action.bladeNumber
      break;

    default:
      return draft
  }
}, initialState)