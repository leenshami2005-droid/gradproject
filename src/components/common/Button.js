import { Pressable } from "react-native";
import Copy from "./Copy";
import { colors, styles } from "../../theme/petsTheme";

export default function Button({ label, onPress, tone = "green", disabled, style }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!disabled }}
      onPress={onPress} disabled={disabled}
      style={({ pressed }) => [styles.button, { backgroundColor: colors[tone] }, (pressed || disabled) && styles.disabled, style]}>
      <Copy bold style={[styles.center, tone !== "gold" && styles.white]}>{label}</Copy>
    </Pressable>
  );
}
