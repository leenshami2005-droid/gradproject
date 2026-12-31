import { SignedInTheme } from "../shared/theme/ServiceTheme";
import { useMotion } from "../shared/hooks/useMotion";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import Stores from "../features/stores/Directory";
import StoreEditor from "../features/stores/StoreEditor";
import PersonalTabs from "./PersonalTabs";
import { AssistantSoon } from "./PawMenu";
import { AdminLayout } from "../shared/theme/AdminLayout";
import { AdminStatistics, AdminHome, AdminAccount, AdminList } from "../features/admin/screens/AdminLists";
import { AdminMember, AdminReport } from "../features/admin/screens/AdminDetails";

const Tabs = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function AdminTabs() {
  const reduce = useMotion();
  return (
    <Tabs.Navigator
      screenOptions={{ headerShown: false, animation: reduce === false ? "fade" : "none" }}
      tabBar={(props) => <PersonalTabs {...props} />}
    >
      <Tabs.Screen name="Dashboard" component={AdminHome} options={{ title: "الرئيسية" }} />
      <Tabs.Screen name="Statistics" component={AdminStatistics} options={{ title: "الإحصائيات" }} />
      <Tabs.Screen name="Review" component={AdminList} options={{ title: "التوثيق" }} />
      <Tabs.Screen name="AdminAccount" component={AdminAccount} options={{ title: "حسابي" }} />
    </Tabs.Navigator>
  );
}

export default function AdminNavigator() {
  const reduce = useMotion();
  return (
    <AdminLayout.Provider value={true}>
      <SignedInTheme><Stack.Navigator screenOptions={{ animation: reduce === false ? "fade" : "none",  headerShown: false }}>
        <Stack.Screen name="AdminTabs" component={AdminTabs} />
        <Stack.Screen name="Reports" component={AdminList} />
        <Stack.Screen name="Assistant" component={AssistantSoon} />
        <Stack.Screen name="AdminStores" component={Stores} />
        <Stack.Screen name="StoreEditor" component={StoreEditor} />
        <Stack.Screen name="Users" component={AdminList} />
        <Stack.Screen name="Rescuers" component={AdminList} />
        <Stack.Screen name="Clinics" component={AdminList} />
        <Stack.Screen name="History" component={AdminList} />
        <Stack.Screen name="Member" component={AdminMember} />
        <Stack.Screen name="ReportDetail" component={AdminReport} />
      </Stack.Navigator></SignedInTheme>
    </AdminLayout.Provider>
  );
}
