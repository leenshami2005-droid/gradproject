import SageScroll from "../../../shared/components/SageScroll";
import { Children, createContext, useContext, useMemo, useState, useSyncExternalStore } from "react";
import { View, useWindowDimensions } from "react-native";
import { useIsFocused } from "@react-navigation/native";
import { styles } from "../../../shared/theme/rifqTheme";
import { useMotion, useProgress } from "../../impact/Charts";
import { createViewport } from "../../impact/visibility";

const Viewport = createContext(null);
const Origin = createContext(0);

export default function StatisticsScroll({ children }) {
  const [tracker] = useState(createViewport);
  const [height, resize] = useState(0);
  const focused = useIsFocused();
  const reduce = useMotion();
  const track = useMemo(() => event => tracker.update(event.nativeEvent.contentOffset.y), [tracker]);
  const viewport = useMemo(
    () => ({ height, tracker, reduce, focused }),
    [height, tracker, reduce, focused],
  );
  return (
    <SageScroll
      keyboardShouldPersistTaps="handled"
      style={styles.fill}
      removeClippedSubviews={false}
      contentInsetAdjustmentBehavior="never"
      onLayout={(e) => resize(e.nativeEvent.layout.height)}
      onScroll={track}
      scrollEventThrottle={16}
    >
      <Viewport.Provider value={viewport}>
        <View collapsable={false} style={[styles.content, styles.rtl]}>{children}</View>
      </Viewport.Provider>
    </SageScroll>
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
// Each row measures its tallest child. Only the horizontal axis shares space.
export function MetricGrid({ children }) {
  const cells = Children.toArray(children);
  return (
    <ImpactGroup>
      {cells.map((cell, i) => i % 2 === 0 && (
        <ImpactGroup key={cell.key} style={[styles.row, { alignItems: "stretch" }]}>
          {cell}
          {cells[i + 1] ?? <View style={styles.fill} />}
        </ImpactGroup>
      ))}
    </ImpactGroup>
  );
}

// Only the row shares animation progress. Its cards are ordinary flex siblings,
// so the tallest label determines the height before the next row is placed.
export const metricCard = [styles.card, styles.fill, { padding: 12, minHeight: 92, justifyContent: "center" }];

export function AdminMetricRows({ items, renderCell }) {
  const { width, fontScale } = useWindowDimensions();
  const columns = (Math.min(width, 580) - 46) / fontScale < 280 ? 1 : 2;
  return items.map((item, i) => i % columns === 0 && (
    <FadeSection key={item[0]} style={[styles.row, { alignItems: "stretch" }]}>
      {p => (
        <>
          {renderCell(item, i, p)}
          {columns === 2 && (items[i + 1] ? renderCell(items[i + 1], i + 1, p) : <View style={styles.fill} />)}
        </>
      )}
    </FadeSection>
  ));
}

export function FadeSection({ style, children }) {
  const { height, tracker, reduce, focused } = useContext(Viewport);
  const origin = useContext(Origin);
  const [layout, setLayout] = useState(null);
  const top = origin != null && layout ? origin + layout.y : null;
  const visible = useSyncExternalStore(tracker.subscribe, () => tracker.visible(top, layout?.height, height));
  const p = useProgress(focused && visible, reduce);
  // Paint only. Scrolling and counter ticks never change the section's frame.
  const opacity = reduce === false ? 0.9 + 0.1 * Math.min(1, p * 4) : 1;
  return (
    <View collapsable={false} onLayout={e => setLayout(e.nativeEvent.layout)} style={[style, { opacity }]}>
      {children(p)}
    </View>
  );
}
