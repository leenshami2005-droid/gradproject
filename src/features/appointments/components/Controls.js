import { tone } from "../../../shared/theme/sage";
import { useState } from "react";
import { ActivityIndicator, Alert, Image, Linking, Pressable, ScrollView, View } from "react-native";
import { colors, styles } from "../../../shared/theme/rifqTheme";
import Copy from "../../../shared/components/Copy";
import LineIcon from "../../../shared/components/LineIcon";
import SectionAction from "../../veterinarian/components/SectionAction";

export function Feedback({ source, empty }) {
  if (source.loading) return <ActivityIndicator accessibilityLabel="جارٍ التحميل" color={colors.green} />;
  if (source.missing) return <Copy style={styles.muted}>لم يعد هذا العنصر متاحاً.</Copy>;
  if (source.error) return <View style={{ gap: 8 }}>
    <Copy style={styles.error}>تعذّر تحميل البيانات. تحقّق من الاتصال.</Copy>
    <SectionAction label="إعادة المحاولة" onPress={source.retry} />
  </View>;
  return empty ? <Copy style={[styles.muted, { paddingVertical: 16 }]}>{empty}</Copy> : null;
}

export function Photo({ uri, pet, cover, fallback = "clinic" }) {
  const [failed, setFailed] = useState(null);
  return <View style={[{ borderRadius: 12, overflow: "hidden", alignItems: "center",
    justifyContent: "center", backgroundColor: tone.leafTint },
    cover ? { width: "100%", height: 158 } : { width: 60, height: 60 }]}>
    {uri && failed !== uri
      ? <Image source={{ uri }} resizeMode="cover" style={styles.image} onError={() => setFailed(uri)} />
      : <LineIcon name={pet ? "paw" : fallback} size={cover ? 42 : 24} />}
  </View>;
}

export function Chip({ selected, label, onPress }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress}
    style={({ pressed }) => [styles.tab, { maxWidth: 300, borderRadius: 17, paddingVertical: 6 },
      selected && { backgroundColor: tone.sage, borderColor: "transparent" }, pressed && styles.disabled]}>
    <Copy bold={selected} style={{ textAlign: "center", fontSize: 14, color: tone.ink }}>{label}</Copy>
  </Pressable>;
}

export function Strip({ children }) {
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled"
    style={[styles.rtl, { flexGrow: 0 }]} contentContainerStyle={{ gap: 7, flexGrow: 1, ...styles.rtl }}>
    {children}
  </ScrollView>;
}

export function contact(number) {
  Linking.openURL("https://wa.me/" + number.slice(1)).catch(() => Alert.alert("تعذّر فتح واتساب."));
}
