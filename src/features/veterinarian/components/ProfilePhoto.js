import { useState } from "react";
import { Image, View } from "react-native";
import Copy from "../../../shared/components/Copy";
import { colors, styles } from "../../../shared/theme/rifqTheme";

export default function ProfilePhoto({ uri, name, size = 52 }) {
  const [failed, setFailed] = useState(null);
  const frame = { width: size, height: size, borderRadius: size / 2, backgroundColor: colors.goldTint };
  if (uri && uri !== failed) {
    return <Image source={{ uri }} style={frame} onError={() => setFailed(uri)} />;
  }
  return <View style={[frame, { justifyContent: "center", backgroundColor: "#f3d7a8" }]}>
    <Copy bold style={[styles.center, { fontSize: size * 0.48 }]}>{name.trim().slice(0, 1)}</Copy>
  </View>;
}
