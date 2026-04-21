import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

const BASE_URL = "http://192.168.1.208/rendicionesdesa.wss.cl/api/index.php";

interface SolicitudDetalle {
  id: string;
  ref: string;
  description: string;
  date_create: number;
  date_debut: number;
  date_fin: number | string;
  fk_user: string;
  fk_validator: string;
  fk_type: string;
  statut: string;
  cash: string;
}

export default function DetalleSolicitudScreen() {
  const { id } = useLocalSearchParams();
  const solicitudId = Array.isArray(id) ? id[0] : id;

  const [solicitud, setSolicitud] = useState<SolicitudDetalle | null>(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState<string | null>(null);

  const [usuarioNombre, setUsuarioNombre] = useState<string | null>(null);
  const [validatorNombre, setValidatorNombre] = useState<string | null>(null);

  useEffect(() => {
    const cargarToken = async () => {
      const tokenData = await AsyncStorage.getItem("token");
      if (tokenData) setToken(tokenData);
      else {
        Alert.alert("Error", "Sesión expirada");
        router.replace("/login");
      }
    };
    cargarToken();
  }, []);

  useEffect(() => {
    if (token && solicitudId) fetchDetalle();
  }, [token, solicitudId]);

  // 🔹 Obtener detalle
  const fetchDetalle = async () => {
    try {
      const response = await fetch(
        `${BASE_URL}/moneyrequestapi/${solicitudId}`,
        {
          headers: {
            Accept: "application/json",
            DOLAPIKEY: token!,
          },
        }
      );

      const data = await response.json();

      if (response.ok && data?.id) {
        setSolicitud(data);
      } else {
        throw new Error("No se pudo obtener el detalle");
      }
    } catch (error: any) {
      Alert.alert("Error", error.message);
      router.back();
    } finally {
      setLoading(false);
    }
  };

  // 🔹 Obtener nombres (usuario + validador)
  useEffect(() => {
    if (!solicitud || !token) return;

    const obtenerUsuarios = async () => {
      try {
        // usuario creador
        const resUser = await fetch(`${BASE_URL}/users/${solicitud.fk_user}`, {
          headers: { Accept: "application/json", DOLAPIKEY: token },
        });
        const userData = await resUser.json();

        const nombreUser = `${userData.firstname || ""} ${userData.lastname || ""}`.trim();
        setUsuarioNombre(nombreUser || "Sin nombre");

        // validador
        const resValidator = await fetch(`${BASE_URL}/users/${solicitud.fk_validator}`, {
          headers: { Accept: "application/json", DOLAPIKEY: token },
        });
        const validatorData = await resValidator.json();

        const nombreValidator = `${validatorData.firstname || ""} ${validatorData.lastname || ""}`.trim();
        setValidatorNombre(nombreValidator || "Sin nombre");

      } catch (error) {
        console.log("Error usuarios:", error);
        setUsuarioNombre("Error");
        setValidatorNombre("Error");
      }
    };

    obtenerUsuarios();
  }, [solicitud, token]);

  // 🔹 Helpers
  const formatDate = (ts?: number | string) => {
    if (!ts) return "-";
    return new Date(Number(ts) * 1000).toLocaleDateString("es-CL");
  };

  const formatMoney = (m?: string) =>
    new Intl.NumberFormat("es-CL", {
      style: "currency",
      currency: "CLP",
    }).format(Number(m || 0));

  const getEstado = (s?: string) => {
    switch (s) {
      case "1":
        return { text: "BORRADOR", bg: "#F5F7FB", color: "#000" };
      case "2":
        return { text: "ESPERANDO APROBACIÓN", bg: "#166534", color: "#fff" };
      case "5":
        return { text: "RECHAZADO", bg: "#b61111", color: "#fff" };
      default:
        return { text: "PENDIENTE", bg: "#FEF3C7", color: "#92400E" };
    }
  };

  // 🔥 NUEVO: tipo requerimiento
  const getTipo = (tipo?: string) => {
    switch (tipo) {
      case "6":
        return "Requerimiento Simple";
      case "7":
        return "Requerimiento Extra";
      default:
        return "No definido";
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
        <Text style={{ marginTop: 10 }}>Cargando solicitud...</Text>
      </View>
    );
  }

  if (!solicitud) {
    return (
      <View style={styles.center}>
        <Text>No se encontró la solicitud</Text>
      </View>
    );
  }

  const estado = getEstado(solicitud.statut);

  const eliminarSolicitud = async (id: string) => {
  try {
    const token = await AsyncStorage.getItem("token");

    if (!token) {
      Alert.alert("Error", "Sesión expirada");
      return;
    }

    Alert.alert(
      "Confirmar",
      "¿Seguro que deseas eliminar esta solicitud?",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: async () => {
            const response = await fetch(
              `${BASE_URL}/moneyrequestapi/${id}`,
              {
                method: "DELETE",
                headers: {
                  Accept: "application/json",
                  DOLAPIKEY: token,
                },
              }
            );

            if (!response.ok) throw new Error("Error al eliminar");

            Alert.alert("Éxito", "Solicitud eliminada");
            router.back();
          },
        },
      ]
    );
  } catch (error) {
    console.log(error);
    Alert.alert("Error", "No se pudo eliminar");
  }
};


  const validarSolicitud = async () => {
      try {
        const token = await AsyncStorage.getItem("token");

        if (!token || !solicitud) {
          Alert.alert("Error", "Sesión expirada");
          return;
        }

        Alert.alert(
          "Confirmar",
          "¿Deseas validar esta solicitud?",
          [
            { text: "Cancelar", style: "cancel" },
            {
              text: "Validar",
              onPress: async () => {

                const url = `${BASE_URL}/moneyrequestapi/${solicitud.id}/status/validate`;

                console.log("URL:", url);

                const response = await fetch(url, {
                  method: "POST",
                  headers: {
                    Accept: "application/json",
                    DOLAPIKEY: token,
                  },
                });

                if (!response.ok) {
                  const errorText = await response.text();
                  console.log("ERROR:", errorText);
                  throw new Error("Error al validar");
                }

                Alert.alert("Éxito", "Solicitud validada");

                // 🔥 refrescar datos
                fetchDetalle();

              },
            },
          ]
        );

      } catch (error) {
        console.log(error);
        Alert.alert("Error", "No se pudo validar");
      }
    };

    const aprobarSolicitud = async () => {
  try {
    const token = await AsyncStorage.getItem("token");

    if (!token || !solicitud) {
      Alert.alert("Error", "Sesión expirada");
      return;
    }

    Alert.alert(
      "Confirmar",
      "¿Deseas aprobar esta solicitud?",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Aprobar",
          onPress: async () => {

            const url = `${BASE_URL}/moneyrequestapi/${solicitud.id}/status/approve`;

            console.log("APROBAR URL:", url);

            const response = await fetch(url, {
              method: "POST",
              headers: {
                Accept: "application/json",
                DOLAPIKEY: token,
              },
            });

            if (!response.ok) {
              const errorText = await response.text();
              console.log("ERROR:", errorText);
              throw new Error("Error al aprobar");
            }

            Alert.alert("Éxito", "Solicitud aprobada");
            fetchDetalle();

          },
        },
      ]
    );

  } catch (error) {
    console.log(error);
    Alert.alert("Error", "No se pudo aprobar");
  }
};


const negarSolicitud = async () => {
  try {
    const token = await AsyncStorage.getItem("token");

    if (!token || !solicitud) {
      Alert.alert("Error", "Sesión expirada");
      return;
    }

    Alert.alert(
      "Confirmar",
      "¿Deseas rechazar esta solicitud?",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Rechazar",
          style: "destructive",
          onPress: async () => {

            const url = `${BASE_URL}/moneyrequestapi/${solicitud.id}/status/refuse`;

            console.log("NEGAR URL:", url);

            const response = await fetch(url, {
              method: "POST",
              headers: {
                Accept: "application/json",
                DOLAPIKEY: token,
              },
            });

            if (!response.ok) {
              const errorText = await response.text();
              console.log("ERROR:", errorText);
              throw new Error("Error al rechazar");
            }

            Alert.alert("Éxito", "Solicitud rechazada");
            fetchDetalle();

          },
        },
      ]
    );

  } catch (error) {
    console.log(error);
    Alert.alert("Error", "No se pudo rechazar");
  }
};

const VolverBorradorSolicitud = async () => {
  try {
    const token = await AsyncStorage.getItem("token");

    if (!token || !solicitud) {
      Alert.alert("Error", "Sesión expirada");
      return;
    }

    Alert.alert(
      "Confirmar",
      "¿Deseas Volver al Borrador esta solicitud?",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Volver al Borrador",
          style: "destructive",
          onPress: async () => {

            const url = `${BASE_URL}/moneyrequestapi/${solicitud.id}/status/draft`;

            console.log("Volver al Borrador URL:", url);

            const response = await fetch(url, {
              method: "POST",
              headers: {
                Accept: "application/json",
                DOLAPIKEY: token,
              },
            });

            if (!response.ok) {
              const errorText = await response.text();
              console.log("ERROR:", errorText);
              throw new Error("Error al rechazar");
            }

            Alert.alert("Éxito", "Solicitud Vuelta al Borrador");
            fetchDetalle();

          },
        },
      ]
    );

  } catch (error) {
    console.log(error);
    Alert.alert("Error", "No se pudo rechazar");
  }
};


  return (
    <ScrollView style={styles.container}>
        <View style={styles.titleContainer}>
                  <Ionicons
                    name="receipt-outline"
                    size={24}
                    color="#000"
                    style={{ marginRight: 8 }}
                  />
                  <Text style={styles.title}>Detalle de la Solicitud de Dinero</Text>
                </View>
      {/* 🔥 CARD ÚNICA */}
      <View style={styles.card}>

        {/* HEADER */}
        <View style={styles.header}>
          <View>
            <Text style={styles.ref}>
              {solicitud.ref || `ID ${solicitud.id}`}
            </Text>
            <Text style={styles.sub}>
              Solicitud de dinero
            </Text>
          </View>

          <View style={[styles.badge, { backgroundColor: estado.bg }]}>
            <Text style={[styles.badgeText, { color: estado.color }]}>
              {estado.text}
            </Text>
          </View>
        </View>

        {/* MONTO */}
        <Text style={styles.amount}>
          {formatMoney(solicitud.cash)}
        </Text>

        {/* GRID INFO */}
        <View style={styles.grid}>

          <View style={styles.item}>
            <Text style={styles.label}>Solicitante</Text>
            <Text style={styles.value}>
              {usuarioNombre || solicitud.fk_user}
            </Text>
          </View>

          <View style={styles.item}>
            <Text style={styles.label}>Validador</Text>
            <Text style={styles.value}>
              {validatorNombre || solicitud.fk_validator}
            </Text>
          </View>

          <View style={styles.item}>
            <Text style={styles.label}>Tipo</Text>
            <Text style={styles.value}>
              {getTipo(solicitud.fk_type)}
            </Text>
          </View>

          <View style={styles.item}>
            <Text style={styles.label}>Fecha inicio</Text>
            <Text style={styles.value}>
              {formatDate(solicitud.date_debut)}
            </Text>
          </View>

          <View style={styles.item}>
            <Text style={styles.label}>Fecha fin</Text>
            <Text style={styles.value}>
              {formatDate(solicitud.date_fin)}
            </Text>
          </View>

        </View>

        {/* DESCRIPCIÓN */}
        <View style={styles.descriptionBox}>
          <Text style={styles.label}>Descripción</Text>
          <Text style={styles.description}>
            {solicitud.description || "Sin descripción"}
          </Text>
        </View>
        <View style={styles.actionsRow}>

        {/* EDITAR */}
        {solicitud.statut === "1" && (
        <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: "#2563eb" }]}
            onPress={() =>
            router.push({
                pathname: "solicitud/EditarSolicitud",
                params: { id: solicitud.id },
            })
            }
        >
            <Ionicons name="create-outline" size={18} color="#fff" />
            <Text style={styles.actionText}>Editar</Text>
        </TouchableOpacity>
         )}

         {solicitud.statut === "5" && (
        <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: "#2563eb" }]}
            onPress={VolverBorradorSolicitud}
        >
            <Ionicons name="create-outline" size={18} color="#fff" />
            <Text style={styles.actionText}>Volver a Borrador</Text>
        </TouchableOpacity>
         )}
        {/* ELIMINAR */}
        <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: "#dc2626" }]}
            onPress={() => eliminarSolicitud(solicitud.id)}
        >
            <Ionicons name="trash-outline" size={18} color="#fff" />
            <Text style={styles.actionText}>Borrar</Text>
        </TouchableOpacity>

        </View>
         

      </View>

      {solicitud.statut === "1" && (
        <TouchableOpacity
          style={[styles.actionBtn, { backgroundColor: "#16a34a", marginBlock:20, }]}
          onPress={validarSolicitud}
        >
          <Ionicons name="checkmark-outline" size={18} color="#fff" />
          <Text style={styles.actionText}>Validar</Text>
        </TouchableOpacity>
      )}
        {solicitud.statut === "2" && (
          <>
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: "#16a34a", marginBlock:20, }]}
              onPress={aprobarSolicitud}
            >
              <Ionicons name="checkmark-done-outline" size={18} color="#fff" />
              <Text style={styles.actionText}>Aprobar</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: "#dc2626" }]}
              onPress={negarSolicitud}
            >
              <Ionicons name="close-outline" size={18} color="#fff" />
              <Text style={styles.actionText}>Negar</Text>
            </TouchableOpacity>
          </>
        )}

      {/* BOTÓN */}
      <TouchableOpacity style={styles.button} onPress={() => router.back()}>
        <Ionicons name="arrow-back" size={20} color="#fff" />
        <Text style={styles.buttonText}>Volver</Text>
      </TouchableOpacity>

    </ScrollView>
  );
}

const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: "#F5F7FB",
    padding: 16,
  },

  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  card: {
    backgroundColor: "#fff",
    padding: 18,
    borderRadius: 20,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
  },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },

  ref: {
    fontSize: 14,
    fontWeight: "900",
    color: "#111",
  },

  sub: {
    fontSize: 11,
    color: "#6B7280",
  },

  amount: {
    fontSize: 28,
    fontWeight: "900",
    color: "#111",
    marginBottom: 14,
  },

  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },

  item: {
    width: "48%",
  },

  label: {
    fontSize: 11,
    color: "#6B7280",
    fontWeight: "600",
  },

  value: {
    fontSize: 13,
    fontWeight: "800",
    color: "#111",
    marginTop: 2,
  },

  descriptionBox: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#EEF2F7",
  },

  description: {
    fontSize: 13,
    color: "#374151",
    marginTop: 4,
  },

  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },

  badgeText: {
    fontSize: 11,
    fontWeight: "800",
  },

  button: {
    flexDirection: "row",
    marginTop: 20,
    backgroundColor: "#111",
    padding: 14,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },

  buttonText: {
    color: "#fff",
    fontWeight: "900",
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
  actionsRow: {
  flexDirection: "row",
  gap: 10,
  marginTop: 20,
},

actionBtn: {
  flex: 1,
  flexDirection: "row",
  justifyContent: "center",
  alignItems: "center",
  gap: 6,
  paddingVertical: 12,
  borderRadius: 14,

  shadowColor: "#000",
  shadowOpacity: 0.1,
  shadowRadius: 6,
  elevation: 2,
},

actionText: {
  color: "#fff",
  fontWeight: "800",
  fontSize: 13,
},
});