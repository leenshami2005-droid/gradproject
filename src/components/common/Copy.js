import { Text } from "react-native";
import { styles } from "../../theme/petsTheme";

export default function Copy({ bold, style, ...props }) {
  return <Text style={[styles.text, bold && styles.bold, style]} {...props} />;
}
