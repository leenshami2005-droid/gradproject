import { AdminLayout } from "../../shared/theme/AdminLayout";
import { useContext, useEffect, useState, useMemo, useRef } from "react";
import { View } from "react-native";
import Svg, { Circle, Path, Defs, LinearGradient, Stop, ClipPath, Rect } from "react-native-svg";
import Copy from "../../shared/components/Copy";
import LineIcon from "../../shared/components/LineIcon";
import { colors, styles as s } from "../../shared/theme/rifqTheme";
import { ltr } from "../../shared/theme/direction";
import { outcomes, groups } from "./metrics";

export const labels = ["الإنقاذ الناجح", "الرعاية البيطرية", "التبني الناجح", "لمّ الشمل"];
const palette = [colors.green, "#c26449", "#be8a37", "#547f88"];
const row = { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-around" };
const center = { alignItems: "center", justifyContent: "center" };

export { useMotion } from "../../shared/hooks/useMotion";

export function useProgress(active, reduce) {
  const [value, set] = useState(0);
  const elapsed = useRef(0);
  useEffect(() => {
    if (!active || reduce === null || elapsed.current >= 1350) return;
    if (reduce) {
      const id = requestAnimationFrame(() => {
        elapsed.current = 1350;
        set(1);
      });
      return () => cancelAnimationFrame(id);
    }
    let frame, previous;
    function tick(now) {
      // Pause outside the viewport. A suspended app must not consume the remaining duration.
      elapsed.current += previous == null ? 0 : Math.max(0, Math.min(48, now - previous));
      previous = now;
      const t = Math.min(1, elapsed.current / 1350);
      set(1 - (1 - t) ** 2);
      if (t < 1) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [active, reduce]);
  return reduce ? 1 : value;
}

export function Counter({ value, p, format, size = 28 }) {
  const n = value * p;
  const seconds = Math.round(n / 1000);
  const text =
    value == null
      ? "—"
      : format === "rate"
        ? Number(n.toFixed(1)) + "%"
        : format === "average"
          ? Math.floor(seconds / 60) + " د " + (seconds % 60) + " ث"
          : String(Math.round(n));
  return (
    <Copy
      bold
      numberOfLines={1}
      adjustsFontSizeToFit
      style={[s.center, { fontSize: size, color: colors.green }]}
    >
      {text}
    </Copy>
  );
}

export function Columns({ data, p, height = 130 }) {
  const max = Math.max(1, ...outcomes.map((k) => data[k]));
  return (
    <View style={row}>
      {outcomes.map((k, i) => (
        <View key={k} style={[s.fill, center]}>
          <Counter value={data[k]} p={p} size={height > 160 ? 26 : 20} />
          <View
            style={{
              width: "65%",
              maxWidth: 72,
              height: (p * height * data[k]) / max,
              backgroundColor: palette[i],
              borderRadius: 13,
            }}
          />
          <View style={{ width: "100%", height: 1, backgroundColor: colors.line, marginVertical: 7 }} />
          <Copy bold style={[s.center, { fontSize: 14, minHeight: 52 }]}>
            {labels[i].replace(" ", "\n")}
          </Copy>
        </View>
      ))}
    </View>
  );
}
export function Trend({ data, p }) {
  const series = data.trend;
  const { path, length } = useMemo(() => {
    if (!series.length) return { path: "", length: 0 };
    const start = Date.parse(series[0][0]),
      end = Date.parse(series.at(-1)[0]);
    let length = 0,
      previousX = 0,
      previousY = 0;
    const path = series
      .map(([date, count], i) => {
        const x = 10 + (280 * (Date.parse(date) - start)) / (end - start || 1);
        const y = 155 - (136 * count) / series.at(-1)[1];
        if (i) length += Math.hypot(x - previousX, y - previousY);
        previousX = x;
        previousY = y;
        return (i ? "L" : "M") + x + " " + y;
      })
      .join(" ");
    return { path, length };
  }, [series]);
  if (!series.length) return <Empty />;
  const [date, total] = series.at(-1);
  const x = series.length === 1 ? 10 : 290;
  return (
    <View style={ltr}>
      <Counter p={p} value={total} size={34} />
      <View style={{ width: "100%", aspectRatio: 300 / 170 }}>
        <Svg width="100%" height="100%" viewBox="0 0 300 170">
          <Defs>
            <LinearGradient id="wash" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={colors.green} stopOpacity=".37" />
              <Stop offset="1" stopColor={colors.green} stopOpacity=".02" />
            </LinearGradient>
            <ClipPath id="reveal">
              <Rect width={300 * p} height={170} />
            </ClipPath>
          </Defs>
          <Path d="M10 155H290" stroke={colors.line} />
          <Path
            d={path + " L" + x + " 155 L10 155 Z"}
            fill="url(#wash)"
            opacity={p}
            clipPath="url(#reveal)"
          />
          <Path
            d={path}
            stroke={colors.green}
            strokeWidth={4}
            strokeLinejoin="round"
            fill="none"
            strokeDasharray={length ? [length, length] : undefined}
            strokeDashoffset={length * (1 - p)}
          />
          <Circle cx={x} cy={19} r={6} fill="#c26449" opacity={p ** 5} />
        </Svg>
      </View>
      <View style={[row, { justifyContent: "space-between", opacity: p }]}>
        <Copy>{series[0][0]}</Copy>
        {series.length > 1 && <Copy>{date}</Copy>}
      </View>
    </View>
  );
}

export function Donut({ data, p, size = 180 }) {
  if (data.rate == null) return <Empty />;
  const length = 2 * Math.PI * 82;
  return (
    <View style={[center, { alignSelf: "center", width: size, height: size }]}>
      <Svg width={size} height={size} viewBox="0 0 200 200" style={{ position: "absolute" }}>
        <Circle cx={100} cy={100} r={82} stroke="#ffffffa0" strokeWidth={22} fill="none" />
        {data.rate * p > 0 && (
          <Circle
            cx={100}
            cy={100}
            r={82}
            stroke={colors.green}
            strokeWidth={22}
            fill="none"
            strokeLinecap="round"
            transform="rotate(-90 100 100)"
            strokeDasharray={[length, length]}
            strokeDashoffset={length * (1 - (p * data.rate) / 100)}
          />
        )}
      </Svg>
      <Counter value={data.rate} format="rate" p={p} size={size * 0.16} />
    </View>
  );
}
export function Empty() {
  const admin = useContext(AdminLayout);
  return <Copy style={!admin && s.center}>لا توجد بيانات كافية بعد</Copy>;
}

export function Participation({ data, p, large }) {
  return (
    <View style={row}>
      {["helpers", "contributions"].map((key, i) => (
        <View key={key} style={[center, s.fill]}>
          <LineIcon name={i ? "heart" : "paw"} size={large ? 42 : 24} />
          <Counter p={p} value={data[key]} size={large ? 48 : 30} />
          <Copy bold style={s.center}>
            {i ? "مساعدات مؤكدة" : "مساعدون فريدون"}
          </Copy>
        </View>
      ))}
    </View>
  );
}
export function Cohorts({ data, p }) {
  const buckets = useMemo(() => groups(data.cohorts), [data.cohorts]);
  if (!buckets.length) return <Empty />;
  const max = Math.max(...buckets.map((b) => b[1]));
  return (
    <View style={s.stack}>
      <View style={[row, ltr]}>
        {buckets.map(([date, ...counts], i) => (
          <View key={date} style={s.fill}>
            <View style={row}>
              {counts.map((v, j) => (
                <View
                  key={j}
                  style={{
                    width: "26%",
                    height: (v * p * 105) / max,
                    borderRadius: 4,
                    backgroundColor: palette[j],
                  }}
                />
              ))}
            </View>
            <Copy style={s.center}>{i + 1}</Copy>
          </View>
        ))}
      </View>
      <View style={row}>
        {["بلاغات", "تلقت عروضاً", "إنقاذ ناجح"].map((label, i) => (
          <View key={label} style={center}>
            <View style={{ width: 22, height: 5, backgroundColor: palette[i] }} />
            <Copy>{label}</Copy>
          </View>
        ))}
      </View>
      {buckets.map(([date, ...counts], i) => (
        <Copy key={date} style={{ fontSize: 14 }}>
          {i + 1} · من {"\u2066" + date + "\u2069"} · {counts[0]} بلاغ، {counts[1]} استجابة، {counts[2]} إنقاذ
        </Copy>
      ))}
    </View>
  );
}
