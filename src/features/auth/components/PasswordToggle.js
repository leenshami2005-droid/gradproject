import { tone } from "../../../shared/theme/sage";
import { Pressable, StyleSheet } from "react-native";
import Svg, { Path } from "react-native-svg";

export default function PasswordToggle({ visible, onPress, field = "كلمة المرور" }) {
  const action = visible ? "إخفاء" : "إظهار";

  return (
    <Pressable style={styles.button} onPress={onPress}
      accessibilityRole="button" accessibilityLabel={action + " " + field}>
      <Svg width={24} height={24} viewBox="0 0 24 24" fill="none"
        stroke={tone.forest} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        {visible ? (
          <Path d="M3 3L21 21 M9.5 5.3Q10.7 5 12 5C18.5 5 22 12 22 12Q21 14 19 16
            M6 6.9Q3.5 8.7 2 12S5.5 19 12 19Q15.5 19 18 17.1
            M9.9 9.9A3 3 0 0 0 14.1 14.1" />
        ) : (
          <Path d="M2 12S5.5 5 12 5S22 12 22 12S18.5 19 12 19S2 12 2 12Z
            M15 12A3 3 0 1 1 9 12A3 3 0 1 1 15 12Z" />
        )}
      </Svg>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { minWidth: 42, minHeight: 48, alignItems: "center", justifyContent: "center" },
});
