import { FadeSection, ImpactGroup } from "../admin/components/StatisticsScroll";
import { useMemo, useState } from "react";
import { Pressable, TextInput, View } from "react-native";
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
  average: "متوسط زمن أول عرض",
  rate: "نسبة الاستجابة",
};
function Tiles({ data, fields, p }) {
  return (
    <View style={[s.row, { flexWrap: "wrap" }]}>
      {Object.entries(fields).map(([k, label]) => (
        <View key={k} style={[s.card, { width: "47%", flexGrow: 1 }]}>
          <Counter value={data[k]} format={k} p={p} size={23} />
          <Copy style={[fields === personal && s.center, { fontSize: 14 }]}>{label}</Copy>
        </View>
      ))}
    </View>
  );
}
function Achievements({ data }) {
  const reduce = useMotion();
  const p = useProgress(true, reduce);
  return <Tiles fields={personal} p={p} data={data} />;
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
  const data = useMemo(() => measure(rows, from, to), [rows, from, to]);
  return (
    <>
      <ImpactGroup style={[s.row, { flexWrap: "wrap" }]}>
        {Object.entries(summary).map(([key, label]) => (
          <FadeSection key={key} style={[s.card, { width: "47%", flexGrow: 1 }]}>
            {(p) => (
              <>
                <Counter value={data[key]} format={key} p={p} size={23} />
                <Copy style={{ fontSize: 14 }}>{label}</Copy>
              </>
            )}
          </FadeSection>
        ))}
      </ImpactGroup>
      <Copy style={s.muted}>
        المواعيد المكتملة مؤشر للوصول إلى الرعاية. زمن الاستجابة يقيس أول عرض مساعدة، وليس وقت الوصول.
      </Copy>
      <FadeSection style={s.card}>
        {(p) => (
          <>
            <Copy bold>نتائج مكتملة خلال الفترة</Copy>
            <Columns data={data} p={p} />
          </>
        )}
      </FadeSection>
      <FadeSection style={s.card}>
        {(p) => (
          <>
            <Copy bold>البلاغات حسب تاريخ الإنشاء</Copy>
            <Copy style={s.muted}>
              لكل مجموعة، نتابع الاستجابة والإنقاذ حتى تاريخ التحديث. يبدأ كل نطاق في التاريخ المبيّن.
            </Copy>
            <Cohorts data={data} p={p} />
          </>
        )}
      </FadeSection>
      <FadeSection style={s.card}>
        {(p) => (
          <>
            <Copy bold>النتائج التراكمية خلال الفترة</Copy>
            <Trend data={data} p={p} />
          </>
        )}
      </FadeSection>
      <FadeSection style={[s.card, { backgroundColor: colors.goldTint }]}>
        {(p) => (
          <>
            <Copy bold>نسبة الاستجابة للبلاغات المنشأة</Copy>
            <Donut data={data} p={p} />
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
          </>
        )}
      </FadeSection>
    </>
  );
}

function Filtered({ rows }) {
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
            style={[s.button, { backgroundColor: period === id ? colors.green : colors.goldTint }]}
          >
            <Copy style={period === id && s.white}>{label}</Copy>
          </Pressable>
        ))}
      </View>
      {period === -1 && (
        <>
          <Copy>من / إلى بتوقيت الأردن (YYYY-MM-DD)</Copy>
          <View style={s.row}>
            <TextInput
              accessibilityLabel="من"
              style={[s.input, s.fill, { direction: "ltr", writingDirection: "ltr", textAlign: "right" }]}
              maxLength={10}
              value={start}
              onChangeText={setStart}
            />
            <TextInput
              accessibilityLabel="إلى"
              style={[s.input, s.fill, { direction: "ltr", writingDirection: "ltr", textAlign: "right" }]}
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
