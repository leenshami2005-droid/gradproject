import { doc } from "firebase/firestore";
import { db } from "../../../config/firebase";
import { useRecords } from "../../rescuer/Controls";
import { completeListing } from "../../veterinarian/utils/clinic";
import { Context as AuthContext } from "../../auth/context/AuthContext";
import { useContext, useMemo, useEffect, useRef, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Switch, View } from "react-native";
import Button from "../../../shared/components/Button";
import Copy from "../../../shared/components/Copy";
import FormInput from "../../../shared/components/FormInput";
import { colors, styles as theme } from "../../../shared/theme/rifqTheme";
import { prepareCommunityContact } from "../utils/community";
import CommunityModal from "./CommunityModal";

export default function CommunityContactSettingsModal({ visible, uid, service, onClose }) {
  const vet=useContext(AuthContext).state.profile?.specialty==="veterinarian";
  const listing=useRecords(useMemo(()=>vet?doc(db,"publicClinics",uid):null,[vet,uid]));
  const number=completeListing(listing.rows[0]) ? listing.rows[0].whatsappNumber : "";
  const [phone, setPhone] = useState("");
  const [allowWhatsApp, setAllowWhatsApp] = useState(false);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const submitLock = useRef(false);

  useEffect(() => {
    if (!visible) return undefined;
    return service.watchCommunityContact(
      uid,
      contact => {
        setPhone(contact.whatsappNumber);
        setAllowWhatsApp(contact.allowWhatsApp);
        setLoading(false);
      },
      () => {
        setLoading(false);
        setFailed(true);
        setError("تعذّر تحميل إعدادات التواصل.");
      }
    );
  }, [service, uid, visible]);

  async function save() {
    if (submitLock.current) return;
    submitLock.current = true;
    setSaving(true);
    setError("");
    let saved = false;
    try {
      await service.saveCommunityContact({ phone:vet?number:phone, allowWhatsApp });
      saved = true;
    } catch (caught) {
      setError(caught?.code ? "تعذّر حفظ إعدادات التواصل." : caught?.message || "تعذّر حفظ إعدادات التواصل.");
    } finally {
      submitLock.current = false;
      setSaving(false);
    }
    if (saved) onClose();
  }

  return (
    <CommunityModal visible={visible} onClose={() => !saving && onClose()} title="إعدادات التواصل عبر المنشورات">
      {loading || listing.loading ? (
        <ActivityIndicator color={colors.green} accessibilityLabel="جارٍ تحميل الإعدادات" />
      ) : failed ? <Copy style={theme.error}>{error}</Copy> : (
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={theme.stack}>
          {vet ? <>
            {number?<Copy selectable style={[theme.center, {writingDirection:"ltr", direction:"ltr"}]}>{number}</Copy>:<Copy style={theme.muted}>التواصل غير متاح حتى نشر العيادة وتوفّر رقمها.</Copy>}
          </> : <FormInput label="رقم واتساب (اختياري)" value={phone} onChangeText={setPhone}
            editable={!saving} keyboardType="phone-pad" placeholder="+9627XXXXXXXX" />}
          <View style={styles.toggleRow}>
            <View style={theme.fill}>
              <Copy bold>{vet
                ? "اسمح للمستخدمين بالتواصل معك عبر واتساب العيادة من المنشورات."
                : "السماح بالتواصل عبر المنشورات"}</Copy>
              <Copy style={[theme.muted, styles.description]}>
                {vet?"لا يؤثر هذا الخيار على التواصل عبر دليل العيادات.":"عند التفعيل يظهر هذا الرقم للمستخدمين عبر منشوراتك."}
              </Copy>
            </View>
            <Switch value={allowWhatsApp} onValueChange={value => {
              try {
                if (value) prepareCommunityContact(vet?number:phone, true);
                setAllowWhatsApp(value);
                setError("");
              } catch (e) { setError(e.message); }
            }}
              disabled={saving || (vet && !number && !allowWhatsApp)} ios_backgroundColor={colors.line} trackColor={{ false: colors.line, true: colors.green }}
              thumbColor={colors.white} />
          </View>
          {!!error && <Copy style={theme.error}>{error}</Copy>}
          <Button label={saving ? "جارٍ الحفظ..." : "حفظ الإعدادات"} onPress={save} disabled={saving || (vet && allowWhatsApp && !number)} />
        </ScrollView>
      )}
    </CommunityModal>
  );
}

const styles = StyleSheet.create({
  toggleRow: {
    ...theme.rtl, flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    gap: 12, paddingVertical: 6,
  },
  description: { fontSize: 14, marginTop: 3 },
});
