import { rtl } from "../../../shared/theme/direction";
import React from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const ServicePage = ({ navigation, service }) => {
  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.backRow}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            <Text style={styles.backButtonText}>→</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.tipCard, service.kind === "report" && styles.green]}>
          <Text style={styles.tipTitle}>{service.tipTitle}</Text>
          <Text style={styles.tipText}>{service.tip}</Text>
        </View>
        <Text style={styles.title}>{service.title}</Text>

        {(service.kind === "report" || service.kind === "emergency") && (
          <View style={styles.formCard}>
            {service.kind === "emergency" && (
              <View style={styles.photoButton}>
                <Text style={styles.photoButtonText}>إضافة صورة　▧</Text>
              </View>
            )}
            <Text style={styles.fieldLabel}>نوع الحالة</Text>
            <View style={styles.field}>
              <Text style={styles.fieldText}>
                {service.kind === "report"
                  ? "كلب عدواني - ثعبان - أو خلية نحل..."
                  : "حالة حادث - حيوان مصاب - حيوان مريض"}
              </Text>
            </View>
            <Text style={styles.fieldLabel}>موقع الحالة</Text>
            <View style={[styles.field, styles.locationField]}>
              <Text style={styles.fieldText}>أدخل تفاصيل الموقع...</Text>
              <Text style={styles.locationIcon}>⌖</Text>
            </View>
            {service.kind === "report" && (
              <>
                <Text style={styles.fieldLabel}>مستوى الخطورة</Text>
                <View style={styles.priorityRow}>
                  <Text style={styles.priorityText}>منخفض　 ●</Text>
                  <Text style={styles.priorityText}>متوسط　 ●</Text>
                  <Text style={styles.priorityText}>مرتفع　 ●</Text>
                </View>
              </>
            )}
            {service.kind === "emergency" && (
              <>
                <Text style={styles.fieldLabel}>وصف مختصر للحالة</Text>
                <View style={[styles.field, styles.locationField]}>
                  <Text style={styles.fieldText}>اكتب تفاصيل الحالة...</Text>
                </View>
              </>
            )}
            <View
              style={[
                styles.submitButton,
                service.kind === "report" && styles.reportButton,
              ]}
            >
              <Text style={styles.submitText}>إرسال البلاغ الآن　🐾</Text>
            </View>
          </View>
        )}

        {service.kind === "clinics" && (
          <View style={styles.clinicCard}>
            <Text style={styles.clinicIcon}>✚</Text>
            <Text style={styles.petName}>عيادات بيطرية قريبة</Text>
            <Text style={styles.petDescription}>
              تصفح خيارات الرعاية البيطرية في منطقتك.
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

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
  green: {
    backgroundColor: "#91ae91",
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
  petName: {
    color: "#211b16",
    fontSize: 20,
    fontWeight: "800",
    writingDirection: "rtl",
    textAlign: "right",
  },
  petDescription: {
    color: "#433932",
    fontSize: 14,
    lineHeight: 21,
    writingDirection: "rtl",
    textAlign: "right",
    marginTop: 4,
    marginBottom: 12,
  },
  formCard: {
    backgroundColor: "#f7eddc",
    borderRadius: 24,
    padding: 16,
  },
  photoButton: {
    backgroundColor: "#e88e79",
    borderRadius: 18,
    paddingVertical: 15,
    marginBottom: 16,
  },
  photoButtonText: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "700",
    textAlign: "right",
    writingDirection: "rtl",
  },
  fieldLabel: {
    color: "#211b16",
    fontSize: 17,
    fontWeight: "800",
    writingDirection: "rtl",
    textAlign: "right",
    marginBottom: 7,
    marginTop: 6,
  },
  field: {
    backgroundColor: "#fff",
    borderColor: "#8d8780",
    borderWidth: 1,
    borderRadius: 15,
    minHeight: 54,
    justifyContent: "center",
    paddingHorizontal: 14,
    marginBottom: 14,
  },
  locationField: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    minHeight: 72,
  },
  fieldText: {
    flex: 1,
    color: "#716963",
    fontSize: 14,
    textAlign: "right",
    writingDirection: "rtl",
  },
  locationIcon: {
    color: "#877b72",
    fontSize: 21,
    marginLeft: 8,
  },
  priorityRow: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  priorityText: {
    textAlign: "right",
    writingDirection: "rtl",
    fontSize: 12,
    color: "#453b35",
  },
  submitButton: {
    backgroundColor: "#cf654c",
    borderRadius: 17,
    paddingVertical: 15,
    marginTop: 4,
  },
  reportButton: {
    backgroundColor: "#8aa98f",
  },
  submitText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "800",
    textAlign: "right",
    writingDirection: "rtl",
  },
  clinicCard: {
    alignItems: "flex-end",
    backgroundColor: "#f7eddc",
    borderRadius: 24,
    padding: 20,
  },
  clinicIcon: {
    color: "#83a58a",
    fontSize: 32,
    marginBottom: 10,
  },
});

export default ServicePage;
