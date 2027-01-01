import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from "react-native";
import Button from "../../../shared/components/Button";
import Copy from "../../../shared/components/Copy";
import FormInput from "../../../shared/components/FormInput";
import { colors, styles as theme } from "../../../shared/theme/rifqTheme";
import { communityReportReasons } from "../utils/community";
import CommunityModal from "./CommunityModal";

export default function CommunityReportModal({ visible, post, service, onClose }) {
  const [reason, setReason] = useState("");
  const [explanation, setExplanation] = useState("");
  const [checking, setChecking] = useState(true);
  const [reported, setReported] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const submitLock = useRef(false);
  const postId = post?.id;

  useEffect(() => {
    if (!visible || !postId) return undefined;
    let active = true;
    service.getCommunityReport(postId).then(exists => {
      if (active) setReported(exists);
    }).catch(caught => {
      if (active) setError(caught?.message || "تعذّر التحقق من البلاغ السابق.");
    }).finally(() => {
      if (active) setChecking(false);
    });
    return () => { active = false; };
  }, [postId, service, visible]);

  async function submit() {
    if (!post || submitLock.current) return;
    submitLock.current = true;
    setSending(true);
    setError("");
    try {
      await service.reportCommunityPost(post.id, reason, explanation);
      setReported(true);
    } catch (caught) {
      setError(caught?.message || "تعذّر إرسال البلاغ.");
    } finally {
      submitLock.current = false;
      setSending(false);
    }
  }

  return (
    <CommunityModal visible={visible} onClose={() => !sending && onClose()} title="الإبلاغ عن منشور">
      {!post ? null : checking ? (
        <ActivityIndicator color={colors.green} accessibilityLabel="جارٍ التحقق من البلاغ" />
      ) : reported ? (
        <Copy style={styles.confirmed}>تم استلام بلاغك، وسيبقى قيد المراجعة.</Copy>
      ) : (
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          <Copy>اختر سبب الإبلاغ:</Copy>
          <View style={styles.reasons}>
            {communityReportReasons.map(item => (
              <Pressable key={item} accessibilityRole="radio"
                accessibilityState={{ checked: reason === item }}
                onPress={() => setReason(item)}
                style={[styles.reason, reason === item && styles.selectedReason]}>
                <View style={[styles.radio, reason === item && styles.selectedRadio]} />
                <Copy style={theme.fill} bold={reason === item}>{item}</Copy>
              </Pressable>
            ))}
          </View>
          <FormInput label="توضيح إضافي (اختياري)" value={explanation}
            onChangeText={setExplanation} multiline maxLength={500} editable={!sending}
            placeholder="أضف تفاصيل تساعد فريق المراجعة" />
          {!!error && <Copy style={theme.error}>{error}</Copy>}
          <Button label={sending ? "جارٍ الإرسال..." : "إرسال البلاغ"}
            onPress={submit} disabled={sending || !reason} />
        </ScrollView>
      )}
    </CommunityModal>
  );
}

const styles = StyleSheet.create({
  content: { ...theme.rtl, gap: 14, paddingBottom: 3 },
  reasons: { gap: 7 },
  reason: {
    minHeight: 45, flexDirection: "row", alignItems: "center", gap: 10,
    paddingHorizontal: 12, borderWidth: 1, borderColor: colors.line, borderRadius: 12,
    backgroundColor: "#FFFCF8AB",
  },
  selectedReason: { borderColor: colors.green, backgroundColor: colors.sageTint },
  radio: { width: 18, height: 18, borderRadius: 9, borderWidth: 1, borderColor: colors.muted },
  selectedRadio: { backgroundColor: colors.green, borderColor: colors.green },
  confirmed: { color: colors.green, textAlign: "right" },
});
