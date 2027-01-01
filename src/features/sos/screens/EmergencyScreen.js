import useReturnAfterSave from "../../../shared/hooks/useReturnAfterSave";
import { rtl } from "../../../shared/theme/direction";
import React, { useContext, useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { ServiceSurface, useServiceTheme } from "../../../shared/theme/ServiceTheme";
import { adminText } from "../../../shared/theme/AdminLayout";
import SOSForm from "../components/SOSForm";
import { SOSContext } from "../context/SOSContext";

export default function EmergencyScreen({ navigation }) {
  const returnAfterSave = useReturnAfterSave(navigation);
  const { addreport } = useContext(SOSContext);
  const [submissionResult, setSubmissionResult] = useState(null);

  async function handleSubmit(submission) {
    try {
      const submitted = await addreport(submission);
      if (returnAfterSave(submitted)) {
        Alert.alert("تم إرسال البلاغ بنجاح.");
      } else setSubmissionResult(submitted);
      return submitted;
    } catch {
      setSubmissionResult(false);
      return false;
    }
  }

  return (
    <ReportPage
      navigation={navigation}
      title="طلب مساعدة طارئة - SOS"
      instructions={<Text style={styles.tipText}>حافظ على مسافة آمنة قبل محاولة مساعدة أي حيوان مصاب.</Text>}
    >
      <SOSForm onAttempt={() => setSubmissionResult(null)} onSubmit={handleSubmit} />
      {submissionResult !== null && (
        <Text style={[styles.submissionMessage, submissionResult && styles.successMessage]}>
          {submissionResult ? "تم إرسال البلاغ بنجاح." : "تعذّر إرسال البلاغ. حاول مرة أخرى."}
        </Text>
      )}
    </ReportPage>
  );
}

export function ReportPage({ navigation, title, instructions, children }) {
  const surface = useServiceTheme();
  return (
    <ServiceSurface style={styles.safeArea}>
      <ScrollView
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
      >
        <View style={styles.backRow}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="رجوع"
            onPress={navigation.goBack}
            style={[styles.backButton, surface.control]}
          >
            <Text style={styles.backButtonText}>→</Text>
          </TouchableOpacity>
        </View>
        <View style={[styles.tipCard, surface.warning]}>
          <Text style={styles.tipTitle}>تأكد من سلامتك أولاً</Text>
          {instructions}
        </View>
        <Text style={[styles.title, surface.title]}>{title}</Text>
        {children}
      </ScrollView>
    </ServiceSurface>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#f5f0e7",
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  backRow: {
    ...rtl,
    flexDirection: "row",
    marginBottom: 16,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#e9dfd4",
    alignItems: "center",
    justifyContent: "center",
  },
  backButtonText: {
    color: "#433932",
    fontSize: 25,
    fontWeight: "700",
  },
  tipCard: {
    backgroundColor: "#e9bd50",
    borderRadius: 22,
    paddingHorizontal: 18,
    paddingVertical: 16,
    marginBottom: 20,
  },
  tipTitle: {
    color: "#211b16",
    fontSize: 17,
    fontWeight: "800",
    ...adminText,
    marginBottom: 4,
  },
  tipText: {
    color: "#211b16",
    fontSize: 15,
    lineHeight: 23,
    ...adminText,
  },
  title: {
    color: "#211b16",
    fontSize: 24,
    fontWeight: "800",
    ...adminText,
    marginBottom: 18,
  },
  submissionMessage: {
    color: "#a33c28",
    marginTop: 8,
    ...adminText,
  },
  successMessage: {
    color: "#47664b",
  },
});
