import { ltr } from "../../../shared/theme/direction";
import { useRef, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, View } from "react-native";
import Button from "../../../shared/components/Button";
import Copy from "../../../shared/components/Copy";
import FormInput from "../../../shared/components/FormInput";
import { COMMUNITY_IMAGE_LIMIT, COMMUNITY_POST_TEXT_LIMIT } from "../utils/community";
import CommunityModal from "./CommunityModal";
import { colors, styles as theme } from "../../../shared/theme/rifqTheme";
import CommunityImageSlot from "./CommunityImageSlot";

export default function CommunityComposerModal({
  visible,
  post,
  onClose,
  onSave,
  selectImageFromGallery,
  captureImageWithCamera,
  showCamera = true,
}) {
  const [text, setText] = useState(() => post?.text ?? "");
  const [images, setImages] = useState(() => (post?.images ?? []).map(image => ({
    uri: image.imageUrl ?? image.uri ?? null,
    imagePublicId: image.imagePublicId,
  })));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const submitLock = useRef(false);

  function changeImage(index, uri) {
    setImages(previous => {
      if (uri) {
        if (index === previous.length) return [...previous, { uri, imagePublicId: null }];
        return previous.map((image, itemIndex) => itemIndex === index
          ? { uri, imagePublicId: null }
          : image);
      }
      return previous.filter((_, itemIndex) => itemIndex !== index);
    });
  }

  async function submit() {
    if (submitLock.current) return;
    submitLock.current = true;
    setSaving(true);
    setError("");
    let saved = false;
    try {
      await onSave(text, images);
      saved = true;
    } catch (caught) {
      setError(caught?.message || "تعذّر نشر المنشور. حاول مرة أخرى.");
    } finally {
      submitLock.current = false;
      setSaving(false);
    }
    if (saved) onClose();
  }

  function close() {
    if (!saving) onClose();
  }

  const hasContent = Boolean(text.trim() || images.length);
  return (
    <CommunityModal visible={visible} onClose={close} title={post ? "تعديل المنشور" : "منشور جديد"}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <FormInput label="ما الذي تود مشاركته؟" value={text} onChangeText={setText}
          multiline maxLength={COMMUNITY_POST_TEXT_LIMIT} editable={!saving}
          placeholder="شارك تجربتك مع مجتمع رفق" />
        <View style={styles.imageHeader}>
          <Copy bold>الصور ({images.length}/{COMMUNITY_IMAGE_LIMIT})</Copy>
          <Copy style={theme.muted}>اختياري · يمكنك إضافة حتى خمس صور</Copy>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.images} style={styles.imageScroll}>
          {images.map((image, index) => (
            <CommunityImageSlot
              key={`${index}-${image.uri}`}
              value={image.uri}
              onChange={uri => changeImage(index, uri)}
              onPickImage={selectImageFromGallery}
              onCaptureImage={captureImageWithCamera}
              disabled={saving}
              showCamera={showCamera}
            />
          ))}
          {images.length < COMMUNITY_IMAGE_LIMIT && (
            <CommunityImageSlot
              key="add-community-image"
              value={null}
              onChange={uri => changeImage(images.length, uri)}
              onPickImage={selectImageFromGallery}
              onCaptureImage={captureImageWithCamera}
              disabled={saving}
              adding
              showCamera={showCamera}
            />
          )}
        </ScrollView>
        {!!error && <Copy style={theme.error}>{error}</Copy>}
        {saving && <ActivityIndicator color={colors.green} accessibilityLabel="جارٍ حفظ المنشور" />}
        <Button label={saving ? "جارٍ الحفظ..." : post ? "حفظ التعديلات" : "نشر"}
          onPress={submit} disabled={saving || !hasContent} />
      </ScrollView>
    </CommunityModal>
  );
}

const styles = StyleSheet.create({
  content: { ...theme.rtl, gap: 14, paddingBottom: 4 },
  imageHeader: { gap: 3 },
  imageScroll: { ...ltr, flexGrow: 0 },
  images: { flexDirection: "row", gap: 10, paddingVertical: 2 },
});
