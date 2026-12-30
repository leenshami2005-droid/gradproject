import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { BlurView } from "expo-blur";

export default function GlassButton({ target, children, onPress, tint = "#fffaf120", style = undefined }) {
  return (
    <Pressable
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button, style,
        { opacity: !onPress ? 0.38 : pressed ? 0.76 : 1 },
      ]}
    >
      <BlurView
        blurTarget={target}
        blurMethod="dimezisBlurViewSdk31Plus"
        intensity={12}
        tint="light"
        style={StyleSheet.absoluteFill}
      />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: tint }]} />
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 44, borderRadius: 28, overflow: "hidden", flexDirection: "row",
    alignItems: "center", justifyContent: "space-between",
  },
});
