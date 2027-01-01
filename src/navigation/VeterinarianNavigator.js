import { SignedInTheme } from "../shared/theme/ServiceTheme";
import { useMotion } from "../shared/hooks/useMotion";
import { useContext, useEffect } from "react";
import { AppState } from "react-native";
import { db } from "../config/firebase";
import { Context as AuthContext } from "../features/auth/context/AuthContext";
import { syncClinic } from "../features/appointments/services/directory";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { AssistanceScreen } from "../features/sos/components/AssistanceHistory";
import PersonalTabs from "./PersonalTabs";
import AccountScreen from "../features/account/screens/AccountScreen";
import CommunityPostsScreen from "../features/community/screens/CommunityPostsScreen";
import VeterinarianHomeScreen from "../features/veterinarian/screens/VeterinarianHomeScreen";
import VerificationScreen from "../features/veterinarian/screens/VerificationScreen";
import AppointmentDetailsScreen from "../features/appointments/screens/AppointmentDetailsScreen";
import AppointmentsScreen from "../features/veterinarian/screens/AppointmentsScreen";
import ClinicManagementScreen from "../features/veterinarian/screens/ClinicManagementScreen";
import { EmergenciesScreen } from "../features/veterinarian/components/NearbyEmergencies";

const Tabs = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function VeterinarianTabs() {
  const reduce = useMotion();
  return <Tabs.Navigator screenOptions={{ headerShown: false, animation: reduce === false ? "fade" : "none" }}
    tabBar={props => <PersonalTabs {...props} />}>
    <Tabs.Screen name="VetHome" component={VeterinarianHomeScreen} options={{ title: "الرئيسية" }} />
    <Tabs.Screen name="Community" component={CommunityPostsScreen} options={{ title: "المنشورات" }} />
    <Tabs.Screen name="Account" component={AccountScreen} options={{ title: "حسابي" }} />
  </Tabs.Navigator>;
}

export default function VeterinarianNavigator() {
  const reduce = useMotion();
  const { state: { profile } } = useContext(AuthContext);
  useEffect(() => {
    if (profile.verificationStatus !== "verified") return;
    function publish() {
      syncClinic(db, profile.uid).catch(error => console.warn("Clinic sync failed", error.code));
    }
    publish();
    const listener = AppState.addEventListener("change", state => { if (state === "active") publish(); });
    return () => listener.remove();
  }, [profile.uid, profile.verificationStatus]);
  return <SignedInTheme><Stack.Navigator screenOptions={{ animation: reduce === false ? "fade" : "none",  headerShown: false }}>
    <Stack.Screen name="VetTabs" component={VeterinarianTabs} />
    <Stack.Screen name="Verification" component={VerificationScreen} />
    <Stack.Screen name="ClinicManagement" component={ClinicManagementScreen} />
    <Stack.Screen name="AppointmentDetails" component={AppointmentDetailsScreen} />
    <Stack.Screen name="Appointments" component={AppointmentsScreen} />
    <Stack.Screen name="Assistance" component={AssistanceScreen} />
    <Stack.Screen name="Emergencies" component={EmergenciesScreen} />
  </Stack.Navigator></SignedInTheme>;
}
