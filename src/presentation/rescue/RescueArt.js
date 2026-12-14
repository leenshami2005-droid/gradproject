import React from "react";
import { Image, StyleSheet, View } from "react-native";

const offsets = { sick: "0%", accident: "-100%", injured: "-200%" };

export default function RescueArt({ type }) {
  return (
    <View style={styles.frame}>
      <Image
        source={require("./animals.png")}
        resizeMode="contain"
        style={[styles.sheet, { left: offsets[type] ?? offsets.sick }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { width: "100%", aspectRatio: 1, overflow: "hidden" },
  sheet: { position: "absolute", width: "300%", height: "100%" },
});
