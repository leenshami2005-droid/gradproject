import { useContext, useState } from "react";
import { Animated, Platform, Pressable, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Context as AuthContext } from "../../auth/context/AuthContext";
import RescueSection from "../../sos/components/RescueSection";
import Services from "../components/PersonalServices";
import {
  AtmosphericBackground,
  HomeIcon,
  design,
  tone,
  type,
} from "../components/Surfaces";
import Copy from "../../../shared/components/Copy";
import { ltr } from "../../../shared/theme/direction";
import { useMotion } from "../../../shared/hooks/useMotion";
import ProfilePhoto from "../../veterinarian/components/ProfilePhoto";

const row = { ...ltr, flexDirection: "row", alignItems: "center" };
export function PersonalHome({
  navigation,
  profile,
  user,
  nameSaveFailed,
  children,
}) {
  const [y] = useState(() => new Animated.Value(0));
  const motion = useMotion() === false;
  const shift = (end, a, b) =>
    y.interpolate({
      inputRange: [0, end],
      outputRange: [a, b],
      extrapolate: "clamp",
    });
  const [viewport, setViewport] = useState(0);
  const header = (
    <>
      <Animated.View
        style={[
          row,
          motion && { opacity: shift(114, 1, 0.48) },
          {
            justifyContent: "space-between",
            paddingHorizontal: design.gutter,
            paddingVertical: 8,
          },
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="حسابي"
          onPress={() => navigation.navigate("account")}
        >
          <ProfilePhoto
            uri={user?.photoURL}
            name={profile?.name || "رفق"}
            size={44}
          />
        </Pressable>
        <View style={[row, { gap: 6 }]}>
          <HomeIcon name="paw" size={21} />
          <Copy bold style={[type.hero, { color: tone.forest }]}>
            رفق
          </Copy>
        </View>
      </Animated.View>
      {nameSaveFailed && (
        <Copy style={[type.body, { padding: 18 }]}>
          تم إنشاء حسابك، لكن تعذّر حفظ اسمك. يمكنك إضافته من صفحة الحساب.
        </Copy>
      )}
    </>
  );
  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={{ flex: 1, backgroundColor: tone.ivory }}
    >
      <AtmosphericBackground />
      <View style={{ flex: 1 }}>
        <Animated.ScrollView
          style={{ flex: 1 }}
          onLayout={(event) => setViewport(event.nativeEvent.layout.height)}
          showsVerticalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={
            motion
              ? Animated.event([{ nativeEvent: { contentOffset: { y } } }], {
                  useNativeDriver: Platform.OS !== "web",
                })
              : undefined
          }
          contentContainerStyle={{
            width: "100%",
            alignSelf: "center",
            // The tab bar already reserves the inset. Clear the 56pt paw and its 12pt offset.
            paddingBottom: 80,
          }}
        >
          <Animated.View
            style={
              motion && {
                opacity: shift(420, 1, 0.91),
              }
            }
          >
            {typeof children === "function" ? (
              children(motion ? shift(460, 1, 0.955) : 1, header)
            ) : (
              <>
                {header}
                {children}
              </>
            )}
          </Animated.View>
          <Services
            navigation={navigation}
            scroll={motion ? y : null}
            viewport={viewport}
          />
        </Animated.ScrollView>
      </View>
    </SafeAreaView>
  );
}
export default function HomeScreen({ navigation }) {
  const {
    state: { user, profile, nameSaveFailed },
  } = useContext(AuthContext);
  return (
    <PersonalHome {...{ navigation, user, profile, nameSaveFailed }}>
      {(scale, header) => (
        <RescueSection
          personal
          navigation={navigation}
          heroScale={scale}
          header={header}
        />
      )}
    </PersonalHome>
  );
}
