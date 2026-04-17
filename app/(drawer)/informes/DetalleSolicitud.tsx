import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRoute } from "@react-navigation/native";
import { router } from "expo-router";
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
      if (!tokenStorage) throw new Error("No existe token en sesión");

      setToken(tokenStorage);

      const response = await fetch(`${API_URL}/expensereports/full/${id}`, {
        method: "GET",
        headers: {
          Accept: "application/json",
          DOLAPIKEY: tokenStorage,
        },
      });

      const text = await response.text();
      if (!response.ok) {
        console.log("Respuesta error:", text);
        throw new Error("Error al obtener detalle");
      }

      setDetalle(JSON.parse(text));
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
      case "0": return "BORRADOR";
      case "2": return "VALIDADO";
      case "4": return "CANCELADO";
      case "5": return "APROBADO";
      case "6": return "PAGADO";
      case "28": return "CHEQUEADO";
      case "44": return "A PAGAR";
      case "99": return "RECHAZADO";
      default: return "PENDIENTE";
    }
  };

  const getEstadoStyle = (status: number | string) => {
    const estado = String(status);
    switch (estado) {
      case "0": return { backgroundColor: "#fef3c7", color: "#92400e" };
      case "2": return { backgroundColor: "#dbeafe", color: "#1e40af" };
      case "4": return { backgroundColor: "#e5e7eb", color: "#374151" };
      case "5": return { backgroundColor: "#dcfce7", color: "#166534" };
      case "6": return { backgroundColor: "#cffafe", color: "#0e7490" };
      case "28": return { backgroundColor: "#ede9fe", color: "#5b21b6" };
      case "44": return { backgroundColor: "#f0fdf4", color: "#15803d" };
      case "99": return { backgroundColor: "#fee2e2", color: "#991b1b" };
      default: return { backgroundColor: "#e5e7eb", color: "#374151" };
    }
  };

  const formatMoney = (value: string) =>
    parseFloat(value || "0").toLocaleString("es-CL");

  const descargarYMostrarImagen = (url: string) => {
    if (!token) return;
    console.log("Thumbnail presionado, mostrando modal:", url);
    setImagenSeleccionada(`${url}&DOLAPIKEY=${token}`);
    setModalVisible(true);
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

  const eliminarLinea = async (lineId) => {
  try {
    const token = await AsyncStorage.getItem("token");

    if (!token) {
      alert("No hay sesión");
      return;
    }

    const response = await fetch(
      `${API_URL}/expensereports/lines/${lineId}`,
      {
        method: "DELETE",
        headers: {
          Accept: "application/json",
          DOLAPIKEY: token,
        },
      }
    );

    const text = await response.text();

    if (!response.ok) {
      console.log("ERROR:", text);
      throw new Error("Error al eliminar");
    }

    alert("🗑️ Línea eliminada");

    // 🔥 refrescar datos
    obtenerDetalle();

  } catch (error) {
    console.log(error);
    alert("❌ Error al eliminar");
  }
};

  return (
    <>
      <ScrollView style={styles.container}>
        <View style={styles.titleContainer}>
          <Ionicons
            name="receipt-outline"
            size={24}
            color="#000"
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
            style={[styles.badge, { backgroundColor: estadoStyle.backgroundColor }]}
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
          <Text style={styles.totalFinal}>${formatMoney(detalle.total_ttc)}</Text>
        </View>

        {/* Líneas */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Líneas</Text>
           <View style={styles.container}>
              <TouchableOpacity
                style={styles.button}
                activeOpacity={0.85}
                onPress={() =>
                  router.push({
                    pathname: "/informes/NuevaLinea",
                    params: {
                      id: id, // 👈 este sí existe (el de la rendición)
                    },
                  })
                }
              >
                <Ionicons name="add-circle-outline" size={20} color="#fff" />
                <Text style={styles.text}>Nueva línea</Text>
              </TouchableOpacity>
            </View>
         {detalle.lines?.map((line: any) => (
          <TouchableOpacity
            key={line.line_id}
            activeOpacity={0.85}
            onPress={() =>
              router.push({
                pathname: "informes/DetalleLinea",
                params: {
                  lineId: line.line_id,
                },
              })
            }
          >
            
            <View style={styles.lineCard}>

              {/* HEADER */}
              <View style={styles.lineHeader}>
                <View>
                  <Text style={styles.docTitle}>id {line.line_id}</Text>
                  <Text style={styles.docTitle}>Documento #{line.ndocto}</Text>
                  <Text style={styles.supplier}>{line.soc_name}</Text>
                </View>

                <View style={styles.amountBox}>
                  <Text style={styles.amount}>
                    ${formatMoney(line.total_ttc)}
                  </Text>
                </View>
              </View>

              {/* INFO GRID */}
              <View style={styles.infoGrid}>

                <View style={styles.infoItem}>
                  <Text style={styles.label}>Fecha</Text>
                  <Text style={styles.value}>{line.date}</Text>
                </View>

                <View style={styles.infoItem}>
                  <Text style={styles.label}>Centro costo</Text>
                  <Text style={styles.value}>
                    {line.centro_costo ?? line.fk_centro_costo}
                  </Text>
                </View>

              </View>

              {/* COMMENT */}
              {line.comments ? (
                <View style={styles.commentBox}>
                  <Text style={styles.commentText}>
                    💬 {line.comments}
                  </Text>
                </View>
              ) : null}

              {/* IMAGES */}
              {line.images?.length > 0 && (
                <View style={styles.imageRow}>
                  {line.images.map((img: any) => (
                    <TouchableOpacity
                      key={img.id}
                      onPress={() =>
                        descargarYMostrarImagen(`${img.url}`)
                      }
                    >
                      <View style={styles.imageThumb}>
                        <Ionicons
                          name="image-outline"
                          size={22}
                          color="#6B7280"
                        />
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            {/* BOTONES */}
            <View style={styles.actionsRow}>
              
              {/* EDITAR */}
              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: "#2563eb" }]}
                onPress={() =>
                  router.push({
                    pathname: "/informes/EditarLinea",
                    params: {
                      id: id, // id de la rendición
                      lineId: line.line_id,

                      // 👇 TODOS LOS CAMPOS
                      date: line.date,
                      tipgas_id: line.tipgas_id,
                      tipgas_label: line.tipgas_label,

                      tipdoc_id: line.tipdoc_id,
                      tipdoc_label: line.tipdoc_label,

                      soc_id: line.soc_id,
                      soc_name: line.soc_name,

                      total_ttc: line.total_ttc,
                      ndocto: line.ndocto,

                      fk_centro_costo: line.fk_centro_costo,
                      centro_costo: line.centro_costo,

                      comments: line.comments,

                      // 👇 imagen (opcional)
                      image_url: line.images?.[0]?.url || null,
                      image_name: line.images?.[0]?.name || null,
                    },
                  })
                }
              >
                <Ionicons name="create-outline" size={18} color="#fff" />
                <Text style={styles.actionText}>Editar</Text>
              </TouchableOpacity>

              {/* ELIMINAR */}
              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: "#dc2626" }]}
                onPress={() => eliminarLinea(line.line_id)}
              >
                <Ionicons name="trash-outline" size={18} color="#fff" />
                <Text style={styles.actionText}>Eliminar</Text>
              </TouchableOpacity>

            </View>
            </View>
          </TouchableOpacity>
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

          {imagenSeleccionada && (
            <Image
              source={{ uri: imagenSeleccionada, headers: { DOLAPIKEY: token || "" } }}
              style={{ width: "95%", height: "75%" }}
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
    backgroundColor: "#F5F7FB",
    padding: 16,
  },

  /* HEADER */
  titleContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
    gap: 10,
  },

  title: {
    fontSize: 20,
    fontWeight: "900",
    color: "#111",
  },

  /* HERO CARD (RESUMEN PRINCIPAL) */
  heroCard: {
    backgroundColor: "#111",
    padding: 18,
    borderRadius: 20,
    marginBottom: 14,
  },

  heroRef: {
    color: "#fff",
    fontSize: 14,
    opacity: 0.8,
    marginBottom: 6,
  },

  heroAmount: {
    color: "#fff",
    fontSize: 26,
    fontWeight: "900",
  },

  heroStatusRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 12,
    alignItems: "center",
  },

  heroUser: {
    color: "#E5E7EB",
    fontSize: 12,
  },

  /* CARD BASE */
  card: {
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 18,
    marginBottom: 14,

    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },

  sectionTitle: {
    fontSize: 14,
    fontWeight: "900",
    marginBottom: 12,
    color: "#111",
  },

  /* GRID INFO */
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },

  gridItem: {
    width: "48%",
  },

  label: {
    fontSize: 11,
    color: "#6B7280",
    fontWeight: "600",
  },

  value: {
    fontSize: 13,
    fontWeight: "700",
    color: "#111",
    marginTop: 2,
  },

  /* BADGE */
  badge: {
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 20,
  },

  badgeText: {
    fontSize: 11,
    fontWeight: "800",
  },

  /* TOTAL */
  totalFinal: {
    fontSize: 22,
    fontWeight: "900",
    color: "#111",
    marginTop: 6,
  },

  /* TIMELINE ESTADO */
  timelineBox: {
    marginTop: 10,
    paddingLeft: 10,
  },

  timelineItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 6,
  },

  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#111",
    marginRight: 8,
  },

  timelineText: {
    fontSize: 12,
    color: "#6B7280",
  },

  /* LINEAS */
  linea: {
    marginTop: 12,
    padding: 14,
    backgroundColor: "#F9FAFB",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#EEF2F7",
  },

  lineTitle: {
    fontWeight: "900",
    color: "#111",
    marginBottom: 6,
  },

  lineText: {
    fontSize: 12,
    color: "#374151",
    marginBottom: 2,
  },

  /* IMAGES */
  imageRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 10,
  },

  thumbnail: {
    width: 80,
    height: 80,
    borderRadius: 14,
    marginRight: 10,
    marginTop: 10,

    backgroundColor: "#F3F4F6",
    justifyContent: "center",
    alignItems: "center",

    borderWidth: 1,
    borderColor: "#E5E7EB",
  },

  /* MODAL */
  modalContainer: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.95)",
    justifyContent: "center",
    alignItems: "center",
  },

  modalClose: {
    position: "absolute",
    top: 50,
    right: 20,
    backgroundColor: "rgba(255,255,255,0.1)",
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
  },

  /* CENTER */
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  lineCard: {
  backgroundColor: "#fff",
  padding: 16,
  borderRadius: 18,
  marginTop: 12,

  shadowColor: "#000",
  shadowOpacity: 0.05,
  shadowRadius: 10,
  elevation: 2,
  borderWidth: 1,
  borderColor: "#EEF2F7",
},

lineHeader: {
  flexDirection: "row",
  justifyContent: "space-between",
  alignItems: "flex-start",
  marginBottom: 10,
},

docTitle: {
  fontSize: 14,
  fontWeight: "900",
  color: "#111",
},

supplier: {
  fontSize: 12,
  color: "#6B7280",
  marginTop: 2,
},

amountBox: {
  backgroundColor: "#111",
  paddingVertical: 6,
  paddingHorizontal: 10,
  borderRadius: 12,
},

amount: {
  color: "#fff",
  fontWeight: "900",
  fontSize: 13,
},

infoGrid: {
  flexDirection: "row",
  justifyContent: "space-between",
  marginTop: 10,
},

infoItem: {
  width: "48%",
},

label: {
  fontSize: 10,
  color: "#9CA3AF",
  fontWeight: "600",
},

value: {
  fontSize: 12,
  fontWeight: "700",
  color: "#111",
  marginTop: 2,
},

commentBox: {
  marginTop: 10,
  padding: 10,
  backgroundColor: "#F9FAFB",
  borderRadius: 12,
  borderLeftWidth: 3,
  borderLeftColor: "#C6B57A",
},

commentText: {
  fontSize: 12,
  color: "#374151",
},

imageRow: {
  flexDirection: "row",
  flexWrap: "wrap",
  marginTop: 10,
  gap: 8,
},

imageThumb: {
  width: 55,
  height: 55,
  borderRadius: 12,
  backgroundColor: "#F3F4F6",

  justifyContent: "center",
  alignItems: "center",

  borderWidth: 1,
  borderColor: "#E5E7EB",
},
 container: {
    marginVertical: 10,
  },

  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,

    backgroundColor: "#111",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 14,

    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 3,
  },

  text: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "900",
  },
  actionsRow: {
  flexDirection: "row",
  justifyContent: "space-between",
  marginTop: 14,
  gap: 10,
},

actionBtn: {
  flex: 1,
  flexDirection: "row",
  justifyContent: "center",
  alignItems: "center",
  gap: 6,
  paddingVertical: 10,
  borderRadius: 12,
},

actionText: {
  color: "#fff",
  fontWeight: "800",
},

});