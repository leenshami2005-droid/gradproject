import { memo, useState } from "react";
import { Pressable, View } from "react-native";
import Copy from "../../../shared/components/Copy";
import { styles, colors } from "../../../shared/theme/rifqTheme";
import { useServiceTheme } from "../../../shared/theme/ServiceTheme";
import { calendar, dateLabel, monthGrid, slots } from "../utils/schedule";

const names = [
  "كانون الثاني",
  "شباط",
  "آذار",
  "نيسان",
  "أيار",
  "حزيران",
  "تموز",
  "آب",
  "أيلول",
  "تشرين الأول",
  "تشرين الثاني",
  "كانون الأول",
];
const week = ["س", "ح", "ن", "ث", "ر", "خ", "ج"];
const monthOf = (key) => Math.floor(key / 100);

function BookingCalendar({ now, clinic, selected, onChange, history=false }) {
  const surface = useServiceTheme();
  const months = [...new Set(calendar(now).map(monthOf))];
  const [page, setPage] = useState(monthOf(selected));
  const index = Math.max(0, months.indexOf(page));
  const month = history?page:months[index];
  const cells = monthGrid(month);
  function arrow(step) {
    const next = new Date(Date.UTC(Math.floor(page/100), page%100-1+step,1));
    const target = history?next.getUTCFullYear()*100+next.getUTCMonth()+1:months[index+step];
    return (
      <Pressable
        disabled={!target}
        accessibilityRole="button"
        accessibilityLabel={step > 0 ? "الشهر التالي" : "الشهر السابق"}
        onPress={() => setPage(target)}
        style={[styles.back, !target && styles.disabled]}
      >
        <Copy bold style={[styles.heading, styles.center]}>
          {step > 0 ? "‹" : "›"}
        </Copy>
      </Pressable>
    );
  }
  return (
    <View style={[styles.card, surface.card, styles.rtl, { paddingHorizontal: 4 }]}>
      <View style={styles.row}>
        {arrow(-1)}
        <Copy bold style={[styles.fill, styles.center]}>
          {names[(month % 100) - 1]} {Math.floor(month / 100)}
        </Copy>
        {arrow(1)}
      </View>
      <View style={{ flexDirection: "row" }}>
        {week.map((day) => (
          <Copy key={day} style={[styles.fill, styles.center, styles.muted]}>
            {day}
          </Copy>
        ))}
      </View>
      {Array.from({ length: cells.length / 7 }, (_, row) => (
        <View key={row} style={{ flexDirection: "row" }}>
          {cells.slice(row * 7, row * 7 + 7).map((key, i) => {
            if (!key) return <View key={i} style={styles.fill} />;
            const disabled = !history && !slots(clinic, key, new Set(), now).length;
            const active = !disabled && key === selected;
            return (
              <Pressable
                key={i}
                disabled={disabled}
                accessibilityRole="button"
                accessibilityLabel={dateLabel(key)}
                accessibilityState={{ disabled, selected: active }}
                onPress={() => onChange(key)}
                style={[
                  styles.fill,
                  { minHeight: 44, justifyContent: "center", borderRadius: 14 },
                  active && { backgroundColor: colors.green },
                  disabled && styles.disabled,
                ]}
              >
                <Copy bold={!disabled} style={[styles.center, active && styles.white]}>
                  {key % 100}
                </Copy>
              </Pressable>
            );
          })}
        </View>
      ))}
      {!!selected && <Copy style={styles.center}>{dateLabel(selected)}</Copy>}
    </View>
  );
}

export default memo(BookingCalendar);
