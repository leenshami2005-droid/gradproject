import { memo } from "react";
import { Platform, StyleSheet, View } from "react-native";
import { BlurView } from "expo-blur";
import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg";
import { design, tone, washes } from "../theme/sage";

export const AtmosphericBackground = memo(function AtmosphericBackground() {
  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { backgroundColor: tone.ivory }]}
    >
      <Svg width="100%" height="100%">
        <Defs>
          {washes.map(([id, cx, cy, rx, ry, color, opacity]) => (
            <RadialGradient key={id} {...{ id, cx, cy, rx, ry }}>
              <Stop offset="0" stopColor={color} stopOpacity={opacity} />
              <Stop offset="1" stopColor={color} stopOpacity={0} />
            </RadialGradient>
          ))}
        </Defs>
        {washes.map(([id]) => (
          <Rect key={id} width="100%" height="100%" fill={"url(#" + id + ")"} />
        ))}
      </Svg>
    </View>
  );
});

export function FrostedCard({ children, style, tint, radius = design.radius }) {
  return (
    <View style={{ borderRadius: radius, boxShadow: design.shadow }}>
      <View style={{ borderRadius: radius, overflow: "hidden" }}>
        {Platform.OS !== "android" && (
          <BlurView
            pointerEvents="none"
            intensity={design.blur}
            tint="light"
            style={StyleSheet.absoluteFill}
          />
        )}
        <View
          style={[
            {
              backgroundColor:
                tint ||
                (Platform.OS === "android" ? tone.fallback : tone.glass),
            },
            style,
          ]}
        >
          {children}
        </View>
      </View>
    </View>
  );
}
