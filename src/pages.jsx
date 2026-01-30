import React, { useState, useMemo, Suspense } from "react";
import { Container, AppBar, Toolbar, Box, Button } from "@mui/material";
import Tools from "./tools.jsx";

const FluidPage = React.lazy(() => import("./three/index.jsx"));
const WindPage = React.lazy(() => import("./webgl/index.jsx"));

const styles = {
  root: {
    width: "100vw",
    height: "100%",
    display: "flex",
    flexFlow: "row nowrap",
    overflow: "hidden",
    // position: "relative",
    alignItems: "stretch",
    left: 0,
    top: 0,
    margin: 0,
    padding: 0,
  },
};

const tasks = [
  {
    name: "performance",
    label: "Performance",
  },
];

const pages = [
  {
    name: "fluid",
    label: "Fluid",
    Component: (p) => (
      <Suspense fallback={<span>...</span>}>
        <FluidPage {...p} />
      </Suspense>
    ),
  },
  {
    name: "wind",
    label: "Wind",
    Component: (p) => (
      <Suspense fallback={<span>...</span>}>
        <WindPage {...p} />
      </Suspense>
    ),
  },
];

let storedTab = localStorage.getItem("tab");

if (!pages.map((p) => p.name).includes(storedTab)) storedTab = null;

export default function Pages(props) {
  const [page, setPage] = useState(storedTab || pages[0].name);

  const Page = useMemo(
    () => pages.find((p) => p.name === page).Component,
    [page],
  );

  return (
    <Box style={styles.root}>
      <AppBar position="fixed" sx={{ height: "6vh", width: "100%" }}>
        <Container maxWidth={false}>
          {
            <Toolbar disableGutters variant="dense">
              <Box sx={{ flexGrow: 1, display: { xs: "none", md: "flex" } }}>
                {pages.map((p) => (
                  <Button
                    key={p.name}
                    onClick={() => {
                      localStorage.setItem("tab", p.name);
                      setPage(p.name);
                    }}
                    sx={{
                      my: 2,
                      color: "white",
                      display: "block",
                      lineHeight: 0.75,
                      padding: "6px 6px",
                      fontWeight: "bold",
                      fontSize: "h6.fontSize",
                      textTransform: "none",
                    }}
                  >
                    {p.label}
                  </Button>
                ))}
              </Box>
            </Toolbar>
          }
        </Container>
      </AppBar>

      {React.createElement(Page)}
    </Box>
  );
}
