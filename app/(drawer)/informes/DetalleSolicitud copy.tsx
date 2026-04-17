import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRoute } from "@react-navigation/native";
import { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Image,
    Modal,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

const API_URL =
  "http://192.168.1.208/rendicionesdesa.wss.cl/api/index.php";

const BASE_FILES_URL = "http://192.168.1.208";

export default function DetalleSolicitud() {
  const route = useRoute();
  const { id } = route.params as { id: number };

  const [detalle, setDetalle] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);

  const [modalVisible, setModalVisible] = useState(false);
  const [imagenSeleccionada, setImagenSeleccionada] = useState<string | null>(
    null
  );

  useEffect(() => {
    obtenerDetalle();
  }, []);

  const obtenerDetalle = async () => {
    try {
      const tokenStorage = await AsyncStorage.getItem("token");

      if (!tokenStorage) {
        throw new Error("No existe token en sesión");
      }

      setToken(tokenStorage);

      const response = await fetch(
        `${API_URL}/expensereports/full/${id}`,
        {
          method: "GET",
          headers: {
            Accept: "application/json",
            DOLAPIKEY: tokenStorage,
          },
        }
      );

      const text = await response.text();

      if (!response.ok) {
        console.log("Respuesta error:", text);
        throw new Error("Error al obtener detalle");
      }

      const result = JSON.parse(text);
      setDetalle(result);
    } catch (err: any) {
      setError(err.message);
      console.log("Error detalle:", err);
    } finally {
      setLoading(false);
    }
  };

  const mapEstado = (status: number | string) => {
    const estado = String(status);
    switch (estado) {
      case "0":
        return "BORRADOR";
      case "2":
        return "VALIDADO";
      case "4":
        return "CANCELADO";
      case "5":
        return "APROBADO";
      case "6":
        return "PAGADO";
      case "28":
        return "CHEQUEADO";
      case "44":
        return "A PAGAR";
      case "99":
        return "RECHAZADO";
      default:
        return "PENDIENTE";
    }
  };

  const getEstadoStyle = (status: number | string) => {
    const estado = String(status);

    switch (estado) {
      case "0":
        return { backgroundColor: "#fef3c7", color: "#92400e" };
      case "2":
        return { backgroundColor: "#dbeafe", color: "#1e40af" };
      case "4":
        return { backgroundColor: "#e5e7eb", color: "#374151" };
      case "5":
        return { backgroundColor: "#dcfce7", color: "#166534" };
      case "6":
        return { backgroundColor: "#cffafe", color: "#0e7490" };
      case "28":
        return { backgroundColor: "#ede9fe", color: "#5b21b6" };
      case "44":
        return { backgroundColor: "#f0fdf4", color: "#15803d" };
      case "99":
        return { backgroundColor: "#fee2e2", color: "#991b1b" };
      default:
        return { backgroundColor: "#e5e7eb", color: "#374151" };
    }
  };

  const formatMoney = (value: string) => {
    return parseFloat(value || "0").toLocaleString("es-CL");
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (error || !detalle) {
    return (
      <View style={styles.center}>
        <Text style={{ color: "red" }}>{error ?? "Sin datos"}</Text>
      </View>
    );
  }

  const estadoStyle = getEstadoStyle(detalle.status);

  return (
    <>
      <ScrollView style={styles.container}>
        <View style={styles.titleContainer}>
          <Ionicons
            name="receipt-outline"
            size={24}
            color="#C6B57A"
            style={{ marginRight: 8 }}
          />
          <Text style={styles.title}>Detalle de la Rendición</Text>
        </View>

        {/* Información General */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Información General</Text>

          <Text style={styles.label}>Referencia</Text>
          <Text style={styles.value}>{detalle.ref}</Text>

          <Text style={styles.label}>Correlativo</Text>
          <Text style={styles.value}>{detalle.correlativo}</Text>

          <Text style={styles.label}>Autor</Text>
          <Text style={styles.value}>{detalle.author_name}</Text>

          <Text style={styles.label}>Validador</Text>
          <Text style={styles.value}>{detalle.valid_name ?? "—"}</Text>

          <Text style={styles.label}>Fecha Inicio</Text>
          <Text style={styles.value}>{detalle.date_debut}</Text>

          <Text style={styles.label}>Fecha Fin</Text>
          <Text style={styles.value}>{detalle.date_fin}</Text>

          <Text style={styles.label}>Estado</Text>
          <View
            style={[
              styles.badge,
              { backgroundColor: estadoStyle.backgroundColor },
            ]}
          >
            <Text style={[styles.badgeText, { color: estadoStyle.color }]}>
              {mapEstado(detalle.status)}
            </Text>
          </View>
        </View>

        {/* Totales */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Totales</Text>

          <Text style={styles.label}>Total Final</Text>
          <Text style={styles.totalFinal}>
            ${formatMoney(detalle.total_ttc)}
          </Text>
        </View>

        {/* Líneas */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Líneas</Text>

          {detalle.lines?.map((line: any) => (
            <View key={line.line_id} style={styles.linea}>
              <Text style={styles.lineTitle}>
                Documento: {line.ndocto}
              </Text>

              <Text>Proveedor: {line.soc_name}</Text>
              <Text>Fecha: {line.date}</Text>
              <Text>Monto: ${formatMoney(line.total_ttc)}</Text>
              <Text>
                Centro Costo:{" "}
                {line.centro_costo ?? line.fk_centro_costo}
              </Text>
              <Text>Comentario: {line.comments}</Text>

              {line.images?.length > 0 && (
                <View style={{ marginTop: 10 }}>
                  {line.images.map((img: any) => (
                    <TouchableOpacity
                      key={img.id}
                      onPress={() => {
                        setImagenSeleccionada(
                          `${BASE_FILES_URL}${img.url}`
                        );
                        setModalVisible(true);
                      }}
                    >
                      <Image
                        source={{
                          uri: `${BASE_FILES_URL}${img.thumb}`,
                          headers: {
                            DOLAPIKEY: token ?? "",
                          },
                        }}
                        style={styles.thumbnail}
                      />
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>
          ))}
        </View>
      </ScrollView>

      {/* Modal Imagen */}
      <Modal visible={modalVisible} transparent animationType="fade">
        <View style={styles.modalContainer}>
          <TouchableOpacity
            style={styles.modalClose}
            onPress={() => setModalVisible(false)}
          >
            <Text style={{ color: "white", fontSize: 18 }}>Cerrar</Text>
          </TouchableOpacity>

          {imagenSeleccionada && token && (
            <Image
              source={{
                uri: imagenSeleccionada,
                headers: {
                  DOLAPIKEY: token,
                },
              }}
              style={styles.modalImage}
              resizeMode="contain"
            />
          )}
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: "#f2f4f7",
  },
  titleContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
  },
  title: {
    fontSize: 22,
    fontWeight: "bold",
  },
  card: {
    backgroundColor: "#ffffff",
    padding: 16,
    borderRadius: 10,
    marginBottom: 15,
    elevation: 3,
  },
  sectionTitle: {
    fontWeight: "bold",
    fontSize: 16,
    marginBottom: 10,
  },
  label: {
    marginTop: 10,
    fontWeight: "bold",
  },
  value: {
    marginTop: 4,
  },
  totalFinal: {
    marginTop: 4,
    fontWeight: "bold",
    fontSize: 18,
    color: "#2563eb",
  },
  linea: {
    marginTop: 12,
    padding: 10,
    backgroundColor: "#f9fafb",
    borderRadius: 8,
  },
  lineTitle: {
    fontWeight: "bold",
  },
  badge: {
    marginTop: 8,
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 20,
    alignSelf: "flex-start",
  },
  badgeText: {
    fontWeight: "bold",
    fontSize: 12,
  },
  thumbnail: {
    width: 90,
    height: 90,
    borderRadius: 8,
    marginTop: 8,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.9)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalImage: {
    width: "95%",
    height: "75%",
  },
  modalClose: {
    position: "absolute",
    top: 50,
    right: 20,
    zIndex: 1,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
});