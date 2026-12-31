import { Pressable, StyleSheet, Text, View } from "react-native";
import LineIcon from "../../../shared/components/LineIcon";
import { ltr } from "../../../shared/theme/direction";
import { controls, design, fonts, tone, type } from "../../../shared/theme/sage";

export default function AccountChoice({ title, description, icon, warm, onPress }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && controls.pressed]}>
      <View style={[styles.symbol, warm && styles.warm]}>
        <LineIcon name={icon} size={26} color={warm ? tone.sos : tone.forest} />
      </View>
      <View style={styles.copy}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.description}>{description}</Text>
      </View>
      <LineIcon name="more" size={18} color={tone.forest} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    ...ltr, ...design.border, marginTop: 6, padding: 14, minHeight: 104, gap: design.gap,
    flexDirection: "row-reverse", alignItems: "center", borderRadius: design.radius,
    backgroundColor: tone.field,
  },
  symbol: {
    width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center",
    backgroundColor: tone.leafTint,
  },
  warm: { backgroundColor: tone.warning },
  copy: { flex: 1, gap: 3 },
  title: { ...type.title, fontFamily: fonts.bold, fontSize: 18, textAlign: "right", writingDirection: "rtl" },
  description: { ...type.body, fontFamily: fonts.regular, textAlign: "right", writingDirection: "rtl" },
});
