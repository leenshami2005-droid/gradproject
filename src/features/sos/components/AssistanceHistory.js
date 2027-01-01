import { useMemo, useState } from "react";
import { View } from "react-native";
import { collection, doc, query, where } from "firebase/firestore";
import { auth, db } from "../../../config/firebase";
import Button from "../../../shared/components/Button";
import Copy from "../../../shared/components/Copy";
import { styles } from "../../../shared/theme/rifqTheme";
import { Feedback } from "../../appointments/components/Controls";
import { useRecords } from "../../rescuer/Controls";
import { Vote } from "../../impact/Confirmations";
import VetPage from "../../veterinarian/components/VetPage";
import { assistanceTypes, reportDate } from "../utils/rescueOffers";
import { assistanceState } from "../utils/history";
import RescueDetailsModal from "./RescueDetailsModal";

function Entry({ uid, id, vote, receipt, open }) {
  const report = useRecords(useMemo(() => doc(db, "sos", id), [id]));
  const offer = useRecords(useMemo(() => doc(db, "sos", id, "offers", uid), [id, uid]));
  const r = report.rows[0],
    o = offer.rows[0];
  const waiting = report.loading || offer.loading;
  return (
    <View style={styles.card}>
      <Copy bold>{waiting ? "جارٍ التحميل…" : assistanceState(r, o, vote, receipt)}</Copy>
      {r && (
        <Copy>
          {r.description} · {reportDate(r.createdAt)}
        </Copy>
      )}
      {o && (
        <Copy>
          {assistanceTypes[o.assistanceType]} · {reportDate(o.createdAt)} {o.message}
        </Copy>
      )}
      {report.error && <Feedback source={report} />}
      {offer.error && <Feedback source={offer} />}
      {receipt?.rated === 1 && <Copy>التقييم · {receipt.stars} من ٥</Copy>}
      {r?.status === "resolved" && vote && typeof vote.peerYes !== "boolean" && (
        <Vote group="sosVotes" item={vote} />
      )}
      {r && o && r.status !== "resolved" && <Button label="عرض التفاصيل" onPress={() => open(r)} />}
    </View>
  );
}

export default function AssistanceHistory() {
  const uid = auth.currentUser.uid;
  const pointers = useRecords(useMemo(() => collection(db, "users", uid, "assistance"), [uid]));
  const links = useRecords(useMemo(() => collection(db, "users", uid, "assistanceReceipts"), [uid]));
  const votes = useRecords(
    useMemo(() => query(collection(db, "sosVotes"), where("peerId", "==", uid)), [uid]),
  );
  const receipts = useRecords(useMemo(() => collection(db, "helperStats", uid, "results"), [uid]));
  const [selected, open] = useState(null);
  const [limit, more] = useState(10);
  const pending = [votes, links, pointers, receipts].find((s) => s.error || s.loading);
  if (pending) return <Feedback source={pending} />;
  const byReport = new Map(votes.rows.map((v) => [v.reportId, v]));
  const byKey = new Map(receipts.rows.map((r) => [r.id, r]));
  const linked = new Map();
  for (const v of [...links.rows, ...votes.rows]) {
    const key = v.key || v.id;
    linked.set(v.reportId, byKey.get(key));
    byKey.delete(key);
  }
  const awaiting = (id) => byReport.has(id) && typeof byReport.get(id).peerYes !== "boolean";
  const created = new Map(pointers.rows.map((p) => [p.id, p.createdAt.toMillis()]));
  const time = (id) => created.get(id) ?? byReport.get(id)?.votedAt?.toMillis() ?? 0;
  const ids = [...new Set([...linked.keys(), ...created.keys()])];
  ids.sort((a, b) => Number(awaiting(b)) - Number(awaiting(a)) || time(b) - time(a));
  return (
    <>
      {!ids.length && !byKey.size && <Copy>لا توجد مساعدات مسجّلة حالياً</Copy>}
      {ids.slice(0, limit).map((id) => {
        const vote = byReport.get(id);
        return <Entry key={id} uid={uid} id={id} vote={vote} receipt={linked.get(id)} open={open} />;
      })}
      {limit < ids.length && <Button label="عرض المزيد" onPress={() => more(limit + 10)} />}
      {[...byKey.values()].map((r) => (
        <Copy key={r.id}>مساعدة مؤكدة دون تفاصيل البلاغ · {r.rated ? r.stars + " من ٥" : "دون تقييم"}</Copy>
      ))}
      {selected && <RescueDetailsModal visible report={selected} onClose={() => open(null)} />}
    </>
  );
}

export function AssistanceScreen({ navigation }) {
  return (
    <VetPage title="مساعداتي" onBack={navigation.goBack}>
      <AssistanceHistory />
    </VetPage>
  );
}
