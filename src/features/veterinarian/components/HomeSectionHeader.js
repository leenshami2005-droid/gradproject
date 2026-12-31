import { StyleSheet, View } from "react-native";
import Copy from "../../../shared/components/Copy";
import { styles } from "../../../shared/theme/rifqTheme";
import SectionAction from "./SectionAction";

export default function HomeSectionHeader({ title, action, onPress }) {
  return <View style={header.row}>
    <Copy bold accessibilityRole="header" style={header.title}>{title}</Copy>
    <SectionAction label={action} onPress={onPress} />
  </View>;
}

const header = StyleSheet.create({
  row: { ...styles.rtl, ...styles.row, width: "100%", justifyContent: "space-between" },
  title: { flexShrink: 1, fontSize: 21, color: "#49634F" },
});
