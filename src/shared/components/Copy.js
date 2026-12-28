import { Text } from "react-native";
import { useContext } from "react";
import { AdminLayout, adminText } from "../theme/AdminLayout";
import { styles } from "../theme/rifqTheme";

export default function Copy({ bold, style, ...props }) {
  const admin = useContext(AdminLayout);
  return <Text style={[styles.text, admin && adminText, bold && styles.bold, style]} {...props} />;
}
