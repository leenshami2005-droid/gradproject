import React from "react";
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const serviceContent = {
  animalReport: {
    title: "بلاغ عن كائن ضال أو خطير",
    tipTitle: "نصيحة سريعة للأمان",
    tip: "تأكد من سلامتك أولاً. لا تقترب من الكائنات الغريبة أو العدوانية.",
    kind: "report",
  },
  adoption: {
    title: "الحيوانات المتاحة للتبني",
    tipTitle: "نصيحة اليوم",
    tip: "تذكر أن تبني حيوان أليف هو التزام مدى الحياة.",
    kind: "list",
    pets: [
      {
        name: "مشـمش",
        description: "قطة ودودة، تحب اللعب",
        image:
          "https://images.unsplash.com/photo-1511044568932-338cba0ad803?auto=format&fit=crop&w=500&q=80",
      },
      {
        name: "صخر",
        description: "كلب مرح، مطعّم",
        image:
          "https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&w=500&q=80",
      },
    ],
  },
  clinics: {
    title: "العيادات والصيدليات",
    tipTitle: "رعاية قريبة",
    tip: "اعثر على خدمات بيطرية لمساندة صحة حيوانك الأليف.",
    kind: "clinics",
  },
  lostFound: {
    title: "الحيوانات المفقودة والمعثور عليها",
    tipTitle: "نصيحة سريعة",
    tip: "تأكد من تضمين صورة واضحة وتفاصيل دقيقة.",
    kind: "list",
    pets: [
      {
        name: "قطة شيرازية",
        description: "مفقودة في خلدا · برتقالي وأبيض",
        image:
          "https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=500&q=80",
      },
      {
        name: "كلب هاسكي",
        description: "مفقود في خلدا · أبيض ورمادي",
        image:
          "https://images.unsplash.com/photo-1605568427561-40dd23c2acea?auto=format&fit=crop&w=500&q=80",
      },
    ],
  },
  emergency: {
    title: "طلب مساعدة طارئة - SOS",
    tipTitle: "تأكد من سلامتك أولاً",
    tip: "حافظ على مسافة آمنة قبل محاولة مساعدة أي حيوان مصاب.",
    kind: "emergency",
  },
};

const ServiceScreen = ({ navigation, route }) => {
  const service = serviceContent[route.params.serviceId];

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="العودة إلى الرئيسية"
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <Text style={styles.backButtonText}>→</Text>
        </TouchableOpacity>

        <View style={[styles.tipCard, service.kind === "report" && styles.green]}>
          <Text style={styles.tipTitle}>{service.tipTitle}</Text>
          <Text style={styles.tipText}>{service.tip}</Text>
        </View>
        <Text style={styles.title}>{service.title}</Text>

        {service.kind === "list" &&
          service.pets.map((pet) => (
            <View key={pet.name} style={styles.petCard}>
              <Image source={{ uri: pet.image }} style={styles.petImage} />
              <View style={styles.petCopy}>
                <Text style={styles.petName}>{pet.name}</Text>
                <Text style={styles.petDescription}>{pet.description}</Text>
                <View style={styles.contactButton}>
                  <Text style={styles.contactText}>تفاصيل الحيوان</Text>
                </View>
              </View>
            </View>
          ))}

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
  backButton: {
    alignSelf: "flex-start",
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#e9dfd4",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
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
  petCard: {
    flexDirection: "row-reverse",
    alignItems: "center",
    backgroundColor: "#f7eddc",
    borderWidth: 2,
    borderColor: "#91ae91",
    borderRadius: 24,
    padding: 14,
    marginBottom: 16,
  },
  petImage: {
    width: 100,
    height: 116,
    borderRadius: 16,
    backgroundColor: "#e5d8c6",
  },
  petCopy: {
    flex: 1,
    alignItems: "flex-end",
    paddingHorizontal: 14,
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
  contactButton: {
    backgroundColor: "#83a58a",
    borderRadius: 16,
    paddingHorizontal: 18,
    paddingVertical: 9,
  },
  contactText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "700",
    writingDirection: "rtl",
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
    textAlign: "center",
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
    textAlign: "center",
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

export default ServiceScreen;
