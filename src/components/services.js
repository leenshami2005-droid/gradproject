import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

const serviceCards = [
  {
    id: 1,
    title: "كائنات ضاله او خطره",
    subtitle: "مستشفى قريبة",
    color: "#f3c3b4",
    icon: "💬",
    accent: "#f5d7d1",
    serviceId: "animalReport",
  },
  {
    id: 2,
    title: "التبني والرعاية",
    subtitle: "خدمات متاحة",
    color: "#f3d7a8",
    icon: "🐾",
    accent: "#f5e7bf",
    serviceId: "adoption",
  },
  {
    id: 3,
    title: "العيادات والصيدليات",
    subtitle: "خدمات طارئة",
    color: "#cfe4d0",
    icon: "✚",
    accent: "#dfece0",
    serviceId: "clinics",
  },
  {
    id: 4,
    title: "المفقود و المعثور عليها",
    subtitle: "أكل وأمومة",
    color: "#d9c0af",
    icon: "lostFound",
    accent: "#e9d9cf",
    serviceId: "lostFound",
  },
];

const Services = ({ navigation }) => (
  <View style={styles.container}>
    <View style={styles.sectionHeaderRow}>
      <Text style={styles.sectionTitle}>الخدمات الأساسية</Text>
    </View>

    <View style={styles.serviceGrid}>
      {serviceCards.map((item) => (
        <TouchableOpacity
          key={item.id}
          accessibilityRole="button"
          accessibilityLabel={item.title}
          onPress={() =>
            navigation.navigate("ServiceDetails", {
              serviceId: item.serviceId,
            })
          }
          style={[styles.serviceCard, { backgroundColor: item.color }]}
        >
          <View style={[styles.serviceIconWrap, { backgroundColor: item.accent }]}>
            {item.icon === "lostFound" ? (
              <View style={styles.lostFoundIcon}>
                <View style={styles.listLines}>
                  <View style={styles.listLine} />
                  <View style={styles.listLine} />
                  <View style={[styles.listLine, styles.shortListLine]} />
                </View>
                <View style={styles.magnifier}>
                  <View style={styles.magnifierHandle} />
                </View>
              </View>
            ) : (
              <Text style={styles.serviceIcon}>{item.icon}</Text>
            )}
          </View>
          <Text style={styles.serviceTitle}>{item.title}</Text>
          <Text style={styles.serviceSubtitle}>{item.subtitle}</Text>
        </TouchableOpacity>
      ))}
    </View>
  </View>
);

const styles = StyleSheet.create({
  container: {
    width: "100%",
  },
  sectionHeaderRow: {
    marginBottom: 14,
  },
  sectionTitle: {
    writingDirection: "rtl",
    fontSize: 23,
    fontWeight: "800",
    color: "#1b1b1b",
  },
  serviceGrid: {
    width: "100%",
    flexDirection: "row-reverse",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 26,
  },
  serviceCard: {
    width: "48.5%",
    borderRadius: 22,
    padding: 16,
    marginBottom: 14,
    minHeight: 132,
  },
  serviceIconWrap: {
    alignSelf: "flex-end",
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  serviceIcon: {
    fontSize: 22,
  },
  lostFoundIcon: {
    width: 26,
    height: 26,
    position: "relative",
  },
  listLines: {
    position: "absolute",
    left: 0,
    top: 6,
  },
  listLine: {
    width: 11,
    height: 2,
    borderRadius: 1,
    backgroundColor: "#fff",
    marginBottom: 3,
  },
  shortListLine: {
    width: 7,
  },
  magnifier: {
    position: "absolute",
    right: 2,
    top: 3,
    width: 13,
    height: 13,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: "#fff",
  },
  magnifierHandle: {
    position: "absolute",
    width: 2,
    height: 7,
    borderRadius: 1,
    backgroundColor: "#fff",
    right: -3,
    bottom: -5,
    transform: [{ rotate: "45deg" }],
  },
  serviceTitle: {
    writingDirection: "rtl",
    fontSize: 17,
    fontWeight: "800",
    color: "#1d1c1c",
    lineHeight: 24,
    marginBottom: 4,
  },
  serviceSubtitle: {
    writingDirection: "rtl",
    fontSize: 12,
    color: "#484241",
    lineHeight: 18,
  },
});

export default Services;
