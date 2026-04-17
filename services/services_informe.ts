import AsyncStorage from "@react-native-async-storage/async-storage";

const BASE_URL = "http://192.168.1.208/rendicionesdesa.wss.cl/api/index.php";

export const obtenerValidador = async () => {
  try {
    const token = await AsyncStorage.getItem("token");
    const usuario = await AsyncStorage.getItem("usuario");

    if (!token || !usuario) {
      throw new Error("No hay token o usuario");
    }

    // 🔹 1️⃣ Obtener usuario logueado
    const responseUser = await fetch(
      `${BASE_URL}/users/login/${usuario}`,
      {
        headers: {
          Accept: "application/json",
          DOLAPIKEY: token,
        },
      }
    );

    const userData = await responseUser.json();

    // 🔹 2️⃣ Obtener id del validador
    const validatorId = userData.fk_user_expense_validator;

    if (!validatorId) {
      return null; // no tiene validador asignado
    }

    // 🔹 3️⃣ Consultar usuario validador
    const responseValidator = await fetch(
      `${BASE_URL}/users/${validatorId}`,
      {
        headers: {
          Accept: "application/json",
          DOLAPIKEY: token,
        },
      }
    );

    const validatorData = await responseValidator.json();

    // 🔹 4️⃣ Concatenar nombre
    const nombreCompleto =
      `${validatorData.firstname || ""} ${validatorData.lastname || ""}`.trim();

    return {
      id: validatorData.id,
      name: nombreCompleto,
    };

  } catch (error) {
    console.error("Error obteniendo validador:", error);
    throw error;
  }
};