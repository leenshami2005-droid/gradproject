import { adminText } from "../../../shared/theme/AdminLayout";
import { RescueInbox } from "../../impact/Confirmations";
import { useServiceTheme } from "../../../shared/theme/ServiceTheme";
import React, { useCallback, useContext, useState } from "react";
import { Alert, FlatList, Platform, Pressable, Text, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { SOSContext } from "../context/SOSContext";
import RescueDetailsModal from "./RescueDetailsModal";
import { styles } from "../../../shared/theme/rifqTheme";
import { rescueStatuses } from "../utils/rescueLifecycle";
import { reportAddress, reportDate } from "../utils/rescueOffers";
import { caseTypeLabels } from "../constants/reportTypes";

/**
 * @param {{header?: React.ReactElement, contentStyle?: import("react-native").StyleProp<import("react-native").ViewStyle>}} props
 */
export default function PersonalReportsList({ header, contentStyle }) {
  const surface = useServiceTheme();
  const { state: { mine }, watchReports, deleteReport } = useContext(SOSContext);
  const [selected, setSelected] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [failure, setFailure] = useState(null);
  useFocusEffect(useCallback(() => watchReports("mine"), [watchReports]));

  const empty = mine.error ? "تعذّر تحميل بلاغاتك. أعد فتح الصفحة للمحاولة مجددًا."
    : mine.loading ? "جارٍ تحميل بلاغاتك…" : "ليس لديك بلاغات إنقاذ حتى الآن.";

  function confirmDelete(item) {
    const message = "هل تريد حذف هذا البلاغ؟ سيختفي من الرئيسية وبلاغاتي، ولن تتمكن من استعادته. ستُحفظ بياناته وعروض المساعدة في النظام.";
    async function remove() {
      setDeleting(item.id);
      setFailure(null);
      try {
        await deleteReport(item.id);
      } catch (error) {
        const code = error instanceof Error && "code" in error && typeof error.code === "string"
          ? error.code : "unknown";
        if (__DEV__) console.warn("[SOS] deleteReport failed", code);
        setFailure({
          id: item.id,
          message: code === "permission-denied"
            ? "لا تملك صلاحية حذف هذا البلاغ."
            : "تعذّر حذف البلاغ. حاول مجددًا.",
        });
      } finally {
        setDeleting(null);
      }
    }
    if (Platform.OS === "web") {
      if (window.confirm(message)) remove();
      return;
    }
    Alert.alert("تأكيد حذف البلاغ", message, [
      { text: "إلغاء", style: "cancel" },
      { text: "حذف البلاغ", style: "destructive", onPress: remove },
    ]);
  }

  return (
    <>
      <FlatList
        data={mine.reports}
        keyExtractor={item => item.id}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[contentStyle ?? styles.content, styles.stack]}
        ListHeaderComponent={<View style={styles.stack}>{header}<RescueInbox /><RescueInbox owner /></View>}
        ListEmptyComponent={<Text style={[styles.text, adminText]}>{empty}</Text>}
        renderItem={({ item }) => (
          <View style={[styles.card, styles.rtl, surface.card]}>
            <Pressable accessibilityRole="button" disabled={deleting === item.id}
              style={{ gap: 6 }} onPress={() => setSelected(item)}>
              <Text style={[styles.text, adminText, styles.bold, styles.heading]}>
                {caseTypeLabels[item.caseType] || "طلب إنقاذ"}
              </Text>
              <Text style={[styles.text, adminText, styles.bold, styles.pill]}>{rescueStatuses[item.status] || "حالة إنقاذ"}</Text>
              <Text style={[styles.text, adminText]} numberOfLines={3}>{item.description || "لا يوجد وصف إضافي"}</Text>
              <Text style={[styles.text, adminText, styles.muted]}>{reportAddress(item.address)}</Text>
              <Text style={[styles.text, adminText, styles.muted]}>{reportDate(item.createdAt)}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" disabled={!!deleting}
              style={[styles.tab, { alignSelf: "flex-end", backgroundColor: "#F7D9CF99" }, deleting && styles.disabled]} onPress={() => confirmDelete(item)}>
              <Text style={[styles.text, adminText, styles.error, styles.bold]}>
                {deleting === item.id ? "جارٍ الحذف…" : "حذف البلاغ"}
              </Text>
            </Pressable>
            {failure?.id === item.id && (
              <Text style={[styles.text, adminText, styles.error]}>{failure.message}</Text>
            )}
          </View>
        )}
      />
      <RescueDetailsModal
        report={selected}
        visible={!!selected}
        onClose={() => setSelected(current => current === selected ? null : current)}
      />
    </>
  );
}
