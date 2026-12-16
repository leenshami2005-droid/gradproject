import React, { useContext, useState } from "react";
import { Alert, Platform, Pressable, Text, View } from "react-native";
import { SOSContext } from "../context/SOSContext";
import { styles } from "../../../shared/theme/rifqTheme";
import { canChangeStatus } from "../utils/rescueLifecycle";

/**
 * @param {{details: {id: string, report?: {ownerId?: string, status?: string}, unavailable?: boolean} | null,
 *   uid?: string, onResolved: () => void}} props
 */
export default function ReportActions({ details, uid, onResolved }) {
  const { changeStatus } = useContext(SOSContext);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const { report, id, unavailable } = details ?? {};
  if (!id || unavailable || !canChangeStatus(report, uid, "resolved")) return null;

  async function update(next) {
    if (busy) return;
    setBusy(true);
    setError(false);
    try {
      await changeStatus(id, next);
      if (next === "resolved") onResolved();
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  function confirmClosure() {
    const message = "هل تم الإنقاذ؟ سيُغلق البلاغ نهائيًا وسيبقى مع عروض المساعدة في بلاغاتي.";
    const close = () => update("resolved");
    if (Platform.OS === "web") {
      if (window.confirm(message)) close();
      return;
    }
    Alert.alert("تأكيد إغلاق البلاغ", message, [
      { text: "إلغاء", style: "cancel" },
      { text: "إغلاق البلاغ", onPress: close },
    ]);
  }

  return (
    <View style={[styles.stack, busy && styles.disabled]}>
      {canChangeStatus(report, uid, "in_progress") && (
        <Pressable accessibilityRole="button" disabled={busy} style={styles.button}
          onPress={() => update("in_progress")}>
          <Text style={[styles.text, styles.bold, styles.white]}>الإنقاذ جارٍ</Text>
        </Pressable>
      )}
      <Pressable accessibilityRole="button" disabled={busy} style={styles.card} onPress={confirmClosure}>
        <Text style={[styles.text, styles.bold, styles.center]}>تم الإنقاذ وإغلاق البلاغ</Text>
      </Pressable>
      {error && <Text style={[styles.text, styles.error]}>تعذّر تحديث حالة البلاغ. حاول مجددًا.</Text>}
    </View>
  );
}
