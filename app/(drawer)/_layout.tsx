import { Ionicons } from "@expo/vector-icons";
import { DrawerActions } from "@react-navigation/native";
import { Drawer } from "expo-router/drawer";
import CustomDrawer from "./components/CustomDrawer";

export default function Layout() {
  return (
    <Drawer
      drawerContent={(props) => <CustomDrawer {...props} />}
      screenOptions={({ navigation }) => ({
        headerTitle: "",
        drawerStyle: {
          width: 240,        
          
        },
        headerLeft: () => {
          const isOpen =
            navigation.getState()?.history?.some(
              (it: any) => it.type === "drawer"
            );

          return (
            <Ionicons
              name={isOpen ? "close-outline" : "reorder-three-outline"}
              size={28}
              style={{ marginLeft: 15 }}
              onPress={() =>
                navigation.dispatch(DrawerActions.toggleDrawer())
              }
            />
          );
        },
      })}
    />
  );
}
