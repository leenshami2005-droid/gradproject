import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { AdminDanger } from "../features/rescuer/Danger";
import Stores from "../features/stores/Directory";
import StoreEditor from "../features/stores/StoreEditor";
import BubbleTabBar from "./BubbleTabBar";
import { AssistantSoon } from "./PawMenu";
import { AdminLayout } from "../shared/theme/AdminLayout";
import { AdminStatistics, AdminHome, AdminAccount, AdminList } from "../features/admin/screens/AdminLists";
import { AdminMember, AdminReport } from "../features/admin/screens/AdminDetails";

const Tabs = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function AdminTabs() {
  return (
    <Tabs.Navigator
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <BubbleTabBar {...props} main />}
    >
      <Tabs.Screen name="Dashboard" component={AdminHome} options={{ title: "الرئيسية" }} />
      <Tabs.Screen name="Statistics" component={AdminStatistics} options={{ title: "الإحصائيات" }} />
      <Tabs.Screen name="Review" component={AdminList} options={{ title: "التوثيق" }} />
      <Tabs.Screen name="AdminAccount" component={AdminAccount} options={{ title: "حسابي" }} />
    </Tabs.Navigator>
  );
}

export default function AdminNavigator() {
  return (
    <AdminLayout.Provider value={true}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="AdminTabs" component={AdminTabs} />
        <Stack.Screen name="Reports" component={AdminList} />
        <Stack.Screen name="Assistant" component={AssistantSoon} />
        <Stack.Screen name="AdminDanger" component={AdminDanger} />
        <Stack.Screen name="AdminStores" component={Stores} />
        <Stack.Screen name="StoreEditor" component={StoreEditor} />
        <Stack.Screen name="Users" component={AdminList} />
        <Stack.Screen name="Clinics" component={AdminList} />
        <Stack.Screen name="History" component={AdminList} />
        <Stack.Screen name="Member" component={AdminMember} />
        <Stack.Screen name="ReportDetail" component={AdminReport} />
      </Stack.Navigator>
    </AdminLayout.Provider>
  );
}
