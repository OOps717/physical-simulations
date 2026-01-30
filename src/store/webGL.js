import { produce } from "immer"

const initialState = {
  loaded: false,
}

export default produce((draft, action) => {

  switch (action.type) {

    case "WEBGL_LOADED":
      draft.loaded = true
      break

    default:
      return draft
  }
}, initialState)