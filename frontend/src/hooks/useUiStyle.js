import { useLayoutEffect, useState } from "react";

/** Which look the app uses: "colourful" (default) or "simple". Remembered on this device. */
export default function useUiStyle() {
  const [style, setStyle] = useState(() => (localStorage.getItem("ui_style") === "simple" ? "simple" : "colourful"));

  useLayoutEffect(() => {
    localStorage.setItem("ui_style", style);
    document.documentElement.dataset.ui = style;
    // The colourful header sets its own sky colour here
    if (style === "simple") document.querySelector('meta[name="theme-color"]')?.setAttribute("content", "#F4F5F7");
  }, [style]);

  return [style === "simple", () => setStyle((s) => (s === "simple" ? "colourful" : "simple"))];
}
