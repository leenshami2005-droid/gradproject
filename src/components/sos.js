import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

const Sos = ({ onPress }) => (
  <TouchableOpacity
    accessibilityRole="button"
    accessibilityLabel="طلب مساعدة طارئة"
    onPress={onPress}
    style={styles.alertCard}
  >
    <View style={styles.alertRow}>
      <View style={styles.sosBadge}>
        <Text style={styles.sosBadgeText}>SOS</Text>
      </View>
      <View style={styles.titleRow}>
        <Text style={styles.alertTitle}>طلب مساعدة طارئة</Text>
        <View style={styles.backButton}>
          <Text style={styles.backButtonText}>←</Text>
        </View>
      </View>
    </View>
    <View style={styles.alertStatusRow}>
      <Text style={styles.alertIcon}>⚑</Text>
      <Text style={styles.alertText}>استجابة سريعة للحالات الطارئة</Text>
    </View>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  alertRow: {
    justifyContent: "space-between",
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  alertTitle: {
    textAlign: "right",
    writingDirection: "rtl",
    fontSize: 17,
    fontWeight: "800",
    color: "#201d1d",
  },
  sosBadge: {
    backgroundColor: "#f9e9d7",
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  sosBadgeText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1d1d1d",
  },
  alertCard: {
    alignSelf: "stretch",
    backgroundColor: "#f3d9d0",
    borderRadius: 28,
    paddingHorizontal: 18,
    paddingVertical: 14,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 5 },
    elevation: 2,
  },
  backButtonText: {
    fontSize: 22,
    color: "#1d1b1b",
    fontWeight: "700",
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#ffefe8",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
  },
  alertStatusRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  alertText: {
    textAlign: "right",
    writingDirection: "rtl",
    fontSize: 13,
    color: "#604f51",
  },
  alertIcon: {
    fontSize: 20,
    color: "#d4563f",
  },
});

export default Sos;