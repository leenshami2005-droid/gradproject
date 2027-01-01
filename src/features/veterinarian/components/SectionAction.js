import { Pressable } from "react-native";
import Copy from "../../../shared/components/Copy";
import { colors, styles } from "../../../shared/theme/rifqTheme";

export default function SectionAction({ label, onPress, disabled, style }) {
  return <Pressable accessibilityRole="button" onPress={onPress} disabled={disabled}
    style={({ pressed }) => [{ minHeight: 44, flexShrink: 1, paddingHorizontal: 10, borderRadius: 16, backgroundColor: "#ADBFA033", justifyContent: "center", alignItems: "center" },
      style, (disabled || pressed) && styles.disabled]}>
    <Copy bold style={{ color: colors.green, fontSize: 15, textAlign: "center" }}>{label}</Copy>
  </Pressable>;
}
