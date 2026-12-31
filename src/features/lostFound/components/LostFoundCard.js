import { useServiceTheme } from "../../../shared/theme/ServiceTheme";
import { useEffect, useState } from "react";
import { Animated, Image, Pressable, StyleSheet, View } from "react-native";
import Copy from "../../../shared/components/Copy";
import { colors, styles as theme } from "../../../shared/theme/rifqTheme";
import { displayPetBirthDate } from "../../pets/utils/petBirthDate";
import { reportLabel, validReportImage } from "../utils/lostFound";
import Icon from "./LostFoundIcon";

export default function LostFoundCard({ report, index, onPress, personal = false }) {
  const surface = useServiceTheme();
  const [brokenImage, setBrokenImage] = useState("");
  let badge = "";
  if (personal) {
    badge = reportLabel(report);
  } else if (report.kind === "found") {
    badge = "معثور عليه";
  }

  const [entrance] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const animation = Animated.timing(entrance, {
      toValue: 1, duration: 260, delay: Math.min(index, 5) * 45, useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [entrance, index]);

  const translateY = entrance.interpolate({ inputRange: [0, 1], outputRange: [9, 0] });
  return (
    <Animated.View style={{ opacity: entrance, transform: [{ translateY }] }}>
      <Pressable accessibilityRole="button" onPress={onPress}
        style={({ pressed }) => [theme.card, styles.card, surface.card, pressed && styles.pressed]}>
        <View style={styles.photo}>
          {validReportImage(report.imageUrl) && report.imageUrl !== brokenImage ? (
            <Image source={{ uri: report.imageUrl }} resizeMode="cover" style={theme.image}
              onError={() => setBrokenImage(report.imageUrl)} />
          ) : (
            <Icon name="paw" size={40} color="#bda38e" />
          )}
        </View>
        <View style={styles.body}>
          <View style={styles.heading}>
            <Copy bold numberOfLines={1} style={styles.name}>{report.name || report.type}</Copy>
            {badge !== "" && <Copy bold style={styles.badge}>{badge}</Copy>}
          </View>
          <Copy bold={false} numberOfLines={2} style={styles.description}>{report.description}</Copy>
          <View style={styles.meta}>
            <Icon name="pin" size={14} />
            <Copy bold={false} numberOfLines={1} style={styles.area}>{report.area}</Copy>
            {!personal && <View style={styles.dot} />}
            <Copy bold={false} style={styles.date}>{displayPetBirthDate(report.eventDate)}</Copy>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    ...theme.photoRow, gap: 12,
    padding: 10, marginBottom: 12, borderWidth: 0,
  },
  pressed: { transform: [{ scale: 0.985 }], opacity: 0.86 },
  photo: { width: "31%", maxWidth: 136, aspectRatio: 1, borderRadius: 13,
    alignItems: "center", justifyContent: "center", overflow: "hidden", backgroundColor: "#f5eee6" },
  body: { flex: 1, ...theme.rtl, gap: 5 },
  heading: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 4 },
  name: { fontSize: 18, lineHeight: 27, flexShrink: 1 },
  badge: { fontSize: 11, color: colors.green, backgroundColor: colors.sageTint, borderRadius: 10, paddingHorizontal: 7 },
  description: {
    maxWidth: "100%",
    fontSize: 14, lineHeight: 20, color: colors.muted,
  },
  meta: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 5 },
  area: { fontSize: 12, flexShrink: 1, color: colors.muted  , textAlign:"right"},
  dot: { width: 3, height: 3, borderRadius: 2, backgroundColor: colors.line },
  date: { fontSize: 12, color: colors.muted },
});
