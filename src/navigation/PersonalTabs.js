import { Pressable, View } from "react-native";
import {
  FrostedCard,
  HomeIcon,
  tone,
  type,
} from "../features/home/components/Surfaces";
import { ltr } from "../shared/theme/direction";
import Copy from "../shared/components/Copy";

const tabIcons = {
  Dashboard: "Homescreen", Statistics: "chart", Review: "shield", AdminAccount: "account",
  VetHome: "Homescreen", RescuerHome: "Homescreen", Community: "communityposts", Account: "account",
};

export default function PersonalTabs({
  state,
  descriptors,
  navigation,
  insets,
}) {
  return (
    <View
      style={{
        backgroundColor: tone.ivory,
        paddingTop: 5,
        paddingBottom: Math.max(8, insets.bottom),
        paddingLeft: 12 + insets.left,
        paddingRight: 12 + insets.right,
      }}
    >
      <FrostedCard
        radius={26}
        tint={tone.sage}
        style={[ltr, { flexDirection: "row-reverse", padding: 4 }]}
      >
        {state.routes.map((route, index) => {
          const selected = state.index === index;
          const color = selected ? tone.forest : tone.ink;
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              onLongPress={() =>
                navigation.emit({ type: "tabLongPress", target: route.key })
              }
              onPress={() => {
                const event = navigation.emit({
                  type: "tabPress",
                  target: route.key,
                  canPreventDefault: true,
                });
                if (!selected && !event.defaultPrevented)
                  navigation.navigate(route.name);
              }}
              style={({ pressed }) => ({
                flex: 1,
                minWidth: 0,
                minHeight: 53,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: selected ? tone.ivory : "transparent",
                borderRadius: 22,
                opacity: pressed ? 0.75 : 1,
              })}
            >
              <HomeIcon name={tabIcons[route.name] || route.name} size={21} color={color} />
              <Copy
                numberOfLines={1} adjustsFontSizeToFit bold={selected}
                style={[type.caption, { textAlign: "center", color }]}
              >
                {descriptors[route.key].options.title}
              </Copy>
            </Pressable>
          );
        })}
      </FrostedCard>
    </View>
  );
}
