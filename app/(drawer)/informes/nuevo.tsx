import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import DateTimePicker from "@react-native-community/datetimepicker";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";

import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

// 🔹 URL base Dolibarr
const BASE_URL = "http://192.168.1.208/rendicionesdesa.wss.cl/api/index.php";

export default function CreateExpenseScreen() {
  const [dateStart, setDateStart] = useState(new Date());
  const [dateEnd, setDateEnd] = useState(new Date());
  const [showStart, setShowStart] = useState(false);
  const [showEnd, setShowEnd] = useState(false);

  const [usuario, setUsuario] = useState(null); // login del usuario
  const [token, setToken] = useState(null); // DOLAPIKEY
  const [validator, setValidator] = useState(null); // usuario validador
  const [loadingValidator, setLoadingValidator] = useState(false);

  // 🔹 1️⃣ Cargar usuario y token desde AsyncStorage
  useEffect(() => {
    const cargarDatosSesion = async () => {
      try {
        const usuarioData = await AsyncStorage.getItem("usuario");
        const tokenData = await AsyncStorage.getItem("token");

        if (usuarioData) {
          try {
            const usuarioObj = JSON.parse(usuarioData);
            // 🔹 Usamos login para consultas API
            setUsuario(usuarioObj.login || usuarioObj.nombre || usuarioData);
          } catch {
            setUsuario(usuarioData);
          }
        }

        if (tokenData) {
          setToken(tokenData);
        }
      } catch (error) {
        console.log("Error cargando sesión:", error);
      }
    };

    cargarDatosSesion();
  }, []);

  // 🔹 2️⃣ Obtener usuario validador
  useEffect(() => {
    if (!usuario || !token) return; // esperar a tener datos

    const obtenerValidador = async () => {
      setLoadingValidator(true);
      try {
        // 🔹 Consulta usuario logueado
        const responseUser = await fetch(`${BASE_URL}/users/login/${usuario}`, {
          headers: { Accept: "application/json", DOLAPIKEY: token },
        });
        const userData = await responseUser.json();

        const validatorId = userData.fk_user_expense_validator;

        if (!validatorId) {
          setValidator(null);
          setLoadingValidator(false);
          return;
        }

        // 🔹 Consulta usuario validador
        const responseValidator = await fetch(`${BASE_URL}/users/${validatorId}`, {
          headers: { Accept: "application/json", DOLAPIKEY: token },
        });
        const validatorData = await responseValidator.json();

        const nombreCompleto = `${validatorData.firstname || ""} ${validatorData.lastname || ""}`.trim();

        setValidator({ id: validatorData.id, name: nombreCompleto });
      } catch (error) {
        console.log("Error obteniendo validador:", error);
        setValidator(null);
      } finally {
        setLoadingValidator(false);
      }
    };

    obtenerValidador();
  }, [usuario, token]);

  // 🔹 Crear informe
 /* const handleCreate = () => {
    if (dateStart > dateEnd) {
      Alert.alert("Error", "La fecha de inicio no puede ser mayor a la fecha final.");
      return;
    }

    if (!validator) {
      Alert.alert("Error", "Debe seleccionar un usuario responsable.");
      return;
    }

    Alert.alert("Éxito", "Informe creado correctamente (mock).");
  };*/

   const handleCreate = async () => {
    if (dateStart > dateEnd) {
      Alert.alert("Error", "La fecha de inicio no puede ser mayor a la fecha final.");
      return;
    }

    if (!validator) {
      Alert.alert("Error", "Debe seleccionar un usuario responsable.");
      return;
    }

    try {
      // 🔹 Convertir fechas a formato YYYY-MM-DD
      const formatDate = (date: Date) => {
        return date.toISOString().split("T")[0];
      };

      //const tokenData = await AsyncStorage.getItem("token");
      const userId = await AsyncStorage.getItem('userId');
      const body = {
        fk_user_author: userId, // ⚠️ idealmente deberías usar el ID real del usuario logueado
        date_debut: formatDate(dateStart),
        date_fin: formatDate(dateEnd),
        fk_user_valid: validator.id,
      };

      console.log("BODY:", body);

      const response = await fetch(`${BASE_URL}/expensereports`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json",
          "DOLAPIKEY": token,
        },
        body: JSON.stringify(body),
      });

      const data = await response.json();

      console.log("Respuesta API:", data);

      if (response.ok) {
        Alert.alert("Éxito", "Informe creado correctamente");
         router.push({
            pathname: "/informes/DetalleSolicitud",
            params: { id: data },
          });
      } else {
        Alert.alert(
          "Error",
          data?.error?.message || "No se pudo crear el informe"
        );
      }

    } catch (error: any) {
      console.log("ERROR:", error);
      Alert.alert(
        "Error",
        error?.message || "Error conectando con el servidor"
      );
    }
  };

  return (
    <View style={styles.container}>

        <View style={styles.titleContainer}>
        <Ionicons name="document-text-outline" size={24} color="#000" style={{ marginRight: 8, marginTop:0, }} />
        <Text style={styles.title}>Crear Informe de Rendición</Text>
        </View>
      {/* Fecha inicio */}
      <Text style={styles.label}>Fecha de inicio</Text>
      <TouchableOpacity style={styles.input} onPress={() => setShowStart(true)}>
        <Text>{dateStart.toLocaleDateString()}</Text>
      </TouchableOpacity>
      {showStart && (
        <DateTimePicker
          value={dateStart}
          mode="date"
          display="default"
          onChange={(event, selectedDate) => {
            setShowStart(false);
            if (selectedDate) setDateStart(selectedDate);
          }}
        />
      )}

      {/* Fecha final */}
      <Text style={styles.label}>Fecha final</Text>
      <TouchableOpacity style={styles.input} onPress={() => setShowEnd(true)}>
        <Text>{dateEnd.toLocaleDateString()}</Text>
      </TouchableOpacity>
      {showEnd && (
        <DateTimePicker
          value={dateEnd}
          mode="date"
          display="default"
          onChange={(event, selectedDate) => {
            setShowEnd(false);
            if (selectedDate) setDateEnd(selectedDate);
          }}
        />
      )}

      {/* Usuario logueado */}
      <Text style={styles.label}>Usuario</Text>
      <View style={styles.input}>
        <Text>{usuario ? usuario : "Cargando..."}</Text>
      </View>

      {/* Responsable aprobación */}
      <Text style={styles.label}>Usuario responsable de aprobación</Text>
      <View style={styles.input}>
        {loadingValidator ? (
          <ActivityIndicator />
        ) : (
          <Text>{validator ? validator.name : "Cargando..."}</Text>
        )}
      </View>

      {/* Botones */}
      <TouchableOpacity style={styles.buttonPrimary} onPress={handleCreate}>
        <Text style={styles.buttonText}>Crear informe</Text>
      </TouchableOpacity>

      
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
  titleContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
    gap: 10,
  },

  title: {
    fontSize: 20,
    fontWeight: "900",
    color: "#111",
  },

  /* LABEL */
  label: {
    marginTop: 14,
    fontSize: 12,
    fontWeight: "800",
    color: "#6B7280",
  },

  /* INPUT STYLE UNIFICADO */
  input: {
    backgroundColor: "#fff",
    padding: 14,
    borderRadius: 14,
    marginTop: 6,
    borderWidth: 1,
    borderColor: "#E5E7EB",

    justifyContent: "center",

    shadowColor: "#000",
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 1,
  },

  inputText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#111",
  },

  /* BOTÓN PRINCIPAL */
  buttonPrimary: {
    marginTop: 30,
    backgroundColor: "#111",
    padding: 16,
    borderRadius: 14,
    alignItems: "center",

    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 3,
  },

  buttonText: {
    color: "#fff",
    fontWeight: "900",
    fontSize: 14,
  },

  /* BOTÓN SECUNDARIO */
  buttonSecondary: {
    marginTop: 10,
    padding: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 14,
    backgroundColor: "#fff",
  },

  buttonCancelText: {
    color: "#374151",
    fontWeight: "700",
  },
});