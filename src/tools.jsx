import React, { useState, useEffect, useCallback } from "react";
import { connect } from "react-redux";

import {
  Select,
  Stack,
  Slider,
  Checkbox,
  Typography,
  TextField,
  MenuItem,
  Paper,
  Grid,
} from "@mui/material";
import { styled } from "@mui/material/styles";

const styles = {
  pane: {
    width: 260,
    height: "100vh",
    overflowY: "auto",
    padding: "10vh 10px 10px 0px",
    display: "flex",
    flexDirection: "column",
  },
  sliderContainer: {
    paddingLeft: 10,
    width: 230,
  },
};

const Item = styled(Paper)(({ theme }) => ({
  backgroundColor: theme.palette.mode === "dark" ? "#1A2027" : "#fff",
  ...theme.typography.body2,
  padding: theme.spacing(1),
  textAlign: "center",
  color: theme.palette.text.secondary,
}));

const colormapTypes = ["rainbow", "jet", "hsv", "greys", "hot", "bluered"];

const showTypes = ["cell", "point"];

const drawingChoices = ["u", "v", "p"];

const inputs = [
  {
    key: "numX",
    label: "Number of cells on X",
    style: styles.sliderContainer,
    type: Slider,
    valueLabelDisplay: "auto",
    marks: true,
    step: 5,
    min: 10,
    max: 300,
  },
  {
    key: "numY",
    label: "Number of cells on Y",
    style: styles.sliderContainer,
    type: Slider,
    valueLabelDisplay: "auto",
    marks: true,
    step: 5,
    min: 10,
    max: 300,
  },
  {
    key: "h",
    label: "Cell size",
    style: styles.sliderContainer,
    type: Slider,
    valueLabelDisplay: "auto",
    marks: true,
    step: 5,
    min: 1,
    max: 100,
  },
  {
    key: "dt",
    label: "dt",
    style: styles.sliderContainer,
    type: TextField,
    variant: "filled",
    helperText: "Ex. : 0.009",
  },
  {
    key: "flowVelocity",
    label: "Flow velocity",
    style: styles.sliderContainer,
    type: Slider,
    valueLabelDisplay: "auto",
    marks: true,
    step: 10,
    min: 500,
    max: 10000,
  },
  {
    key: "overRelaxation",
    label: "Overrelaxation",
    style: styles.sliderContainer,
    type: Slider,
    valueLabelDisplay: "auto",
    marks: true,
    step: 0.05,
    min: 1,
    max: 2,
  },
  {
    key: "density",
    label: "Density",
    style: styles.sliderContainer,
    type: TextField,
    variant: "filled",
    helperText: "Ex. : 1000",
  },
  {
    key: "showPressure",
    label: "Use field",
    style: styles.sliderContainer,
    type: Checkbox,
  },
  {
    key: "showSmoke",
    label: "Use smoke",
    style: styles.sliderContainer,
    type: Checkbox,
  },
  {
    key: "showType",
    keys: showTypes,
    label: "Show type",
    style: styles.sliderContainer,
    type: Select,
  },
  {
    key: "nshades",
    label: "Color shades",
    type: Slider,
    valueLabelDisplay: "auto",
    style: styles.sliderContainer,
    marks: true,
    step: 1,
    min: 10,
    max: 1000,
  },
  {
    key: "colormapType",
    keys: colormapTypes,
    label: "Colormap type",
    style: styles.sliderContainer,
    type: Select,
  },
  {
    key: "drawingChoice",
    keys: drawingChoices,
    label: "Field to show",
    style: styles.sliderContainer,
    type: Select,
  },
  {
    key: "play",
    label: "Play/pause",
    style: styles.sliderContainer,
    type: Checkbox,
  },
];

const leftVelocitiesGrid = [
  {
    key: "leftVelocitiesU",
    label: "Left U",
    style: styles.sliderContainer,
    type: TextField,
    variant: "filled",
    helperText: "Ex. : 1000",
  },
  {
    key: "leftVelocitiesV",
    label: "Left V",
    style: styles.sliderContainer,
    type: TextField,
    variant: "filled",
    helperText: "Ex. : 1000",
  },
];

function Input(props) {
  const { inputKey, label, type, onChange, ...properties } = props;

  const [value, setValue] = useState(props.value);

  useEffect(() => {
    setValue(props.value);
  }, [props.value]);

  switch (type) {
    case Slider:
    case Checkbox:
      return React.createElement(type, {
        ...properties,
        "aria-labelledby": `${inputKey}-label`,
        checked: props.value,
        onChange: onChange(inputKey),
      });
    case Select:
      return React.createElement(
        type,
        {
          ...properties,
          "aria-labelledby": `${inputKey}-label`,
          value,
          onChange: (e) => {
            onChange(inputKey)(e, e.target.value);
          },
        },
        properties.keys.map((key) => (
          <MenuItem value={key} key={key}>
            {key}
          </MenuItem>
        )),
      );
    case TextField:
      return React.createElement(type, {
        ...properties,
        "aria-labelledby": `${inputKey}-label`,
        value,
        onChange: (e) => setValue(e.target.value),
        onBlur: (e) => onChange(inputKey)(e, e.target.value),
      });
  }
}

function Tools(props) {
  const { dispatch } = props;

  const onChange = useCallback(
    (key) => (event, value) => {
      dispatch({
        type: "PARAMS_SET_VAR",
        key,
        value,
      });
    },
    [dispatch],
  );

  return (
    <div style={styles.pane}>
      <Stack direction="column">
        {inputs.map(({ key, label, type, style, ...properties }) => (
          <div style={style} key={key}>
            <Typography gutterBottom id={`${key}-label`}>
              {label}
            </Typography>
            <Input
              {...properties}
              type={type}
              inputKey={key}
              value={props[key]}
              onChange={onChange}
            />
          </div>
        ))}
        <Grid container spacing={2}>
          <Grid item xs={8}>
            {leftVelocitiesGrid.map(
              ({ key, label, type, style, ...properties }) => (
                <div style={style} key={key}>
                  <Typography gutterBottom id={`${key}-label`}>
                    {label}
                  </Typography>
                  <Input
                    {...properties}
                    type={type}
                    inputKey={key}
                    value={props[key]}
                    onChange={onChange}
                  />
                </div>
              ),
            )}
          </Grid>
          <Grid item xs={4}>
            <Item>xs=4</Item>
          </Grid>
        </Grid>
      </Stack>
    </div>
  );
}

export default connect((state) => {
  const {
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
})(Tools);
