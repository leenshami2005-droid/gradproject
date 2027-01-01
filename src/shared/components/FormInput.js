import { useServiceTheme } from "../theme/ServiceTheme";
import { useContext } from "react";
import { ArabicLayout, AdminLayout, adminText, adminLatin } from "../theme/AdminLayout";
import { TextInput, View } from "react-native";
import Copy from "./Copy";
import { colors, styles } from "../theme/rifqTheme";

export default function FormInput({ label, error, ...props }) {
  const surface = useServiceTheme();
  const admin = useContext(AdminLayout);
  const arabic = useContext(ArabicLayout);
  return (
    <View style={{ gap: 5 }}>
      <Copy bold>{label}</Copy>
      <TextInput accessibilityLabel={label} placeholderTextColor={colors.muted} {...props}
        style={[styles.text, styles.input, !error && surface.field, props.multiline && styles.multiline, (admin || arabic) && adminText,
          (admin || arabic) && ["url","phone-pad","email-address","decimal-pad"].includes(props.keyboardType) && adminLatin, error && { borderColor: colors.red }]} />
      {error && <Copy style={styles.error}>{error}</Copy>}
    </View>
  );
}
