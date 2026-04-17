import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  DrawerContentScrollView,
  DrawerItem,
} from "@react-navigation/drawer";
import { router } from "expo-router";
import { Alert, StyleSheet, Text } from "react-native";


export default function CustomDrawer(props: any) {
  return (
    <DrawerContentScrollView {...props}>
      <Text style={styles.title}>Home</Text>
      <DrawerItem
        label="Dashboard"
        icon={({ size, color }) => (
          <Ionicons name="home-outline" size={size} color={color} />
        )}
        onPress={() => router.push("/")}
      />

      
      {/* ===== SOLICITUD ===== */}
      <Text style={styles.title}>Solicitud de dinero</Text>

      <DrawerItem
        label="Nuevo"
        icon={({ size, color }) => (
          <Ionicons name="add-circle-outline" size={size} color={color} />
        )}
        onPress={() => router.push("/solicitud/nuevo")}
      />

      <DrawerItem
        label="Listado"
        icon={({ size, color }) => (
          <Ionicons name="list-outline" size={size} color={color} />
        )}
        onPress={() => router.push("/solicitud/listado")}
      />

     

      {/* ===== INFORMES ===== */}
      <Text style={styles.title}>Informes de gastos</Text>

      <DrawerItem
        label="Nuevo"
        icon={({ size, color }) => (
          <Ionicons name="create-outline" size={size} color={color} />
        )}
        onPress={() => router.push("/informes/nuevo")}
      />

      <DrawerItem
        label="Listado"
        icon={({ size, color }) => (
          <Ionicons name="document-text-outline" size={size} color={color} />
        )}
        onPress={() => router.push("/informes/listado")}
      />

   

      <DrawerItem
        label="Cerrar sesión"
        labelStyle={{ color: "#d11a2a", fontWeight: "600" }}
        inactiveTintColor="#d11a2a"
        icon={({ size }) => (
          <Ionicons name="log-out-outline" size={size} color="#d11a2a" />
        )}
        onPress={() => {
          Alert.alert(
            "Cerrar sesión",
            "¿Estás seguro que deseas salir?",
            [
              { text: "Cancelar", style: "cancel" },
              {
                text: "Salir",
                style: "destructive",
                onPress: async () => {
                  // 👇 Aquí limpias sesión (si usas AsyncStorage)
                   await AsyncStorage.removeItem("token");

                  router.replace("/login"); // 👈 redirige al login
                },
              },
            ]
          );
        }}
      />

    </DrawerContentScrollView>
  );
}

const styles = StyleSheet.create({
  title: {
    marginLeft: 20,
    marginTop: 20,
    marginBottom: 10,
    fontSize: 16,
    fontWeight: "bold",
  },
});
