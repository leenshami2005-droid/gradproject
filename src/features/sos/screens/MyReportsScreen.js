import React from "react";
import { Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import PersonalReportsList from "../components/PersonalReportsList";
import { styles } from "../../../shared/theme/rifqTheme";

export default function MyReportsScreen({ navigation }) {
  return (
    <SafeAreaView style={styles.page}>
      <View style={[styles.header, styles.row]}>
        <Pressable accessibilityRole="button" accessibilityLabel="رجوع"
          style={styles.back} onPress={() => navigation.goBack()}>
          <Text style={styles.title}>→</Text>
        </Pressable>
        <Text style={[styles.text, styles.bold, styles.title]}>بلاغاتي</Text>
      </View>
      <PersonalReportsList />
    </SafeAreaView>
  );
}
