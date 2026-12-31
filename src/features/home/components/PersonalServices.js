import { useState } from "react";
import { Animated, Pressable, View, useWindowDimensions } from "react-native";
import Copy from "../../../shared/components/Copy";
import { ltr } from "../../../shared/theme/direction";
import { FrostedCard, HomeIcon, design, tone, type } from "./Surfaces";

const services = [
  ["AnimalReport", "الإبلاغ عن حيوان خطر", "warning"],
  ["Adoption", "التبني والرعاية", "heart"],
  ["Clinics", "العيادات البيطرية", "clinic"],
  ["LostFound", "المفقود و المعثور عليها", "search"],
  ["Stores", "متاجر الحيوانات", "store"],
];

// Use actual row offsets so wrapped text and changing rescue heights do
// not shift the reveal point. Scrolling only drives native animated values.
function Reveal({ children, scroll, origin, viewport, width }) {
  const [bounds, setBounds] = useState(null);
  let animation;
  if (scroll && viewport && origin != null && bounds?.height) {
    const start = origin + bounds.y - viewport;
    const inputRange = [
      start,
      start + Math.min(150, bounds.height + 60, viewport * 0.4),
    ];
    const interpolate = (outputRange) =>
      scroll.interpolate({ inputRange, outputRange, extrapolate: "clamp" });
    animation = {
      opacity: interpolate([0.68, 1]),
      transform: [{ translateY: interpolate([6, 0]) }],
    };
  }
  return (
    <Animated.View
      onLayout={(event) => setBounds(event.nativeEvent.layout)}
      style={[{ width }, animation]}
    >
      {children}
    </Animated.View>
  );
}

function ServiceCard({ item, navigation }) {
  const [route, title, icon] = item;
  const urgent = route === "AnimalReport";
  const color = urgent ? tone.danger : tone.forest;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={() => navigation.navigate(route)}
      style={({ pressed }) => ({
        opacity: pressed ? 0.78 : 1,
        transform: [{ scale: pressed ? 0.98 : 1 }],
      })}
    >
      <FrostedCard
        tint={urgent ? tone.warning : undefined}
        style={{
          padding: 14,
          minHeight: urgent ? 56 : 120,
          gap: 10,
          flexDirection: urgent ? "row-reverse" : "column",
          justifyContent: urgent ? "flex-start" : "space-between",
          alignItems: urgent ? "center" : "flex-end",
        }}
      >
        <HomeIcon name={icon} color={color} size={urgent ? 23 : 28} />
        <Copy
          bold
          style={[
            type.title,
            {
              width: urgent ? undefined : "100%",
              flexShrink: 1,
              color: urgent ? color : tone.ink,
            },
          ]}
        >
          {title}
        </Copy>
      </FrostedCard>
    </Pressable>
  );
}

export default function Services({ navigation, scroll, viewport }) {
  const [top, setTop] = useState(null);
  const [grid, setGrid] = useState(null);
  const { width, fontScale } = useWindowDimensions();
  return (
    <View
      onLayout={(event) => setTop(event.nativeEvent.layout.y)}
      style={{
        width: "100%",
        maxWidth: 600,
        alignSelf: "center",
        paddingHorizontal: design.gutter,
        gap: design.gap,
      }}
    >
      <Reveal scroll={scroll} origin={top} viewport={viewport} width="100%">
        <Copy bold style={type.section}>
          الخدمات الأساسية
        </Copy>
      </Reveal>
      <View
        onLayout={(event) => setGrid(event.nativeEvent.layout.y)}
        style={[
          ltr,
          {
            flexDirection: "row-reverse",
            flexWrap: "wrap",
            justifyContent: "space-between",
            rowGap: design.gap,
          },
        ]}
      >
        {services.map((item) => (
          <Reveal
            key={item[0]}
            scroll={scroll}
            viewport={viewport}
            origin={top == null || grid == null ? null : top + grid}
            width={
              item[0] === "AnimalReport" || width / fontScale < 285
                ? "100%"
                : "48%"
            }
          >
            <ServiceCard item={item} navigation={navigation} />
          </Reveal>
        ))}
      </View>
    </View>
  );
}
