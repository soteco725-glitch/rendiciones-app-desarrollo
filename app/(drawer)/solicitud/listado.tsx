import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

const API_URL =
  "http://192.168.1.208/rendicionesdesa.wss.cl/api/index.php";

export default function ListaSolicitudes() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [filtro, setFiltro] = useState("TODOS");
  const [filtroRef, setFiltroRef] = useState("");

//useEffect(() => {
  //  obtenerSolicitudes();
 // }, []);

 useFocusEffect(
  useCallback(() => {
    obtenerSolicitudes();
  }, [])
);

  const obtenerSolicitudes = async () => {
    try {
      const token = await AsyncStorage.getItem("token");

      if (!token) throw new Error("No existe token en sesión");

      const response = await fetch(
        `${API_URL}/moneyrequestapi?sortfield=t.rowid&sortorder=ASC`,
        {
          method: "GET",
          headers: {
            Accept: "application/json",
            DOLAPIKEY: token,
          },
        }
      );

      const result = await response.json();

      setData(result || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // 🔥 MAPEO NUEVO DE ESTADOS
  const mapEstado = (status) => {
    switch (status) {
      case "0": return "PENDIENTE";
      case "1": return "BORRADOR";
      case "2": return "ESPERANDO APROBACIÓN";
      case "3": return "APROBADO";
      case "5": return "RECHAZADO";
      default: return "DESCONOCIDO";
    }
  };

  const getEstadoStyle = (status) => {
    switch (status) {
      case "1":
        return { bg: "#F3F4F6", color: "#000" };
      case "2":
        return { bg: "#166534", color: "#fff" };
      case "0":
        return { bg: "#FEF3C7", color: "#92400E" };
      case "3":
        return { bg: "#166534", color: "#fff" };
      case "5":
        return { bg: "#F3F4F6", color: "#000" };
      default:
        return { bg: "#E5E7EB", color: "#111827" };
    }
  };

  const dataFiltrada = data.filter((item) => {
    const matchEstado =
      filtro === "TODOS"
        ? true
        : mapEstado(item.statut) === filtro;

    const matchRef =
      filtroRef === ""
        ? true
        : String(item.ref || "")
            .toLowerCase()
            .includes(filtroRef.toLowerCase());

    return matchEstado && matchRef;
  });

  const navegarDetalle = (id) => {
    router.push({
      pathname: "solicitud/DetalleSolicitud",
      params: { id },
    });
  };

  const formatear = (valor) =>
    new Intl.NumberFormat("es-CL", {
      style: "currency",
      currency: "CLP",
      minimumFractionDigits: 0,
    }).format(Number(valor || 0));

  const renderItem = ({ item }) => {
    const estado = getEstadoStyle(item.statut);

    const fechaInicio = item.date_debut
      ? new Date(item.date_debut * 1000).toLocaleDateString("es-CL")
      : "-";

    const fechaFin = item.date_fin
      ? new Date(item.date_fin * 1000).toLocaleDateString("es-CL")
      : "-";

    return (
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.85}
        onPress={() => navegarDetalle(item.id)}
      >
        <View style={styles.cardTop}>
          <Text style={styles.ref}>#{item.ref}</Text>

          <View style={[styles.badge, { backgroundColor: estado.bg }]}>
            <Text style={[styles.badgeText, { color: estado.color }]}>
              {mapEstado(item.statut)}
            </Text>
          </View>
        </View>

        <Text style={styles.date}>
          📅 {fechaInicio} → {fechaFin}
        </Text>

        <Text style={styles.amount}>
          {formatear(item.cash)}
        </Text>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#111" />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={{ color: "red" }}>{error}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>

      {/* HEADER */}
      <View style={styles.header}>
        <Ionicons name="wallet-outline" size={26} color="#111" />
        <View>
          <Text style={styles.title}>Listado Solicitudes de Dinero</Text>
          <Text style={styles.subtitle}>Listado general</Text>
        </View>
      </View>

      {/* FILTERS */}
      <View style={styles.filters}>
        {["TODOS", "APROBADO", "PENDIENTE", "RECHAZADO"].map((item) => (
          <TouchableOpacity
            key={item}
            style={[styles.chip, filtro === item && styles.chipActive]}
            onPress={() => setFiltro(item)}
          >
            <Text style={[styles.chipText, filtro === item && styles.chipTextActive]}>
              {item}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* SEARCH */}
      <View style={styles.searchBox}>
        <Ionicons name="search-outline" size={18} color="#6B7280" />
        <TextInput
          placeholder="Buscar por REF..."
          placeholderTextColor="#9CA3AF"
          value={filtroRef}
          onChangeText={setFiltroRef}
          style={styles.searchInput}
        />
      </View>

      {/* LIST */}
      <FlatList
        data={dataFiltrada}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderItem}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7FB",
    padding: 16,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 16,
  },

  title: {
    fontSize: 20,
    fontWeight: "800",
    color: "#111",
  },

  subtitle: {
    fontSize: 12,
    color: "#6B7280",
  },

  filters: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 12,
  },

  chip: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: "#E5E7EB",
  },

  chipActive: {
    backgroundColor: "#111",
  },

  chipText: {
    fontSize: 12,
    color: "#6B7280",
    fontWeight: "600",
  },

  chipTextActive: {
    color: "#fff",
  },

  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    marginBottom: 14,
    elevation: 2,
  },

  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 14,
    color: "#111",
  },

  card: {
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 18,
    marginBottom: 12,
    elevation: 2,
  },

  cardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
    alignItems: "center",
  },

  ref: {
    fontWeight: "800",
    color: "#111",
    fontSize: 14,
  },

  date: {
    fontSize: 12,
    color: "#6B7280",
  },

  amount: {
    marginTop: 8,
    fontSize: 16,
    fontWeight: "900",
    color: "#111",
  },

  badge: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 20,
  },

  badgeText: {
    fontSize: 11,
    fontWeight: "700",
  },

  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
});