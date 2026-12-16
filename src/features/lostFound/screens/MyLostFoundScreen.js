import { useCallback, useContext } from "react";
import { ActivityIndicator, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { LostFoundContext } from "../context/LostFoundContext";
import LostFoundPage from "../components/LostFoundPage";
import LostFoundCard from "../components/LostFoundCard";
import Copy from "../../../shared/components/Copy";
import { colors, styles } from "../../../shared/theme/rifqTheme";

export default function MyLostFoundScreen({ navigation }) {
  const { state, watchReports } = useContext(LostFoundContext);
  const { reports, loading, error } = state.mine;
  useFocusEffect(useCallback(() => watchReports("mine"), [watchReports]));

  return (
    <LostFoundPage title="بلاغاتي" onBack={navigation.goBack}>
      {loading && <ActivityIndicator color={colors.green} />}
      {error && <Copy style={styles.error}>تعذّر تحميل بلاغاتك. أعد فتح الصفحة للمحاولة مجددًا.</Copy>}
      {!loading && !error && !reports.length && <Copy style={styles.center}>لم تنشر أي إعلان بعد</Copy>}
      <View>
        {reports.map((report, index) => (
          <LostFoundCard personal key={report.id} report={report} index={index}
            onPress={() => navigation.navigate("LostFoundDetails", { id: report.id })} />
        ))}
      </View>
    </LostFoundPage>
  );
}
