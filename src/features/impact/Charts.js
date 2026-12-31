import { AdminLayout } from "../../shared/theme/AdminLayout";
import { useContext, useEffect, useState, useMemo, useRef } from "react";
import { View, useWindowDimensions } from "react-native";
import Svg, { Circle, Path, Defs, LinearGradient, Stop, ClipPath, Rect, Text as SvgText } from "react-native-svg";
import Copy from "../../shared/components/Copy";
import LineIcon from "../../shared/components/LineIcon";
import { colors, styles as s } from "../../shared/theme/rifqTheme";
import { ltr } from "../../shared/theme/direction";
import { outcomes, cohortRanges } from "./metrics";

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

export function Counter({ value, p, format, size = 28, splitTime = false }) {
  const n = value * p;
  const seconds = Math.round(n / 1000);
  const text =
    value == null
      ? "—"
      : format === "rate"
        ? Number(n.toFixed(1)) + "%"
        : format === "average"
          ? Math.floor(seconds / 60) + (splitTime ? " د\n" : " د ") + (seconds % 60) + " ث"
          : String(Math.round(n));
  return (
    <Copy
      bold
      numberOfLines={format === "average" ? 2 : 1}
      adjustsFontSizeToFit
      style={[s.center, { fontSize: size, color: colors.green }]}
    >
      {text}
    </Copy>
  );
}

export function Columns({ data, p, height = 130, stablePlot = false }) {
  const max = Math.max(1, ...outcomes.map((k) => data[k]));
  const bars = (
    <View style={row}>
      {outcomes.map((k, i) => (
        <View key={k} style={[s.fill, center]}>
          <Counter value={data[k]} p={p} size={height > 160 ? 26 : 20} />
          <View
            style={{
              width: "65%",
              maxWidth: 72,
              height: ((stablePlot ? 1 : p) * height * data[k]) / max,
              ...(stablePlot && { transformOrigin: "bottom", transform: [{ scaleY: p }] }),
              backgroundColor: palette[i],
              borderRadius: 13,
            }}
          />
          <View style={{ width: "100%", height: 1, backgroundColor: colors.line, marginVertical: 7 }} />
          {!stablePlot && <Copy bold style={[s.center, { fontSize: 14, minHeight: 52 }]}>
            {labels[i].replace(" ", "\n")}
          </Copy>}
        </View>
      ))}
    </View>
  );
  if (!stablePlot) return bars;
  // Keep labels in their own row so wrapping never offsets individual baselines.
  return (
    <View>
      {bars}
      <View style={[row, { alignItems: "flex-start" }]}>
        {labels.map(label => (
          <Copy key={label} bold style={[s.fill, s.center, { fontSize: 14 }]}>
            {label.replace(" ", "\n")}
          </Copy>
        ))}
      </View>
    </View>
  );
}
export function Trend({ data, p, publicStory }) {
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
  if (!series.length) return publicStory ? <Copy style={s.center}>لا توجد نتائج مكتملة ومؤكدة في آخر نشر.</Copy> : <Empty />;
  const [date, total] = series.at(-1);
  const x = series.length === 1 ? 10 : 290;
  const inset = 10 * String(total).length + 4;
  return (
    <View style={ltr}>
      <Counter p={p} value={total} size={34} />
      <Copy style={[s.center, s.muted, { fontSize: 14 }]}>إجمالي النتائج المكتملة حتى نهاية الفترة</Copy>
      <View style={{ width: "100%", aspectRatio: (300 + inset) / 170 }}>
        <Svg width="100%" height="100%" viewBox={[-inset, 0, 300 + inset, 170].join(" ")}>
          <Defs>
            <LinearGradient id="wash" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={colors.green} stopOpacity=".37" />
              <Stop offset="1" stopColor={colors.green} stopOpacity=".02" />
            </LinearGradient>
            <ClipPath id="reveal">
              <Rect width={300 * p} height={170} />
            </ClipPath>
          </Defs>
          <Path d="M10 10V155H290" stroke={colors.muted} fill="none" />
          <SvgText x={4} y={23} fontSize={14} fill={colors.muted} textAnchor="end">{total}</SvgText>
          <SvgText x={4} y={159} fontSize={14} fill={colors.muted} textAnchor="end">0</SvgText>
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
      <View style={[row, { justifyContent: "space-between", flexWrap: "wrap", opacity: p }]}>
        <Copy>{series[0][0]}</Copy>
        {series.length > 1 && <Copy>{date}</Copy>}
      </View>
    </View>
  );
}

export function Donut({ data, p, publicStory, size = 180 }) {
  if (data.rate == null) return publicStory ? <Copy style={s.center}>لا توجد بلاغات إنقاذ مؤهلة لحساب نسبة الاستجابة.</Copy> : <Empty />;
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
            {i ? "مساعدات مؤكدة" : "مساعدون دون تكرار"}
          </Copy>
        </View>
      ))}
    </View>
  );
}

const seriesLabels = ["البلاغات المنشأة", "تلقّت عروض مساعدة", "إنقاذ ناجح"];

export function Cohorts({ data, p }) {
  const buckets = useMemo(() => cohortRanges(data.cohorts), [data.cohorts]);
  const { width, fontScale } = useWindowDimensions();
  if (!buckets.length) return <Empty />;
  const max = Math.max(...buckets.map(b => b.counts[0]));
  // Keep each trio together and repeat the same scale on wrapped rows.
  const axisWidth = (16 + String(max).length * 10) * fontScale;
  const available = Math.min(width, 580) - 64 - axisWidth;
  const groupWidth = Math.max(126, 3 * axisWidth);
  const perRow = Math.max(1, Math.floor(available / Math.max(groupWidth, 126 * fontScale)));
  const plot = 105;
  return (
    <View style={s.stack}>
      {seriesLabels.map((label, i) => (
        <View key={label} style={s.row}>
          <View style={{ width: 18, height: 9, borderRadius: 3, backgroundColor: palette[i] }} />
          <Copy style={[s.fill, { fontSize: 14 }]}>{label}</Copy>
        </View>
      ))}
      <Copy bold style={s.center}>عدد البلاغات</Copy>
      {buckets.map((bucket, index) => {
        if (index % perRow) return null;
        const line = buckets.slice(index, index + perRow);
        return (
          <View key={bucket.start} style={[ltr, { gap: 6 }]}>
            <View style={[row, { borderBottomWidth: 1, borderColor: colors.muted }]}>
              <View style={{ width: axisWidth, height: plot, justifyContent: "space-between",
                borderRightWidth: 1, borderColor: colors.muted }}>
                <Copy style={[s.center, { fontSize: 13 }]}>{max}</Copy>
                <Copy style={[s.center, { fontSize: 13 }]}>0</Copy>
              </View>
              {line.map(({ start, counts }) => (
                <View key={start} style={[s.fill, row, { paddingHorizontal: 5 }]}>
                  {counts.map((count, i) => (
                    <View key={seriesLabels[i]} style={[s.fill, center]}>
                      <Copy bold numberOfLines={1} adjustsFontSizeToFit
                        style={[s.center, { fontSize: 14, width: "100%" }]}>{count}</Copy>
                      <View style={{ width: "70%", maxWidth: 38, height: plot * count / max,
                        backgroundColor: palette[i], borderTopLeftRadius: 4, borderTopRightRadius: 4,
                        transformOrigin: "bottom", transform: [{ scaleY: p }] }} />
                    </View>
                  ))}
                </View>
              ))}
            </View>
            <View style={{ flexDirection: "row", paddingLeft: axisWidth }}>
              {line.map(({ start, end }) => (
                <Copy key={start} style={[s.fill, s.center, { fontSize: 13 }]}>
                  {start === end ? start : "من " + start + "\nإلى " + end}
                </Copy>
              ))}
            </View>
          </View>
        );
      })}
    </View>
  );
}
