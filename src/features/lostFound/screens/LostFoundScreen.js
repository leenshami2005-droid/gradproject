import { ltr } from "../../../shared/theme/direction";
import { useContext, useRef, useState } from "react";
import { ActivityIndicator, Animated, Pressable, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from "react-native";
import { ServiceSurface, useServiceTheme } from "../../../shared/theme/ServiceTheme";
import Copy from "../../../shared/components/Copy";
import { colors, styles as theme } from "../../../shared/theme/rifqTheme";
import Icon from "../components/LostFoundIcon";
import LostFoundCard from "../components/LostFoundCard";
import { useFocusEffect } from "@react-navigation/native";
import { Context as AuthContext } from "../../auth/context/AuthContext";
import { LostFoundContext } from "../context/LostFoundContext";
import { categories, filterReports } from "../utils/lostFound";

const sand = "#f5f0e7";
const clay = "#d9c0af";
const tabs = ["مفقود", "معثور عليه"];

function pressFeedback({ pressed }) {
  return pressed && styles.pressed;
}

export default function LostFoundScreen({ navigation }) {
  const surface = useServiceTheme();
  const { fontScale } = useWindowDimensions();
  const [size, setSize] = useState({ width: 390, height: 720 });
  const availableWidth = size.width / fontScale;
  const narrow = availableWidth < 355;
  const short = size.height / fontScale < 480;
  const wideLandscape = short && availableWidth >= 610;
  const listRef = useRef(null);
  const [tab, setTab] = useState(0);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("الكل");
  const [showFilters, setShowFilters] = useState(false);
  const [trackWidth, setTrackWidth] = useState(0);
  const [tabProgress] = useState(() => new Animated.Value(0));
  const { state, watchReports } = useContext(LostFoundContext);
  const uid = useContext(AuthContext).state.user?.uid;
  const feed = state.public;
  const kind = tab === 0 ? "lost" : "found";
  const visibleReports = filterReports(feed.reports, kind, category, search, uid);

  const empty = !feed.loading && !feed.error && visibleReports.length === 0;
  const categorySelected = category !== "الكل";
  const placeholder = narrow ? "ابحث عن حيوان أو منطقة" : "ابحث عن حيوان، منطقة، أو وصف...";

  useFocusEffect(watchReports);

  function measureScreen(event) {
    const { width, height } = event.nativeEvent.layout;
    setSize({ width, height });
  }

  function selectTab(index) {
    listRef.current?.scrollTo({ y: 0, animated: false });
    setTab(index);
    Animated.timing(tabProgress, { toValue: index, duration: 220, useNativeDriver: true }).start();
  }

  const translateX = tabProgress.interpolate({ inputRange: [0, 1], outputRange: [0, trackWidth / 2] });

  return (
    <ServiceSurface edges={["top", "left", "right"]} style={styles.page}>
      <View style={[styles.content, narrow && styles.narrow]}
        onLayout={measureScreen}>
        <ScrollView ref={listRef} style={theme.fill} stickyHeaderIndices={short ? [] : [0]}
          keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" showsVerticalScrollIndicator={false}>
          <View style={[styles.controls, short ? surface.clear : surface.sticky]}>
            <View style={styles.header}>
              <Pressable accessibilityRole="button" accessibilityLabel="رجوع" onPress={() => navigation.goBack()}
                style={state => [styles.circle, styles.back, surface.control, pressFeedback(state)]}>
                <Icon name="back" color={colors.ink} />
              </Pressable>
              <Copy bold style={[theme.title, styles.title, surface.title, narrow && styles.smallTitle]}>المفقود والمعثور عليه</Copy>
              <Copy bold={false} style={styles.subtitle}>ساعد في إعادة الحيوانات لأهلها</Copy>
            </View>

            <View style={wideLandscape && styles.landscapeRow}>
              <View style={[styles.surface, styles.segments, surface.control, wideLandscape && styles.column]}>
                <View style={styles.track} onLayout={event => setTrackWidth(event.nativeEvent.layout.width)}>
                  <Animated.View style={[styles.slider, surface.active, { transform: [{ translateX }] }]} />
                  {tabs.map((item, index) => {
                    const selected = tab === index;
                    const color = selected ? colors.ink : colors.muted;
                    return (
                      <Pressable key={item} style={styles.segment} accessibilityRole="tab"
                        accessibilityState={{ selected }} onPress={() => selectTab(index)}>
                        <Copy bold style={{ color }}>{item}</Copy>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={[styles.searchRow, wideLandscape && styles.landscapeSearch]}>
                <Pressable accessibilityRole="button" accessibilityLabel="تصفية حسب نوع الحيوان"
                  accessibilityState={{ expanded: showFilters }} onPress={() => setShowFilters(!showFilters)}
                  style={state => [styles.surface, surface.control, styles.circle, categorySelected && styles.active, pressFeedback(state)]}>
                  <Icon name="filter" color={categorySelected ? colors.white : colors.ink} />
                </Pressable>
                <View style={[styles.surface, surface.control, styles.search]}>
                  <TextInput value={search} onChangeText={setSearch} returnKeyType="search"
                    style={[theme.text, styles.input]} placeholderTextColor={colors.muted}
                    accessibilityLabel="بحث" placeholder={placeholder} />
                  <Icon name="search" color={colors.muted} />
                </View>
              </View>
            </View>

            {showFilters && (
              <View style={styles.filters}>
                {categories.map(type => {
                  const selected = category === type;
                  return (
                    <Pressable key={type} accessibilityRole="button" accessibilityState={{ selected }}
                      style={[styles.chip, selected && styles.active]} onPress={() => setCategory(type)}>
                      <Copy bold={false} style={[styles.chipText, selected && theme.white]}>{type}</Copy>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </View>
          {visibleReports.map((report, index) => (
            <LostFoundCard key={report.id} report={report} index={index}
              onPress={() => navigation.navigate("LostFoundDetails", { id: report.id })} />
          ))}
          {feed.loading && <ActivityIndicator color={colors.green} />}
          {feed.error && <Copy style={styles.empty}>تعذّر تحميل الإعلانات. أعد فتح الصفحة للمحاولة مجددًا.</Copy>}
          {empty && (
            <Copy style={styles.empty}>لا توجد إعلانات مطابقة حاليًا</Copy>
          )}
        </ScrollView>

        <View style={[styles.actions, short && styles.shortActions]}>
          <Pressable accessibilityRole="button" onPress={() => navigation.navigate("MyLostFound")}
            style={state => [styles.surface, surface.control, styles.action, pressFeedback(state)]}>
            <Copy bold style={[styles.actionText, styles.secondary]}>بلاغاتي</Copy>
            <Icon name="reports" color={colors.ink} size={18} />
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => navigation.navigate("AddLostFound", { kind })}
            style={state => [theme.button, styles.action, styles.primary, pressFeedback(state)]}>
            <Copy bold style={[styles.actionText, theme.white]}>إضافة إعلان</Copy>
            <Icon name="plus" color={colors.white} />
          </Pressable>
        </View>
      </View>
    </ServiceSurface>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, ...ltr, backgroundColor: sand },
  content: { flex: 1, width: "100%", maxWidth: 680, alignSelf: "center", paddingHorizontal: 20 },
  narrow: { paddingHorizontal: 12 },
  controls: { backgroundColor: sand, paddingBottom: 8 },
  smallTitle: { fontSize: 20, lineHeight: 28 },
  surface: { backgroundColor: colors.white, borderRadius: 16 },
  header: { alignItems: "flex-end", paddingVertical: 14, paddingRight: 54 },
  title: { lineHeight: 35 },
  subtitle: { color: colors.muted, fontSize: 14, lineHeight: 21 },
  back: { position: "absolute", top: 15, right: 0, backgroundColor: "#e9d9cf" },
  circle: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  pressed: { opacity: 0.78, transform: [{ scale: 0.97 }] },
  landscapeRow: { flexDirection: "row-reverse", alignItems: "center", gap: 12 },
  column: { flex: 1 },
  landscapeSearch: { flex: 1.25, marginTop: 0, marginBottom: 0 },
  segments: { padding: 4, backgroundColor: "#f8f4ef" },
  track: { flexDirection: "row", minHeight: 39 },
  slider: { position: "absolute", left: 0, width: "50%", height: "100%", borderRadius: 13, backgroundColor: clay },
  segment: { flex: 1, justifyContent: "center", alignItems: "center" },
  searchRow: { flexDirection: "row", marginTop: 12, marginBottom: 4, gap: 10 },
  search: { flex: 1, flexDirection: "row", alignItems: "center", paddingHorizontal: 14, gap: 8 },
  input: { flex: 1, minWidth: 0, fontSize: 14, padding: 0, minHeight: 42, color: colors.ink },
  filters: { flexDirection: "row-reverse", flexWrap: "wrap", justifyContent: "center", paddingTop: 6, gap: 5 },
  chip: { borderRadius: 18, paddingVertical: 6, paddingHorizontal: 10, backgroundColor: colors.white },
  chipText: { fontSize: 13, color: colors.ink },
  active: { backgroundColor: colors.green },
  empty: { paddingVertical: 32, color: colors.muted },
  actions: { flexDirection: "row", gap: 11, paddingVertical: 12 },
  shortActions: { paddingVertical: 4 },
  actionText: { flexShrink: 1, textAlign: "right" },
  action: { flex: 1, minHeight: 48, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 },
  primary: { flex: 1.55, paddingHorizontal: 6 },
  secondary: { fontSize: 15, color: colors.ink },
});
