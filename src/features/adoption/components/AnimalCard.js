import { useServiceTheme } from "../../../shared/theme/ServiceTheme";
import { useEffect, useState } from "react";
import { Animated, Platform, Pressable, StyleSheet, View } from "react-native";
import Copy from "../../../shared/components/Copy";
import { colors, styles as theme } from "../../../shared/theme/rifqTheme";
import Icon from "../../lostFound/components/LostFoundIcon";
import { ageLabel, listingLabels } from "../utils/adoption";
import { AnimalImage } from "./AdoptionUI";

export default function AnimalCard({ item, onPress }) {
  const surface = useServiceTheme();
  const [opacity] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const fade = Animated.timing(opacity, { toValue: 1, duration: 210, useNativeDriver: Platform.OS !== "web" });
    fade.start();
    return () => fade.stop();
  }, [opacity]);

  return (
    <Animated.View style={{ opacity }}>
      <Pressable accessibilityRole="button" onPress={onPress}
        style={({ pressed }) => [theme.card, styles.card, surface.card, pressed && styles.pressed]}>
        <AnimalImage url={item.imageUrl} />
        <View style={[theme.fill, styles.body]}>
          <View style={styles.row}>
            <View style={styles.inline}>
              <Copy bold numberOfLines={1} style={styles.name}>{item.name}</Copy>
              <View style={styles.dot} />
              <Copy bold={false} style={styles.type}>{item.type}</Copy>
            </View>
            <Copy bold style={styles.status}>{listingLabels[item.status]}</Copy>
          </View>
          <Copy bold={false} numberOfLines={1} ellipsizeMode="tail" style={styles.description}>
            {ageLabel(item.ageMonths)} - {item.description.replace(/[\r\n]+/g, " ")}
          </Copy>
          <View style={styles.row}>
            <View style={styles.inline}>
              <Icon name="pin" size={14} />
              <Copy bold={false} numberOfLines={1} style={styles.area}>{item.area}</Copy>
            </View>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: { ...theme.photoRow, gap: 12, padding: 10, borderWidth: 0 },
  pressed: { transform: [{ scale: 0.985 }], opacity: 0.86 },
  body: { ...theme.rtl, gap: 5 },
  row: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 4 },
  name: { fontSize: 18, lineHeight: 27, flexShrink: 1 },
  description: {
    alignSelf: "flex-start", maxWidth: "90%", textAlign: "right", writingDirection: "rtl",
    fontSize: 14, lineHeight: 20, color: colors.muted,
  },
  inline: { flexDirection: "row", alignItems: "center", gap: 5, maxWidth: "100%" },
  area: { fontSize: 12, flexShrink: 1, color: colors.muted },
  dot: { width: 3, height: 3, borderRadius: 2, backgroundColor: colors.line },
  type: { fontSize: 12, color: colors.muted },
  status: {
    marginStart: "auto", fontSize: 11, color: colors.green,
    backgroundColor: colors.sageTint, borderRadius: 10, paddingHorizontal: 7,
  },
});
