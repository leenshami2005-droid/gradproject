import { adminText } from "../../../shared/theme/AdminLayout";
import { useServiceTheme } from "../../../shared/theme/ServiceTheme";
import OutcomeChoice from "../../impact/OutcomeChoice";
import React, { useContext, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import Button from "../../../shared/components/Button";
import { colors, styles } from "../../../shared/theme/rifqTheme";
import { SOSContext } from "../context/SOSContext";
import { canChangeStatus } from "../utils/rescueLifecycle";
import { confirmationOnly, selectionForOffer, withinClosureBudget } from "../utils/reliability";
import { assistanceTypes } from "../utils/rescueOffers";

function HelperChoice({ index, offer, value, onChange, busy }) {
  const surface = useServiceTheme();
  const name = offer.identityVersion===2 ? offer.helperName : "عرض سابق "+(index+1);
  return (
    <View style={[styles.card, surface.card, value && local.selected]}>
      <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: !!value }}
        disabled={busy} style={local.choice}
        onPress={() => onChange(value ? null : { helperId: offer.helperId, stars: null, comment: "" })}>
        <Text style={[styles.text, adminText, styles.bold]}>{value ? "☑" : "☐"}  {name}</Text>
        <Text style={[styles.text, adminText, styles.muted]}>{assistanceTypes[offer.assistanceType]}</Text>
      </Pressable>
      {value && confirmationOnly(offer) && <Text style={[styles.text, adminText, styles.muted]}>تأكيد المساعدة دون تقييم</Text>}
      {value && !confirmationOnly(offer) && <>
        <Text style={[styles.text, adminText]}>التقييم (اختياري)</Text>
        <View style={local.stars}>
          {[1, 2, 3, 4, 5].map(n => (
            <Pressable key={n} disabled={busy} accessibilityRole="button"
              accessibilityLabel={`${n} من 5`} accessibilityState={{ selected: value.stars === n }}
              style={local.starButton}
              onPress={() => onChange({ ...value, stars: value.stars === n ? null : n })}>
              <Text style={local.star}>{n <= value.stars ? "★" : "☆"}</Text>
            </Pressable>
          ))}
        </View>
        <TextInput value={value.comment} editable={!busy} multiline maxLength={500}
          placeholder="تعليق اختياري" placeholderTextColor={colors.muted}
          style={[styles.input, surface.field, styles.text, adminText, styles.multiline]}
          onChangeText={comment => onChange({ ...value, comment })} />
      </>}
    </View>
  );
}

export default function ReportActions({ details, uid, onResolved, children }) {
  const surface = useServiceTheme();
  const { changeStatus } = useContext(SOSContext);
  const [reason, setReason] = useState(null);
  const [closing, setClosing] = useState(false);
  const [selected, setSelected] = useState([]);
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const [error, setError] = useState("");
  const { report, id, unavailable, offers, offerError } = details ?? {};
  if (!id || unavailable || !canChangeStatus(report, uid, "resolved")) return children;

  const eligible = (offers ?? []).filter(offer => offer.helperId !== uid);
  const choices = new Map(selected.map(item => [item.helperId, item]));
  const helpers = eligible.map(offer => selectionForOffer(offer, choices.get(offer.helperId))).filter(Boolean);
  const tooMany = !withinClosureBudget(helpers, ["rescued", "resolved"].includes(reason));

  async function update(next) {
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError("");
    try {
      await changeStatus(id, next, next === "resolved" ? helpers : [], reason);
      if (next === "resolved") onResolved();
    } catch (failure) {
      const legacyFeedback = helpers.some(item => item.legacyOffer && (item.stars || item.comment?.trim()));
      setError(next === "resolved" && legacyFeedback && failure?.code === "permission-denied"
        ? "قد يكون العرض القديم لطبيب بيطري. أزل النجوم والتعليق عن العرض وأعد تأكيد المساعدة."
        : "تعذّر تحديث البلاغ. تحقّق من الاتصال وعروض المساعدة وحاول مجددًا.");
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  function toggleClosure() {
    setSelected([]);
    setError("");
    setReason(null);
    setClosing(!closing);
  }

  return (
    <View style={styles.stack}>
      {closing ? <>
        <OutcomeChoice value={reason} select={setReason} disabled={busy} />
        <Text style={[styles.text, adminText, styles.bold]}>من ساعد فعلاً في الإنقاذ؟</Text>
        <Text style={[styles.text, adminText]}>اختر من ساعدك حتى لو لم ترغب في تقييمه. يُحتسب الإنقاذ بعد تأكيد نجاحه منك ومن المساعد. لا يمكن تعديل إجابتك بعد الإغلاق.</Text>
        {!offers && !offerError && <Text style={[styles.text, adminText]}>جارٍ تحميل العروض…</Text>}
        {offerError && <Text style={[styles.text, adminText, styles.error]}>تعذّر تحميل العروض. أعد فتح البلاغ للمحاولة مجددًا.</Text>}
        {offers?.length === 0 && !offerError && <Text style={[styles.text, adminText]}>لم يتقدّم أحد للمساعدة بعد.</Text>}
        {eligible.map((offer,index) => (
          <HelperChoice index={index} key={offer.helperId} offer={offer} busy={busy}
            value={choices.get(offer.helperId)}
            onChange={value => setSelected(previous => {
              const rest = previous.filter(item => item.helperId !== offer.helperId);
              return value ? [...rest, value] : rest;
            })} />
        ))}
        {selected.length !== helpers.length && (
          <Text style={[styles.text, adminText, styles.error]}>سُحب أحد العروض المحددة ولن يُحتسب.</Text>
        )}
        {tooMany && <Text style={[styles.text, adminText, styles.error]}>تجاوزت حد الإغلاق الآمن. قلّل عدد التعليقات أو المساعدين المحددين.</Text>}
        <Button disabled={busy || !reason || tooMany || !offers || offerError} onPress={() => update("resolved")}
          label={busy ? "جارٍ الإغلاق…" : helpers.length ? "تأكيد المساعدة وإغلاق البلاغ" : "إغلاق البلاغ دون مساعدة"} />
        <Button label="إلغاء" tone="gold" disabled={busy} onPress={toggleClosure} />
      </> : <>
        {!report.hidden && canChangeStatus(report, uid, "in_progress") && (
          <Pressable accessibilityRole="button" disabled={busy} style={styles.button}
            onPress={() => update("in_progress")}>
            <Text style={[styles.text, adminText, styles.bold, styles.white, styles.center]}>الإنقاذ جارٍ</Text>
          </Pressable>
        )}
        <Pressable accessibilityRole="button" disabled={busy} style={[styles.card, surface.card]} onPress={toggleClosure}>
          <Text style={[styles.text, adminText, styles.bold, styles.center]}>إغلاق البلاغ وتحديد النتيجة</Text>
        </Pressable>
      </>}
      {!!error && <Text style={[styles.text, adminText, styles.error]}>{error}</Text>}
      {!closing && children}
    </View>
  );
}

const local = StyleSheet.create({
  selected: { backgroundColor: colors.sageTint, borderColor: colors.green, borderWidth: 1, boxShadow: "none" },
  choice: { minHeight: 48, justifyContent: "center" },
  stars: { flexDirection: "row-reverse", justifyContent: "center" },
  starButton: { flex: 1, maxWidth: 52, minHeight: 44, justifyContent: "center", alignItems: "center" },
  star: { fontSize: 27, color: "#916000" },
});
