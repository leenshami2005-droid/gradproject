import { useState } from "react";
import { ActivityIndicator, Image, Pressable, StyleSheet, View } from "react-native";
import Copy from "../../../shared/components/Copy";
import { colors, styles as theme } from "../../../shared/theme/rifqTheme";

export default function CommunityImageSlot({
  value,
  onChange,
  onPickImage,
  onCaptureImage,
  disabled = false,
  adding = false,
  showCamera = true,
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function chooseImage(choose) {
    if (disabled || loading) return;
    setLoading(true);
    setError("");
    try {
      const uri = await choose();
      if (uri) onChange(uri);
    } catch (caught) {
      setError(caught?.message || "تعذّر اختيار الصورة.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <View style={[styles.preview, !value && styles.emptyPreview]}>
        {value ? (
            <Image
              source={typeof value === "number" ? value : { uri: value }}
              resizeMode="cover"
              style={styles.image}
              onError={() => setError("تعذّر عرض الصورة المختارة.")}
            />
        ) : (
          <Copy bold style={styles.emptyLabel}>إضافة صورة</Copy>
        )}
        {loading && <View style={styles.loading}><ActivityIndicator color={colors.green} /></View>}
      </View>
      <View style={styles.actions}>
        <Pressable accessibilityRole="button" disabled={disabled || loading || !onPickImage}
          onPress={() => chooseImage(onPickImage)} style={styles.action}>
          <Copy bold style={styles.actionText}>{adding ? "المعرض" : "تغيير"}</Copy>
        </Pressable>
        {showCamera && (
          <Pressable accessibilityRole="button" disabled={disabled || loading || !onCaptureImage}
            onPress={() => chooseImage(onCaptureImage)} style={styles.action}>
            <Copy bold style={styles.actionText}>الكاميرا</Copy>
          </Pressable>
        )}
        {value && (
          <Pressable accessibilityRole="button" disabled={disabled || loading}
            onPress={() => { setError(""); onChange(null); }} style={styles.action}>
            <Copy bold style={theme.error}>إزالة</Copy>
          </Pressable>
        )}
      </View>
      {!!error && <Copy style={styles.error} numberOfLines={2}>{error}</Copy>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { width: 138, gap: 5 },
  preview: {
    width: 138, height: 96, borderRadius: 12, overflow: "hidden",
    alignItems: "center", justifyContent: "center", backgroundColor: colors.sageTint,
  },
  emptyPreview: { borderWidth: 1, borderColor: colors.line },
  image: { width: "100%", height: "100%" },
  emptyLabel: { color: colors.green, textAlign: "center" },
  loading: {
    ...StyleSheet.absoluteFillObject, alignItems: "center", justifyContent: "center",
    backgroundColor: "#ffffffaa",
  },
  actions: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 4 },
  action: {
    minHeight: 28, minWidth: 42, paddingHorizontal: 5, borderRadius: 8,
    justifyContent: "center", alignItems: "center", backgroundColor: colors.goldTint,
  },
  actionText: { color: colors.green, fontSize: 12 },
  error: { color: colors.red, fontSize: 12 },
});
