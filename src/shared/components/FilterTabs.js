import { Pressable, ScrollView } from "react-native";
import Copy from "./Copy";
import { tone } from "../theme/sage";
import { styles } from "../theme/rifqTheme";

export default function FilterTabs({ options, value, onChange }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled"
      style={styles.rtl} contentContainerStyle={[styles.row, styles.rtl, { flexGrow: 1 }]}>
      {options.map(({ id, label }) => {
        const selected = id === value;
        return <Pressable key={id}
          onPress={() => onChange(id)} style={[styles.tab, selected && { backgroundColor: tone.forest }]}>
          <Copy bold style={[styles.center, selected && styles.white]}>{label}</Copy>
        </Pressable>;
      })}
    </ScrollView>
  );
}
