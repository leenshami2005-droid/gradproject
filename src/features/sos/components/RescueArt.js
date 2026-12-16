import React from "react";
import { Image, StyleSheet, Text, View } from "react-native";

const offsets = { sick: "0%", accident: "-100%", injured: "-200%" };

/** @param {{ type: string, photo?: { source: number, portrait: boolean }, expanded?: boolean }} props */
export default function RescueArt({ type, photo, expanded = false }) {
  const [failedPhoto, setFailedPhoto] = React.useState(null);

  if (photo && photo !== failedPhoto) {
    const modalShape = photo.portrait ? styles.portrait : styles.landscape;
    const frame = expanded ? [modalShape, styles.large] : styles.compact;

    return (
      <View style={[styles.photo, frame]}>
        <Image
          source={photo.source}
          resizeMode="cover"
          style={StyleSheet.absoluteFill}
          onError={() => setFailedPhoto(photo)}
        />
        <View style={styles.glass}>
          <Text style={styles.label}>صورة تجريبية</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.frame, expanded ? styles.modalArt : styles.wheelArt]}>
      <Image
        source={require("../assets/animals.png")}
        resizeMode="contain"
        style={[styles.sheet, { left: offsets[type] ?? offsets.sick }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  photo: {
    alignSelf: "center", alignItems: "center", justifyContent: "flex-end",
    overflow: "hidden", backgroundColor: "#ede8df",
  },
  portrait: { aspectRatio: 0.82, borderRadius: 74, borderBottomRightRadius: 38 },
  landscape: { aspectRatio: 1.38, borderRadius: 60, borderBottomLeftRadius: 32 },
  compact: {
    width: 168, maxWidth: "74%", aspectRatio: 16 / 9,
    borderRadius: 36, borderBottomLeftRadius: 20, overflow: "hidden",
  },
  large: { height: 226, maxWidth: "100%", marginBottom: 8 },
  glass: {
    marginBottom: 9, paddingHorizontal: 10, paddingVertical: 2,
    borderRadius: 16, backgroundColor: "rgba(255, 252, 244, 0.86)",
  },
  label: { fontFamily: "RifqRegular", fontSize: 11, color: "#504b45", writingDirection: "rtl" },
  frame: { aspectRatio: 1, overflow: "hidden", alignSelf: "center" },
  wheelArt: { width: "68%", maxWidth: 178 },
  modalArt: { width: 132 },
  sheet: { position: "absolute", width: "300%", height: "100%" },
});

export const carouselFrame = styles.compact;
