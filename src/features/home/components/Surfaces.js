import { memo } from "react";
import { Platform, StyleSheet, View } from "react-native";
import { BlurView } from "expo-blur";
import Svg, { Defs, RadialGradient, Rect, Stop, Path } from "react-native-svg";
import LineIcon from "../../../shared/components/LineIcon";

export const tone = {
  sage: "#ADBFA0",
  ivory: "#FAF3EB",
  peach: "#E7BFB0",
  sand: "#EAD6BD",
  forest: "#49634F",
  ink: "#253C30",
  muted: "#48594B",
  danger: "#923E34",
  sos: "#AC5044",
  light: "#FFFCF8",
  glass: "#FFFCF85C",
  fallback: "#FFFCF887",
  warning: "#F7D9CFCC",
  disabled: "#75796D",
};
export const design = {
  gutter: 18,
  gap: 12,
  radius: 20,
  blur: 32,
  duration: 270,
  shadow: "0px 5px 15px rgba(62,67,44,0.085)",
};
export const type = StyleSheet.create({
  hero: { fontSize: 30, color: tone.ink, textAlign: "center" },
  section: { fontSize: 22, color: tone.forest },
  title: { fontSize: 16, color: tone.ink },
  body: { fontSize: 15, color: tone.muted },
  caption: { fontSize: 13, color: tone.muted },
  button: { fontSize: 16, color: tone.forest, textAlign: "center" },
});
const washes = [
  ["leaf", "16%", "31%", "84%", "37%", tone.sage, 0.67],
  ["dawn", "91%", "55%", "73%", "32%", tone.peach, 0.81],
  ["dune", "10%", "69%", "67%", "25%", tone.sand, 0.65],
  ["field", "56%", "89%", "87%", "32%", tone.sage, 0.64],
];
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

const paths = {
  Homescreen: "M3 10L12 3L21 10V21H15V14H9V21H3Z",
  communityposts: "M4 4H20V20H4Z M8 8H16M8 12H16M8 16H13",
  account: "M16 8A4 4 0 1 1 8 8A4 4 0 1 1 16 8M4 21C4 12 20 12 20 21",
  search: "M17 10A7 7 0 1 1 3 10A7 7 0 1 1 17 10M15 15L21 21",
  bell: "M5 10C5 1 19 1 19 10Q19 15 21 17H3Q5 15 5 10M10 20Q12 23 14 20M12 4V2",
  warning: "M10 4Q12 1 14 4L22 18Q23 21 20 21H4Q1 21 2 18ZM12 9V14M12 17V17.3",
  paw: "M5 14Q12 4 19 14C24 22 18 22 12 20C6 22 0 22 5 14M6 10A2 2.8 0 1 1 2 10A2 2.8 0 1 1 6 10M11 5A2 3 0 1 1 7 5A2 3 0 1 1 11 5M17 5A2 3 0 1 1 13 5A2 3 0 1 1 17 5M22 10A2 2.8 0 1 1 18 10A2 2.8 0 1 1 22 10",
};
export function HomeIcon({ name, size = 24, color = tone.forest }) {
  if (!paths[name]) return <LineIcon {...{ name, size, color }} />;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d={paths[name]}
        fill={name === "paw" ? color : "none"}
        stroke={color}
        strokeWidth={name === "paw" ? 0 : 1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
