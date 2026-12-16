import { View } from "react-native";
import { styles } from "../theme/rifqTheme";

export default function BaseCard({ children, style }) {
  return <View style={[styles.card, style]}>{children}</View>;
}
