import { Pressable, View, useWindowDimensions } from "react-native";
import Copy from "./Copy";
import { styles } from "../theme/rifqTheme";
import { tone, type } from "../theme/sage";

export default function MetricStrip({ items }) {
  const { width, fontScale } = useWindowDimensions();
  const compact = width / fontScale < 305;
  return <View style={[styles.card, styles.rtl, { flexDirection: compact ? "column" : "row", padding: 8 }]}>
    {items.map(([label, count, onPress], i) => (
      <Pressable accessibilityRole={onPress?"button":undefined} onPress={onPress} disabled={!onPress} key={label} accessible accessibilityLabel={label + "، " + count}
        style={[!compact && styles.fill, { alignItems: "center", justifyContent: "center",
          paddingVertical: 10, borderRadius: 16 }, compact && [styles.row, { justifyContent: "space-between", paddingHorizontal: 12 }],
          i === 0 && { backgroundColor: tone.leafTint }]}>
        <Copy bold numberOfLines={1} adjustsFontSizeToFit style={[type.section, styles.center]}>{count}</Copy>
        <Copy style={[type.caption, styles.center]}>{label}</Copy>
      </Pressable>
    ))}
  </View>;
}
