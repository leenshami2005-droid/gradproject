import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import BubbleTabBar from "./BubbleTabBar";
import CommunityPostsScreen from "../features/community/screens/CommunityPostsScreen";
import { EmergenciesScreen } from "../features/veterinarian/components/NearbyEmergencies";
import RescuerScreen, { MyCases } from "../features/rescuer/Screens";
import { Application } from "../features/rescuer/Profile";

const Tabs = createBottomTabNavigator();
const Stack = createNativeStackNavigator();
function RescuerTabs() {
  return <Tabs.Navigator screenOptions={{ headerShown:false,animation:"fade" }}
    tabBar={props=><BubbleTabBar {...props} main />}>
    <Tabs.Screen name="RescuerHome" component={RescuerScreen} options={{title:"الرئيسية"}} />
    <Tabs.Screen name="Community" component={CommunityPostsScreen} options={{title:"المنشورات"}} />
    <Tabs.Screen name="Account" component={RescuerScreen} options={{title:"حسابي"}} />
  </Tabs.Navigator>;
}
export default function RescuerNavigator() {
  return <Stack.Navigator screenOptions={{headerShown:false}}>
    <Stack.Screen name="RescuerTabs" component={RescuerTabs} />
    <Stack.Screen name="Application" component={Application} />
    <Stack.Screen name="MyCases" component={MyCases} />
    <Stack.Screen name="Emergencies" component={EmergenciesScreen} />
  </Stack.Navigator>;
}
