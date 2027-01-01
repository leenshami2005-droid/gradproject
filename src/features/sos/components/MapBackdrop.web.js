import { StyleSheet, View } from "react-native";
import AnimatedMap from "./AnimatedMap";

const fade =
  "linear-gradient(transparent, #0004 19%, #0004 44%, transparent), radial-gradient(ellipse 69% 32% at 50% 32%, #0005, transparent)";
export default function MapBackdrop(props) {
  return (
    <View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        { maskImage: fade, WebkitMaskImage: fade },
      ]}
    >
      <AnimatedMap {...props} />
    </View>
  );
}
