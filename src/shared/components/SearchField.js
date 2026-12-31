import { TextInput, View } from "react-native";
import { adminText } from "../theme/AdminLayout";
import { styles } from "../theme/rifqTheme";
import { tone } from "../theme/sage";
import LineIcon from "./LineIcon";

export default function SearchField({ label = "البحث", placeholder, ...props }) {
  return <View style={[styles.input, styles.row, styles.rtl]}>
    <LineIcon name="search" size={21} color={tone.forest} />
    <TextInput accessibilityLabel={label} placeholder={placeholder || label}
      placeholderTextColor={tone.placeholder} returnKeyType="search"
      style={[styles.fill, styles.text, adminText, { minHeight: 36 }]} {...props} />
  </View>;
}
