import { adminText } from "../../../shared/theme/AdminLayout";
import { useContext, useEffect, useRef, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "../../../config/firebase";
import Button from "../../../shared/components/Button";
import { colors, styles } from "../../../shared/theme/rifqTheme";
import { SOSContext } from "../context/SOSContext";
import { flagReasons } from "../utils/reliability";

export default function ReportFlag({ reportId, uid, disabled }) {
  const { flagReport } = useContext(SOSContext);
  const [sent, setSent] = useState(false);
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [explanation, setExplanation] = useState("");
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);

  useEffect(() => onSnapshot(doc(db, "sos", reportId, "flags", uid), snapshot => {
    if (snapshot.exists() && !snapshot.metadata.hasPendingWrites) setSent(true);
  }, () => {
    // Submission still checks uniqueness on the server if this read is unavailable.
  }), [reportId, uid]);

  async function submit() {
    if (!reason || submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError(false);
    try {
      await flagReport(reportId, reason, explanation.trim());
      setSent(true);
    } catch {
      setError(true);
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  if (sent) return <Text style={[styles.text, adminText, styles.muted]}>تم إرسال ملاحظتك للمراجعة.</Text>;
  if (!open) return (
    <Pressable onPress={() => setOpen(true)} accessibilityRole="button" disabled={disabled} style={styles.card}>
      <Text style={[styles.text, adminText, styles.error]}>الإبلاغ عن مشكلة في البلاغ</Text>
    </Pressable>
  );

  return (
    <View style={styles.stack}>
      <Text style={[styles.text, adminText, styles.bold]}>ما المشكلة في هذا البلاغ؟</Text>
      {Object.entries(flagReasons).map(([key, label]) => (
        <Pressable key={key} accessibilityRole="radio" accessibilityState={{ checked: reason === key }}
          disabled={busy || disabled} onPress={() => setReason(key)}
          style={[styles.card, reason === key && { backgroundColor: colors.sageTint, borderColor: colors.green }]}>
          <Text style={[styles.text, adminText]}>{reason === key ? "◉" : "○"}  {label}</Text>
        </Pressable>
      ))}
      <TextInput value={explanation} onChangeText={setExplanation} multiline editable={!busy && !disabled}
        maxLength={500} placeholder="توضيح اختياري" placeholderTextColor={colors.muted}
        style={[styles.input, styles.text, adminText, styles.multiline]} />
      {error && <Text style={[styles.text, adminText, styles.error]}>تعذّر الإرسال. تحقّق من الاتصال وحاول مجددًا.</Text>}
      <Button label={busy ? "جارٍ الإرسال…" : "إرسال للمراجعة"} onPress={submit} disabled={busy || disabled || !reason} />
      <Button label="إلغاء" tone="gold" disabled={busy} onPress={() => { setOpen(false); setError(false); }} />
    </View>
  );
}
