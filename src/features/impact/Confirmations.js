import { linkCandidates } from "../lostFound/utils/lostFound";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { collection, doc, onSnapshot, query, where } from "firebase/firestore";
import { auth, db } from "../../config/firebase";
import Button from "../../shared/components/Button";
import Copy from "../../shared/components/Copy";
import { styles } from "../../shared/theme/rifqTheme";
import { answer, status } from "./voteService";

const questions = {
  adoptionRequests: "هل تمت عملية التبني بنجاح؟",
  sosVotes: "هل قدّمت المساعدة وتم الإنقاذ بنجاح؟",
  reunionVotes: "هل أُعيد الحيوان إلى صاحبه؟",
};
const labels = { pending: "بانتظار التأكيد", success: "تمت العملية بنجاح", failed: "لم تتم العملية بنجاح" };

function useMine(group, field) {
  const uid = auth.currentUser?.uid;
  const [result, set] = useState(null);
  useEffect(() => {
    if (!uid) return;
    return onSnapshot(query(collection(db, group), where(field, "==", uid)), snap => {
      set({ uid, field, items: snap.docs.map(d => ({ ...d.data(), id: d.id })) });
    }, () => set({ uid, field, error: true }));
  }, [group, field, uid]);
  return result?.uid === uid && result?.field === field ? result : null;
}

export function Vote({ group, item, first = false, title, children }) {
  const uid = auth.currentUser?.uid;
  const [open, show] = useState(false);
  const [busy, wait] = useState(false);
  const [error, fail] = useState(false);
  const mine = uid === item.ownerId ? "ownerYes" : "peerYes";
  async function submit(value) {
    wait(true);
    fail(false);
    try {
      await answer(db, uid, group, item, value, first);
      show(false);
    } catch {
      fail(true);
    } finally {
      wait(false);
    }
  }
  return <View style={[styles.card, styles.rtl]}>
    {!!title && <Copy bold>{title}</Copy>}
    {!first && <Copy>{labels[status(item)]}</Copy>}
    {!(mine in item) && (open ? <>
      <Copy bold>{questions[group]}</Copy>
      <Copy style={styles.muted}>لا يمكن تغيير إجابتك بعد إرسالها.</Copy>
      <View style={styles.row}>
        <Button style={styles.fill} label="نعم" disabled={busy} onPress={() => submit(true)} />
        <Button style={styles.fill} label="لا" tone="gold" disabled={busy} onPress={() => submit(false)} />
      </View>
      <Button label="رجوع" tone="gold" disabled={busy} onPress={() => show(false)} />
    </> : <Button label={first ? "ربط البلاغين وتأكيد النتيجة" : "تأكيد النتيجة"} onPress={() => show(true)} />)}
    {error && <Copy style={styles.error}>تعذّر تسجيل الإجابة. تحقق من حالة الطلب والاتصال.</Copy>}
    {children}
  </View>;
}

export function AdoptionVote({ item, children }) {
  return <Vote group="adoptionRequests" item={item}>{status(item) === "failed" && children}</Vote>;
}

function RelatedVote({ group, item, reportId, helper }) {
  const [report, set] = useState(null);
  useEffect(() => onSnapshot(doc(db, group === "sosVotes" ? "sos" : "lostFoundReports", reportId),
    snap => set(snap.data()), () => set(null)), [group, reportId]);
  if (!report || report.status === "deleted" ||
      (group === "reunionVotes" && report.status !== "active" && report.matchId !== item.id)) return null;
  const title = [helper, report.name, report.area, report.description].filter(Boolean).join(" · ");
  return <Vote group={group} item={item} title={title} />;
}

export function RescueInbox({ owner = false }) {
  const result = useMine("sosVotes", owner ? "ownerId" : "peerId");
  if (result?.error) return <Copy>تعذّر تحميل تأكيدات الإنقاذ.</Copy>;
  return result?.items?.map(v => <RelatedVote key={v.id} group="sosVotes" item={v}
    reportId={v.reportId} helper={owner ? "المساعد · " + v.peerId.slice(-6) : "تأكيد الإنقاذ"} />);
}

export function Reunion({ id, report }) {
  const uid = auth.currentUser?.uid;
  const mine = report.ownerId === uid;
  const lost = report.kind === "lost";
  const votes = useMine("reunionVotes", lost === mine ? "ownerId" : "peerId");
  const own = useMine("lostFoundReports", "ownerId");
  if (report.outcome === "reunited" && report.matchId) return <Copy bold>تم لمّ الشمل بنجاح</Copy>;
  if (report.status !== "active") return null;
  if (votes?.error || own?.error) return <Copy>تعذّر تحميل طلبات لمّ الشمل.</Copy>;
  if (!votes || !own) return null;
  const matches = votes.items.filter(v => (lost ? v.lost : v.found) === id);
  const options = linkCandidates(report,uid,own.items);
  if (!lost && !mine && !options.length) return null;
  return <View style={styles.stack}>
    {matches.map(v => <RelatedVote key={v.id} group="reunionVotes" item={v} reportId={lost ? v.found : v.lost} />)}
    {lost && !mine && !options.length && <Copy>لربط البلاغين، أضف بلاغًا عن الحيوان المعثور عليه أولًا.</Copy>}
    {!mine && options.map(r => {
      const a = lost ? { ...report, id } : r;
      const b = lost ? r : { ...report, id };
      const item = { id: a.id + "_" + b.id, lost: a.id, found: b.id, ownerId: a.ownerId, peerId: b.ownerId };
      if (matches.some(v => v.id === item.id)) return null;
      return <Vote key={item.id} first group="reunionVotes" item={item} title={"بلاغي · " + (r.name || r.description)} />;
    })}
  </View>;
}
