import { createViewport } from "./visibility";
import { useMemo, useState, useSyncExternalStore } from "react";
import { Animated, Platform, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useIsFocused } from "@react-navigation/native";
import Copy from "../../shared/components/Copy";
import LineIcon from "../../shared/components/LineIcon";
import { styles as s, colors } from "../../shared/theme/rifqTheme";
import Snapshot from "./Snapshot";
import { Columns, Trend, Donut, Participation, useMotion, useProgress } from "./Charts";

const sections = [
  ["أثرنا معاً", "إنجازات مجتمع رفق", colors.paper, Columns],
  ["أثرنا يكبر كل يوم", "مجموع النتائج المؤكدة تراكميًا", "#e1ebdc", Trend],
  ["مجتمع يستجيب", "", "#f8e4bf", Donut],
  ["قوة المجتمع", "معاً نصنع حياة أفضل للحيوانات", "#f7ded4", Participation],
];
function Chapter({
  index,
  height,
  top,
  size,
  measure,
  offset,
  tracker,
  viewportHeight,
  reduce,
  data,
  width,
}) {
  const [title, subtitle, , Chart] = sections[index];
  const active = useSyncExternalStore(tracker.subscribe, () =>
    tracker.visible(top, size, viewportHeight, 0.32),
  );
  const p = useProgress(active, reduce);
  const motion = useMemo(() => {
    if (reduce !== false || top == null) return {};
    const range = [top - viewportHeight, top, top + size];
    const interpolate = (outputRange) =>
      offset.interpolate({ inputRange: range, outputRange, extrapolate: "clamp" });
    return { opacity: interpolate([0.86, 1, 0.86]) };
  }, [offset, top, size, viewportHeight, reduce]);
  const note = [
    data.trend.length
      ? "كل عمود نتيجة مكتملة في فئته. الإنقاذ ولمّ الشمل يتطلبان تأكيد الطرفين."
      : "كل أثر يبدأ بخطوة",
    "من اليسار إلى اليمين يتراكم عدد النتائج بمرور الوقت، وقد يستفيد الحيوان أكثر من مرة.",
    data.rate == null ? "" : "الأخضر هو نسبة البلاغات المؤهلة التي تلقّت عرض مساعدة واحدًا على الأقل.",
    "نحسب كل مساعد مرة واحدة، وكل مساعدة مؤكدة له في بلاغ مختلف مساهمة مستقلة.",
  ][index];
  return (
    <Animated.View onLayout={measure} style={[{ minHeight: height, justifyContent: "center" }, motion]}>
      <View
        style={[
          s.content,
          {
            gap: height > 600 ? 26 : 12,
          },
        ]}
      >
        <View style={{ alignItems: "center" }}>
          <LineIcon name="paw" size={30} />
          <Copy bold accessibilityRole="header" style={[s.center, { fontSize: 33, color: colors.green }]}>
            {title}
          </Copy>
          {!!subtitle && <Copy style={[s.center, { fontSize: 19 }]}>{subtitle}</Copy>}
        </View>
        <Chart
          data={data}
          p={p}
          large
          publicStory
          height={Math.min(320, height * 0.37)}
          size={Math.min(width * 0.76, height * 0.48, 310)}
        />
        {!!note && <Copy style={[s.center, s.muted]}>{note}</Copy>}
        <View style={{ flexDirection: "row", gap: 6, alignSelf: "center" }}>
          {sections.map(([name], i) => (
            <View
              key={name}
              style={{
                width: i === index ? 24 : 6,
                height: 6,
                borderRadius: 5,
                backgroundColor: i === index ? colors.green : "#b8ac96",
              }}
            />
          ))}
        </View>
      </View>
    </Animated.View>
  );
}

function Story({ navigation }) {
  const insets = useSafeAreaInsets();
  const [offset] = useState(() => new Animated.Value(0));
  const [chapters, setChapters] = useState([]);
  const [layout, setLayout] = useState({});
  const reduce = useMotion();
  const height = Math.max(540, layout.height || 0);
  const [tracker] = useState(createViewport);
  const scroll = useMemo(
    () =>
      Animated.event([{ nativeEvent: { contentOffset: { y: offset } } }], {
        useNativeDriver: Platform.OS !== "web",
        listener: (e) => tracker.update(e.nativeEvent.contentOffset.y),
      }),
    [offset, tracker],
  );
  return (
    <View
      style={[
        s.page,
        {
          paddingTop: insets.top,
          paddingBottom: insets.bottom,
          paddingHorizontal: Math.max(insets.left, insets.right),
        },
      ]}
    >
      {reduce === false &&
        sections.slice(1).map(([title, , backgroundColor], i) => (
          <Animated.View
            pointerEvents="none"
            key={title}
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor,
                opacity: offset.interpolate({
                  inputRange: [
                    chapters[i]?.y ?? i * height,
                    (chapters[i]?.y ?? i * height) + (chapters[i]?.height || height),
                  ],
                  outputRange: [0, 1],
                  extrapolate: "clamp",
                }),
              },
            ]}
          />
        ))}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="رجوع"
        onPress={navigation.goBack}
        style={[s.row, { paddingHorizontal: 18, minHeight: 44, alignSelf: "flex-start" }]}
      >
        <LineIcon name="back" />
      </Pressable>
      <Snapshot path="impact/public">
        {(data) => (
          <View style={{ flex: 1 }} onLayout={(e) => setLayout(e.nativeEvent.layout)}>
            {!!layout.height && reduce !== null && (
              <Animated.ScrollView
                onScroll={scroll}
                scrollEventThrottle={16}
                showsVerticalScrollIndicator={false}
              >
                {sections.map(([title], i) => (
                  <Chapter
                    key={title}
                    data={data}
                    index={i}
                    top={chapters[i]?.y}
                    size={chapters[i]?.height}
                    measure={({ nativeEvent: { layout: box } }) => {
                      setChapters((previous) => {
                        const next = previous.slice();
                        next[i] = box;
                        return next;
                      });
                    }}
                    height={height}
                    width={layout.width}
                    offset={offset}
                    tracker={tracker}
                    viewportHeight={layout.height}
                    reduce={reduce}
                  />
                ))}
              </Animated.ScrollView>
            )}
          </View>
        )}
      </Snapshot>
    </View>
  );
}

export default function ImpactScreen({ navigation }) {
  const focused = useIsFocused();
  return focused ? <Story navigation={navigation} /> : null;
}
