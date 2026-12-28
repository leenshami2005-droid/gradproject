import { createContext, useContext, useMemo, useState, useSyncExternalStore } from "react";
import { Animated, Platform, View } from "react-native";
import { useIsFocused } from "@react-navigation/native";
import { styles } from "../../../shared/theme/rifqTheme";
import { useMotion, useProgress } from "../../impact/Charts";
import { createViewport } from "../../impact/visibility";

const Viewport = createContext(null);
const Origin = createContext(0);

export default function StatisticsScroll({ children }) {
  const [scroll] = useState(() => new Animated.Value(0));
  const [tracker] = useState(createViewport);
  const [height, resize] = useState(0);
  const focused = useIsFocused();
  const reduce = useMotion();
  const handler = useMemo(
    () =>
      Animated.event([{ nativeEvent: { contentOffset: { y: scroll } } }], {
        useNativeDriver: Platform.OS !== "web",
        listener: (e) => tracker.update(e.nativeEvent.contentOffset.y),
      }),
    [scroll, tracker],
  );
  const viewport = useMemo(
    () => ({ height, scroll, tracker, reduce, focused }),
    [height, scroll, tracker, reduce, focused],
  );
  return (
    <Animated.ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[styles.content, styles.rtl]}
      onLayout={(e) => resize(e.nativeEvent.layout.height)}
      onScroll={handler}
      scrollEventThrottle={16}
    >
      <Viewport.Provider value={viewport}>{children}</Viewport.Provider>
    </Animated.ScrollView>
  );
}

// Wait for all parent offsets before starting a nested chart.
export function ImpactGroup({ children, style = styles.stack }) {
  const parent = useContext(Origin);
  const [top, setTop] = useState(null);
  return (
    <View style={style} onLayout={(e) => setTop(e.nativeEvent.layout.y)}>
      <Origin.Provider value={parent == null || top == null ? null : parent + top}>
        {children}
      </Origin.Provider>
    </View>
  );
}
export function FadeSection({ style, children }) {
  const { scroll, height, tracker, reduce, focused } = useContext(Viewport);
  const origin = useContext(Origin);
  const [layout, setLayout] = useState(null);
  const top = origin != null && layout ? origin + layout.y : null;
  const visible = useSyncExternalStore(tracker.subscribe, () => tracker.visible(top, layout?.height, height));
  const p = useProgress(focused && visible && typeof children === "function", reduce);
  const motion = useMemo(() => {
    if (reduce !== false || top == null || !height) return null;
    const enter = top - height;
    const finish = enter + Math.min(150, layout.height * 0.85);
    const interpolate = (outputRange) =>
      scroll.interpolate({ inputRange: [enter, finish], outputRange, extrapolate: "clamp" });
    return { opacity: interpolate([0.14, 1]), transform: [{ translateY: interpolate([16, 0]) }] };
  }, [scroll, height, top, layout, reduce]);
  return (
    <Animated.View onLayout={(e) => setLayout(e.nativeEvent.layout)} style={[style, motion]}>
      {typeof children === "function" ? children(p) : children}
    </Animated.View>
  );
}
