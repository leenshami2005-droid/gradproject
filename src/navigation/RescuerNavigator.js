import { SignedInTheme } from "../shared/theme/ServiceTheme";
import { useMotion } from "../shared/hooks/useMotion";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import PersonalTabs from "./PersonalTabs";
import CommunityPostsScreen from "../features/community/screens/CommunityPostsScreen";
import { EmergenciesScreen } from "../features/veterinarian/components/NearbyEmergencies";
import RescuerScreen, { MyCases } from "../features/rescuer/Screens";
import { Application } from "../features/rescuer/Profile";

const Tabs = createBottomTabNavigator();
const Stack = createNativeStackNavigator();
function RescuerTabs() {
  const reduce = useMotion();
  return <Tabs.Navigator screenOptions={{ headerShown:false,animation: reduce === false ? "fade" : "none" }}
    tabBar={props=><PersonalTabs {...props} />}>
    <Tabs.Screen name="RescuerHome" component={RescuerScreen} options={{title:"الرئيسية"}} />
    <Tabs.Screen name="Community" component={CommunityPostsScreen} options={{title:"المنشورات"}} />
    <Tabs.Screen name="Account" component={RescuerScreen} options={{title:"حسابي"}} />
  </Tabs.Navigator>;
}
export default function RescuerNavigator() {
  const reduce = useMotion();
  return <SignedInTheme><Stack.Navigator screenOptions={{ animation: reduce === false ? "fade" : "none", headerShown:false}}>
    <Stack.Screen name="RescuerTabs" component={RescuerTabs} />
    <Stack.Screen name="Application" component={Application} />
    <Stack.Screen name="MyCases" component={MyCases} />
    <Stack.Screen name="Emergencies" component={EmergenciesScreen} />
  </Stack.Navigator></SignedInTheme>;
}
