import { Text } from "react-native";
import { useContext } from "react";
import { ArabicLayout, AdminLayout, adminText } from "../theme/AdminLayout";
import { styles } from "../theme/rifqTheme";

export default function Copy({ bold, style, ...props }) {
  const admin = useContext(AdminLayout);
  const arabic = useContext(ArabicLayout);
  return <Text style={[styles.text, (admin || arabic) && adminText, bold && styles.bold, style]} {...props} />;
}
