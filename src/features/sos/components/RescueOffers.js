import React, { useContext, useState } from "react";
import { Linking, Pressable, Text, TextInput, View } from "react-native";
import { SOSContext } from "../context/SOSContext";
import { colors, styles } from "../../../shared/theme/rifqTheme";
import { assistanceTypes, canOffer, noteLimit, whatsappUrl } from "../utils/rescueOffers";

function Action({ label, onPress, disabled = false, secondary = false }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} disabled={disabled}
      style={[styles.button, secondary && { backgroundColor: colors.sageTint }, disabled && styles.disabled]}>
      <Text style={[styles.text, styles.bold, styles.center, !secondary && styles.white]}>{label}</Text>
    </Pressable>
  );
}

function OfferCard({ offer, owner = false }) {
  const name = offer.helperName || `مساعد · ${offer.helperId.slice(-6)}`;
  return (
    <View style={styles.card}>
      <Text style={[styles.text, styles.bold]}>{owner ? name : "عرض مساعدتك"}</Text>
      <Text style={styles.text}>{assistanceTypes[offer.assistanceType]}</Text>
      {!!offer.message && <Text style={[styles.text, styles.muted]}>{offer.message}</Text>}
    </View>
  );
}

export default function RescueOffers({ details, uid, editing, setEditing }) {
  const { offerHelp, withdrawOffer } = useContext(SOSContext);
  const [type, setType] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { id, report, offers, unavailable, offerError } = details ?? {};

  if (unavailable || offerError) {
    return <Text style={styles.text}>تعذّر تحميل بيانات المساعدة. أعد فتح البلاغ للمحاولة مجددًا.</Text>;
  }
  if (!offers) return <Text style={styles.text}>جارٍ تحميل عروض المساعدة…</Text>;
  if (report.ownerId === uid) {
    return (
      <View style={styles.stack}>
        <Text style={[styles.text, styles.bold]}>عروض المساعدة على بلاغك ({offers.length})</Text>
        {!offers.length && <Text style={styles.text}>لم يتقدّم أحد للمساعدة بعد.</Text>}
        {offers.map(offer => <OfferCard key={offer.helperId} offer={offer} owner />)}
      </View>
    );
  }

  const own = offers[0];
  const contact = own && whatsappUrl(report, own.assistanceType);
  const available = canOffer(report, uid);

  async function save() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      if (own) await withdrawOffer(id);
      else await offerHelp(id, type, note);
      setEditing(false);
      setNote("");
      setType("");
    } catch {
      setError("تعذّر حفظ التغيير. تحقّق من الاتصال وحالة البلاغ وحاول مجددًا.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.stack}>
      {!!error && <Text style={[styles.text, { color: colors.red }]}>{error}</Text>}
      {!available ? (
        <>
          {own && <OfferCard offer={own} />}
          <Text style={styles.text}>هذا البلاغ لا يستقبل عروضًا جديدة.</Text>
        </>
      ) : own ? (
        <>
          <OfferCard offer={own} />
          {contact ? (
            <Action label="تواصل عبر واتساب" onPress={() => {
              Linking.openURL(contact).catch(() => setError("تعذّر فتح واتساب على هذا الجهاز."));
            }} />
          ) : <Text style={styles.text}>لا يتوفر رقم واتساب صالح لهذا البلاغ.</Text>}
          <Action secondary label="سحب عرض المساعدة" onPress={save} disabled={busy} />
        </>
      ) : !editing ? (
        <Action label="أستطيع المساعدة" disabled={busy} onPress={() => setEditing(true)} />
      ) : (
        <>
          <Text style={[styles.text, styles.bold]}>كيف يمكنك المساعدة؟</Text>
          {Object.entries(assistanceTypes).map(([key, label]) => (
            <Pressable key={key} accessibilityRole="radio" accessibilityState={{ checked: key === type }}
              disabled={busy} onPress={() => setType(key)}
              style={[styles.card, key === type && { backgroundColor: colors.sageTint, borderColor: colors.green }]}>
              <Text style={styles.text}>{key === type ? "◉" : "○"}  {label}</Text>
            </Pressable>
          ))}
          <TextInput multiline maxLength={noteLimit} editable={!busy} value={note}
            onChangeText={setNote} placeholder="ملاحظة اختيارية (٢٠٠ حرف)" placeholderTextColor={colors.muted}
            style={[styles.input, styles.text, { minHeight: 72 }]} />
          <Action label={busy ? "جارٍ الإرسال…" : "إرسال عرض المساعدة"} onPress={save} disabled={busy || !type} />
          <Action secondary label="عودة إلى التفاصيل" onPress={() => setEditing(false)} disabled={busy} />
        </>
      )}
    </View>
  );
}
