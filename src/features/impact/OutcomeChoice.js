import { View } from "react-native";
import Button from "../../shared/components/Button";
import Copy from "../../shared/components/Copy";
import { styles } from "../../shared/theme/rifqTheme";

export default function OutcomeChoice({ lost, value, select, disabled }) {
  const reasons = lost
    ? { reunited: "عاد الحيوان إلى صاحبه", unmatched: "إغلاق دون لمّ الشمل" }
    : {
        rescued: "تم الإنقاذ بنجاح",
        resolved: "انتهت الحالة دون تأكيد الإنقاذ",
        unnecessary: "لم تعد المساعدة مطلوبة",
      };
  return (
    <View style={styles.stack}>
      <Copy bold>ما سبب الإغلاق؟</Copy>
      {Object.entries({ ...reasons, other: "سبب آخر" }).map(([id, label]) => (
        <Button
          key={id}
          label={(value === id ? "✓ " : "") + label}
          disabled={disabled}
          tone={value === id ? "green" : "gold"}
          onPress={() => select(id)}
        />
      ))}
    </View>
  );
}
