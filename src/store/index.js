import { combineReducers, createStore } from 'redux'

import params from "./params.js"
import webGL from "./webGL.js"
import three from "./three.js"

const hasReduxExtension = Boolean(globalThis.__REDUX_DEVTOOLS_EXTENSION__)

globalThis.store = createStore(
  combineReducers({
    params,
    three,
    webGL,
  }),
  hasReduxExtension ? globalThis.__REDUX_DEVTOOLS_EXTENSION__({ trace: true }) : null
)

export default globalThis.store