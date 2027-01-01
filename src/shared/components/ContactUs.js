import { useEffect, useRef, useState } from "react";
import { Pressable, Linking, Alert, View } from "react-native";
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
  const scroll = useRef(null);
  const focused = useRef(null);
  const positions = useRef({});
  function revealField() {
    const y = positions.current[focused.current];
    if (y != null) scroll.current?.scrollTo({ y, animated: false });
  }
  function focus(field) {
    focused.current = field;
    revealField();
  }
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
  return <Sheet keyboardAware={admin} scrollRef={scroll} onScrollLayout={admin ? revealField : undefined} close={() => { if (!lock.current) close(); }}>
    <Copy bold style={styles.heading}>{admin ? "إدارة قنوات التواصل" : "إدارة رفق والدعم الفني"}</Copy>
    {!!error && (!admin || !saved) && <Copy style={styles.error}>{error}</Copy>}
    {!saved && !error && <Copy>جارٍ التحميل…</Copy>}
    {saved && (admin ? <>
      <Copy style={styles.muted}>اترك الحقل فارغاً لإزالة القناة.</Copy>
      <View onLayout={e => { positions.current.whatsapp = e.nativeEvent.layout.y; }}>
        <FormInput label="واتساب" keyboardType="phone-pad" editable={!busy} value={values.whatsapp}
          onFocus={() => focus("whatsapp")} onBlur={() => { focused.current = null; }}
          onChangeText={whatsapp => edit({...values, whatsapp})} />
      </View>
      <View onLayout={e => { positions.current.email = e.nativeEvent.layout.y; }}>
        <FormInput label="البريد الإلكتروني" keyboardType="email-address" autoCapitalize="none" editable={!busy}
          onFocus={() => focus("email")} onBlur={() => { focused.current = null; }}
          value={values.email} onChangeText={email => edit({...values, email})} />
      </View>
      {!!error && <Copy accessibilityRole="alert" style={styles.error}>{error}</Copy>}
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
