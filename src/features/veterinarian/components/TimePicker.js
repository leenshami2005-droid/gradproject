import { minutes, timeLabel } from "../../appointments/utils/schedule";
import { ltr } from "../../../shared/theme/direction";
import { useState } from "react";
import { Modal, Pressable, ScrollView, View } from "react-native";
import { colors, styles } from "../../../shared/theme/rifqTheme";
import SectionAction from "./SectionAction";
import Copy from "../../../shared/components/Copy";
import BaseCard from "../../../shared/components/BaseCard";

function Column({ count, value, select, label }) {
  return <View style={styles.fill}>
    <Copy bold>{label}</Copy>
    <ScrollView nestedScrollEnabled style={{ height: 176 }} contentOffset={{ x: 0, y: Math.max(0, (count===2?0:Number(value)) - 1) * 44 }}>
      {Array.from({ length: count }, (_, index) => {
        const number = String(count===2?index*30:index).padStart(2, "0");
        return <Pressable key={number} onPress={() => select(number)}
          style={{ height: 44, justifyContent: "center", borderRadius: 15, backgroundColor: number === value ? colors.sageTint : "transparent" }}>
          <Copy bold={number === value} style={styles.center}>{count===24?timeLabel(index*60).replace(":00",""):number}</Copy>
        </Pressable>;
      })}
    </ScrollView>
  </View>;
}

export default function TimePicker({ label, value, change }) {
  const [draft, setDraft] = useState(null);
  const [hour, minute] = (draft || "00:00").split(":");
  function finish(result) {
    change(result);
    setDraft(null);
  }
  return <View style={styles.fill}>
    <Copy bold>{label}</Copy>
    <Pressable style={({ pressed }) => [styles.input, { justifyContent: "center" }, pressed && styles.disabled]} onPress={() => setDraft(value || "09:00")}>
      <Copy style={styles.center}>{value ? timeLabel(minutes(value)) : "اختر الوقت"}</Copy>
    </Pressable>
    {draft && <Modal visible transparent animationType="fade" onRequestClose={() => setDraft(null)}>
      <View style={styles.overlay}>
        <BaseCard style={[styles.dialog, { maxHeight: "95%" }]}>
          <ScrollView contentContainerStyle={styles.stack}>
            <Copy bold>{label}  {timeLabel(minutes(draft))}</Copy>
            <View style={[styles.row, ltr]}>
              <Column label="الساعة" count={24} value={hour} select={h => setDraft(h + ":" + minute)} />
              <Column label="الدقيقة" count={2} value={minute} select={m => setDraft(hour + ":" + m)} />
            </View>
            <View style={styles.row}>
              <SectionAction label="تأكيد" style={styles.fill} onPress={() => finish(draft)} />
              <SectionAction label="إلغاء" style={styles.fill} onPress={() => setDraft(null)} />
            </View>
          </ScrollView>
        </BaseCard>
      </View>
    </Modal>}
  </View>;
}
