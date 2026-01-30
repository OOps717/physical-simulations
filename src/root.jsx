import React from "react"
import { Provider } from "react-redux"
import { ThemeProvider, createTheme, CssBaseline } from "@mui/material"

import Pages from "./pages.jsx"
import store from "./store/index.js"

const theme = createTheme()

export default function Root(props) {
  return (
    <Provider store={store}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <Pages/>
      </ThemeProvider>
    </Provider>
  )
}