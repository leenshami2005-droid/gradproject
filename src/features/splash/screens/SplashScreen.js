
import React, { useEffect, useRef } from "react";
import {
  View,
  StyleSheet,
  Animated,
  Easing,
  Dimensions,
} from "react-native";
import Svg, { Ellipse, Path } from "react-native-svg";
import { useFonts } from "expo-font";

import { Fredoka_700Bold } from "@expo-google-fonts/fredoka";
import { BalooBhaijaan2_700Bold } from "@expo-google-fonts/baloo-bhaijaan-2";
import { DMSans_400Regular } from "@expo-google-fonts/dm-sans";

const { width } = Dimensions.get("window");

const COLORS = {
  cocoa: "#50382f",
  cream: "#fff8e7",
  mango: "#f6c95d",
  coral: "#ff7259",
  pink: "#ffc7c0",
  mint: "#b8d9bf",
};

const AnimatedView = Animated.View;

// نفس AnimalMark الموجود في App.tsx الأصلي
function AnimalMark() {
  return (
    <Svg
      width="94"
      height="94"
      viewBox="0 0 120 120"
      fill="none"
    >
      <Ellipse
        cx="31"
        cy="46"
        rx="11"
        ry="15"
        rotation="-28"
        origin="31, 46"
        fill={COLORS.cocoa}
      />

      <Ellipse
        cx="50"
        cy="30"
        rx="11"
        ry="16"
        rotation="-8"
        origin="50, 30"
        fill={COLORS.cocoa}
      />

      <Ellipse
        cx="73"
        cy="31"
        rx="11"
        ry="16"
        rotation="10"
        origin="73, 31"
        fill={COLORS.coral}
      />

      <Ellipse
        cx="91"
        cy="48"
        rx="10.5"
        ry="14.5"
        rotation="29"
        origin="91, 48"
        fill={COLORS.cocoa}
      />

      <Path
        d="M27 91c3-14 16-31 34-31 17 0 30 17 33 31 2 9-5 15-14 12-7-3-12-6-19-6s-13 4-20 6c-9 3-16-3-14-12Z"
        fill={COLORS.cocoa}
      />
    </Svg>
  );
}

// مسارات الموجات نفسها من ملف CSS الأصلي
function BackgroundWaves({ translateX, opacity }) {
  return (
    <AnimatedView
      pointerEvents="none"
      style={[
        styles.backgroundWaves,
        {
          opacity,
          transform: [{ translateX }],
        },
      ]}
    >
      <Svg
        width={width * 1.25}
        height="100%"
        viewBox="0 0 360 530"
        preserveAspectRatio="none"
      >
        <Path
          d="M-70 186C-5 132 46 235 111 181s118 44 183-10 112 28 146-5"
          stroke={COLORS.pink}
          strokeWidth="15"
          strokeLinecap="round"
          opacity="0.42"
          fill="none"
        />

        <Path
          d="M-82 225C-17 171 34 274 99 220s118 44 183-10 112 28 146-5"
          stroke={COLORS.mango}
          strokeWidth="15"
          strokeLinecap="round"
          opacity="0.24"
          fill="none"
        />

        <Path
          d="M-60 266C5 212 56 315 121 261s118 44 183-10 112 28 146-5"
          stroke={COLORS.mint}
          strokeWidth="15"
          strokeLinecap="round"
          opacity="0.34"
          fill="none"
        />
      </Svg>
    </AnimatedView>
  );
}

// طبعة قدم بنفس شكل الكف الأصلي في الشعار
function PawStep({ style }) {
  return (
    <AnimatedView style={[styles.paw, style]}>
      <Svg width="34" height="34" viewBox="0 0 120 120" fill="none">
        <Ellipse
          cx="31"
          cy="46"
          rx="11"
          ry="15"
          rotation="-28"
          origin="31, 46"
          fill={COLORS.cocoa}
        />

        <Ellipse
          cx="50"
          cy="30"
          rx="11"
          ry="16"
          rotation="-8"
          origin="50, 30"
          fill={COLORS.cocoa}
        />

        <Ellipse
          cx="73"
          cy="31"
          rx="11"
          ry="16"
          rotation="10"
          origin="73, 31"
          fill={COLORS.cocoa}
        />

        <Ellipse
          cx="91"
          cy="48"
          rx="10.5"
          ry="14.5"
          rotation="29"
          origin="91, 48"
          fill={COLORS.cocoa}
        />

        <Path
          d="M27 91c3-14 16-31 34-31 17 0 30 17 33 31 2 9-5 15-14 12-7-3-12-6-19-6s-13 4-20 6c-9 3-16-3-14-12Z"
          fill={COLORS.cocoa}
        />
      </Svg>
    </AnimatedView>
  );
}

function useSplashValue(initialValue) {
  // eslint-disable-next-line react-hooks/refs -- Return the stable animation object, not its changing numeric value.
  return useRef(new Animated.Value(initialValue)).current;
}

export default function SplashScreen({ onFinish }) {
  const [fontsLoaded, fontError] = useFonts({
    Fredoka: Fredoka_700Bold,
    Baloo: BalooBhaijaan2_700Bold,
    DMSans: DMSans_400Regular,
  });

  useEffect(() => {
    if (fontError) onFinish?.();
  }, [fontError, onFinish]);

  const topWave = useSplashValue(0);
  const bottomWave = useSplashValue(0);

  const paw1 = useSplashValue(0);
  const paw2 = useSplashValue(0);
  const paw3 = useSplashValue(0);

  const logo = useSplashValue(0);
  const logoFloat = useSplashValue(0);

  const latinText = useSplashValue(0);
  const arabicText = useSplashValue(0);
  const tagline = useSplashValue(0);

  const waveDrift = useSplashValue(0);

  useEffect(() => {
    if (!fontsLoaded) return;

    const showPaw = (value, delay) =>
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(value, {
          toValue: 1,
          duration: 560,
          easing: Easing.out(Easing.back(1.4)),
          useNativeDriver: true,
        }),
      ]);

    const intro = Animated.sequence([
      // الموجات تدخل أولًا
      Animated.parallel([
        Animated.timing(topWave, {
          toValue: 1,
          duration: 800,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(bottomWave, {
          toValue: 1,
          duration: 800,
          delay: 120,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),

      // آثار الأقدام تظهر واحدة تلو الأخرى
      Animated.parallel([
        showPaw(paw1, 0),
        showPaw(paw2, 170),
        showPaw(paw3, 340),
      ]),

      // ظهور الشعار بعد آثار الأقدام
      Animated.timing(logo, {
        toValue: 1,
        duration: 720,
        easing: Easing.out(Easing.back(1.35)),
        useNativeDriver: true,
      }),

      // الكتابة تظهر بالتتابع
      Animated.sequence([
        Animated.timing(latinText, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(arabicText, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(tagline, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
      ]),

      // إبقاء الشاشة ظاهرة 1.5 ثانية بعد اكتمال الأنيميشن
      Animated.delay(1500),
    ]);

    intro.start(({ finished }) => {
      if (finished) {
        onFinish?.();
      }
    });

    // حركة خفيفة مستمرة للموجات
    const drift = Animated.loop(
      Animated.sequence([
        Animated.timing(waveDrift, {
          toValue: 1,
          duration: 3500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(waveDrift, {
          toValue: 0,
          duration: 3500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );

    drift.start();

    // حركة خفيفة للشعار بعد ظهوره
    const float = Animated.loop(
      Animated.sequence([
        Animated.timing(logoFloat, {
          toValue: 1,
          duration: 1100,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(logoFloat, {
          toValue: 0,
          duration: 1100,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );

    float.start();

    return () => {
      intro.stop();
      drift.stop();
      float.stop();
    };
  }, [
    fontsLoaded,
    topWave,
    bottomWave,
    paw1,
    paw2,
    paw3,
    logo,
    logoFloat,
    latinText,
    arabicText,
    tagline,
    waveDrift,
    onFinish,
  ]);

  if (!fontsLoaded) {
    return <View style={styles.container} />;
  }

  const pawStyle = (value) => ({
    opacity: value.interpolate({
      inputRange: [0, 1],
      outputRange: [0, 0.16],
    }),
    transform: [
      {
        translateY: value.interpolate({
          inputRange: [0, 0.55, 1],
          outputRange: [12, -3, 0],
        }),
      },
      {
        scale: value.interpolate({
          inputRange: [0, 0.55, 1],
          outputRange: [0.3, 1.15, 1],
        }),
      },
    ],
  });

  const logoStyle = {
    opacity: logo,
    transform: [
      {
        translateY: logo.interpolate({
          inputRange: [0, 0.7, 1],
          outputRange: [34, -5, 0],
        }),
      },
      {
        scale: logo.interpolate({
          inputRange: [0, 0.7, 1],
          outputRange: [0.55, 1.05, 1],
        }),
      },
      {
        rotate: logo.interpolate({
          inputRange: [0, 0.7, 1],
          outputRange: ["-9deg", "2deg", "0deg"],
        }),
      },
    ],
  };

  const textStyle = (value) => ({
    opacity: value,
    transform: [
      {
        translateY: value.interpolate({
          inputRange: [0, 1],
          outputRange: [13, 0],
        }),
      },
    ],
  });

  const driftX = waveDrift.interpolate({
    inputRange: [0, 1],
    outputRange: [-12, 12],
  });

  return (
    <View style={styles.container}>
      {/* الموجات المتحركة بالخلفية */}
      <BackgroundWaves
        translateX={driftX}
        opacity={1}
      />

      {/* الموجة العلوية */}
      <AnimatedView
        style={[
          styles.wave,
          styles.topWave,
          {
            transform: [
              {
                translateX: topWave.interpolate({
                  inputRange: [0, 1],
                  outputRange: [80, 0],
                }),
              },
              {
                translateY: topWave.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-45, 0],
                }),
              },
              {
                rotate: topWave.interpolate({
                  inputRange: [0, 1],
                  outputRange: ["-12deg", "0deg"],
                }),
              },
            ],
          },
        ]}
      />

      {/* الموجة السفلية */}
      <AnimatedView
        style={[
          styles.wave,
          styles.bottomWave,
          {
            borderColor: COLORS.mint,
            transform: [
              {
                translateX: bottomWave.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-80, 0],
                }),
              },
              {
                translateY: bottomWave.interpolate({
                  inputRange: [0, 1],
                  outputRange: [55, 0],
                }),
              },
              {
                rotate: bottomWave.interpolate({
                  inputRange: [0, 1],
                  outputRange: ["14deg", "0deg"],
                }),
              },
            ],
          },
        ]}
      />

      {/* آثار الأقدام */}
      <View style={styles.pawTrail} pointerEvents="none">
        <PawStep style={[styles.pawOne, pawStyle(paw1)]} />
        <PawStep style={[styles.pawTwo, pawStyle(paw2)]} />
        <PawStep style={[styles.pawThree, pawStyle(paw3)]} />
      </View>

      {/* الشعار والكتابة */}
      <View style={styles.brand}>
        <AnimatedView style={[styles.logoBox, logoStyle]}>
          <AnimatedView
            style={{
              transform: [
                {
                  translateY: logoFloat.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-2, 3],
                  }),
                },
                {
                  rotate: logoFloat.interpolate({
                    inputRange: [0, 1],
                    outputRange: ["-2deg", "2deg"],
                  }),
                },
              ],
            }}
          >
            <AnimalMark />
          </AnimatedView>
        </AnimatedView>

        <Animated.Text
          style={[styles.latin, textStyle(latinText)]}
        >
          RIFQ
        </Animated.Text>

        <Animated.Text
          style={[styles.arabic, textStyle(arabicText)]}
        >
          رفق
        </Animated.Text>

        <Animated.Text
          style={[styles.tagline, textStyle(tagline)]}
        >
          Every friend starts with hello.
        </Animated.Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.cream,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },

  backgroundWaves: {
    position: "absolute",
    top: 0,
    left: "-12%",
    width: "125%",
    height: "100%",
  },

  wave: {
    position: "absolute",
    width: 230,
    height: 100,
    borderWidth: 24,
    borderColor: COLORS.mango,
    borderRadius: 100,
  },

  topWave: {
    top: -58,
    right: -94,
  },

  bottomWave: {
    bottom: -70,
    left: -105,
  },

  pawTrail: {
    position: "absolute",
    top: 105,
    left: 39,
    width: 72,
    height: 95,
    transform: [{ rotate: "-24deg" }],
  },

  paw: {
    position: "absolute",
    width: 34,
    height: 34,
  },

  pawOne: {
    bottom: 0,
    left: 4,
  },

  pawTwo: {
    bottom: 34,
    left: 30,
  },

  pawThree: {
    right: 2,
    bottom: 68,
  },

  brand: {
    alignItems: "center",
    zIndex: 2,
  },

  logoBox: {
    width: 138,
    height: 138,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: COLORS.cocoa,
    borderRadius: 44,
    backgroundColor: COLORS.mango,
    shadowColor: COLORS.cocoa,
    shadowOffset: { width: 5, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 5,
  },

  latin: {
    marginTop: 18,
    color: COLORS.cocoa,
    fontFamily: "Fredoka",
    fontSize: 38,
    letterSpacing: 4.5,
  },

  arabic: {
    color: COLORS.cocoa,
    fontFamily: "Baloo",
    fontSize: 25,
  },

  tagline: {
    marginTop: 6,
    color: "#806a60",
    fontFamily: "DMSans",
    fontSize: 9,
  },
});
