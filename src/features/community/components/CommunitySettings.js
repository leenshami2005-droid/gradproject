import { useCallback, useRef, useState } from "react";
import { useFocusEffect } from "@react-navigation/native";
import { Pressable, Switch, View } from "react-native";
import { styles, colors } from "../../../shared/theme/rifqTheme";
import Copy from "../../../shared/components/Copy";
import * as service from "../services/communityService";
import CommunityContactSettingsModal from "./CommunityContactSettingsModal";

const contactLabel = "السماح بالتواصل عبر المنشورات";

export default function CommunitySettings({ uid }) {
  const [visible, setVisible] = useState(false);
  const [contact, setContact] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const lock = useRef(false);

  useFocusEffect(useCallback(() => {
    if (!uid || visible) return;
    setContact(null);
    setError("");
    return service.watchCommunityContact(uid, setContact, () => {
      setContact(null);
      setError("تعذّر تحميل إعدادات التواصل. افتح إعدادات الرقم للمحاولة مجددًا.");
    });
  }, [uid, visible]));

  async function toggle(allowWhatsApp) {
    if (!contact || lock.current) return;
    lock.current = true;
    setSaving(true);
    setError("");
    try {
      await service.saveCommunityContact({ phone: contact.whatsappNumber, allowWhatsApp });
    } catch (e) {
      setError(e.code ? "تعذّر حفظ التفضيل. حاول مجددًا." : e.message);
    } finally {
      lock.current = false;
      setSaving(false);
    }
  }

  return <View style={{ paddingTop: 12 }}>
    <View style={styles.row}>
      <Copy style={styles.fill}>{contactLabel}</Copy>
      <Switch accessibilityLabel={contactLabel} value={contact?.allowWhatsApp === true}
        onValueChange={toggle} disabled={!contact || saving}
        trackColor={{ false: colors.line, true: colors.green }} ios_backgroundColor={colors.line} />
    </View>
    {!!error && <Copy style={styles.error}>{error}</Copy>}
    <Pressable accessibilityRole="button" disabled={saving} onPress={() => setVisible(true)}
      style={{ minHeight: 44, justifyContent: "center" }}>
      <Copy bold style={{ color: colors.green }}>{saving ? "جارٍ الحفظ…" : "إعدادات رقم واتساب"}</Copy>
    </Pressable>
    {visible && <CommunityContactSettingsModal visible uid={uid} service={service}
      onClose={() => setVisible(false)} />}
  </View>;
}
