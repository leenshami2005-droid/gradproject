import SageScroll from "../../../shared/components/SageScroll";
import { tone, type } from "../../../shared/theme/sage";
import { impactError, impactMessages } from "../../impact/impactSource";
import StatisticsScroll from "./StatisticsScroll";
import { useCallback, useRef, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, View } from "react-native";
import { ServiceSurface } from "../../../shared/theme/ServiceTheme";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { auth, db } from "../../../config/firebase";
import Copy from "../../../shared/components/Copy";
import Button from "../../../shared/components/Button";
import FormInput from "../../../shared/components/FormInput";
import LineIcon from "../../../shared/components/LineIcon";
import { colors, styles } from "../../../shared/theme/rifqTheme";
import { Chip, Strip } from "../../appointments/components/Controls";
import SectionAction from "../../veterinarian/components/SectionAction";
import { actions, durations, moderate } from "../services/moderation";

// One server fetch on focus, refresh or page change. Never reuse private results across queries.
export function useAdminData(fetcher, params) {
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState(null);
  useFocusEffect(useCallback(() => {
    let active = true;
    setResult(null);
    fetcher(db,params).then(data => {
      if (active) setResult({ params, revision, data });
    }).catch(error => {
      if (active) setResult({ params, revision, error:true, reason:impactError(error) });
    });
    return () => { active = false; };
  }, [fetcher, params, revision]));
  const current = result?.params === params && result.revision === revision ? result : null;
  return { data:current?.data, error:current?.error, reason:current?.reason, loading:!current,
    reload:() => setRevision(value => value + 1) };
}

export function Page({ title, back, source, children, statistics, headerAction }) {
  const Container = statistics ? StatisticsScroll : SageScroll;
  const navigation = useNavigation();
  return <ServiceSurface style={styles.page} edges={back ? ["top","left","right","bottom"] : ["top","left","right"]}>
    <View style={[styles.header, styles.row, styles.rtl]}>
      {back && <Pressable accessibilityRole="button" accessibilityLabel="رجوع" style={[styles.back,{alignItems:"center", borderRadius:22,backgroundColor:tone.fallback}]} onPress={navigation.goBack}>
        <LineIcon name="back" size={24} />
      </Pressable>}
      <Copy bold accessibilityRole="header" style={[styles.fill,type.section]}>{title}</Copy>
      {headerAction}
      {source && <SectionAction label="تحديث" onPress={source.reload} disabled={source.loading} />}
    </View>
    <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Container keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.content,styles.rtl]}>
        {source?.loading && <ActivityIndicator color={colors.green} />}
        {source?.error && <View style={styles.stack}>
          <Copy style={styles.error}>{statistics ? impactMessages[source.reason] : "تعذّر تحميل البيانات. تحقّق من الاتصال والصلاحيات."}</Copy>
          <Button label="إعادة المحاولة" onPress={source.reload} />
        </View>}
        {children}
      </Container>
    </KeyboardAvoidingView>
  </ServiceSurface>;
}

export function Row({ icon, title, subtitle, note, onPress }) {
  return <Pressable disabled={!onPress} accessibilityRole={onPress ? "button" : undefined}
    onPress={onPress} style={({ pressed }) => [styles.card,styles.row,pressed && styles.disabled]}>
    {icon && <View style={{ width: 44, height: 44, borderRadius: 17, backgroundColor: tone.leafTint,
      alignItems: "center", justifyContent: "center" }}>
      <LineIcon name={icon} size={23} color={tone.forest} />
    </View>}
    <View style={styles.fill}>
      <Copy bold style={type.title}>{title}</Copy>
      {!!subtitle && <Copy style={styles.muted}>{subtitle}</Copy>}
      {!!note && <Copy style={{ fontSize:13, color:colors.green }}>{note}</Copy>}
    </View>
    {!!onPress && <LineIcon name="more" size={17} />}
  </Pressable>;
}

export function Choices({ values, selected, onChange }) {
  return <Strip>{Object.entries(values).map(([key,label]) =>
    <Chip key={key} label={label} selected={key === String(selected)} onPress={() => onChange(key)} />)}</Strip>;
}

export function Results({ empty, data, cursors, setCursors, render }) {
  if (!data) return null;
  return <>
    {!data.rows.length && <Copy style={styles.muted}>{data.next
      ? "لا توجد نتائج في هذه الصفحة. تابع للصفحة التالية." : empty || "لا توجد نتائج لهذا الاختيار."}</Copy>}
    {data.rows.map(render)}
    {(cursors.length > 0 || data.next) && <View style={[styles.row,{ justifyContent:"space-between" }]}>
      <SectionAction label="السابق" disabled={!cursors.length} onPress={() => setCursors(cursors.slice(0,-1))} />
      <Copy style={styles.muted}>صفحة {cursors.length+1}</Copy>
      <SectionAction label="التالي" disabled={!data.next} onPress={() => setCursors([...cursors,data.next])} />
    </View>}
  </>;
}

export function Decision({ options, reload }) {
  const [chosen, choose] = useState(null);
  const [reason, setReason] = useState("");
  const [days, setDays] = useState("1");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);
  async function submit() {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      await moderate(db,auth.currentUser.uid,{ ...chosen, days:Number(days), reason });
      choose(null);
      reload();
    } catch (e) {
      setError(/^[\u0600-\u06ff]/.test(e.message) ? e.message : "تعذّر حفظ القرار. حدّث البيانات وتحقّق من الصلاحيات.");
    } finally {
      setBusy(false);
      lock.current = false;
    }
  }
  if (!chosen) return <View style={[styles.row,{flexWrap:"wrap",justifyContent:options.length===1?"center":"flex-start"}]}>
    {options.map(item => <Button key={item.action} label={actions[item.action]}
      tone={["approve","enable","restore","restorePost","restoreSOS","lift"].includes(item.action) ? "green" : ["reject","revoke","restrict","hidePost","hideSOS","disable"].includes(item.action) ? "red" : "gold"}
      onPress={() => { choose(item); setReason(""); setError(""); }} />)}
  </View>;
  return <View style={styles.card}>
    <Copy bold style={styles.heading}>{actions[chosen.action]}</Copy>
    {chosen.action === "restrict" && <Choices values={durations} selected={days} onChange={setDays} />}
    <FormInput label="سبب القرار" value={reason} onChangeText={setReason} maxLength={500} multiline editable={!busy} />
    {!!error && <Copy style={styles.error}>{error}</Copy>}
    <View style={styles.row}>
      <Button label={busy ? "جارٍ الحفظ…" : "تأكيد القرار"} disabled={busy} style={styles.fill} onPress={submit} />
      <SectionAction label="تراجع" disabled={busy} onPress={() => choose(null)} />
    </View>
  </View>;
}
