import { useServiceTheme } from "../theme/ServiceTheme";
import { useContext } from "react";
import { AdminLayout, adminText, adminLatin } from "../theme/AdminLayout";
import { TextInput, View } from "react-native";
import Copy from "./Copy";
import { colors, styles } from "../theme/rifqTheme";

export default function FormInput({ label, error, ...props }) {
  const surface = useServiceTheme();
  const admin = useContext(AdminLayout);
  return (
    <View>
      <Copy bold>{label}</Copy>
      <TextInput placeholderTextColor={colors.muted} {...props}
        style={[styles.text, styles.input, !error && surface.field, props.multiline && styles.multiline, admin && adminText,
          admin && ["url","phone-pad","email-address"].includes(props.keyboardType) && adminLatin, error && { borderColor: colors.red }]} />
      {error && <Copy style={styles.error}>{error}</Copy>}
    </View>
  );
}
