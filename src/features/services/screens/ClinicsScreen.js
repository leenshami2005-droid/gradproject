import { useContext, useEffect, useState } from "react";
import { LocationContext } from "../../../shared/context/LocationContext";
import { TextInput, View } from "react-native";
import { adminText } from "../../../shared/theme/AdminLayout";
import { styles, colors } from "../../../shared/theme/rifqTheme";
import { useServiceTheme } from "../../../shared/theme/ServiceTheme";
import Copy from "../../../shared/components/Copy";
import LineIcon from "../../../shared/components/LineIcon";
import VetPage from "../../veterinarian/components/VetPage";
import ClinicCard from "../../appointments/components/ClinicCard";
import { Strip, Chip, Feedback } from "../../appointments/components/Controls";
import { useClock, useDirectory } from "../../appointments/services/useAppointments";
import { filterClinics } from "../../appointments/utils/schedule";

export default function ClinicsScreen({ navigation }) {
  const { state: { userLocation }, getUserLocation } = useContext(LocationContext);
  const [search, setSearch] = useState("");
  const [service, select] = useState("");
  const surface = useServiceTheme();
  const source = useDirectory();
  const now = useClock();
  useEffect(() => { if (!userLocation) getUserLocation(); }, [userLocation, getUserLocation]);
  const services = new Set(source.rows.flatMap(c => c.services));
  const rows = filterClinics(source.rows, search, service, userLocation);
  return <VetPage arabic title="العيادات البيطرية" onBack={navigation.goBack}>
    <View style={[styles.input, surface.field, styles.row]}>
      <LineIcon name="search" size={21} />
      <TextInput accessibilityLabel="البحث" placeholder="اسم العيادة أو الطبيب" placeholderTextColor={colors.muted}
        style={[styles.fill, styles.text, adminText]} value={search} onChangeText={setSearch} />
    </View>
    <Strip>
      {["", ...services].map(s => <Chip key={s} label={s || "كل الخدمات"}
        selected={s === service} onPress={() => select(s)} />)}
    </Strip>
    <Feedback source={source} empty={!rows.length && (search || service
      ? "لا توجد نتائج مطابقة. جرّب تغيير البحث أو الخدمة." : "لا توجد عيادات متاحة حالياً.")} />
    {rows.some(c => Number.isFinite(c.distance)) && <Copy style={[styles.muted, { fontSize: 13 }]}>العيادات مرتبة حسب الأقرب إليك</Copy>}
    {rows.map(c => <ClinicCard key={c.id} clinic={c} now={now}
      open={() => navigation.navigate("ClinicDetails", { id: c.id })} />)}
  </VetPage>;
}
