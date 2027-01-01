import { useMemo, useState } from "react";
import { Animated, Platform, StyleSheet, View } from "react-native";
import { useMotion } from "../hooks/useMotion";
import { tone } from "../theme/sage";

// Keep labels and controls fully opaque. Only the wash behind the scroll view fades.
export default function SageScroll({ onScroll, ...props }) {
  const [offset] = useState(() => new Animated.Value(0));
  const reduce = useMotion();
  const scroll = useMemo(() => Animated.event(
    [{ nativeEvent: { contentOffset: { y: offset } } }],
    { useNativeDriver: Platform.OS !== "web", listener: onScroll },
  ), [offset, onScroll]);
  return <View style={{ flex: 1 }}>
    {reduce === false && <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, {
      backgroundColor: tone.ivory,
      opacity: offset.interpolate({ inputRange: [0, 240], outputRange: [0, 0.18], extrapolate: "clamp" }),
    }]} />}
    <Animated.ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled"
      scrollEventThrottle={16} {...props} onScroll={reduce === false ? scroll : onScroll} />
  </View>;
}
