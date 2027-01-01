import { memo } from "react";
import { StyleSheet } from "react-native";
import MaskedView from "@react-native-masked-view/masked-view";
import Svg, {
  Defs,
  LinearGradient,
  RadialGradient,
  Rect,
  Stop,
} from "react-native-svg";
import AnimatedMap from "./AnimatedMap";

// Alpha only. The page's own sage and peach washes remain visible through
// the streets. Keep the mask static while the native camera follows a swipe.
const MapFade = memo(function MapFade() {
  return (
    <Svg width="100%" height="100%">
      <Defs>
        <LinearGradient id="streetFade" x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0" stopOpacity={0} stopColor="black" />
          <Stop offset="0.19" stopOpacity={0.24} stopColor="black" />
          <Stop offset="0.44" stopOpacity={0.23} stopColor="black" />
          <Stop offset="0.73" stopOpacity={0.09} stopColor="black" />
          <Stop offset="1" stopOpacity={0} stopColor="black" />
        </LinearGradient>
        <RadialGradient id="streetFocus" cx="50%" cy="32%" rx="69%" ry="32%">
          <Stop offset="0" stopOpacity={0.32} stopColor="black" />
          <Stop offset="1" stopOpacity={0} stopColor="black" />
        </RadialGradient>
      </Defs>
      <Rect width="100%" height="100%" fill="url(#streetFade)" />
      <Rect width="100%" height="100%" fill="url(#streetFocus)" />
    </Svg>
  );
});

export default function MapBackdrop(props) {
  return (
    <MaskedView
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      maskElement={<MapFade />}
    >
      <AnimatedMap {...props} backdrop />
    </MaskedView>
  );
}
