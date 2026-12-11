import { Pressable, ScrollView } from "react-native";
import Copy from "./Copy";
import { colors, styles } from "../../theme/petsTheme";

export default function FilterTabs({ options, value, onChange }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.row}>
      {options.map(({ id, label }) => {
        const selected = id === value;
        return <Pressable accessibilityRole="tab" accessibilityState={{ selected }} key={id}
          onPress={() => onChange(id)} style={[styles.tab, selected && { backgroundColor: colors.green }]}>
          <Copy bold style={selected && styles.white}>{label}</Copy>
        </Pressable>;
      })}
    </ScrollView>
  );
}
