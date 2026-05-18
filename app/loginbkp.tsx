import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  Image,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';



export default function Login() {
  const [usuario, setUsuario] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = async () => {
  if (!usuario || !password) {
    alert('Debe ingresar usuario y contraseña');
    return;
  }

  try {
    const url = `http://192.168.1.208/rendicionesdesa.wss.cl/api/index.php/login?login=${encodeURIComponent(usuario)}&password=${encodeURIComponent(password)}`;

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    });

    const data = await response.json();

    console.log("Respuesta API:", data);

    // 🔥 VALIDACIÓN REAL
    if (data.success && data.success.code === 200) {

      const token = data.success.token;

      // Guardamos el token
      await AsyncStorage.setItem('token', token);
      await AsyncStorage.setItem('usuario', usuario);
        console.log(usuario);
        // 🔹 3. CONSULTAR DATOS DEL USUARIO
      const userResponse = await fetch(
        `http://192.168.1.208/rendicionesdesa.wss.cl/api/index.php/users/login/${usuario}`,
        {
          method: 'GET',
          headers: {
            'Accept': 'application/json',
            'DOLAPIKEY': token, // 👈 usamos el token del login
          },
        }
      );
       const userData = await userResponse.json();
      console.log("Usuario API:", userData);

      // 🔹 4. GUARDAR DATOS IMPORTANTES
      await AsyncStorage.setItem('userId', userData.id);
      // Navegamos
      router.replace('/(drawer)');

    } else {
      alert('Usuario o contraseña incorrectos');
    }

  } catch (error) {
    console.error(error);
    alert('Error conectando con el servidor');
  }
};






  return (
    <ImageBackground
      source={require('../assets/images/wss-internacional.jpg')}
      style={styles.background}
      resizeMode="cover"
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.container}
      >
        <View style={styles.card}>

          <Image
            source={require('../assets/images/react-logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />

          {/* Usuario */}
          <View style={styles.inputContainer}>
            <Ionicons name="person-outline" size={20} color="#777" />
            <TextInput
              placeholder="Usuario"
              style={styles.input}
              value={usuario}
              onChangeText={setUsuario}
            />
          </View>

          {/* Contraseña */}
          <View style={styles.inputContainer}>
            <Ionicons name="key-outline" size={20} color="#777" />
            <TextInput
              placeholder="Contraseña"
              secureTextEntry
              style={styles.input}
              value={password}
              onChangeText={setPassword}
            />
          </View>

          {/* Botón */}
          <TouchableOpacity
            style={styles.button}
            onPress={handleLogin}
          >
            <Text style={styles.buttonText}>Iniciar sesión</Text>
          </TouchableOpacity>

        </View>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
}
const styles = StyleSheet.create({
  background: {
    flex: 1,
  },
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    width: '85%',
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 20,
    padding: 25,
    elevation: 10,
  },
  logo: {
    width: 120,
    height: 80,
    alignSelf: 'center',
    marginBottom: 25,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 15,
    paddingHorizontal: 10,
    marginBottom: 15,
    backgroundColor: '#f9f9f9',
  },
  input: {
    flex: 1,
    paddingVertical: 12,
    marginLeft: 10,
  },
  button: {
    marginTop: 10,
    backgroundColor: '#1f6fd2',
    paddingVertical: 14,
    borderRadius: 15,
    alignItems: 'center',
  },
  buttonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
});
