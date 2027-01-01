import SageScroll from "../../../shared/components/SageScroll";
import { ArabicLayout } from "../../../shared/theme/AdminLayout";
import { useState } from "react";
import {
  ActivityIndicator, Image, KeyboardAvoidingView, Linking, Platform, Pressable, StyleSheet, View,
} from "react-native";
import { ServiceSurface, useServiceTheme } from "../../../shared/theme/ServiceTheme";
import Copy from "../../../shared/components/Copy";
import { colors, styles as theme } from "../../../shared/theme/rifqTheme";
import Icon from "../../lostFound/components/LostFoundIcon";
import { whatsappContactUrl } from "../../lostFound/utils/lostFound";
import { validImage } from "../utils/adoption";

export const webDirection = Platform.OS === "web" ? { dir: "rtl" } : {};

export function Page({ navigation, title, subtitle = "", headerAction = null, children, list = false }) {
  const surface = useServiceTheme();
  return (
    <ArabicLayout.Provider value={true}><ServiceSurface {...webDirection} edges={["top", "left", "right"]} style={[Platform.OS !== "web" && theme.page, ui.pageBackground, theme.fill]}>
      <View style={[theme.row, ui.header]}>
        <Pressable accessibilityRole="button" accessibilityLabel="رجوع" onPress={() => navigation.goBack()} style={[ui.circle, surface.control]}>
          <Icon name="back" color={colors.ink} />
        </Pressable>
        <View style={[theme.fill, ui.rightAligned]}>
          <Copy bold style={[theme.title, surface.title]}>{title}</Copy>
          {!!subtitle && <Copy style={theme.muted}>{subtitle}</Copy>}
        </View>
        {headerAction}
      </View>
      <KeyboardAvoidingView style={theme.fill} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        {list ? children : (
          <SageScroll keyboardShouldPersistTaps="handled" contentContainerStyle={ui.content}>
            {children}
          </SageScroll>
        )}
      </KeyboardAvoidingView>
    </ServiceSurface></ArabicLayout.Provider>
  );
}

export function Choices({ options, selected, onSelect }) {
  const surface = useServiceTheme();
  return (
    <View style={ui.wrap}>
      {options.map(option => (
        <Pressable key={option} accessibilityRole="button" accessibilityState={{ selected: option === selected }}
          onPress={() => onSelect(option)} style={[ui.choice, surface.control, selected === option && [ui.gold,surface.active]]}>
          <Copy style={theme.center} bold={selected === option}>{option}</Copy>
        </Pressable>
      ))}
    </View>
  );
}

export function AnimalImage({ url, large = false }) {
  const [broken, setBroken] = useState("");
  return (
    <View style={[ui.picture, large && ui.large]}>
      {validImage(url) && url !== broken
        ? <Image source={{ uri: url }} resizeMode="cover" style={theme.image} onError={() => setBroken(url)} />
        : <Icon name="paw" size={large ? 68 : 40} color="#b99b73" />}
    </View>
  );
}

export function Contact({ number }) {
  const [failed, setFailed] = useState(false);
  async function openWhatsApp() {
    const url = whatsappContactUrl(number);
    if (!url) return setFailed(true);
    try {
      await Linking.openURL(url);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }
  return (
    <View>
      <Pressable accessibilityRole="link" style={[theme.button, theme.row, ui.contact]} onPress={openWhatsApp}>
        <Icon name="whatsapp" color={colors.green} />
        <Copy bold style={{ color: colors.green }}>تواصل عبر واتساب</Copy>
      </Pressable>
      {failed && <Copy selectable style={theme.error}>تعذر فتح واتساب. تحقق من الرقم {number}</Copy>}
    </View>
  );
}

export function FeedNotice({ feed, empty, retry }) {
  const surface = useServiceTheme();
  if (feed.loading) return <ActivityIndicator color={colors.green} />;
  if (feed.error) {
    return (
      <Pressable onPress={retry} style={[ui.card, surface.card]}>
        <Copy style={theme.error}>تعذر التحميل. اضغط لإعادة المحاولة</Copy>
      </Pressable>
    );
  }
  return <Copy style={theme.muted}>{empty}</Copy>;
}

export function errorText(error) {
  if (error.code || !error.message) return "تعذر تنفيذ العملية. تحقق من الاتصال وحدّث البيانات ثم حاول مجددًا.";
  return error.message;
}

export const ui = StyleSheet.create({
  pageBackground: { backgroundColor: "#f5f0e7" },
  header: { width: "100%", alignSelf: "center", maxWidth: 680, paddingHorizontal: 18, paddingVertical: 12 },
  content: { ...theme.content, ...theme.rtl, maxWidth: 680, paddingTop: 4 },
  circle: { width: 46, height: 46, borderRadius: 23, backgroundColor: "#f3d7a8", alignItems: "center", justifyContent: "center" },
  rightAligned: { alignItems: "flex-start" },
  card: { ...theme.card, gap: 10 },
  picture: { width: "31%", aspectRatio: 1, borderRadius: 15, overflow: "hidden", alignItems: "center", justifyContent: "center", backgroundColor: "#faf2e1" },
  large: { width: "100%", aspectRatio: 1.8 },
  wrap: { ...theme.rtl, flexDirection: "row", flexWrap: "wrap", gap: 7 },
  choice: { backgroundColor: "#FFFCF887", alignItems: "center", borderRadius: 15, paddingHorizontal: 12, paddingVertical: 8, minHeight: 44, justifyContent: "center", flexGrow: 1 },
  gold: { backgroundColor: "#f3d7a8" },
  badge: { ...theme.pill, backgroundColor: "#f5e7bf" },
  contact: { backgroundColor: colors.sageTint },
});
