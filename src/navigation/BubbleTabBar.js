import { useMotion } from "../shared/hooks/useMotion";
import { useServiceTheme } from "../shared/theme/ServiceTheme";
import { useEffect, useRef, useState } from "react";
import { Animated, Platform, Pressable, StyleSheet, View } from "react-native";
import Copy from "../shared/components/Copy";
import { colors, styles as theme } from "../shared/theme/rifqTheme";

const webDirection = Platform.OS === "web" ? { dir: "rtl" } : {};

export default function BubbleTabBar({ state, navigation, descriptors, insets, main = false }) {
  const reduce = useMotion();
  const surface = useServiceTheme();
  const [width, setWidth] = useState(0);
  const [tabs, setTabs] = useState({});
  const [translateX] = useState(() => new Animated.Value(0));
  const previousWidth = useRef(0);
  const active = tabs[state.routes[state.index].key];

  useEffect(() => {
    if (!width || !active) return;
    // نقيس مركز التبويب الفعلي حتى تتبع الفقاعة ترتيب الأزرار في الاتجاهين.
    const target = active.x + active.width / 2 - width / 2;
    if (reduce !== false || previousWidth.current !== width) {
      previousWidth.current = width;
      translateX.setValue(target);
      return;
    }

    const slide = Animated.spring(translateX, {
      toValue: target,
      stiffness: 320,
      damping: 29,
      mass: 0.8,
      overshootClamping: true,
      useNativeDriver: Platform.OS !== "web",
    });
    slide.start();
    return () => slide.stop();
  }, [active, translateX, width, reduce]);

  return (
    <View {...webDirection} style={[styles.background, surface.clear, main && { paddingBottom: insets.bottom, paddingLeft: insets.left, paddingRight: insets.right }]}>
      <View style={styles.footer}>
        <View style={[styles.track,surface.control]} onLayout={event => setWidth(event.nativeEvent.layout.width)}>
          {active && width > 0 && (
            <View pointerEvents="none" style={styles.layer}>
              <Animated.View style={[styles.bubble, surface.active, { width: active.width - 8, transform: [{ translateX }] }]} />
            </View>
          )}
          {state.routes.map((route, index) => {
            const selected = state.index === index;
            function selectTab() {
              const event = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
              if (!selected && !event.defaultPrevented) navigation.navigate(route.name);
            }

            return (
              <Pressable key={route.key} accessibilityRole="tab" accessibilityState={{ selected }}
                onLayout={event => {
                  const layout = event.nativeEvent.layout;
                  setTabs(previous => ({ ...previous, [route.key]: layout }));
                }}
                onLongPress={() => navigation.emit({ type: "tabLongPress", target: route.key })}
                style={styles.tab} onPress={selectTab}>
                <Copy bold style={[theme.center, !selected && theme.muted]}>{descriptors[route.key].options.title}</Copy>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  background: { backgroundColor: "#f5f0e7" },
  footer: { ...theme.content, maxWidth: 680, paddingTop: 10, paddingBottom: 12 },
  track: {
    ...Platform.select({
      web: { flexDirection: "row" },
      default: { direction: "ltr", flexDirection: "row-reverse" },
    }),
    backgroundColor: colors.white, borderRadius: 28, overflow: "hidden",
  },
  layer: { position: "absolute", top: 0, bottom: 0, left: 0, right: 0, alignItems: "center", paddingVertical: 4 },
  bubble: { flex: 1, borderRadius: 26, backgroundColor: "#f3d7a8" },
  tab: { flex: 1, minWidth: 0, minHeight: 56, padding: 6, justifyContent: "center" },
});
