import { design, tone } from "../../shared/theme/sage";
import { useEffect, useState, useRef } from "react";
import {
  Animated,
  AppState,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from "react-native";
import { ServiceSurface } from "../../shared/theme/ServiceTheme";
import { useIsFocused } from "@react-navigation/native";
import Svg, { Path } from "react-native-svg";
import Copy from "../../shared/components/Copy";
import LineIcon from "../../shared/components/LineIcon";
import { styles as s, colors } from "../../shared/theme/rifqTheme";
import { ltr, rtl } from "../../shared/theme/direction";
import { adminText as arabic } from "../../shared/theme/AdminLayout";
import { useMotion } from "../../shared/hooks/useMotion";
import { Animals, useCycle } from "./Animals";

const greeting = "أهلاً فيك! أنا مساعد رفق 🐾\nكيف بقدر أساعدك اليوم؟";
const suggestions = ["كيف أتبنّى حيواناً؟", "وين بلاقي أقرب عيادة؟"];

function localPreview() {
  return Promise.resolve("وصلت رسالتك 🐾 هذه معاينة للمحادثة فقط. الإجابات الذكية غير متاحة حالياً.");
}
function Typing({ active }) {
  const phase = useCycle(active, 1050);
  return (
    <View accessible accessibilityLabel="جارٍ تحضير رد المعاينة" style={[s.row, { gap: 5, height: 22 }]}>
      {[0, 0.22, 0.44].map((start) => (
        <Animated.View
          key={start}
          style={[
            local.dot,
            {
              transform: [
                {
                  translateY: phase.interpolate({
                    inputRange: [start, start + 0.15, start + 0.3],
                    outputRange: [0, -4, 0],
                    extrapolate: "clamp",
                  }),
                },
              ],
            },
          ]}
        />
      ))}
    </View>
  );
}
function Bubble({ user, children }) {
  return (
    <View style={[local.row, { justifyContent: user ? "flex-start" : "flex-end" }]}>
      <View style={[local.bubble, user ? local.member : local.assistant]}>{children}</View>
      {!user && (
        <View style={local.avatar}>
          <LineIcon name="paw" size={19} />
        </View>
      )}
    </View>
  );
}

export default function AssistantScreen({ navigation, reply = localPreview }) {
  const focused = useIsFocused();
  const [foreground, setForeground] = useState(
    AppState.currentState === "active" || AppState.currentState == null,
  );
  const reduce = useMotion();
  const active = focused && foreground;
  const animate = active && reduce === false;
  const [messages, setMessages] = useState([{ text: greeting }]);
  const [draft, setDraft] = useState("");
  const [waiting, setWaiting] = useState(false);
  const list = useRef(null);
  const input = useRef(null);
  const lock = useRef(false);
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => setForeground(state === "active"));
    return () => sub.remove();
  }, []);
  useEffect(() => {
    if (!active || !waiting) return;
    let live = true;
    const timer = setTimeout(async () => {
      let text;
      try {
        text = await reply(messages);
      } catch {
        text = "تعذّر عرض الرد. حاول مرة أخرى.";
      }
      if (live) {
        setMessages((items) => [...items, { text }]);
        setWaiting(false);
        lock.current = false;
      }
    }, 1100);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [messages, active, waiting, reply]);

  function send() {
    const text = draft.trim();
    if (!text || lock.current) return;
    lock.current = true;
    setMessages((items) => [...items, { user: true, text }]);
    setDraft("");
    setWaiting(true);
  }
  const disabled = waiting || !draft.trim();
  const latest = () => list.current?.scrollToEnd({ animated: animate });
  return (
    <ServiceSurface style={[s.page, ltr]}>
      <KeyboardAvoidingView style={s.fill} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={local.page}>
          <View style={local.header}>
            <View style={local.badge}>
              <Copy bold style={{ color: colors.green, fontSize: 13 }}>
                معاينة محلية
              </Copy>
            </View>
            <Copy bold accessibilityRole="header" style={[arabic, s.fill, s.title]}>
              مساعد رفق
            </Copy>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="رجوع"
              style={local.back}
              onPress={navigation.goBack}
            >
              <LineIcon name="back" size={25} />
            </Pressable>
          </View>
          <View style={local.frame}>
            <View style={local.panel}>
              <ScrollView
                ref={list}
                style={s.fill}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
                contentContainerStyle={local.conversation}
                onContentSizeChange={latest}
                onLayout={latest}
              >
                {messages.map(({ text, user }, i) => (
                  <Bubble key={i} user={user}>
                    <Copy style={[arabic, { lineHeight: 25 }]} selectable>
                      {text}
                    </Copy>
                  </Bubble>
                ))}
                {waiting && (
                  <Bubble>
                    <Typing active={animate} />
                  </Bubble>
                )}
              </ScrollView>
              {messages.length === 1 && (
                <View style={local.suggestions}>
                  {suggestions.map((question) => (
                    <Pressable
                      key={question}
                      accessibilityRole="button"
                      onPress={() => {
                        setDraft(question);
                        input.current?.focus();
                      }}
                      style={local.suggestion}
                    >
                      <Copy style={{ fontSize: 13, color: colors.green }}>{question}</Copy>
                    </Pressable>
                  ))}
                </View>
              )}
              <View style={local.composer}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="إرسال"
                  disabled={disabled}
                  accessibilityState={{ disabled }}
                  onPress={send}
                  style={({ pressed }) => [
                    local.send,
                    disabled && { backgroundColor: "#849987" },
                    pressed && s.disabled,
                  ]}
                >
                  <Svg width={23} height={23} viewBox="0 0 24 24">
                    <Path
                      d="M21 3 2 11l8 3 3 8 8-19ZM10 14 21 3"
                      fill="none"
                      stroke="white"
                      strokeWidth={1.8}
                      strokeLinejoin="round"
                      strokeLinecap="round"
                    />
                  </Svg>
                </Pressable>
                <TextInput
                  ref={input}
                  accessibilityLabel="رسالتك"
                  placeholder="اكتب رسالتك هنا…"
                  placeholderTextColor={colors.muted}
                  multiline
              {...(Platform.OS === "web" ? {numberOfLines:1} : {})}
                  maxLength={1500}
                  value={draft}
                  onChangeText={setDraft}
                  style={[s.text, arabic, local.input]}
                />
              </View>
            </View>
            <Animals active={animate} />
          </View>
          <Copy style={[s.center, s.muted, { fontSize: 13, marginBottom: 7 }]}>
            المساعد الذكي لا يغني عن استشارة الطبيب البيطري.
          </Copy>
        </View>
      </KeyboardAvoidingView>
    </ServiceSurface>
  );
}

const local = StyleSheet.create({
  page: { flex: 1, width: "100%", maxWidth: 620, alignSelf: "center" },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, minHeight: 54, gap: 6 },
  badge: { backgroundColor: colors.sageTint, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 16 },
  back: { width: 44, height: 44, justifyContent: "center", alignItems: "center" },
  frame: { flex: 1, marginTop: 40, marginBottom: 43 },
  panel: {
    flex: 1,
    marginStart: 17, marginEnd: 25,
    backgroundColor: tone.fallback,
    borderRadius: 25,
    borderColor: tone.edge,
    borderWidth: 1,
    boxShadow: design.shadow,
    overflow: "hidden",
  },
  conversation: { paddingHorizontal: 14, paddingVertical: 24, gap: 14 },
  row: { flexDirection: "row", gap: 7, alignItems: "flex-start" },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f3f0df",
  },
  bubble: { borderRadius: 19, paddingVertical: 11, paddingHorizontal: 15, maxWidth: "82%", flexShrink: 1 },
  assistant: { backgroundColor: tone.leafTint, borderTopEndRadius: 5 },
  member: { backgroundColor: "#EAD6BDA8", borderTopStartRadius: 5 },
  suggestions: {
    ...rtl,
    flexDirection: "row",
    gap: 6,
    flexWrap: "wrap",
    paddingHorizontal: 12,
    paddingBottom: 10,
  },
  suggestion: {
    borderColor: "#d5dfd2",
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 10,
    minHeight: 44,
    justifyContent: "center",
  },
  composer: {
    flexDirection: "row",
    gap: 9,
    alignItems: "flex-end",
    borderTopWidth: 1,
    borderColor: "#eee9da",
    padding: 12,
  },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 46,
    maxHeight: 95,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: tone.field,
    textAlignVertical: "center",
  },
  send: {
    width: 46,
    height: 46,
    backgroundColor: tone.forest,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
  },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: tone.forest },
});
