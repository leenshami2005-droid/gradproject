import { controls } from "../../../shared/theme/sage";
import { ltr } from "../../../shared/theme/direction";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Animated, Image, PanResponder, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useIsFocused } from "@react-navigation/native";
import { useMotion } from "../../../shared/hooks/useMotion";
import { pageAt, destination, horizontalDrag, indicatorSlot } from "../utils/wheel";
import { tone, type, FrostedCard } from "../../home/components/Surfaces";
import Copy from "../../../shared/components/Copy";
import { BlurView } from "expo-blur";
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import { colors } from "../../../shared/theme/rifqTheme";
import { caseTypeLabels } from "../constants/reportTypes";
import { rescueStatuses as statuses, rescueIndex } from "../utils/rescueLifecycle";
import MapBackdrop from "./MapBackdrop";

const slotAngle = Math.PI / 3.8;
const radiusRatio = 0.74;
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

// Sample the circle once per slot. Every item rotates from the same scroll value.
// One step remains one report for the map, regardless of the physical wheel radius.
const angles = Array.from({ length: 61 }, (_, i) => ((i - 30) * slotAngle) / 20);

function wheelMotion(scroll, position, step) {
  const radius = step * radiusRatio;
  const inputRange = angles.map((angle) => (position + angle / slotAngle) * step);
  const project = (fn) =>
    scroll.interpolate({
      inputRange,
      outputRange: angles.map(fn),
      extrapolate: "clamp",
    });
  const depth = (angle) => (1 - Math.cos(angle)) / (1 - Math.cos(slotAngle));

  return {
    x: project((angle) => radius * Math.sin(angle)),
    y: project((angle) => radius * (1 - Math.cos(angle))),
    rotation: project((angle) => `${angle * 0.36}rad`),
    tilt: project((angle) => `${-Math.sin(angle) * 0.58}rad`),
    scale: project((angle) => 1 / (1 + 0.95 * depth(angle))),
    opacity: project((angle) => Math.max(0, 1 - 0.68 * depth(angle))),
    details: project((angle) => Math.max(0, 1 - 3.2 * depth(angle))),
  };
}

function createWheelResponder(scroll, step, last, snap, reduce) {
  let start = 0;
  let current = 0;
  // RTL: dragging right brings the next report up from the left.
  const travel = step * radiusRatio * slotAngle;
  return PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_, { dx, dy }) => last > 0 && horizontalDrag(dx, dy),
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: () => {
      scroll.stopAnimation((value) => {
        start = value / step;
        current = start;
      });
    },
    onPanResponderMove: (_, { dx }) => {
      const anchor = Math.round(start);
      current = clamp(start + dx / travel, anchor - 1, anchor + 1);
      if (!reduce) scroll.setValue(current * step);
    },
    onPanResponderRelease: (_, { vx }) => {
      snap(destination(start, current, vx));
    },
    onPanResponderTerminate: () => snap(Math.round(current)),
  });
}

function WheelItem({ report, onPress, focused, scroll, position, step }) {
  const motion = useMemo(() => wheelMotion(scroll, position, step), [scroll, position, step]);
  const { address, caseType, distance, status } = report;
  const imageUrl = report.imageUrl?.trim();
  const [failedUrl, setFailedUrl] = useState(null);
  const hasPhoto = !!imageUrl && imageUrl !== failedUrl;
  const street = address?.street || address?.name;
  const place = typeof address === "string" ? address : [address?.city, street].filter(Boolean).join("، ");
  const distanceText =
    !Number.isFinite(distance) || distance < 0
      ? "المسافة غير متاحة"
      : distance < 1
        ? `${Math.round(distance * 1000)} م`
        : `${distance.toFixed(1)} كم`;

  return (
    <Animated.View
      accessibilityElementsHidden={!focused}
      importantForAccessibility={focused ? "auto" : "no-hide-descendants"}
      pointerEvents={focused ? "auto" : "none"}
      style={{
        width: step,
        // Only the active report contributes to the wheel’s measured height.
        ...(focused ? { flexGrow: 1 } : { position: "absolute", top: 0, bottom: 0 }),
        zIndex: focused ? 1 : 0,
        opacity: motion.opacity,
        transform: [
          { perspective: 900 },
          { translateX: motion.x },
          { translateY: motion.y },
          { rotate: motion.rotation },
          { rotateY: motion.tilt },
          { scale: motion.scale },
        ],
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityHint="عرض تفاصيل الحالة"
        style={styles.case}
        disabled={!onPress}
        onPress={() => onPress(report)}
      >
        <View style={styles.artSlot}>
          {!hasPhoto ? (
            <View pointerEvents="none" style={styles.descriptionPanel}>
              {focused && Platform.OS !== "android" && (
                <BlurView intensity={45} tint="light" style={StyleSheet.absoluteFill} />
              )}
              <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
                <Defs>
                  <LinearGradient id={`glass-${position}`} x1="12%" y1="0%" x2="88%" y2="100%">
                    <Stop offset={0} stopColor="#fffefa" stopOpacity={0.74} />
                    <Stop offset={0.46} stopColor="#fff8ef" stopOpacity={0.36} />
                    <Stop offset={0.82} stopColor="#e7cfad" stopOpacity={0.32} />
                    <Stop offset={1} stopColor="#fffaf0" stopOpacity={0.52} />
                  </LinearGradient>
                </Defs>
                <Rect width="100%" height="100%" fill={`url(#glass-${position})`} />
              </Svg>
              <Svg width={16} height={14} viewBox="0 0 26 24" accessible={false}>
                <Path
                  d="M16 4H6Q2 4 2 8V17Q2 21 6 21H18Q22 21 22 17V11
                     M3 17L9 11L15 17M13 15L17 11L22 16
                     M19 2L24 7M24 2L19 7"
                  fill="none"
                  stroke="#947354"
                  strokeWidth={1.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <Circle cx={7} cy={8.5} r={1.4} fill="#947354" />
              </Svg>
              <Text style={styles.noPhotoLabel}>لا توجد صورة مرفقة</Text>
              <Text style={styles.description}>
                <Text style={styles.quote}>“ </Text>
                {report.description?.trim() || "لا يوجد وصف إضافي"}
              </Text>
            </View>
          ) : (
            <Image
              key={imageUrl}
              source={{ uri: imageUrl }}
              resizeMode="cover"
              style={[styles.frame, styles.photo]}
              onError={() => setFailedUrl(imageUrl)}
            />
          )}
        </View>
        <Animated.View style={[styles.details, { opacity: motion.details }]}>
          <View style={styles.meta}>
            <View style={styles.dot} />
            <Text style={styles.status}>{statuses[status] || "حالة إنقاذ"}</Text>
          </View>
          <Text style={styles.title}>{caseTypeLabels[caseType] || "طلب إنقاذ"}</Text>
          {hasPhoto && !!report.description?.trim() && (
            <Copy style={[type.body, { textAlign: "center" }]}>{report.description.trim()}</Copy>
          )}
          <View style={styles.meta}>
            <Text style={styles.address}>{distanceText}</Text>
            <Text style={styles.address}>·</Text>
            <Text style={styles.address}>{place || "العنوان غير متاح"}</Text>
          </View>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

export default function RescueCarousel({
  heroScale = 1,
  header,
  reports = [],
  emptyText,
  userLocation,
  onReportPress,
  onHelpPress,
  onSOSPress,
}) {
  const reduce = useMotion() !== false;
  const focused = useIsFocused();
  const [scroll] = useState(() => new Animated.Value(0));
  const drag = useRef(null);
  const selection = useRef({ id: undefined, index: 0 });
  const order = JSON.stringify(reports.map((item) => item.id));
  const ids = useMemo(() => JSON.parse(order), [order]);
  const [index, setIndex] = useState(0);
  const [headerHeight, setHeaderHeight] = useState(0);
  const [width, setWidth] = useState(0);
  const step = Math.round(width * 0.86);
  const last = reports.length - 1;
  const selected = pageAt(index, reports.length);
  const report = reports[selected];
  const dotCount = Math.min(5, reports.length);
  const firstDot = Math.max(0, Math.min(selected - 2, reports.length - dotCount));

  useEffect(() => {
    if (!step) return;
    drag.current = null;
    const initial = rescueIndex(ids, selection.current.id, selection.current.index);
    selection.current = { id: ids[initial], index: initial };
    scroll.setValue(initial * step);
    setIndex(initial);
    let previous = initial;
    const listener = scroll.addListener(({ value }) => {
      const next = Math.round(value / step);
      if (next !== previous) {
        const page = pageAt(next, ids.length);
        selection.current = { id: ids[page], index: page };
        previous = next;
        setIndex(next);
      }
    });
    return () => {
      scroll.stopAnimation();
      scroll.removeListener(listener);
    };
  }, [scroll, step, last, ids]);

  useEffect(() => {
    if (!focused || reduce) {
      drag.current = null;
      scroll.stopAnimation();
      scroll.setValue(selection.current.index * step);
    }
  }, [focused, reduce, scroll, step]);

  const snap = useCallback(
    (slot) => {
      scroll.stopAnimation();
      if (reduce) scroll.setValue(slot * step);
      else
        Animated.spring(scroll, {
          toValue: slot * step,
          stiffness: 210,
          damping: 26,
          mass: 1,
          overshootClamping: true,
          useNativeDriver: false,
        }).start();
    },
    [reduce, scroll, step],
  );
  const wheel = useMemo(
    () => createWheelResponder(scroll, step, last, snap, reduce),
    [scroll, step, last, snap, reduce],
  );

  const trackWidth = useRef(1);
  const windowStart = useRef(0);

  const trackX = useRef(0);
  function seek(x, finish) {
    const slot = indicatorSlot(x, trackWidth.current, windowStart.current, dotCount);
    if (finish) snap(slot);
    else if (!reduce) scroll.setValue(slot * step);
  }

  function arrow(delta) {
    const next = index + delta;
    return (
      <Pressable
        style={styles.arrow}
        accessibilityRole="button"
        accessibilityLabel={delta > 0 ? "الحالة التالية" : "الحالة السابقة"}
        onPress={() => snap(next)}
      >
        <Svg width={17} height={17} viewBox="0 0 24 24">
          <Path
            d={delta > 0 ? "M15 5L8 12L15 19" : "M9 5L16 12L9 19"}
            fill="none"
            stroke={colors.ink}
            strokeWidth={1.7}
            strokeLinecap="round"
          />
        </Svg>
      </Pressable>
    );
  }

  return (
    <View
      style={styles.root}
      onLayout={({ nativeEvent: { layout } }) => setWidth(Math.min(layout.width, 600))}
    >
      {report && <MapBackdrop {...{ reports, userLocation, scroll, step, selected, headerHeight }} />}
      {header && <View onLayout={(event) => setHeaderHeight(event.nativeEvent.layout.height)}>{header}</View>}
      <Animated.View style={[styles.content, { transform: [{ scale: heroScale }] }]}>
        {report && (
          <View style={styles.header}>
            <Text style={styles.heading}>بحاجة إليك الآن</Text>
          </View>
        )}
        {report && step > 0 ? (
          <>
            <View style={styles.wheel} {...wheel.panHandlers}>
              {(last > 0 ? [-1, 0, 1] : [0]).map((offset) => {
                const position = index + offset;
                const item = reports[pageAt(position, reports.length)];
                return (
                  <WheelItem
                    key={position + ":" + item.id}
                    report={item}
                    scroll={scroll}
                    position={position}
                    step={step}
                    focused={!offset}
                    onPress={!offset ? onReportPress : undefined}
                  />
                );
              })}
            </View>
            <View style={{ alignSelf: "center", maxWidth: "92%" }}>
              <FrostedCard radius={28}>
                <Pressable
                  accessibilityRole="button"
                  disabled={!onHelpPress}
                  onPress={() => onHelpPress(report)}
                  style={({ pressed }) => [styles.help, { opacity: pressed ? 0.72 : 1 }]}
                >
                  <Text style={styles.arrowText}>↖</Text>
                  <Copy bold style={[type.button, { flexShrink: 1 }]}>
                    أستطيع المساعدة
                  </Copy>
                </Pressable>
              </FrostedCard>
            </View>
            <View
              style={styles.track}
              accessibilityRole="adjustable"
              accessibilityLabel="اختيار الحالة"
              accessibilityValue={{ min: 1, max: reports.length, now: selected + 1 }}
              accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
              onAccessibilityAction={(event) =>
                snap(index + (event.nativeEvent.actionName === "increment" ? 1 : -1))
              }
              onLayout={(e) => {
                trackWidth.current = e.nativeEvent.layout.width;
              }}
              onStartShouldSetResponder={() => last > 0}
              onResponderGrant={(e) => {
                scroll.stopAnimation();
                windowStart.current = firstDot;
                trackX.current = e.nativeEvent.locationX;
                drag.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY, origin: index };
              }}
              onResponderMove={(e) => {
                const start = drag.current;
                if (!start) return;
                const dx = e.nativeEvent.pageX - start.x;
                const dy = e.nativeEvent.pageY - start.y;
                if (!start.horizontal && Math.abs(dy) > 6 && Math.abs(dy) > Math.abs(dx)) {
                  drag.current = null;
                  snap(start.origin);
                } else if (start.horizontal || horizontalDrag(dx, dy)) {
                  start.horizontal = true;
                  seek(trackX.current + dx, false);
                }
              }}
              onResponderTerminationRequest={() => !drag.current?.horizontal}
              onResponderTerminate={() => {
                if (drag.current) snap(drag.current.origin);
                drag.current = null;
              }}
              onResponderRelease={(e) => {
                if (drag.current) seek(trackX.current + e.nativeEvent.pageX - drag.current.x, true);
                drag.current = null;
              }}
            >
              {last > 0 &&
                Array.from({ length: dotCount }, (_, i) => {
                  const page = firstDot + i;
                  return (
                    <View
                      pointerEvents="none"
                      key={page}
                      style={[styles.indicator, page === selected && styles.active]}
                    />
                  );
                })}
            </View>
          </>
        ) : (
          <View style={styles.empty}>
            {!emptyText && !report && (
              <View style={styles.rest}>
                <Image
                  accessible={false}
                  source={require("../../../../assets/home-rest.png")}
                  style={{ width: "100%", height: "100%" }}
                />
              </View>
            )}
            <Text style={styles.heading}>{emptyText || (report ? "" : "لا توجد حالات إنقاذ حالياً")}</Text>
          </View>
        )}
        <View style={styles.footer}>
          {last > 0 && arrow(1)}
          <Pressable
            accessibilityRole="button"
            onPress={onSOSPress}
            disabled={!onSOSPress}
            style={({ pressed }) => [styles.sos, pressed && { opacity: 0.8 }]}
          >
            <Text style={styles.sosText}>طلب مساعدة طارئة · SOS</Text>
          </Pressable>
          {last > 0 && arrow(-1)}
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { ...ltr, paddingBottom: 8 },
  content: { width: "100%", maxWidth: 600, alignSelf: "center" },
  header: { alignItems: "center", paddingHorizontal: 22, paddingTop: 24 },
  heading: {
    textAlign: "center",
    fontFamily: "RifqBold",
    fontSize: 21,
    lineHeight: 30,
    color: tone.forest,
    writingDirection: "rtl",
  },
  wheel: {
    flexGrow: 1,
    alignItems: "center",
    overflow: "hidden",
    ...Platform.select({ web: { touchAction: "pan-y" } }),
  },
  case: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "flex-end",
    paddingBottom: 16,
  },
  frame: {
    width: "62%",
    aspectRatio: 1.55,
    maxWidth: 244,
    borderRadius: 28,
    overflow: "hidden",
  },
  photo: { backgroundColor: tone.sand },
  descriptionPanel: {
    width: 168,
    maxWidth: "74%",
    minHeight: 95,
    borderRadius: 28,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: tone.glass,
  },
  noPhotoLabel: {
    paddingHorizontal: 18,
    fontFamily: "RifqRegular",
    fontSize: 10,
    lineHeight: 14,
    color: "#805f45",
    textAlign: "center",
    writingDirection: "rtl",
    marginBottom: 1,
  },
  quote: { fontFamily: "RifqBold", color: "#a37852" },
  description: {
    fontFamily: "RifqRegular",
    fontSize: 12,
    lineHeight: 15,
    color: "#493a30",
    textAlign: "center",
    writingDirection: "rtl",
    flexShrink: 1,
    paddingHorizontal: 18,
  },
  artSlot: {
    width: "100%",
    alignItems: "center",
    paddingTop: 68,
    marginBottom: 14,
  },
  details: { alignItems: "center", paddingHorizontal: 18, width: "100%" },
  meta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
  },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: tone.sos },
  status: {
    textAlign: "center",
    fontFamily: "RifqRegular",
    fontSize: 11,
    color: tone.danger,
    writingDirection: "rtl",
  },
  title: {
    textAlign: "center",
    writingDirection: "rtl",
    fontFamily: "RifqBold",
    fontSize: 25,
    color: tone.ink,
    lineHeight: 43,
  },
  address: {
    textAlign: "center",
    fontFamily: "RifqRegular",
    color: tone.muted,
    fontSize: 13,
    writingDirection: "rtl",
    flexShrink: 1,
  },
  help: {
    minHeight: 50,
    flexDirection: "row",
    paddingHorizontal: 26,
    alignItems: "center",
    gap: 12,
    justifyContent: "center",
  },
  arrowText: { fontSize: 23, color: tone.forest },
  track: {
    alignSelf: "center",
    minWidth: 64,
    ...ltr,
    flexDirection: "row-reverse",
    justifyContent: "center",
    alignItems: "center",
    gap: 5,
    height: 44,
  },
  indicator: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#79756642",
  },
  active: { width: 21, backgroundColor: tone.forest },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 18,
    paddingBottom: 24,
  },
  arrow: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  sos: {
    flexShrink: 1,
    width: "72%",
    maxWidth: 300,
    ...controls.pill,
    backgroundColor: tone.sos,
  },
  sosText: controls.pillLabel,
  rest: {
    width: "78%",
    maxWidth: 320,
    aspectRatio: 1.63,
    overflow: "hidden",
    borderRadius: 34,
    marginBottom: 14,
  },
  empty: { padding: 18, alignItems: "center", justifyContent: "center" },
});
