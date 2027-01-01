import { Reunion } from "../../impact/Confirmations";
import { useCallback, useContext, useState } from "react";
import { ActivityIndicator, Image, Linking, Pressable, StyleSheet, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { Context as AuthContext } from "../../auth/context/AuthContext";
import { displayPetBirthDate } from "../../pets/utils/petBirthDate";
import { LostFoundContext } from "../context/LostFoundContext";
import { canManageReport, reportLabel, validReportImage, whatsappContactUrl } from "../utils/lostFound";
import Icon from "../components/LostFoundIcon";
import LostFoundPage from "../components/LostFoundPage";
import LostFoundForm from "../components/LostFoundForm";
import BaseCard from "../../../shared/components/BaseCard";
import Copy from "../../../shared/components/Copy";
import Button from "../../../shared/components/Button";
import { colors, styles as theme } from "../../../shared/theme/rifqTheme";

export default function LostFoundDetailsScreen({ route, navigation }) {
  const { id } = route.params;
  const { state, watchReport, closeReport } = useContext(LostFoundContext);
  const auth = useContext(AuthContext);
  const uid = auth.state.user?.uid;
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [reason, setReason] = useState(null);
  const [closing, setClosing] = useState(false);
  const [error, setError] = useState("");
  const [brokenImage, setBrokenImage] = useState("");
  useFocusEffect(useCallback(() => watchReport(id), [watchReport, id]));

  const details = state.details;
  const loading = details?.id !== id || details.loading;
  const report = details?.report;

  if (loading || !report || report.status === "deleted") {
    return (
      <LostFoundPage title="تفاصيل الإعلان" onBack={navigation.goBack}>
        {loading ? (
          <ActivityIndicator color={colors.green} />
        ) : (
          <Copy style={theme.muted}>الإعلان غير متاح أو تعذّر تحميله.</Copy>
        )}
      </LostFoundPage>
    );
  }

  const lost = report.kind === "lost";
  const canContact = uid !== report.ownerId && report.status === "active";
  const canManage = canManageReport(report, uid);

  const contactUrl = whatsappContactUrl(report.phone);

  async function openWhatsApp() {
    if (!contactUrl) return;
    setError("");
    try {
      await Linking.openURL(contactUrl);
    } catch {
      setError("تعذّر فتح واتساب. يمكنك نسخ الرقم أعلاه والتواصل يدويًا.");
    }
  }

  function cancelClosure() {
    setConfirming(false);
    setError("");
  }

  async function confirmClosure() {
    if (!canManage || closing) return;
    setClosing(true);
    setError("");
    try {
      await closeReport(id, reason);
      setConfirming(false);
    } catch {
      setError("تعذّر إغلاق الإعلان. تحقق من الاتصال والصلاحيات.");
    } finally {
      setClosing(false);
    }
  }

  if (editing && canManage) {
    return (
      <LostFoundPage title="تعديل الإعلان" onBack={() => setEditing(false)}>
        <LostFoundForm kind={report.kind} report={{ ...report, id }} onSaved={() => setEditing(false)} />
      </LostFoundPage>
    );
  }

  return (
    <LostFoundPage title="تفاصيل الإعلان" onBack={navigation.goBack}>
      <BaseCard>
        {validReportImage(report.imageUrl) && report.imageUrl !== brokenImage && (
          <View style={imageStyles.photo}>
            <Image source={{ uri: report.imageUrl }} resizeMode="cover" style={theme.image}
              onError={() => setBrokenImage(report.imageUrl)} />
          </View>
        )}
        <Copy bold style={theme.heading}>{report.name || report.type}</Copy>
        <Copy bold={false} style={theme.muted}>{reportLabel(report)}</Copy>
        {lost && <Copy>النوع: {report.type}</Copy>}
        <Copy style={theme.description}>{report.description}</Copy>
        <Copy>المنطقة: {report.area}</Copy>
        <Copy>{lost ? "تاريخ الفقدان" : "تاريخ العثور"}: {displayPetBirthDate(report.eventDate)}</Copy>
        {contactUrl ? (
          <Copy bold={false} style={[theme.text,theme.center]} selectable>رقم الواتساب: {report.phone}</Copy>
        ) : (
          <Copy bold={false} style={theme.muted}>لا يتوفر رقم واتساب صالح لهذا الإعلان.</Copy>
        )}
      </BaseCard>
      {canContact && contactUrl && (
        <Pressable accessibilityRole="button" onPress={openWhatsApp}
          style={({ pressed }) => [theme.button, theme.row, pressed && theme.disabled]}>
          <Icon name="whatsapp" color={colors.white} size={22} />
          <Copy bold style={theme.white}>تواصل عبر واتساب</Copy>
        </Pressable>
      )}
      <Reunion id={id} report={report} />
      {canManage && !confirming && (
        <>
          <Button label="تعديل الإعلان" onPress={() => setEditing(true)} />
          <Button label="إغلاق الإعلان" tone="gold" onPress={() => { setReason("unmatched"); setConfirming(true); }} />
          <Button label="حذف الإعلان" tone="red" onPress={() => { setReason("deleted"); setConfirming(true); }} />
        </>
      )}
      {canManage && confirming && (
        <BaseCard>
          <Copy>{reason === "deleted" ? "هل تريد حذف الإعلان؟ لن يظهر في بلاغاتك ولن يُحتسب في الإحصائيات." : "هل تريد إغلاق الإعلان دون احتساب لمّ الشمل؟ سيبقى في بلاغاتك."}</Copy>
          <Button label={closing ? "جارٍ الإغلاق…" : reason === "deleted" ? "تأكيد الحذف" : "تأكيد الإغلاق"} disabled={closing || !reason} onPress={confirmClosure} />
          <Button label="إلغاء" tone="gold" disabled={closing} onPress={cancelClosure} />
        </BaseCard>
      )}
      {error ? <Copy style={theme.error}>{error}</Copy> : null}
    </LostFoundPage>
  );
}

const imageStyles = StyleSheet.create({
  photo: {
    width: "100%", aspectRatio: 1.7, overflow: "hidden", borderRadius: 20,
    alignItems: "center", justifyContent: "center", backgroundColor: "#edf0e5",
  },
});
