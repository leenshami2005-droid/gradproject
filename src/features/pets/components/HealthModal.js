import { useRef, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, ScrollView, View } from "react-native";
import BaseCard from "../../../shared/components/BaseCard";
import Button from "../../../shared/components/Button";
import Copy from "../../../shared/components/Copy";
import FormInput from "../../../shared/components/FormInput";
import { colors, styles } from "../../../shared/theme/rifqTheme";
import { removeRecord, saveRecord } from "../services/healthService";
import { displayDate, labels, prepare, sections, statuses, today } from "../utils/health";
import DayPicker from "./DayPicker";

export default function HealthModal({ petId, kind, record, mode: initial, close }) {
  const spec = sections[kind];
  const [mode, setMode] = useState(initial);
  const [draft, setDraft] = useState(() => initial === "complete" && spec.next
    ? { [spec.name]: record[spec.name], [spec.date]: today(), clinicName: record.clinicName, status: record.status }
    : record || {});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const confirm = mode === "delete" || (mode === "complete" && !spec.next);
  const title = {
    add: spec.add, edit: "تعديل البيانات", view: "التفاصيل", delete: "تأكيد الحذف",
    complete: kind === "appointments" ? "تأكيد الإتمام" : kind === "vaccinations" ? "تسجيل جرعة جديدة" : "تسجيل مراجعة جديدة",
  }[mode];

  async function submit() {
    if (lock.current) return;
    const result = confirm ? {} : prepare(kind, draft, mode === "edit" ? record : null);
    if (result.error) return setError(result.error);
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      if (mode === "delete") await removeRecord(petId, kind, record);
      else await saveRecord(petId, kind, record, mode, result.data);
      close();
    } catch (err) {
      setError(err.message === "stale" ? "تغيّر السجل. أغلق النافذة وافتحه مجدداً." : "تعذر الحفظ. تحقق من الاتصال وأعد المحاولة.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  function field([key, label]) {
    const value = draft[key];
    const change = input => setDraft(previous => ({ ...previous, [key]: input }));
    if (mode === "view") {
      if (!value) return null;
      return <View key={key}>
        <Copy bold>{label}</Copy>
        <Copy selectable>{key.endsWith("Date") ? displayDate(value) : key === "status" ? statuses[value] : value}</Copy>
      </View>;
    }
    const required = [spec.name, spec.date, "status"].includes(key);
    const caption = required ? label + " *" : label;
    if (key.endsWith("Date")) return <DayPicker key={key} label={caption} value={value} optional={!required} change={change} />;
    if (key === "status") return <View key={key}>
      <Copy bold>{caption}</Copy>
      <View style={[styles.row, { flexWrap: "wrap", gap: 6 }]}>
        {Object.entries(statuses).map(([id, text]) =>
          <Button key={id} label={text} tone={id === value ? "green" : "gold"} onPress={() => change(id)} />)}
      </View>
    </View>;
    return <FormInput key={key} label={caption} value={value || ""} onChangeText={change}
      placeholder={key === "appointmentTime" ? "14:30" : undefined}
      multiline={["symptoms", "treatment", "notes"].includes(key)} />;
  }

  return <Modal transparent visible animationType="fade" onRequestClose={() => { if (!lock.current) close(); }}>
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={[styles.overlay, { padding: 14 }]}>
      <BaseCard style={[styles.dialog, { maxHeight: "92%", maxWidth: 390, padding: 14 }]}>
        <Copy bold style={styles.heading}>{title}</Copy>
        <ScrollView key={mode} style={{ flexShrink: 1 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={styles.stack}>
          {confirm ? <Copy>{mode === "delete" ? "هل تريد حذف السجل وأي تذكير مرتبط به؟" : "هل تم هذا الموعد؟"} {record[spec.name]}</Copy>
            : Object.entries(labels(kind)).map(field)}
          {mode === "view" && <View style={styles.row}>
            <Button style={styles.fill} label="تعديل" onPress={() => setMode("edit")} />
            <Button style={styles.fill} label="حذف" tone="red" onPress={() => setMode("delete")} />
          </View>}
        </ScrollView>
        {!!error && <Copy style={styles.error}>{error}</Copy>}
        {busy && <ActivityIndicator color={colors.green} />}
        <View style={styles.row}>
          {mode !== "view" && <Button style={styles.fill} disabled={busy} onPress={submit}
            tone={mode === "delete" ? "red" : "green"} label={mode === "delete" ? "حذف" : confirm ? "إتمام" : "حفظ"} />}
          <Button style={styles.fill} tone="gold" disabled={busy} label={mode === "view" ? "إغلاق" : "إلغاء"} onPress={close} />
        </View>
      </BaseCard>
    </KeyboardAvoidingView>
  </Modal>;
}
