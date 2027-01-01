import { useState } from "react";
import { Keyboard, Pressable, View } from "react-native";
import Copy from "../../../shared/components/Copy";
import { colors, styles } from "../../../shared/theme/rifqTheme";
import { displayDate, today } from "../utils/health";

export default function DayPicker({ label, value, optional, change }) {
  const [cursor, setCursor] = useState(null);
  const year = cursor?.getUTCFullYear();
  const month = cursor?.getUTCMonth();
  const first = new Date(Date.UTC(year, month, 1));
  const count = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  function choose(day) {
    change(day);
    setCursor(null);
  }
  return <View>
    <Copy bold>{label}</Copy>
    <View style={styles.row}>
      <Pressable style={[styles.input, styles.fill, { justifyContent: "center" }]}
        onPress={() => { Keyboard.dismiss(); setCursor(cursor ? null : value || today()); }}>
        <Copy>▦  {value ? displayDate(value) : "اختر التاريخ"}</Copy>
      </Pressable>
      {optional && !!value && <Pressable style={styles.tab} onPress={() => choose(null)}><Copy>مسح</Copy></Pressable>}
    </View>
    {cursor && <View style={{ backgroundColor: "#FFFCF8AB", borderRadius: 18, paddingVertical: 8 }}>
      <View style={[styles.row, { gap: 0 }]}>
        {[-12, -1, 0, 1, 12].map(step => step === 0
          ? <Copy key={step} bold numberOfLines={1} adjustsFontSizeToFit style={[styles.fill, styles.center]}>{month + 1} / {year}</Copy>
          : <Pressable key={step} style={[styles.back, { alignItems: "center" }]}
              onPress={() => setCursor(new Date(Date.UTC(year, month + step, 1)))}>
              <Copy bold>{({ "-12": "»", "-1": "›", 1: "‹", 12: "«" })[step]}</Copy>
            </Pressable>)}
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
        {["أح", "إث", "ث", "أر", "خ", "ج", "س"].map(day =>
          <Copy key={day} style={[styles.center, styles.muted, { width: "14.28%" }]}>{day}</Copy>)}
        {Array.from({ length: count + first.getUTCDay() }, (_, i) => {
          const number = i - first.getUTCDay() + 1;
          const date = new Date(Date.UTC(year, month, number));
          return <Pressable key={i} disabled={number < 1} onPress={() => choose(date)}
            style={{ width: "14.28%", minHeight: 44, justifyContent: "center", borderRadius: 10,
              backgroundColor: +date === +value ? colors.green : undefined }}>
            {number > 0 && <Copy numberOfLines={1} adjustsFontSizeToFit style={[styles.center, +date === +value && styles.white]}>{number}</Copy>}
          </Pressable>;
        })}
      </View>
    </View>}
  </View>;
}
