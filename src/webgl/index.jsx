import React, {
  useReducer,
  useEffect,
  useLayoutEffect,
  useState,
  useRef,
} from "react";
import { connect } from "react-redux";
import { useSizeAware } from "../utils/hooks.js";

import * as handlers from "./handlers/index.js";

const initialState = {
  buffers: null,
  programInfo: null,
};

const reducer = function (state, action) {
  switch (action.type) {
    case "ON_MOUNT":
      return Object.assign({}, state, {
        buffers: action.buffers,
        programInfo: action.programInfo,
        mesh: action.mesh,
        camera: action.camera,
        wind: action.wind,
        lut: action.lut,
      });
    case "MOUNTED":
      return Object.assign({}, state, {
        result: action.result,
        drawn: true,
      });
    default:
      return state;
  }
};

export default connect((state) => {
  return {
    webGL: state.webGL,
    params: state.params,
  };
})(function WebGL(props) {
  const [ref, sizes] = useSizeAware();

  const [state, setState] = useReducer(reducer, initialState);

  const canvas = ref.current?.querySelector("#glCanvas");

  useEffect(() => {
    if (canvas) {
      canvas.width =
        window.screen.availWidth - (window.outerWidth - window.innerWidth);
      canvas.height =
        window.screen.availHeight - (window.outerHeight - window.innerHeight);
    }
  }, [canvas]);

  const [gl, setGl] = useState();

  const ctx = useRef(props);
  ctx.current = props;

  useLayoutEffect(() => {
    setGl((prev) => {
      if (!prev && canvas) return canvas.getContext("webgl2");
      else if (prev) return null;
      return prev;
    });
  }, [canvas]);

  useEffect(() => {
    if (gl) {
      handlers.onMount(gl, canvas, ctx.current).then((res) => {
        setState({
          type: "ON_MOUNT",
          ...res,
        });
      });
    }
    return () => {
      if (gl) handlers.onUnmount(gl, canvas, ctx.current);
    };
  }, [gl, canvas]);

  useEffect(() => {
    if (gl) handlers.onUpdate(gl, canvas, props);
  }, [gl, canvas, props]);

  useEffect(() => {
    if (gl && state.mesh) {
      handlers.drawScene(gl, canvas, null, state.mesh, state.camera);
      handlers.animateScene(
        gl,
        canvas,
        state.mesh,
        state.camera,
        state.wind,
        state.lut,
      );
    }
    if (gl && state.result && state.drawn) {
      state.drawn = false;
    }
  }, [gl, canvas, state]);

  return (
    <div
      ref={ref}
      style={{
        overflow: "auto",
        maxWidth: "100%",
        flexGrow: 1,
        flexShrink: 1,
        height: "100%",
      }}
    >
      <canvas
        id="glCanvas"
        width={window.screen.availWidth}
        height={
          window.screen.availHeight - (window.outerHeight - window.innerHeight)
        }
        style={{ overflow: "auto" }}
      ></canvas>
    </div>
  );
});
