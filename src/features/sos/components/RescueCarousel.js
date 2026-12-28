import { ltr } from "../../../shared/theme/direction";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Animated, Image, PanResponder, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { BlurTargetView, BlurView } from "expo-blur";
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import { colors } from "../../../shared/theme/rifqTheme";
import { caseTypeLabels } from "../constants/reportTypes";
import { rescueStatuses as statuses, rescueIndex } from "../utils/rescueLifecycle";
import AnimatedMap from "./AnimatedMap";
import GlassButton from "./GlassButton";

const sand = "#f5f0e7";
const slotAngle = Math.PI / 3.8;
const radiusRatio = 0.71;
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

// Sample the circle once per slot. Every item rotates from the same scroll value.
// One step remains one report for the map, regardless of the physical wheel radius.
const angles = Array.from({ length: 61 }, (_, i) => (i - 30) * slotAngle / 20);

function wheelMotion(scroll, position, step) {
  const radius = step * radiusRatio;
  const inputRange = angles.map(angle => (position + angle / slotAngle) * step);
  const project = fn => scroll.interpolate({
    inputRange, outputRange: angles.map(fn), extrapolate: "clamp",
  });
  const depth = angle => (1 - Math.cos(angle)) / (1 - Math.cos(slotAngle));

  return {
    x: project(angle => radius * Math.sin(angle)),
    y: project(angle => radius * (1 - Math.cos(angle))),
    rotation: project(angle => `${angle * 0.36}rad`),
    tilt: project(angle => `${-Math.sin(angle) * 0.58}rad`),
    scale: project(angle => 1 / (1 + 0.95 * depth(angle))),
    opacity: project(angle => Math.max(0, 1 - 0.68 * depth(angle))),
    details: project(angle => Math.max(0, 1 - 3.2 * depth(angle))),
  };
}

function createWheelResponder(scroll, step, last, snap) {
  let start = 0;
  let current = 0;
  // RTL: dragging right brings the next report up from the left.
  const travel = step * radiusRatio * slotAngle;
  return PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_, { dx, dy }) =>
      last > 0 && Math.abs(dx) > 5 && Math.abs(dx) > Math.abs(dy) * 1.2,
    onPanResponderGrant: () => {
      scroll.stopAnimation(value => {
        start = value / step;
        current = start;
      });
    },
    onPanResponderMove: (_, { dx }) => {
      const anchor = Math.round(start);
      current = clamp(start + dx / travel, Math.max(0, anchor - 1), Math.min(last, anchor + 1));
      scroll.setValue(current * step);
    },
    onPanResponderRelease: (_, { vx }) => {
      const nearest = Math.round(current);
      const speed = Number.isFinite(vx) ? clamp(vx * 1000 / travel, -3, 3) : 0;
      const towardSnap = speed * (nearest - current) > 0;
      snap(nearest, towardSnap ? speed * step : 0);
    },
    onPanResponderTerminate: () => snap(Math.round(current)),
  });
}

function WheelItem({ report, onPress, focused, scroll, position, step, target }) {
  const motion = useMemo(() => wheelMotion(scroll, position, step), [scroll, position, step]);
  const { address, caseType, distance, status } = report;
  const imageUrl = report.imageUrl?.trim();
  const [failedUrl, setFailedUrl] = useState(null);
  const street = address?.street || address?.name;
  const place = typeof address === "string" ? address :
    [address?.city, street].filter(Boolean).join("، ");
  const distanceText = !Number.isFinite(distance) || distance < 0 ? "المسافة غير متاحة"
    : distance < 1 ? `${Math.round(distance * 1000)} م` : `${distance.toFixed(1)} كم`;

  return (
    <Animated.View pointerEvents={focused ? "auto" : "none"} style={{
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
    }}>
      <Pressable style={styles.case} disabled={!onPress} onPress={() => onPress(report)}>
        <View style={styles.artSlot}>
          {!imageUrl || imageUrl === failedUrl ? (
            <View pointerEvents="none" style={[styles.frame, styles.descriptionPanel]}>
              <BlurView
                blurTarget={target}
                blurMethod="dimezisBlurView"
                intensity={45}
                tint="light"
                style={StyleSheet.absoluteFill}
              />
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
                  fill="none" stroke="#947354" strokeWidth={1.5}
                  strokeLinecap="round" strokeLinejoin="round"
                />
                <Circle cx={7} cy={8.5} r={1.4} fill="#947354" />
              </Svg>
              <Text style={styles.noPhotoLabel}>لا توجد صورة مرفقة</Text>
              <Text style={styles.description} numberOfLines={4} ellipsizeMode="tail">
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
          <Text numberOfLines={1} style={styles.title}>
            {caseTypeLabels[caseType] || "طلب إنقاذ"}
          </Text>
          <View style={styles.meta}>
            <Text style={styles.address}>{distanceText}</Text>
            <Text style={styles.address}>·</Text>
            <Text numberOfLines={1} style={styles.address}>{place || "العنوان غير متاح"}</Text>
          </View>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

export default function RescueCarousel({
  reports = [], emptyText = "لا توجد حالات إنقاذ حالياً", userLocation, onReportPress, onHelpPress, onSOSPress,
}) {
  const target = useRef(null);
  const [scroll] = useState(() => new Animated.Value(0));
  const selection = useRef({ id: undefined, index: 0 });
  const ids = useMemo(() => reports.map(item => item.id), [reports]);
  const [index, setIndex] = useState(0);
  const [width, setWidth] = useState(0);
  const step = Math.round(width * 0.72);
  const last = reports.length - 1;
  const selected = Math.max(0, Math.min(index, last));
  const report = reports[selected];
  const dotCount = Math.min(5, reports.length);
  const firstDot = Math.max(0, Math.min(selected - 2, reports.length - dotCount));

  useEffect(() => {
    if (!step) return;
    const initial = rescueIndex(ids, selection.current.id, selection.current.index);
    selection.current = { id: ids[initial], index: initial };
    scroll.setValue(initial * step);
    setIndex(initial);
    let previous = initial;
    const listener = scroll.addListener(({ value }) => {
      const next = Math.max(0, Math.min(Math.round(value / step), last));
      if (next !== previous) {
        selection.current = { id: ids[next], index: next };
        previous = next;
        setIndex(next);
      }
    });
    return () => {
      scroll.stopAnimation();
      scroll.removeListener(listener);
    };
  }, [scroll, step, last, ids]);

  const snap = useCallback((slot, velocity = 0) => {
    // Keep the spring on the same driver as the gesture and camera listener.
    Animated.spring(scroll, {
      toValue: clamp(slot, 0, last) * step,
      velocity, stiffness: 210, damping: 23, mass: 1,
      overshootClamping: slot <= 0 || slot >= last,
      useNativeDriver: false,
    }).start();
  }, [scroll, step, last]);

  const wheel = useMemo(
    () => createWheelResponder(scroll, step, last, snap),
    [scroll, step, last, snap]
  );

  function arrow(delta) {
    const next = selected + delta;
    return (
      <Pressable
        style={styles.arrow}
        disabled={next < 0 || next > last}
        onPress={next >= 0 && next <= last
          ? () => snap(next)
          : undefined}
      >
        <Svg width={17} height={17} viewBox="0 0 24 24">
          <Path d={delta > 0 ? "M15 5L8 12L15 19" : "M9 5L16 12L9 19"}
            fill="none" stroke={colors.ink} strokeWidth={1.7} strokeLinecap="round" />
        </Svg>
      </Pressable>
    );
  }

  return (
    <View
      style={styles.root}
      onLayout={({ nativeEvent: { layout } }) => setWidth(layout.width)}
    >
      <BlurTargetView ref={target} style={StyleSheet.absoluteFill} pointerEvents="none">
        <View style={styles.map}>
          <AnimatedMap {...{ reports, userLocation, scroll, step, selected }} />
        </View>
        {/* Fade across the entire section, reaching solid sand before the map ends. */}
        <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
          <Defs>
            <LinearGradient id="mist" x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset={0} stopColor={sand} />
              <Stop offset={0.03} stopColor={sand} stopOpacity={0.96} />
              <Stop offset={0.12} stopColor={sand} stopOpacity={0.58} />
              <Stop offset={0.2} stopColor={sand} stopOpacity={0.32} />
              <Stop offset={0.32} stopColor={sand} stopOpacity={0.45} />
              <Stop offset={0.5} stopColor={sand} stopOpacity={0.75} />
              <Stop offset={0.65} stopColor={sand} stopOpacity={0.95} />
              <Stop offset={0.76} stopColor={sand} />
              <Stop offset={1} stopColor={sand} />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#mist)" />
        </Svg>
      </BlurTargetView>
      <View style={styles.header}>
        <Text style={styles.eyebrow}>معًا ننقذ حياة</Text>
        <Text style={styles.heading}>بحاجة إليك الآن</Text>
      </View>
      {report && step > 0 ? (
        <>
          <View style={styles.wheel} {...wheel.panHandlers}>
            {reports.slice(Math.max(0, selected - 2), selected + 3).map((item, i) => {
              const position = Math.max(0, selected - 2) + i;
              return (
                <WheelItem key={item.id} report={item} scroll={scroll} position={position}
                  step={step} focused={position === selected} target={target}
                  onPress={position === selected ? onReportPress : undefined} />
              );
            })}
          </View>
          <GlassButton target={target} style={styles.help}
            onPress={onHelpPress && (() => onHelpPress(report))}>
            <View style={styles.helpIcon}>
              <Svg width={18} height={18} viewBox="0 0 20 20">
                <Path d="M15 15L5 5M5 14V5H14" fill="none" stroke="white"
                  strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
            </View>
            <Text style={styles.helpText}>أستطيع المساعدة</Text>
          </GlassButton>
          <View style={styles.track}>
            {last > 0 && Array.from({ length: dotCount }, (_, i) => {
              const page = firstDot + i;
              return <View key={page} style={[styles.indicator, page === selected && styles.active]} />;
            })}
          </View>
        </>
      ) : (
        <View style={styles.empty}>
          <Text style={styles.heading}>{emptyText}</Text>
        </View>
      )}
      <View style={styles.footer}>
        {last > 0 && arrow(1)}
        <Pressable onPress={onSOSPress} disabled={!onSOSPress}
          style={({ pressed }) => [styles.sos, pressed && { opacity: 0.8 }]}>
          <Text style={styles.sosText}>طلب مساعدة طارئة · SOS</Text>
        </Pressable>
        {last > 0 && arrow(-1)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { minHeight: 472, ...ltr, backgroundColor: sand },
  map: { height: "80%", width: "100%", overflow: "hidden" },
  header: { alignItems: "flex-end", paddingHorizontal: 22, paddingTop: 8 },
  eyebrow: { textAlign: "right", fontFamily: "RifqRegular", fontSize: 12, color: "#827c72", writingDirection: "rtl" },
  heading: { textAlign: "right", fontFamily: "RifqBold", fontSize: 21, lineHeight: 30, color: "#504b45", writingDirection: "rtl" },
  wheel: {
    flexGrow: 1, alignItems: "center", overflow: "hidden",
    ...Platform.select({ web: { touchAction: "pan-y" } }),
  },
  case: { flexGrow: 1, alignItems: "center", justifyContent: "flex-end", paddingBottom: 9 },
  frame: {
    width: 168, maxWidth: "74%",
    borderRadius: 36, borderBottomLeftRadius: 20, overflow: "hidden",
  },
  photo: { aspectRatio: 16 / 9, backgroundColor: "#ede8df" },
  artSlot: {
    width: "100%", minHeight: 156, marginBottom: 14, paddingHorizontal: 18,
    alignItems: "flex-start", justifyContent: "center",
  },
  descriptionPanel: {
    minHeight: 95, alignSelf: "flex-end", alignItems: "stretch", justifyContent: "center",
  },
  noPhotoLabel: {
    paddingHorizontal: 18,
    fontFamily: "RifqRegular", fontSize: 10, lineHeight: 14, color: "#805f45",
    textAlign: "right", writingDirection: "rtl", marginBottom: 1,
  },
  quote: { fontFamily: "RifqBold", color: "#a37852" },
  description: {
    fontFamily: "RifqRegular", fontSize: 12, lineHeight: 15, color: "#493a30",
    textAlign: "right", writingDirection: "rtl", flexShrink: 1, paddingHorizontal: 18,
  },
  details: { alignItems: "flex-end", paddingHorizontal: 18, width: "100%" },
  meta: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 5 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#bd5954" },
  status: { textAlign: "right", fontFamily: "RifqRegular", fontSize: 11, color: "#954e49", writingDirection: "rtl" },
  title: { textAlign: "right", writingDirection: "rtl", fontFamily: "RifqBold", fontSize: 28, color: "#48433f", lineHeight: 43 },
  address: { textAlign: "right", fontFamily: "RifqRegular", color: "#716b63", fontSize: 13, writingDirection: "rtl", flexShrink: 1 },
  help: { alignSelf: "center", width: "64%", maxWidth: 244, paddingHorizontal: 8 },
  helpIcon: {
    width: 32, height: 32, borderRadius: 16, backgroundColor: "#668673",
    alignItems: "center", justifyContent: "center",
  },
  helpText: { flexShrink: 1, color: "#454d40", fontFamily: "RifqRegular", fontSize: 14, writingDirection: "rtl" },
  track: { flexDirection: "row-reverse", justifyContent: "center", alignItems: "center", gap: 5, height: 24 },
  indicator: { width: 4, height: 4, borderRadius: 2, backgroundColor: "#79756642" },
  active: { width: 21, backgroundColor: "#838678" },
  footer: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 8, paddingBottom: 10,
  },
  arrow: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  sos: {
    width: "60%", maxWidth: 256, minHeight: 46, borderRadius: 25,
    backgroundColor: "#c7504c", alignItems: "center", justifyContent: "center",
  },
  sosText: { textAlign: "center", color: "#fffaf4", fontFamily: "RifqBold", fontSize: 13, writingDirection: "rtl" },
  empty: { flexGrow: 1, paddingHorizontal: 22, alignItems: "flex-end", justifyContent: "center" },
});
