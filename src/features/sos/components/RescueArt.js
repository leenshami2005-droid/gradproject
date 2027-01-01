import { PersonalServices } from "../../../shared/theme/ServiceTheme";
import React from "react";
import { Image, StyleSheet, Text, View } from "react-native";

const offsets = { sick: "0%", accident: "-100%", injured: "-200%" };

/** @param {{ type: string, imageUrl?: string | null, expanded?: boolean }} props */
export default function RescueArt({ type, imageUrl, expanded = false }) {
  const personal = React.useContext(PersonalServices);
  const [failedImage, setFailedImage] = React.useState(null);

  if (imageUrl && imageUrl !== failedImage) {
    return (
      <View style={[styles.photo, styles.landscape, expanded ? styles.large : styles.compact, personal && {alignSelf:"center",borderRadius:24,borderBottomLeftRadius:24}]}>
        <Image
          source={{ uri: imageUrl }}
          resizeMode="cover"
          style={StyleSheet.absoluteFill}
          onError={() => setFailedImage(imageUrl)}
        />
      </View>
    );
  }

  return (
    <View style={styles.empty}>
      <View style={[styles.frame, expanded ? styles.modalArt : styles.wheelArt]}>
        <Image
          source={require("../assets/animals.png")}
          resizeMode="contain"
          style={[styles.sheet, { left: offsets[type] ?? offsets.sick }]}
        />
      </View>
      <Text style={styles.noImage}>لا توجد صورة</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  photo: {
    alignSelf: "flex-start", alignItems: "center", justifyContent: "flex-end",
    overflow: "hidden", backgroundColor: "#ede8df",
  },
  landscape: { aspectRatio: 1.38, borderRadius: 60, borderBottomLeftRadius: 32 },
  compact: {
    width: 168, maxWidth: "74%", aspectRatio: 16 / 9,
    borderRadius: 36, borderBottomLeftRadius: 20, overflow: "hidden",
  },
  large: { height: 226, maxWidth: "100%", marginBottom: 8 },
  empty: { width: "100%", alignItems: "flex-end" },
  noImage: {
    marginTop: 2, color: "#805f45", fontFamily: "RifqRegular",
    fontSize: 11, lineHeight: 15, textAlign: "right", writingDirection: "rtl",
  },
  frame: { aspectRatio: 1, overflow: "hidden", alignSelf: "flex-start" },
  wheelArt: { width: "68%", maxWidth: 178 },
  modalArt: { width: 132 },
  sheet: { position: "absolute", width: "300%", height: "100%" },
});
