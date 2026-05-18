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
   // obtenerRendiciones();
 // }, []);
 useFocusEffect(
  useCallback(() => {
    obtenerRendiciones();
  }, [])
);

  const obtenerRendiciones = async () => {
  try {
    const token = await AsyncStorage.getItem("token");
    const userId = await AsyncStorage.getItem("userId");
    const userValidador = await AsyncStorage.getItem("userValidador");

    if (!token) throw new Error("No existe token en sesión");

    let url = "";

    if (!userValidador?.trim()) {
      // 👉 SIN validador
      url = `${API_URL}/expensereports?sortfield=t.rowid&sortorder=ASC&limit=100&sqlfilters=${encodeURIComponent(`(fk_user_author=${userId})`)}`;
    } else {
      // 👉 CON validador
      const filtros = `(fk_user_author=${userId}) or (fk_user_valid=${userValidador})`;

      url = `${API_URL}/expensereports?sortfield=t.rowid&sortorder=ASC&limit=100&sqlfilters=${encodeURIComponent(filtros)}`;
    }

    console.log("🌐 URL FINAL:", url);

    const response = await fetch(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
        DOLAPIKEY: token,
      },
    });

    const result = await response.json();
    const soloCabeceras = result.map(({ lines, ...cabecera }) => cabecera);

    setData(soloCabeceras);

  } catch (err: any) {
    setError(err.message);
  } finally {
    setLoading(false);
  }
};

  const mapEstado = (status) => {
    switch (status) {
      case "0": return "BORRADOR";
      case "2": return "VALIDADO";
      case "4": return "CANCELADO";
      case "5": return "APROBADO";
      case "6": return "PAGADO";
      case "28": return "CHEQUEADO";
      case "44": return "A PAGAR";
      case "99": return "RECHAZADO";
      default: return "DESCONOCIDO";
    }
  };

  const getEstadoStyle = (status) => {
    switch (status) {
      case "5":
        return { bg: "#DCFCE7", color: "#166534" };
      case "99":
        return { bg: "#FEE2E2", color: "#991B1B" };
      case "0":
        return { bg: "#FEF3C7", color: "#92400E" };
      default:
        return { bg: "#E5E7EB", color: "#111827" };
    }
  };

  const dataFiltrada = data.filter((item) => {
    const matchEstado =
      filtro === "TODOS"
        ? true
        : mapEstado(item.status) === filtro;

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
      pathname: "informes/DetalleSolicitud",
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
    const estado = getEstadoStyle(item.status);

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
              {mapEstado(item.status)}
            </Text>
          </View>
        </View>

        <Text style={styles.user}>
          {item.user_author_infos || "Sin usuario"}
        </Text>

        <Text style={styles.date}>
          📅 {fechaInicio} → {fechaFin}
        </Text>

        <Text style={styles.amount}>
          {formatear(item.total_ttc)}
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
        <Ionicons name="document-text-outline" size={26} color="#111" />
        <View>
          <Text style={styles.title}>Listado de Informe de Gastos</Text>
          <Text style={styles.subtitle}>Gestión de rendiciones</Text>
        </View>
      </View>

      {/* FILTERS */}
      <View style={styles.filters}>
        {["TODOS", "APROBADO", "BORRADOR", "VALIDADO", "CANCELADO"].map((item) => (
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

  /* HEADER */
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

  /* FILTERS */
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

  /* SEARCH */
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    marginBottom: 14,

    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },

  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 14,
    color: "#111",
  },

  /* CARD */
  card: {
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 18,
    marginBottom: 12,

    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 10,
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

  user: {
    color: "#374151",
    marginBottom: 4,
    fontSize: 13,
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

  /* BADGE */
  badge: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 20,
  },

  badgeText: {
    fontSize: 11,
    fontWeight: "700",
  },

  /* STATES */
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

});
