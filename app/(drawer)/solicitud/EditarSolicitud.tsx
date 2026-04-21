import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import DateTimePicker from "@react-native-community/datetimepicker";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";

const BASE_URL = "http://192.168.1.208/rendicionesdesa.wss.cl/api/index.php";

export default function EditarSolicitud() {
  const { id } = useLocalSearchParams();
  const solicitudId = Array.isArray(id) ? id[0] : id;

  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [solicitud, setSolicitud] = useState<any>(null);

  const [usuarioNombre, setUsuarioNombre] = useState("");
  const [validatorNombre, setValidatorNombre] = useState("");

  // 🔥 EDITABLES
  const [monto, setMonto] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [fechaInicio, setFechaInicio] = useState<Date | null>(null);

  const [showPicker, setShowPicker] = useState(false);

  // 🔹 Token
  useEffect(() => {
    const cargarToken = async () => {
      const t = await AsyncStorage.getItem("token");
      if (!t) {
        Alert.alert("Error", "Sesión expirada");
        router.replace("/login");
        return;
      }
      setToken(t);
    };
    cargarToken();
  }, []);

  // 🔹 Obtener detalle
  useEffect(() => {
    if (token && solicitudId) fetchDetalle();
  }, [token, solicitudId]);

  const fetchDetalle = async () => {
    try {
      const res = await fetch(
        `${BASE_URL}/moneyrequestapi/${solicitudId}`,
        {
          headers: {
            Accept: "application/json",
            DOLAPIKEY: token!,
          },
        }
      );

      const data = await res.json();

      setSolicitud(data);
      setMonto(data.cash);
      setDescripcion(data.description || "");

      setFechaInicio(
        data.date_debut
          ? new Date(data.date_debut * 1000)
          : new Date()
      );
    } catch (error) {
      Alert.alert("Error", "No se pudo cargar");
    } finally {
      setLoading(false);
    }
  };

  // 🔹 Obtener nombres
  useEffect(() => {
    if (!solicitud || !token) return;

    const obtenerUsuarios = async () => {
      try {
        const resUser = await fetch(`${BASE_URL}/users/${solicitud.fk_user}`, {
          headers: { Accept: "application/json", DOLAPIKEY: token },
        });
        const user = await resUser.json();
        setUsuarioNombre(`${user.firstname} ${user.lastname}`);

        const resVal = await fetch(
          `${BASE_URL}/users/${solicitud.fk_validator}`,
          {
            headers: { Accept: "application/json", DOLAPIKEY: token },
          }
        );
        const val = await resVal.json();
        setValidatorNombre(`${val.firstname} ${val.lastname}`);
      } catch {
        setUsuarioNombre("Error");
        setValidatorNombre("Error");
      }
    };

    obtenerUsuarios();
  }, [solicitud, token]);

  // 🔹 Helpers
  const formatDate = (ts: number) =>
    new Date(ts * 1000).toLocaleDateString("es-CL");

  const formatearFechaAPI = (date: Date) =>
    date.toISOString().split("T")[0];

  const getTipo = (t: string) =>
    t === "6"
      ? "Requerimiento Simple"
      : t === "7"
      ? "Requerimiento Extra"
      : "No definido";

  // 🔥 GUARDAR
  const guardar = async () => {
    try {
      const body = {
        fk_user: Number(solicitud.fk_user),
        fk_validator: Number(solicitud.fk_validator),
        fk_type: Number(solicitud.fk_type),

        date_debut: formatearFechaAPI(fechaInicio!),
        date_fin: formatearFechaAPI(fechaInicio!), // puedes cambiar luego

        cash: Number(monto),
        description: descripcion,
      };

      const res = await fetch(
        `${BASE_URL}/moneyrequestapi/${solicitud.id}`,
        {
          method: "PUT",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            DOLAPIKEY: token!,
          },
          body: JSON.stringify(body),
        }
      );

      if (!res.ok) throw new Error();

      Alert.alert("Éxito", "Solicitud actualizada");
      console.log("BODY ENVÍO:", body);
      router.replace({
        pathname: "solicitud/DetalleSolicitud",
        params: { id: solicitud.id }, // 👈 usa el ID real
        });
    } catch {
      Alert.alert("Error", "No se pudo actualizar");
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.card}>

        {/* HEADER */}
        <Text style={styles.ref}>{solicitud.ref}</Text>

        {/* INFO */}
        <View style={styles.grid}>
          <View style={styles.item}>
            <Text style={styles.label}>Solicitante</Text>
            <Text style={styles.value}>{usuarioNombre}</Text>
          </View>

          <View style={styles.item}>
            <Text style={styles.label}>Validador</Text>
            <Text style={styles.value}>{validatorNombre}</Text>
          </View>

          <View style={styles.item}>
            <Text style={styles.label}>Tipo</Text>
            <Text style={styles.value}>
              {getTipo(solicitud.fk_type)}
            </Text>
          </View>

          <View style={styles.item}>
            <Text style={styles.label}>Fecha fin</Text>
            <Text style={styles.value}>
              {formatDate(solicitud.date_debut)}
            </Text>
          </View>
        </View>

        {/* 🔥 EDITABLES */}

        {/* FECHA */}
        <Text style={styles.label}>Fecha inicio</Text>
        <TouchableOpacity
          style={styles.input}
          onPress={() => setShowPicker(true)}
        >
          <Text>
            {fechaInicio
              ? fechaInicio.toLocaleDateString("es-CL")
              : "Seleccionar fecha"}
          </Text>
        </TouchableOpacity>

        {showPicker && (
          <DateTimePicker
            value={fechaInicio || new Date()}
            mode="date"
            onChange={(e, date) => {
              setShowPicker(false);
              if (date) setFechaInicio(date);
            }}
          />
        )}

        {/* MONTO */}
        <Text style={styles.label}>Monto</Text>
        <TextInput
          style={styles.input}
          keyboardType="numeric"
          value={monto}
          onChangeText={setMonto}
        />

        {/* DESCRIPCIÓN */}
        <Text style={styles.label}>Descripción</Text>
        <TextInput
          style={[styles.input, { height: 90 }]}
          multiline
          value={descripcion}
          onChangeText={setDescripcion}
        />

      </View>

      {/* BOTONES */}
      <View style={styles.actionsRow}>
        <TouchableOpacity
          style={[styles.btn, { backgroundColor: "#2563eb" }]}
          onPress={guardar}
        >
          <Ionicons name="save-outline" size={18} color="#fff" />
          <Text style={styles.btnText}>Guardar</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.btn, { backgroundColor: "#111" }]}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={18} color="#fff" />
          <Text style={styles.btnText}>Cancelar</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F7FB", padding: 16 },

  card: {
    backgroundColor: "#fff",
    padding: 18,
    borderRadius: 20,
  },

  ref: { fontWeight: "900", marginBottom: 12 },

  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },

  item: { width: "48%" },

  label: { fontSize: 11, color: "#6B7280", marginTop: 10 },

  value: { fontWeight: "800" },

  input: {
    backgroundColor: "#F3F4F6",
    padding: 12,
    borderRadius: 12,
    marginTop: 6,
  },

  actionsRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 20,
  },

  btn: {
    flex: 1,
    padding: 14,
    borderRadius: 14,
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
  },

  btnText: { color: "#fff", fontWeight: "800" },

  center: { flex: 1, justifyContent: "center", alignItems: "center" },
});