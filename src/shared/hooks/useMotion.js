import { useState, useEffect } from "react";
import { AccessibilityInfo } from "react-native";

export function useMotion() {
  const [reduce, set] = useState(null);
  useEffect(() => {
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((v) => {
        if (live) set(v);
      })
      .catch(() => {
        if (live) set(true);
      });
    const listener = AccessibilityInfo.addEventListener("reduceMotionChanged", (v) => {
      live = false;
      set(v);
    });
    return () => {
      live = false;
      listener?.remove();
    };
  }, []);
  return reduce;
}
