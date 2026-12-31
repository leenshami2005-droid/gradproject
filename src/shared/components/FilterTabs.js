import { Pressable, ScrollView } from "react-native";
import Copy from "./Copy";
import { colors, styles } from "../theme/rifqTheme";

export default function FilterTabs({ options, value, onChange }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled"
      style={styles.rtl} contentContainerStyle={[styles.row, styles.rtl, { flexGrow: 1 }]}>
      {options.map(({ id, label }) => {
        const selected = id === value;
        return <Pressable key={id}
          onPress={() => onChange(id)} style={[styles.tab, selected && { backgroundColor: colors.green }]}>
          <Copy bold style={selected && styles.white}>{label}</Copy>
        </Pressable>;
      })}
    </ScrollView>
  );
}
