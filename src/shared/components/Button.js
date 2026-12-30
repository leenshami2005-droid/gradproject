import { useServiceTheme } from "../theme/ServiceTheme";
import {useContext} from "react";
import {AdminLayout} from "../theme/AdminLayout";
import { Pressable } from "react-native";
import Copy from "./Copy";
import { colors, styles } from "../theme/rifqTheme";

export default function Button({ label, onPress, tone = "green", disabled, style }) {
  const surface = useServiceTheme();
  const admin=useContext(AdminLayout);
  return (
    <Pressable
      onPress={onPress} disabled={disabled}
      style={({ pressed }) => [styles.button, { backgroundColor: colors[tone] }, tone === "green" && surface.primary, tone === "gold" && surface.active, (pressed || disabled) && styles.disabled, style]}>
      <Copy bold style={[tone !== "gold" && styles.white, admin && styles.center]}>{label}</Copy>
    </Pressable>
  );
}
