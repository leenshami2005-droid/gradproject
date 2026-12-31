import { Modal, Pressable, View, PanResponder, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { tone, design } from "../theme/sage";
import { styles } from "../theme/rifqTheme";

export default function Sheet({ close, children }) {
  const insets = useSafeAreaInsets();
  const pan = PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_, g) => g.dy > 8 && g.dy > Math.abs(g.dx),
    onPanResponderRelease: (_, g) => {
      if (g.dy > 45 || g.vy > 0.65) close();
    },
  });
  return (
    <Modal visible transparent animationType="slide" onRequestClose={close}>
      <View style={{ flex: 1, justifyContent: "flex-end", backgroundColor: "#142D2655" }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="إغلاق"
          onPress={close}
          style={{ flex: 1 }}
        />
        <View
          {...pan.panHandlers}
          style={[
            styles.rtl,
            {
              maxHeight: "80%",
              backgroundColor: tone.ivory,
              borderTopLeftRadius: design.panelRadius,
              borderTopRightRadius: design.panelRadius,
              paddingHorizontal: 22,
              paddingBottom: insets.bottom + 20,
            },
          ]}
        >
          <View
            style={{
              height: 5,
              width: 48,
              alignSelf: "center",
              backgroundColor: "#CCD6CC",
              borderRadius: 4,
              marginVertical: 14,
            }}
          />
          <ScrollView contentContainerStyle={{ gap: 12 }}>{children}</ScrollView>
        </View>
      </View>
    </Modal>
  );
}
