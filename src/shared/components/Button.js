import { useServiceTheme } from "../theme/ServiceTheme";
import { Pressable } from "react-native";
import Copy from "./Copy";
import { colors, styles } from "../theme/rifqTheme";

export default function Button({ label, onPress, tone = "green", disabled, style }) {
  const surface = useServiceTheme();
  return (
    <Pressable
      accessibilityRole="button" accessibilityState={{ disabled: !!disabled }}
      onPress={onPress} disabled={disabled}
      style={({ pressed }) => [styles.button, tone !== "green" && { backgroundColor: colors[tone] }, tone === "green" && surface.primary, tone === "gold" && surface.active, (pressed || disabled) && styles.disabled, style]}>
      <Copy bold style={[tone !== "gold" && styles.white, styles.center, { flexShrink: 1 }]}>{label}</Copy>
    </Pressable>
  );
}
