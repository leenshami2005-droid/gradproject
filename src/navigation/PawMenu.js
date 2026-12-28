import { useEffect, useState } from "react";
import { Animated, BackHandler, Easing, Platform, Pressable, StyleSheet, View } from "react-native";
import { getFocusedRouteNameFromRoute, useIsFocused } from "@react-navigation/native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import Copy from "../shared/components/Copy";
import LineIcon from "../shared/components/LineIcon";
import Button from "../shared/components/Button";
import { colors, styles } from "../shared/theme/rifqTheme";
import { ltr } from "../shared/theme/direction";
import { useMotion } from "../features/impact/Charts";

export function AssistantSoon({ navigation }) {
  return (
    <SafeAreaView
      style={[styles.page, { justifyContent: "center", padding: 28, gap: 20, alignItems: "center" }]}
    >
      <LineIcon name="sparkles" size={42} />
      <Copy bold style={styles.title}>
        المساعد الذكي قريباً
      </Copy>
      <Button label="رجوع" onPress={navigation.goBack} />
    </SafeAreaView>
  );
}

// The scene ends at the top edge of the real tab bar.
export function RegularScene({ children, route, navigation }) {
  const focused = useIsFocused();
  const root = route.name !== "Homescreen" || (getFocusedRouteNameFromRoute(route) ?? "Home") === "Home";
  // Home reserves space after its last card. Posts has its own composer lane.
  const clearance = root && route.name !== "communityposts" && route.name !== "Homescreen";
  return (
    <View style={[styles.fill, { backgroundColor: "#f5f0e7" }]}>
      <View style={[styles.fill, clearance && { marginBottom: 76 }]}>{children}</View>
      {focused && root && <PawMenu navigation={navigation} />}
    </View>
  );
}

const actions = [
  {
    route: "Assistant",
    label: "المساعد الذكي",
    icon: "sparkles",
    x: [0, -13, -19, -17, -8],
    y: [0, -24, -51, -79, -104],
  },
  {
    route: "Impact",
    label: "أثرنا معاً",
    icon: "chart",
    x: [0, -22, -49, -77, -104],
    y: [0, -15, -20, -17, -6],
  },
];

function PawMenu({ navigation }) {
  const [open, toggle] = useState(false);
  const [progress] = useState(() => new Animated.Value(0));
  const reduce = useMotion();
  const insets = useSafeAreaInsets();
  useEffect(() => {
    if (reduce !== false) {
      progress.setValue(open ? 1 : 0);
      return;
    }
    const animation = Animated.timing(progress, {
      toValue: open ? 1 : 0,
      duration: 300,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: Platform.OS !== "web",
    });
    animation.start();
    return () => animation.stop();
  }, [open, progress, reduce]);
  useEffect(() => {
    if (!open) return;
    const handler = BackHandler.addEventListener("hardwareBackPress", () => {
      toggle(false);
      return true;
    });
    const unsubscribe = navigation.addListener("tabPress", () => toggle(false));
    return () => {
      handler.remove();
      unsubscribe();
    };
  }, [open, navigation]);
  const arc = (outputRange) => progress.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange });
  const curve = (outputRange) => progress.interpolate({ inputRange: [0, 0.5, 1], outputRange });
  return (
    <View
      pointerEvents="box-none"
      style={[
        StyleSheet.absoluteFill,
        ltr,
        { justifyContent: "flex-end", alignItems: "flex-end", paddingBottom: 12 },
      ]}
    >
      {open && (
        <Pressable
          accessibilityLabel="إغلاق القائمة"
          style={[StyleSheet.absoluteFill, { backgroundColor: "#30282044" }]}
          onPress={() => toggle(false)}
        />
      )}
      {actions.map(({ route, label, icon, x, y }, index) => (
        <Animated.View
          key={route}
          pointerEvents={open ? "auto" : "none"}
          accessibilityElementsHidden={!open}
          importantForAccessibility={open ? "auto" : "no-hide-descendants"}
          style={[
            local.origin,
            {
              end: 18 + insets.right,
              opacity: progress,
              transform: [{ translateX: arc(x) }, { translateY: arc(y) }],
            },
          ]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={label}
            disabled={!open}
            onPress={() => {
              toggle(false);
              navigation.navigate(route);
            }}
            style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
          >
            <Animated.View style={[local.label, { width: index ? 92 : 116, opacity: curve([0, 0.05, 1]) }]}>
              <Copy bold style={styles.center}>
                {label}
              </Copy>
            </Animated.View>
            <Animated.View
              style={[
                local.circle,
                {
                  backgroundColor: index ? colors.green : colors.white,
                  transform: [{ scale: curve([0.45, 0.83, 1]) }],
                },
              ]}
            >
              <LineIcon name={icon} size={26} color={index ? colors.white : colors.green} />
            </Animated.View>
          </Pressable>
        </Animated.View>
      ))}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="قائمة رفق"
        accessibilityState={{ expanded: open }}
        onPress={() => toggle(!open)}
        style={[local.circle, { marginEnd: 18 + insets.right }]}
      >
        <Animated.View style={{ transform: [{ rotate: curve(["-50deg", "-45deg", "-40deg"]) }] }}>
          <LineIcon name="paw" size={32} />
        </Animated.View>
      </Pressable>
    </View>
  );
}
const local = StyleSheet.create({
  origin: { position: "absolute", bottom: 12 },
  circle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.gold,
    justifyContent: "center",
    alignItems: "center",
    boxShadow: "0px 4px 12px rgba(48,40,32,0.22)",
  },
  label: {
    paddingVertical: 4,
    borderRadius: 14,
    backgroundColor: colors.paper,
    boxShadow: "0px 2px 6px rgba(48,40,32,0.12)",
  },
});
