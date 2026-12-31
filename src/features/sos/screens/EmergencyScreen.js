import { rtl } from "../../../shared/theme/direction";
import React, { useContext, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { ServiceSurface, useServiceTheme } from "../../../shared/theme/ServiceTheme";
import PersonalReportsList from "../components/PersonalReportsList";
import SOSForm from "../components/SOSForm";
import { SOSContext } from "../context/SOSContext";

export default function EmergencyScreen({ navigation }) {
  const surface = useServiceTheme();
  const { addreport } = useContext(SOSContext);
  const [submissionResult, setSubmissionResult] = useState(null);

  async function handleSubmit(submission) {
    setSubmissionResult(null);
    try {
      const submitted = await addreport(submission);
      setSubmissionResult(submitted);
      return submitted;
    } catch {
      setSubmissionResult(false);
      return false;
    }
  }

  const header = (
    <View>
      <View style={styles.backRow}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={[styles.backButton, surface.control]}
        >
          <Text style={styles.backButtonText}>→</Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.tipCard, surface.warning]}>
        <Text style={styles.tipTitle}>تأكد من سلامتك أولاً</Text>
        <Text style={styles.tipText}>
          حافظ على مسافة آمنة قبل محاولة مساعدة أي حيوان مصاب.
        </Text>
      </View>
      <Text style={[styles.title, surface.title]}>طلب مساعدة طارئة - SOS</Text>

      <SOSForm onSubmit={handleSubmit} />
      {submissionResult !== null && (
        <Text
          style={[styles.submissionMessage, submissionResult && styles.successMessage]}
        >
          {submissionResult ? "تم إرسال البلاغ بنجاح." : "تعذّر إرسال البلاغ. حاول مرة أخرى."}
        </Text>
      )}
      <Text style={[styles.reportsTitle, surface.title]}>بلاغاتي</Text>
    </View>
  );

  return (
    <ServiceSurface style={styles.safeArea}>
      <PersonalReportsList header={header} contentStyle={styles.content} />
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
  reportsTitle: {
    marginTop: 24,
    color: "#211b16",
    fontFamily: "RifqBold",
    fontSize: 22,
    textAlign: "right",
    writingDirection: "rtl",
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
    writingDirection: "rtl",
    textAlign: "right",
    marginBottom: 4,
  },
  tipText: {
    color: "#211b16",
    fontSize: 15,
    lineHeight: 23,
    writingDirection: "rtl",
    textAlign: "right",
  },
  title: {
    color: "#211b16",
    fontSize: 24,
    fontWeight: "800",
    writingDirection: "rtl",
    textAlign: "right",
    marginBottom: 18,
  },
  submissionMessage: {
    color: "#a33c28",
    marginTop: 8,
    textAlign: "right",
    writingDirection: "rtl",
  },
  successMessage: {
    color: "#47664b",
  },
});
