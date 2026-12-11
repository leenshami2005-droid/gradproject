import { TextInput, View } from "react-native";
import Copy from "./Copy";
import { colors, styles } from "../../theme/petsTheme";

export default function FormInput({ label, error, ...props }) {
  return (
    <View>
      <Copy bold>{label}</Copy>
      <TextInput accessibilityLabel={label} placeholderTextColor={colors.muted} {...props}
        style={[styles.text, styles.input, props.multiline && styles.multiline, error && { borderColor: colors.red }]} />
      {error && <Copy style={styles.error}>{error}</Copy>}
    </View>
  );
}
