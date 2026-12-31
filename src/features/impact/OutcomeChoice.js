import { View } from "react-native";
import Button from "../../shared/components/Button";
import Copy from "../../shared/components/Copy";
import { styles } from "../../shared/theme/rifqTheme";

export default function OutcomeChoice({ value, select, disabled }) {
  const reasons = {
    rescued: "نعم، تم الإنقاذ بنجاح",
    resolved: "لا، انتهت الحالة دون إنقاذ ناجح",
    unnecessary: "لم تعد المساعدة مطلوبة",
  };
  return (
    <View style={styles.stack}>
      <Copy bold>هل تم الإنقاذ بنجاح؟</Copy>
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
