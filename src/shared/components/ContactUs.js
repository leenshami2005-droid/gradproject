import { useEffect, useRef, useState } from "react";
import { Pressable, Linking, Alert } from "react-native";
import { doc, onSnapshot, setDoc } from "firebase/firestore";
import { db } from "../../config/firebase";
import { channels, contactFields, support } from "../../config/support";
import { styles } from "../theme/rifqTheme";
import Sheet from "./Sheet";
import LineIcon from "./LineIcon";
import Copy from "./Copy";
import Button from "./Button";
import FormInput from "./FormInput";

function ContactSheet({ admin, close }) {
  const [saved, update] = useState(null);
  const [draft, edit] = useState(null);
  const [error, fail] = useState("");
  const [busy, wait] = useState(false);
  const lock = useRef(false);
  const values = draft || saved;
  const links = channels(saved || support);
  useEffect(() => onSnapshot(doc(db,"configuration","contact"),
    snapshot => update(snapshot.data() || support),
    () => fail("تعذّر تحميل قنوات التواصل. أعد فتح النافذة للمحاولة.")), []);
  async function save() {
    if (lock.current) return;
    lock.current = true;
    wait(true);
    try {
      await setDoc(doc(db,"configuration","contact"), contactFields(values));
      close();
      Alert.alert("تم حفظ قنوات التواصل");
    } catch (e) {
      fail(/^[ء-ي]/.test(e.message) ? e.message : "تعذّر الحفظ. تحقّق من الاتصال والصلاحيات.");
    } finally {
      lock.current = false;
      wait(false);
    }
  }
  return <Sheet close={() => { if (!lock.current) close(); }}>
    <Copy bold style={styles.heading}>{admin ? "إدارة قنوات التواصل" : "إدارة رفق والدعم الفني"}</Copy>
    {!!error && <Copy style={styles.error}>{error}</Copy>}
    {!saved && !error && <Copy>جارٍ التحميل…</Copy>}
    {saved && (admin ? <>
      <Copy style={styles.muted}>اترك الحقل فارغاً لإزالة القناة.</Copy>
      <FormInput label="واتساب" keyboardType="phone-pad" editable={!busy} value={values.whatsapp}
        onChangeText={whatsapp => edit({...values, whatsapp})} />
      <FormInput label="البريد الإلكتروني" keyboardType="email-address" autoCapitalize="none" editable={!busy}
        value={values.email} onChangeText={email => edit({...values, email})} />
      <Button disabled={busy} label={busy ? "جارٍ الحفظ…" : "حفظ"} onPress={save} />
    </> : links.length ? links.map(([label,url]) =>
      <Button key={url} label={label} onPress={() => Linking.openURL(url).catch(() => Alert.alert("تعذّر فتح وسيلة التواصل."))} />
    ) : <Copy>قنوات التواصل غير متاحة حالياً</Copy>)}
  </Sheet>;
}

export default function ContactUs({ admin = false }) {
  const [open, set] = useState(false);
  return <>
    <Pressable accessibilityRole="button" onPress={() => set(true)} style={[styles.card, styles.row]}>
      <LineIcon name="headset" />
      <Copy bold>{admin ? "إدارة قنوات التواصل" : "تواصل معنا"}</Copy>
    </Pressable>
    {open && <ContactSheet admin={admin} close={() => set(false)} />}
  </>;
}
