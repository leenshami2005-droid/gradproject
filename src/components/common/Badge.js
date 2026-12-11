import { View } from "react-native";
import Copy from "./Copy";
import { colors, styles } from "../../theme/petsTheme";

export default function Badge({ children, tone = "green" }) {
  const backgroundColor = tone === "gold" ? colors.goldTint : colors[tone];
  return <View style={[styles.pill, { backgroundColor }]}><Copy bold style={tone !== "gold" && styles.white}>{children}</Copy></View>;
}
