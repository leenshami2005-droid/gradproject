import { adminText } from "../../../shared/theme/AdminLayout";
import { useServiceTheme } from "../../../shared/theme/ServiceTheme";
import { Context as AuthContext } from "../../auth/context/AuthContext";
import { confirmationOnly } from "../utils/reliability";
import ReportFlag from "./ReportFlag";
import useHelperStats from "../hooks/useHelperStats";
import React, { useContext, useState } from "react";
import { Linking, Pressable, Text, TextInput, View } from "react-native";
import { SOSContext } from "../context/SOSContext";
import { colors, styles } from "../../../shared/theme/rifqTheme";
import { assistanceTypes, canOffer, mayOfferVeterinaryHelp, noteLimit, whatsappUrl } from "../utils/rescueOffers";

function Action({ label, onPress, disabled = false, secondary = false }) {
  const surface = useServiceTheme();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} disabled={disabled}
      style={[styles.button, surface.primary, secondary && { backgroundColor: colors.sageTint }, disabled && styles.disabled]}>
      <Text style={[styles.text, adminText, styles.bold, !secondary && styles.white, styles.center]}>{label}</Text>
    </Pressable>
  );
}

function OfferCard({ index, offer, owner = false }) {
  const surface = useServiceTheme();
  const showStats = !confirmationOnly(offer);
  const reliability = useHelperStats(showStats ? offer.helperId : null);
  const name = offer.identityVersion===2 ? offer.helperName : "عرض سابق "+(index+1);
  return (
    <View style={[styles.card, surface.card]}>
      <Text style={[styles.text, adminText, styles.bold]}>{owner ? name : "عرض مساعدتك"}</Text>
      {showStats && <Text style={[styles.text, adminText, styles.muted]}>{reliability.label}</Text>}
      <Text style={[styles.text, adminText]}>{offer.assistanceType === "veterinary" && offer.professionalRole === "veterinarian" ? "مساعدة بصفة طبيب بيطري" : assistanceTypes[offer.assistanceType]}</Text>
      {!!offer.message && <Text style={[styles.text, adminText, styles.muted]}>{offer.message}</Text>}
    </View>
  );
}

export default function RescueOffers({ details, uid, editing, setEditing }) {
  const surface = useServiceTheme();
  const { state: { profile } } = useContext(AuthContext);
  const veterinary = mayOfferVeterinaryHelp(profile);
  const { offerHelp, withdrawOffer } = useContext(SOSContext);
  const [type, setType] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { id, report, offers, unavailable, offerError } = details ?? {};

  if (unavailable || offerError) {
    return <Text style={[styles.text, adminText]}>تعذّر تحميل بيانات المساعدة. أعد فتح البلاغ للمحاولة مجددًا.</Text>;
  }
  if (!offers) return <Text style={[styles.text, adminText]}>جارٍ تحميل عروض المساعدة…</Text>;
  if (report.ownerId === uid) {
    return (
      <View style={styles.stack}>
        <Text style={[styles.text, adminText, styles.bold]}>عروض المساعدة على بلاغك ({offers.length})</Text>
        {!offers.length && <Text style={[styles.text, adminText]}>لم يتقدّم أحد للمساعدة بعد.</Text>}
        {offers.map((offer,index) => <OfferCard index={index} key={offer.helperId} offer={offer} owner />)}
      </View>
    );
  }

  const own = offers[0];
  const blocked = type === "veterinary" && !veterinary;
  const contact = own && whatsappUrl(report, own.assistanceType);
  const available = canOffer(report, uid);

  async function save() {
    if (busy || (!own && blocked)) return;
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
      {!!error && <Text style={[styles.text, adminText, { color: colors.red }]}>{error}</Text>}
      {!available ? (
        <>
          {own && <OfferCard offer={own} />}
          <Text style={[styles.text, adminText]}>هذا البلاغ لا يستقبل عروضًا جديدة.</Text>
        </>
      ) : own ? (
        <>
          <OfferCard offer={own} />
          {contact ? (
            <Action label="تواصل عبر واتساب" onPress={() => {
              Linking.openURL(contact).catch(() => setError("تعذّر فتح واتساب على هذا الجهاز."));
            }} />
          ) : <Text style={[styles.text, adminText]}>لا يتوفر رقم واتساب صالح لهذا البلاغ.</Text>}
          <Action secondary label="سحب عرض المساعدة" onPress={save} disabled={busy} />
        </>
      ) : !editing ? (
        <Action label="أستطيع المساعدة" disabled={busy} onPress={() => setEditing(true)} />
      ) : (
        <>
          <Text style={[styles.text, adminText, styles.bold]}>كيف يمكنك المساعدة؟</Text>
          {Object.entries(assistanceTypes).filter(([key]) => key !== "veterinary" || veterinary).map(([key, label]) => (
            <Pressable key={key} accessibilityRole="radio" accessibilityState={{ checked: key === type }}
              disabled={busy} onPress={() => setType(key)}
              style={[styles.card, surface.card, key === type && { backgroundColor: colors.sageTint, borderColor: colors.green }]}>
              <Text style={[styles.text, adminText]}>{key === type ? "◉" : "○"}  {label}</Text>
            </Pressable>
          ))}
          {!veterinary && profile?.specialty === "veterinarian" && <Text style={[styles.text, adminText, styles.muted]}>تتاح المساعدة بصفة طبيب بيطري بعد توثيق الحساب.</Text>}
          <TextInput multiline maxLength={noteLimit} editable={!busy} value={note}
            onChangeText={setNote} placeholder="ملاحظة اختيارية (٢٠٠ حرف)" placeholderTextColor={colors.muted}
            style={[styles.input, surface.field, styles.text, adminText, { minHeight: 72 }]} />
          <Action label={busy ? "جارٍ الإرسال…" : "إرسال عرض المساعدة"} onPress={save} disabled={busy || !type || blocked} />
          <Action secondary label="عودة إلى التفاصيل" onPress={() => setEditing(false)} disabled={busy} />
        </>
      )}
      {own?.helperId === uid && uid && <ReportFlag reportId={id} uid={uid} disabled={busy} />}
    </View>
  );
}
