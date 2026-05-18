import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  Image,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';

///comentario

export default function Login() {
  const [usuario, setUsuario] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = async () => {
    if (!usuario || !password) {
      alert('Debe ingresar usuario y contraseña');
      return;
    }
  
    const url = `http://192.168.1.208/rendicionesdesa.wss.cl/api/index.php/login?login=${encodeURIComponent(usuario)}&password=${encodeURIComponent(password)}`;
  
    try {
      alert("🚀 Iniciando login...");
  
      console.log("🚀 URL FINAL:", url);
      console.log("👤 Usuario:", usuario);
  
      alert("📡 Haciendo request...");
  
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
      });
  
      alert("📡 Respuesta recibida\nStatus: " + response.status);
  
      console.log("📡 STATUS:", response.status);
      console.log("📡 OK:", response.ok);
  
      const text = await response.text();
  
      alert("📄 Respuesta RAW:\n" + text.substring(0, 200));
  
      console.log("📄 RAW RESPONSE:", text);
  
      let data;
  
      try {
        data = JSON.parse(text);
      } catch (e) {
        alert("❌ ERROR: respuesta NO es JSON\n\n" + text);
        console.log("❌ NO ES JSON");
        return;
      }
  
      alert("✅ JSON parseado OK");
  
      console.log("✅ JSON PARSED:", data);
  
      if (data.success && data.success.code === 200) {
  
        alert("✅ LOGIN OK");
  
        const token = data.success.token;
  
        await AsyncStorage.setItem('token', token);
        await AsyncStorage.setItem('usuario', usuario);
  
        alert("🔐 TOKEN:\n" + token);
  
        console.log("🔐 TOKEN:", token);
  
        alert("👤 Consultando usuario...");
  
        const userResponse = await fetch(
          `http://192.168.1.208/rendicionesdesa.wss.cl/api/index.php/users/login/${usuario}`,
          {
            method: 'GET',
            headers: {
              'Accept': 'application/json',
              'DOLAPIKEY': token,
            },
          }
        );
  
        alert("📡 USER STATUS: " + userResponse.status);
  
        const userText = await userResponse.text();
  
        alert("👤 USER RAW:\n" + userText.substring(0, 200));
  
        console.log("👤 USER RAW:", userText);
  
        const userData = JSON.parse(userText);
  
        alert("👤 USER ID: " + userData.id);
  
        console.log("👤 USER JSON:", userData);
  
        await AsyncStorage.setItem('userId', userData.id);
        let userValidador = userData.fk_user_expense_validator;
        await AsyncStorage.setItem('userValidador', userValidador);
  
        alert("🚀 Redirigiendo...");
  
        router.replace('/(drawer)');
  
      } else {
        const mensaje =
          data?.error?.message ||
          data?.error ||
          data?.message ||
          'Usuario o contraseña incorrectos';
  
        alert("❌ LOGIN FALLÓ\n\n" + mensaje);
  
        console.log("❌ ERROR LOGIN:", mensaje);
      }
  
    } catch (error: any) {
      console.log("🔥 CATCH ERROR COMPLETO:", error);
  
      alert(
        "❌ ERROR DE RED\n\n" +
        "Mensaje: " + error?.message + "\n\n" +
        "URL:\n" + url
      );
    }
  };






 return (
    <View style={styles.container}>

      {/* HEADER */}
      <View style={styles.header}>
        <Image
  source={require("../assets/images/logo_holding1.png")}
  style={styles.logo}
/>
         {/* 
        <Text style={styles.title}>Rendiciones</Text>
        <Text style={styles.subtitle}>Gestión de gastos corporativos</Text>
        */}
      </View>

      {/* CARD LOGIN */}
      <View style={styles.card}>

        {/* EMAIL */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Usuario</Text>
          <View style={styles.inputBox}>
            <Ionicons name="person-outline" size={18} color="#6B7280" />
            <TextInput
              placeholder="usuario"
              style={styles.input}
              value={usuario}
              onChangeText={setUsuario}
            />
          </View>
        </View>

        {/* PASSWORD */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Contraseña</Text>
          <View style={styles.inputBox}>
            <Ionicons name="lock-closed-outline" size={18} color="#6B7280" />
            <TextInput
              placeholder="••••••••"
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={true}
            />
          </View>
        </View>

        {/* BUTTON */}
        <TouchableOpacity
          style={styles.button}
          onPress={handleLogin}
          activeOpacity={0.85}
        >
        
              <Ionicons name="log-in-outline" size={18} color="#fff" />
              <Text style={styles.buttonText}>Ingresar</Text>
         
        </TouchableOpacity>

      </View>

      {/* FOOTER */}
      <Text style={styles.footer}>
        © {new Date().getFullYear()} Soteco • Sistema de Rendiciones
      </Text>

    </View>
  );
}

const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: "#F5F7FB",
    justifyContent: "center",
    padding: 20,
  },

  header: {
    alignItems: "center",
    marginBottom: 30,
  },

  title: {
    fontSize: 22,
    fontWeight: "800",
    color: "#111",
    marginTop: 6,
  },

  subtitle: {
    fontSize: 13,
    color: "#6B7280",
    marginTop: 4,
  },

  card: {
    backgroundColor: "#fff",
    padding: 20,
    borderRadius: 20,

    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
  },

  inputGroup: {
    marginBottom: 16,
  },

  label: {
    fontSize: 11,
    color: "#6B7280",
    fontWeight: "600",
    marginBottom: 6,
  },

  inputBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,

    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    paddingHorizontal: 10,
    height: 44,
  },

  input: {
    flex: 1,
    fontSize: 14,
    color: "#111",
  },

  button: {
    flexDirection: "row",
    alignSelf: "center", // 🔥 CLAVE → evita full width
    alignItems: "center",
    gap: 8,

    backgroundColor: "#111",
    paddingVertical: 10,
    paddingHorizontal: 16, // 🔥 controla ancho

    borderRadius: 14,
    },

  buttonText: {
    color: "#fff",
    fontWeight: "900",
    fontSize: 14,
  },

  footer: {
    textAlign: "center",
    marginTop: 20,
    fontSize: 11,
    color: "#9CA3AF",
  },
  logo: {
    width: 520,
    height: 220,
    resizeMode: "contain",
    marginBottom: 20,
  },
});
