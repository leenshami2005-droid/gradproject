import { useState } from "react";
import { ActivityIndicator, Image, Modal, Pressable, StyleSheet, View } from "react-native";
import Copy from "./Copy";
import { colors, styles as theme } from "../theme/rifqTheme";
import { captureImageWithCamera, selectImageFromGallery } from "../services/cloudinaryImageService";

const actions = [
  { label: "اختيار صورة من المعرض", choose: selectImageFromGallery },
  { label: "التقاط صورة", choose: captureImageWithCamera },
];

export default function ImagePickerField({ value, onChange, disabled = false, aspectRatio = 1.5, previewStyle, children }) {
  const [dialog, setDialog] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [brokenUri, setBrokenUri] = useState("");

  async function chooseImage(choose) {
    if (loading || disabled) return;
    setLoading(true);
    setError("");
    try {
      const uri = await choose();
      if (uri) {
        setBrokenUri("");
        onChange(uri);
      }
      setDialog(false);
    } catch (caught) {
      setError(caught?.message || "تعذّر اختيار الصورة. حاول مرة أخرى.");
    } finally {
      setLoading(false);
    }
  }

  function removeImage() {
    if (disabled || loading) return;
    setDialog(false);
    onChange(null);
    setError("");
    setBrokenUri("");
  }

  const hasImage = Boolean(value && value !== brokenUri);
  return (
    <View style={field.container}>
      <Pressable accessibilityRole="button" accessibilityLabel={value ? "تغيير الصورة" : "إضافة صورة"}
        disabled={disabled || loading} onPress={() => setDialog(true)}
        style={[previewStyle || (hasImage ? [field.preview, { aspectRatio }] : field.action),
          disabled && theme.disabled]}>
        {children ? (
          <View style={[field.label, hasImage && field.hidden]}>{children}</View>
        ) : !hasImage && <Copy bold style={field.actionText}>إضافة صورة</Copy>}
        {hasImage && (
          <Image source={{ uri: value }} resizeMode="cover" style={theme.image}
            onError={() => setBrokenUri(value)} />
        )}
        {loading && <View style={field.loading}><ActivityIndicator color={colors.green} /></View>}
      </Pressable>
      {!!error && (
        <View style={theme.row}>
          <Copy style={[theme.error, theme.fill]}>{error}</Copy>
          <Pressable onPress={() => setDialog(true)} disabled={disabled || loading}>
            <Copy bold style={field.retry}>إعادة المحاولة</Copy>
          </Pressable>
        </View>
      )}
      <Modal visible={dialog} transparent animationType="fade" onRequestClose={() => setDialog(false)}>
        <Pressable accessibilityRole="button" style={theme.overlay} onPress={() => !loading && setDialog(false)}>
          <Pressable style={field.dialog} onPress={event => event.stopPropagation()}>
            <Copy bold style={theme.heading}>إضافة صورة</Copy>
            {actions.map(action => (
              <Pressable key={action.label} accessibilityRole="button" disabled={loading}
                onPress={() => chooseImage(action.choose)} style={field.option}>
                <Copy bold style={field.optionText}>{action.label}</Copy>
              </Pressable>
            ))}
            {!!value && (
              <Pressable accessibilityRole="button" disabled={loading} onPress={removeImage}
                style={[field.option, field.remove]}>
                <Copy bold style={theme.error}>إزالة الصورة</Copy>
              </Pressable>
            )}
            <Pressable accessibilityRole="button" disabled={loading} onPress={() => setDialog(false)}
              style={field.cancel}>
              <Copy style={theme.center}>إلغاء</Copy>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const field = StyleSheet.create({
  container: { gap: 8, alignSelf: "stretch" },
  preview: {
    width: "100%", maxHeight: 280, alignSelf: "center", overflow: "hidden",
    borderRadius: 16, backgroundColor: colors.sageTint,
  },
  label: { alignItems: "center" },
  hidden: { opacity: 0 },
  loading: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center", backgroundColor: "#ffffff99" },
  action: { alignSelf: "center", minHeight: 40, justifyContent: "center", paddingHorizontal: 10, borderRadius: 12, backgroundColor: colors.sageTint },
  actionText: { color: colors.green, textAlign: "center" },
  remove: { backgroundColor: "#f8e9e5" },
  retry: { color: colors.green },
  dialog: { width: "100%", maxWidth: 340, padding: 18, borderRadius: 18, backgroundColor: colors.paper, gap: 10 },
  option: { minHeight: 48, justifyContent: "center", alignItems: "center", borderRadius: 13, backgroundColor: colors.white },
  optionText: { textAlign: "center" },
  cancel: { minHeight: 44, justifyContent: "center" },
});
