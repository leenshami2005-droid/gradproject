import { tone } from "../../shared/theme/sage";
import { AdminMetricRows, metricCard, FadeSection, ImpactGroup, MetricGrid } from "../admin/components/StatisticsScroll";
import { useMemo, useState } from "react";
import { Pressable, TextInput, useWindowDimensions, View } from "react-native";
import Copy from "../../shared/components/Copy";
import { styles as s, colors } from "../../shared/theme/rifqTheme";
import Snapshot from "./Snapshot";
import {
  Columns,
  Trend,
  Donut,
  Participation,
  Cohorts,
  Counter,
  labels,
  useMotion,
  useProgress,
  Empty,
} from "./Charts";
import { day, shift, validDay, measure, outcomes } from "./metrics";

const personal = {
  cases: "حالات ساعدت فيها",
  rescues: "حيوانات ساهمت في إنقاذها",
  adoptions: "عمليات التبني المكتملة",
  reunions: "حيوانات ساهمت في إعادتها لأصحابها",
};
const summary = {
  ...Object.fromEntries(outcomes.map((k, i) => [k, labels[i]])),
  helpers: "مساعدون فريدون",
  average: "متوسط زمن أول عرض مساعدة",
  rate: "نسبة البلاغات التي تلقّت عروضًا",
};
function Tiles({ data, fields, p }) {
  return (
    <MetricGrid>
      {Object.entries(fields).map(([k, label]) => (
        <View key={k} style={[s.card, s.fill, { padding: 11, justifyContent: "center" }]}>
          <Counter value={data[k]} format={k} p={p} size={23} />
          <Copy style={[fields === personal && s.center, { fontSize: 14 }]}>{label}</Copy>
        </View>
      ))}
    </MetricGrid>
  );
}
function Achievements({ data }) {
  const reduce = useMotion();
  const p = useProgress(true, reduce);
  return <>
    <Tiles fields={personal} p={p} data={data} />
    <Copy style={[s.center, s.muted]}>الإنقاذ الناجح جزء من حالات المساعدة. تُحسب عملية التبنّي للطرفين، ولمّ الشمل مرة لكل صاحب بلاغ مرتبط بالحالة بعد تأكيد الطرفين.</Copy>
  </>;
}
export function PersonalImpact({ uid }) {
  return (
    <View style={s.stack}>
      <Copy bold style={s.heading}>
        أثري في رفق
      </Copy>
      <Snapshot path={"impactMembers/" + uid}>{(data) => <Achievements data={data} />}</Snapshot>
    </View>
  );
}

function Analysis({ rows, from, to }) {
  const { width, fontScale } = useWindowDimensions();
  const data = useMemo(() => measure(rows, from, to), [rows, from, to]);
  // Choose the line count from the final value, never the current animation tick.
  const splitTime = Math.min(width, 580) / fontScale <= 360 || data.average >= 6000000;
  return (
    <>
      <AdminMetricRows items={Object.entries(summary)} renderCell={([key, label], i, p) => (
        <View style={metricCard}>
          <Counter value={data[key]} format={key} p={p} size={23} splitTime={splitTime} />
          <Copy style={[s.center, { fontSize: 14 }]}>{label}</Copy>
        </View>
      )} />
      <Copy style={s.muted}>
        زمن الاستجابة من إنشاء البلاغ حتى أول عرض مساعدة، وليس وصول المساعد. المتوسط للبلاغات المُجاب عنها فقط. النسبة من جميع البلاغات المؤهلة. الصفر نتيجة مقاسة، والشرطة تعني عدم توفّر بيانات كافية.
      </Copy>
      <FadeSection style={s.card}>
        {(p) => (
          <>
            <Copy bold>نتائج مكتملة خلال الفترة</Copy>
            <Columns data={data} p={p} stablePlot />
            <Copy style={s.muted}>كل عمود يبيّن عدد النتائج المكتملة في فئته. الإنقاذ يتطلب تأكيد الطرفين، والتبنّي تسليمًا نهائيًا، والرعاية موعدًا مكتملًا.</Copy>
          </>
        )}
      </FadeSection>
      <FadeSection style={s.card}>
        {(p) => (
          <>
            <Copy bold>متابعة نتائج بلاغات الطوارئ</Copy>
            <Copy style={s.muted}>
              مقارنة عدد البلاغات المنشأة بالبلاغات التي تلقت عروض مساعدة وحالات الإنقاذ الناجحة خلال كل فترة.
            </Copy>
            <Cohorts data={data} p={p} />
            <Copy style={[s.muted, { fontSize: 14 }]}>
              تُجمع البلاغات حسب تاريخ إنشائها، ونتابع نتائجها حتى تاريخ تحديث الإحصائيات.
            </Copy>
          </>
        )}
      </FadeSection>
      <FadeSection style={s.card}>
        {(p) => (
          <>
            <Copy bold>النتائج التراكمية خلال الفترة</Copy>
            <Trend data={data} p={p} />
            <Copy style={s.muted}>من اليسار إلى اليمين يمرّ الوقت. الارتفاع هو مجموع النتائج منذ بداية الفترة، وقد يستفيد الحيوان أكثر من مرة.</Copy>
          </>
        )}
      </FadeSection>
      <FadeSection style={[s.card, { backgroundColor: colors.goldTint }]}>
        {(p) => (
          <>
            <Copy bold>نسبة الاستجابة للبلاغات المنشأة</Copy>
            <Donut data={data} p={p} />
            {data.reports > 0 && <Copy style={s.muted}>الأخضر للبلاغات التي تلقت عرضًا واحدًا على الأقل، والباقي بلا عروض.</Copy>}
            {!!data.reports && (
              <Copy>
                {data.answered} من {data.reports} تلقت عروض مساعدة
              </Copy>
            )}
          </>
        )}
      </FadeSection>
      <FadeSection style={s.card}>
        {(p) => (
          <>
            <Copy bold>نتائج الإنقاذ حسب تاريخ الإغلاق</Copy>
            <Copy>
              ناجح {data.rescues} · دون إنقاذ مؤكد {data.unsuccessful} · غير معروف {data.unknown}
            </Copy>
            <Participation data={data} p={p} />
            <Copy style={s.muted}>نحسب المساعد مرة واحدة في الفترة، ومساهمة واحدة له في كل بلاغ ساعد فيه.</Copy>
          </>
        )}
      </FadeSection>
    </>
  );
}

export function Filtered({ rows }) {
  const { width, fontScale } = useWindowDimensions();
  const [today] = useState(() => day(Date.now()));
  const [period, choose] = useState(0);
  const [start, setStart] = useState(shift(today, -29));
  const [end, setEnd] = useState(today);
  const from = period === -1 ? start : period ? shift(today, 1 - period) : "";
  const to = period === -1 ? end : today;
  const valid = period !== -1 || (validDay(start) && validDay(end) && start <= end && end <= today);
  if (!rows.length) return <Empty />;
  return (
    <>
      <View style={[s.row, { flexWrap: "wrap" }]}>
        {[
          [7, "آخر 7 أيام"],
          [30, "آخر 30 يوم"],
          [90, "آخر 90 يوم"],
          [0, "كل الوقت"],
          [-1, "فترة مخصصة"],
        ].map(([id, label]) => (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: period === id }}
            key={id}
            onPress={() => choose(id)}
            style={[s.tab, period === id && { backgroundColor: tone.forest }]}
          >
            <Copy style={period === id && s.white}>{label}</Copy>
          </Pressable>
        ))}
      </View>
      {period === -1 && (
        <>
          <Copy>من / إلى بتوقيت الأردن (YYYY-MM-DD)</Copy>
          <View style={width / fontScale < 345 ? s.stack : s.row}>
            <TextInput
              accessibilityLabel="من"
              style={[s.input, width / fontScale >= 345 && s.fill, { direction: "ltr", writingDirection: "ltr", textAlign: "right" }]}
              maxLength={10}
              value={start}
              onChangeText={setStart}
            />
            <TextInput
              accessibilityLabel="إلى"
              style={[s.input, width / fontScale >= 345 && s.fill, { direction: "ltr", writingDirection: "ltr", textAlign: "right" }]}
              maxLength={10}
              value={end}
              onChangeText={setEnd}
            />
          </View>
        </>
      )}
      {valid ? (
        <Analysis key={from + to} rows={rows} from={from} to={to} />
      ) : (
        <Copy style={s.error}>تحقق من تاريخ البداية والنهاية حتى اليوم.</Copy>
      )}
    </>
  );
}
export function AdminImpact({ refreshing }) {
  return (
    <ImpactGroup>
      <Copy bold style={s.title}>
        أثر رفق في المجتمع
      </Copy>
      <Snapshot path="impact/admin" refreshing={refreshing}>
        {(rows) => <Filtered rows={rows} />}
      </Snapshot>
    </ImpactGroup>
  );
}
