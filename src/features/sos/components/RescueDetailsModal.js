import { useMotion } from "../../../shared/hooks/useMotion";
import { adminText } from "../../../shared/theme/AdminLayout";
import { PersonalServices } from "../../../shared/theme/ServiceTheme";
import { AtmosphericBackground, tone, design } from "../../home/components/Surfaces";
import { ltr } from "../../../shared/theme/direction";
import React, { useContext, useEffect, useState } from "react";
import {
  Animated, Easing, KeyboardAvoidingView, Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View,
} from "react-native";
import { BlurView } from "expo-blur";
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import { caseTypeLabels } from "../constants/reportTypes";
import { colors } from "../../../shared/theme/rifqTheme";
import { SOSContext } from "../context/SOSContext";
import { Context as AuthContext } from "../../auth/context/AuthContext";
import { mapUrl, reportAddress, reportDate } from "../utils/rescueOffers";
import RescueOffers from "./RescueOffers";
import RescueArt from "./RescueArt";

import { rescueStatuses as statuses } from "../utils/rescueLifecycle";
import ReportActions from "./ReportActions";

export default function RescueDetailsModal({ report, visible, onClose }) {
  const reduce = useMotion();
  const personal = useContext(PersonalServices);
  const { state, watchDetails } = useContext(SOSContext);
  const { state: { user } } = useContext(AuthContext);
  const [editing, setEditing] = useState(false);
  const [mapError, setMapError] = useState(false);
  const id = visible ? report?.id : null;

  useEffect(() => {
    if (id) return watchDetails(id);
  }, [id, watchDetails, user?.uid]);

  useEffect(() => {
    if (id && state.details?.id === id && state.details.removed) onClose();
  }, [id, state.details, onClose]);

  const [progress] = useState(() => new Animated.Value(0));
  const [displayed, setDisplayed] = useState(null);
  const open = Boolean(visible && report);

  // Keep the illustration and text until the exit animation finishes.
  if (open && displayed !== report) {
    setDisplayed(report);
    setEditing(false);
    setMapError(false);
  }

  useEffect(() => {
    const transition = Animated.timing(progress, {
      toValue: open ? 1 : 0,
      duration: reduce === false ? (open ? 260 : 175) : 0,
      easing: open ? Easing.out(Easing.cubic) : Easing.in(Easing.quad),
      useNativeDriver: Platform.OS !== "web",
    });
    transition.start(({ finished }) => {
      if (finished && !open) setDisplayed(null);
    });
    return () => transition.stop();
  }, [open, progress, reduce]);

  if (!displayed) return null;

  const details = state.details?.id === displayed.id ? state.details : null;
  const current = details?.report ?? displayed;
  const { caseType, address, description, status } = current;
  const { distance } = displayed;
  const maps = mapUrl(current.location, Platform.OS === "ios");
  const composing = editing && !details?.offers?.length && !details?.unavailable &&
    ["active", "in_progress"].includes(status);
  const distanceText = Number.isFinite(distance) && distance >= 0
    ? distance < 1 ? `${Math.round(distance * 1000)} م` : `${distance.toFixed(1)} كم`
    : null;
  const scale = progress.interpolate({ inputRange: [0, 1], outputRange: [0.91, 1] });

  return (
    <Modal transparent animationType="none" visible onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.stage} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: progress }]}>
          <BlurView intensity={18} tint="light" style={StyleSheet.absoluteFill} />
          <Pressable disabled={!open} onPress={onClose} style={styles.backdrop} />
        </Animated.View>

        <Animated.View style={[styles.panel, personal && styles.personalPanel, { opacity: progress, transform: [{ scale }] }]}>
          {personal ? <><AtmosphericBackground/><BlurView pointerEvents="none" intensity={design.blur} tint="light" style={[StyleSheet.absoluteFill,{backgroundColor:tone.glass}]} /></> : <>
          <BlurView intensity={54} tint="light" style={StyleSheet.absoluteFill} />
          <Svg pointerEvents="none" width="100%" height="100%" style={StyleSheet.absoluteFill}>
            <Defs>
              <LinearGradient id="rescueGlass" x1="0%" y1="0%" x2="65%" y2="100%">
                <Stop offset={0} stopColor="#ffffff" stopOpacity={0.86} />
                <Stop offset={0.36} stopColor="#fff5df" stopOpacity={0.36} />
                <Stop offset={1} stopColor="#fffaf1" stopOpacity={0.78} />
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#rescueGlass)" />
          </Svg></>}

          <View style={styles.header}>
            <Pressable disabled={!open} onPress={onClose} hitSlop={6} style={[styles.close, personal && {borderWidth:0,backgroundColor:tone.fallback}]}>
              <Svg width={18} height={18} viewBox="0 0 20 20">
                <Path d="M5 5L15 15M15 5L5 15" stroke={colors.ink} strokeWidth={1.6} strokeLinecap="round" />
              </Svg>
            </Pressable>
            <View style={styles.status}>
              <Text style={styles.statusText}>{statuses[status] || "حالة إنقاذ"}</Text>
              <View style={styles.dot} />
            </View>
          </View>

          <ScrollView style={styles.scroll} contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled">
            {!composing && (
              <View>
                <RescueArt type={caseType} imageUrl={displayed.imageUrl} expanded />
                <Text style={[styles.title, adminText, personal && {color:tone.forest}]}>{caseTypeLabels[caseType] || "طلب إنقاذ"}</Text>
                <Text style={[styles.description, adminText]}>{description || "لا يوجد وصف إضافي"}</Text>
                <View style={[styles.location, { flexWrap: "wrap" }]}>
                  <Svg width={18} height={20} viewBox="0 0 20 22">
                    <Path d="M10 20S3 13 3 9a7 7 0 1 1 14 0c0 4-7 11-7 11Z"
                      fill="none" stroke={colors.muted} strokeWidth={1.5} />
                    <Circle cx={10} cy={9} r={2.4} fill={colors.muted} />
                  </Svg>
                  <Text style={[styles.address, adminText]}>{reportAddress(address)}</Text>
                  <Text style={styles.distance}>{distanceText || "المسافة غير متاحة"}</Text>
                </View>
                <Text style={[styles.description, adminText]}>{reportDate(current.createdAt)}</Text>
                {maps ? (
                  <Pressable accessibilityRole="link" style={styles.mapButton} onPress={() => {
                    setMapError(false);
                    Linking.openURL(maps).catch(() => setMapError(true));
                  }}>
                    <Text style={styles.distance}>فتح الموقع في الخرائط ↗</Text>
                  </Pressable>
                ) : <Text style={[styles.description, adminText]}>الموقع غير متاح</Text>}
                {mapError && <Text style={[styles.description, adminText]}>تعذّر فتح الخرائط.</Text>}
              </View>
            )}
            <ReportActions key={`actions-${displayed.id}`} details={details} uid={user?.uid} onResolved={onClose}>
              <RescueOffers key={displayed.id} details={details} uid={user?.uid}
                editing={editing} setEditing={setEditing} />
            </ReportActions>
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  personalPanel: { borderWidth:0, borderRadius:28, borderTopRightRadius:28, borderBottomLeftRadius:28, boxShadow:design.shadow },
  stage: {
    flex: 1, ...ltr, alignItems: "center", justifyContent: "center",
    paddingHorizontal: 22, paddingVertical: 24,
  },
  backdrop: { flex: 1, backgroundColor: "rgba(49, 36, 24, 0.24)" },
  panel: {
    width: "100%", maxWidth: 390, maxHeight: "88%", overflow: "hidden",
    borderRadius: 36, borderTopRightRadius: 48, borderBottomLeftRadius: 44,
    backgroundColor: "rgba(250, 243, 230, 0.69)", borderWidth: 1, borderColor: "#ffffffbf",
    boxShadow: "0 16px 42px rgba(60, 41, 23, 0.16)",
  },
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 19, paddingTop: 17,
  },
  close: {
    width: 34, height: 34, alignItems: "center", justifyContent: "center",
    borderRadius: 17, backgroundColor: "#ffffff99", borderWidth: 1, borderColor: "#ffffffbd",
  },
  status: {
    flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 11,
    paddingVertical: 3, borderRadius: 18, backgroundColor: "#a5484310",
  },
  statusText: { textAlign: "right", fontFamily: "RifqRegular", color: colors.red, fontSize: 13, writingDirection: "rtl" },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.red },
  scroll: { flexGrow: 0, flexShrink: 1 },
  content: { paddingHorizontal: 24, paddingBottom: 22, gap: 14 },
  title: {
    color: colors.ink, fontFamily: "RifqBold", fontSize: 25, textAlign: "right", writingDirection: "rtl",
  },
  description: {
    color: colors.muted, fontFamily: "RifqRegular", fontSize: 16, lineHeight: 25,
    textAlign: "right", writingDirection: "rtl", marginTop: 8,
  },
  location: {
    flexDirection: "row-reverse", alignItems: "center", gap: 8,
    borderTopWidth: 1, borderTopColor: "#78593922", marginTop: 16, paddingTop: 14,
  },
  address: {
    flex: 1, color: colors.ink, fontFamily: "RifqRegular", fontSize: 14,
    textAlign: "right", writingDirection: "rtl",
  },
  distance: { textAlign: "right", color: colors.green, fontFamily: "RifqBold", fontSize: 14, writingDirection: "rtl" },
  mapButton: { minHeight: 44, justifyContent: "center", alignItems: "flex-end" },
});
