import { memo, useEffect, useState } from "react";
import { Animated, Easing, Platform, StyleSheet, View } from "react-native";
import Svg, { Circle, Ellipse, G, Path } from "react-native-svg";
import { ltr } from "../../shared/theme/direction";

const ink = "#574237",
  ginger = "#eaaa6d",
  ivory = "#fff6de",
  clay = "#c26853";
const pen = { stroke: ink, strokeWidth: 1.65, strokeLinejoin: "round", strokeLinecap: "round" };
export function useCycle(active, duration) {
  const [time] = useState(() => new Animated.Value(0));
  useEffect(() => {
    time.setValue(0);
    if (!active) return;
    const loop = Animated.loop(
      Animated.timing(time, {
        toValue: 1,
        duration,
        easing: Easing.linear,
        useNativeDriver: Platform.OS !== "web",
        isInteraction: false,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [active, duration, time]);
  return time;
}
const track = (time, inputRange, outputRange) => time.interpolate({ inputRange, outputRange });

function Cat({ active }) {
  const t = useCycle(active, 6800);
  const beats = [0, 0.18, 0.23, 0.36, 0.4, 0.44, 0.56, 0.62, 0.72, 0.78, 0.84, 1];
  const drop = track(t, beats, [0, 0, 5, 65, 71, 67, 67, 56, 31, 34, 0, 0]);
  const paw = track(t, beats, [0, 0, 2, 4, 3, 3, 3, 1, -2, 2, -2, 0]);
  const blink = track(t, [0, 0.12, 0.135, 0.154, 0.64, 0.655, 0.675, 1], [1, 1, 0.1, 1, 1, 0.1, 1, 1]);
  return (
    <View style={{ position: "absolute", end: 0, top: -39, width: 89, height: 156 }}>
      <Svg width={89} height={48} viewBox="0 0 89 48">
        <G {...pen}>
          <Path d="M23 37Q6 38 5 23Q5 15 10 18C13 20 10 30 24 29" fill={ginger} />
          <Path d="M14 37C14 12 47 10 57 34L57 39L15 39Z" fill={ginger} />
          <Path d="M24 20l2 6m5-8 1 5" fill="none" />
          <Path d="M38 21L37 5Q37 2 48 10Q55 8 61 11L70 5Q73 5 70 22C78 41 35 45 38 21Z" fill={ginger} />
          <Path d="M41 15l-1-7 6 5m18 1 5-5-1 8" stroke="none" fill="#dc8575" />
          <Path d="M50 11l1 4m5-5v4m4-2-1 3" fill="none" />
          <Path d="M46 32Q53 22 64 31Q57 42 46 32" fill={ivory} stroke="none" />
          <Path
            d="M53 27l2 2 2-2zM55 29q-3 5-5 1m5-1q2 5 5 1M44 26l-9-1m9 4-8 2m29-5 9-1m-9 4 7 2"
            fill="none"
            strokeWidth={1.15}
          />
          <Path d="M35 35Q41 32 44 39C46 47 32 48 32 41Q32 37 35 35Z" fill={ivory} />
          <Path d="M36 41v3m4-3v3" strokeWidth={1} />
        </G>
      </Svg>
      <Animated.View style={{ position: "absolute", start: 46, top: 20, transform: [{ scaleY: blink }] }}>
        <Svg width={19} height={6}>
          <Ellipse cx={3} cy={3} rx={1.7} ry={2.5} fill={ink} />
          <Ellipse cx={16} cy={3} rx={1.7} ry={2.5} fill={ink} />
        </Svg>
      </Animated.View>
      {/* The clip starts at the paw. The ball and the loose end travel together. */}
      <View style={{ position: "absolute", end: 0, top: 37, width: 24, height: 119, overflow: "hidden" }}>
        <Animated.View style={{ transform: [{ translateY: drop }], top: -65 }}>
          <Svg width={24} height={112}>
            <Path d="M12 0Q10 28 12 55T12 93" fill="none" stroke={clay} strokeWidth={1.5} />
            <Circle cx={12} cy={100} r={9} fill="#e99983" stroke={ink} strokeWidth={1.4} />
            <Path
              d="M5 94q8 1 14 11M4 98q6 0 12 10M7 107q0-4 3-6m3-4 6-3m-3 6 5-2"
              stroke="#a64d42"
              fill="none"
              strokeWidth={1.25}
            />
          </Svg>
        </Animated.View>
      </View>
      <Animated.View style={{ position: "absolute", end: 6, top: 28, transform: [{ translateY: paw }] }}>
        <Svg width={23} height={18}>
          <Path {...pen} fill={ivory} d="M1 1Q8 1 12 5C24 5 24 17 15 16Q9 15 1 8" />
          <Path d="M14 12v3m4-4v4" stroke={ink} />
        </Svg>
      </Animated.View>
    </View>
  );
}

function Dog({ active }) {
  const breath = useCycle(active, 3700),
    wag = useCycle(active, 9400);
  return (
    <View style={{ position: "absolute", start: 3, top: 0, width: 79, height: 40 }}>
      <Animated.View
        style={{
          position: "absolute",
          start: 0,
          top: 8,
          transform: [
            {
              rotate: track(
                wag,
                [0, 0.63, 0.68, 0.72, 0.76, 0.8, 1],
                ["0deg", "0deg", "-21deg", "6deg", "-14deg", "0deg", "0deg"],
              ),
            },
          ],
        }}
      >
        <Svg width={30} height={29}>
          <Path {...pen} fill="#c68a5b" d="M25 19Q10 23 7 8C6 1 1 4 2 11Q4 28 24 25Z" />
        </Svg>
      </Animated.View>
      <Animated.View
        style={{
          position: "absolute",
          start: 12,
          top: 6,
          transform: [{ scaleY: track(breath, [0, 0.45, 0.55, 1], [0.94, 1.06, 1.06, 0.94]) }],
        }}
      >
        <Svg width={47} height={32}>
          <Path {...pen} d="M3 26C-3-1 35-7 43 21Q44 31 28 29H10Q4 29 3 26Z" fill="#eab87b" />
          <Path d="M11 26Q10 17 19 18T26 26M16 26h6" fill="none" {...pen} />
        </Svg>
      </Animated.View>
      <Svg width={79} height={40} style={{position:"absolute",top:0,start:0}}>
        <G {...pen}>
          <Path d="M38 29Q40 9 55 11Q70 12 70 27Q80 36 59 36H38Q30 34 38 29Z" fill={ivory} />
          <Path d="M50 13C34 3 27 31 39 31Q48 32 50 13Z" fill="#b67951" />
          <Path d="M51 23q4 4 7 0m5-1q2 3 5 0" fill="none" />
          <Path d="M61 28q4-3 6 0l-3 2z" fill={ink} />
          <Path d="M41 35q8-9 14 0m-9-1v2" fill={ivory} />
        </G>
      </Svg>
    </View>
  );
}

function Turtle({ active, width }) {
  const crawl = useCycle(active, 23600),
    step = useCycle(active, 1350);
  const x = track(crawl, [0, 0.47, 0.5, 0.97, 1], [0, width, width, 0, 0]);
  const turn = track(crawl, [0, 0.47, 0.5, 0.97, 1], [1, 1, -1, -1, 1]);
  const foot = track(step, [0, 0.5, 1], [-2, 2, -2]);
  return (
    <Animated.View
      style={{ position: "absolute", start: 89, top: 6, transform: [{ translateX: x }, { scaleX: turn }] }}
    >
      {[8, 23].map((start, i) => (
        <Animated.View
          key={start}
          style={{
            position: "absolute",
            start,
            top: 16,
            transform: [{ translateX: i ? foot : Animated.multiply(foot, -1) }],
          }}
        >
          <Svg width={11} height={10}>
            <Path {...pen} d="M2 1L1 7Q6 10 9 7L7 1Z" fill="#a6bd83" />
          </Svg>
        </Animated.View>
      ))}
      <Animated.View
        style={{
          position: "absolute",
          start: 27,
          top: 5,
          transform: [{ translateY: track(step, [0, 0.5, 1], [0, 1.6, 0]) }],
        }}
      >
        <Svg width={19} height={18}>
          <Path {...pen} fill="#c1cf90" d="M1 9C3-2 17-1 17 8Q18 16 7 15L2 17Z" />
          <Circle cx={11} cy={7} r={1.3} fill={ink} />
          <Path d="M12 11q2 2 5-1" stroke={ink} fill="none" />
        </Svg>
      </Animated.View>
      <Svg width={35} height={24}>
        <Path {...pen} fill="#759673" d="M2 18C4-3 30-3 33 18Q19 24 2 18Z" />
        <Path
          d="M10 6l5 5-2 8m2-8 7-1 3 9m-3-9 3-5M3 16q14 4 29 0"
          fill="none"
          stroke="#493f32"
          strokeWidth={1.25}
        />
      </Svg>
    </Animated.View>
  );
}

export const Animals = memo(function Animals({ active }) {
  const [width, setWidth] = useState(0);
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, ltr]}
    >
      <Cat active={active} />
      <View
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        style={{ position: "absolute", start: 18, end: 24, bottom: -35, height: 40 }}
      >
        <Dog active={active} />
        <Turtle active={active} width={Math.max(0, width - 141)} />
      </View>
    </View>
  );
});
