import ResizeObserverPolyfill from "resize-observer-polyfill"
import {
  useState,
  useCallback,
  useEffect,
  useRef
} from "react";
import React from "react";

export function useSizeAware(disabled = false) {
  const ref = useRef(null)
  const current = ref && ref.current;
  const observer = useRef(null);
  const disabledRef = useRef(disabled)
  disabledRef.current = disabled

  const [sizes, setSizes] = useState({
    width: 0,
    height: 0,
    split: 0,
  })

  const _setSizes = useCallback((width, height) => {
    if (!disabledRef.current && width && height) {
      setSizes({
        width,
        height,
        split: 0.4 * (Math.min(width, height) / 100)
      })
    }
  }, [])

  useEffect(() => {
    if (observer && observer.current && current) {
      observer.current.unobserve(current);
    }
    observer.current = new ResizeObserverPolyfill((entries => {
      const { width, height } = entries[0].contentRect;
      _setSizes(width, height)
    }));
    observe();
    return () => {
      if (observer && observer.current && current) {
        observer.current.unobserve(current);
      }
    };
  }, [current, _setSizes]);

  const observe = () => {
    if (ref && ref.current && observer.current) {
      observer.current.observe(ref.current);
    }
  };

  return [ref, sizes]
}

export function SizeAware(props) {
  const { setSizes, children, style } = props
  const [ref, sizes] = useSizeAware()
  useEffect(() => {
    setSizes(sizes)
  }, [setSizes, sizes])
  return (
    React.createElement("div", { ref, style}, children)
  )
}