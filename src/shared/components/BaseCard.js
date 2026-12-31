import { useServiceTheme } from "../theme/ServiceTheme";
import { View } from "react-native";
import { styles } from "../theme/rifqTheme";

export default function BaseCard({ children, style }) {
  const surface = useServiceTheme();
  return <View style={[styles.card, surface.card, style]}>{children}</View>;
}
