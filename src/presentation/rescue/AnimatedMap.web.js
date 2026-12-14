import React from "react";
import Svg, { Path, Rect } from "react-native-svg";

// Decorative streets only. The web fallback doesn't represent report locations.
export default function AnimatedMap() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 360 330" preserveAspectRatio="xMidYMid slice">
      <Rect width="360" height="330" fill="#d9d7ce" />
      <Path fill="#bcceb3" d="M0 129H91V202H0ZM190 129H281V202H190Z" />
      <Path stroke="#fffdf8" strokeWidth="7" fill="none"
        d="M92 0V330M188 0V330M282 0V330M0 38H360M0 126H360M0 207H360M0 295H360" />
    </Svg>
  );
}
