import React, { useCallback, useContext, useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "@react-navigation/native";
import SOSForm from "../../components/sos/SOSForm";
import SOSReportCard from "../../components/sos/SOSReportCard";
import { SOSContext } from "../../context/soscontext";

export default function EmergencyScreen({ navigation }) {
  const { state, addreport, getreports } = useContext(SOSContext);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(false);
  const [submissionResult, setSubmissionResult] = useState(null);

  useFocusEffect(
    useCallback(() => {
      if (submitting) return;
      let focused = true;

      async function loadReports() {
        setLoading(true);
        setError(false);
        try {
          const loaded = await getreports();
          if (focused) setError(!loaded);
        } catch {
          if (focused) setError(true);
        } finally {
          if (focused) setLoading(false);
        }
      }

      loadReports();
      return () => {
        focused = false;
      };
    }, [getreports, submitting])
  );

  async function handleSubmit(submission) {
    if (loading || submitting) return false;

    setSubmitting(true);
    setSubmissionResult(null);
    try {
      const submitted = await addreport(submission);
      setSubmissionResult(submitted);
      return submitted;
    } catch {
      setSubmissionResult(false);
      return false;
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
      >
        <View style={styles.backRow}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="العودة إلى الرئيسية"
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            <Text style={styles.backButtonText}>→</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.tipCard}>
          <Text style={styles.tipTitle}>تأكد من سلامتك أولاً</Text>
          <Text style={styles.tipText}>
            حافظ على مسافة آمنة قبل محاولة مساعدة أي حيوان مصاب.
          </Text>
        </View>
        <Text style={styles.title}>طلب مساعدة طارئة - SOS</Text>

        <SOSForm onSubmit={handleSubmit} submitDisabled={loading || submitting} />
        {submissionResult !== null && (
          <Text
            accessibilityLiveRegion="polite"
            style={[styles.submissionMessage, submissionResult && styles.successMessage]}
          >
            {submissionResult ? "تم إرسال البلاغ بنجاح." : "تعذّر إرسال البلاغ. حاول مرة أخرى."}
          </Text>
        )}

        <View style={styles.reports}>
          <Text accessibilityRole="header" style={styles.reportsTitle}>البلاغات النشطة</Text>
          {loading && (
            <Text accessibilityLiveRegion="polite" style={styles.emptyReports}>
              جارٍ تحميل البلاغات...
            </Text>
          )}
          {error && (
            <Text accessibilityLiveRegion="polite" style={styles.emptyReports}>
              تعذّر تحميل البلاغات.
            </Text>
          )}
          {!loading && !error && state.reports.length === 0 && (
            <Text style={styles.emptyReports}>لا توجد بلاغات نشطة حالياً.</Text>
          )}
          {state.reports.map((report) => <SOSReportCard key={report.id} report={report} />)}
        </View>
      </ScrollView>
    </SafeAreaView>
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
    direction: "rtl",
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
  reports: {
    marginTop: 24,
  },
  reportsTitle: {
    color: "#211b16",
    fontSize: 20,
    fontWeight: "800",
    marginBottom: 8,
    textAlign: "right",
    writingDirection: "rtl",
  },
  emptyReports: {
    color: "#716963",
    textAlign: "right",
    writingDirection: "rtl",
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
