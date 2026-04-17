import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useRoute } from "@react-navigation/native";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from "react-native";

const API_URL = "http://192.168.1.208/rendicionesdesa.wss.cl/api/index.php";

export default function NuevaLinea() {
  const route = useRoute();
  const { id, lineId, ...params } = route.params as any;

  const esEdicion = !!lineId;

  const [tipoDoc, setTipoDoc] = useState<any>(null);
  const [tipoGasto, setTipoGasto] = useState<any>(null);
  const [centroCosto, setCentroCosto] = useState<any>(null);
  const [proveedor, setProveedor] = useState<any>(null);

  const [numeroDoc, setNumeroDoc] = useState("");
  const [monto, setMonto] = useState("");
  const [descripcion, setDescripcion] = useState("");

  const [docs, setDocs] = useState([]);
  const [gastos, setGastos] = useState([]);
  const [cecos, setCecos] = useState([]);
  const [sociedades, setSociedades] = useState([]);

  const [dataCargada, setDataCargada] = useState(false);
  const [loadingForm, setLoadingForm] = useState(true);

  const [fecha, setFecha] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);

  const [modalVisible, setModalVisible] = useState(false);
  const [tipoSelect, setTipoSelect] = useState("");
  const [search, setSearch] = useState("");
  const [token, setToken] = useState<string | null>(null);

  const [imagen, setImagen] = useState<string | null>(null);
  const [imagenExistente, setImagenExistente] = useState<string | null>(null);

  // 🔥 NUEVO MODAL IMAGEN
  const [modalImagenVisible, setModalImagenVisible] = useState(false);
  const [imagenSeleccionada, setImagenSeleccionada] = useState<string | null>(null);

  useEffect(() => {
    cargarData();
  }, []);

  const cargarData = async () => {
    const tokenStorage = await AsyncStorage.getItem("token");
    setToken(tokenStorage);

    const headers = {
      Accept: "application/json",
      DOLAPIKEY: tokenStorage,
    };

    const [typedoc, typeacc, typececo, soc] = await Promise.all([
      fetch(`${API_URL}/expensereports/typedoc`, { headers }).then((r) => r.json()),
      fetch(`${API_URL}/expensereports/typeacc`, { headers }).then((r) => r.json()),
      fetch(`${API_URL}/expensereports/typececo`, { headers }).then((r) => r.json()),
      fetch(`${API_URL}/expensereports/societe`, { headers }).then((r) => r.json()),
    ]);

    setDocs(typedoc);
    setGastos(typeacc);
    setCecos(typececo);
    setSociedades(soc);

    setDataCargada(true);
  };

  useEffect(() => {
    if (esEdicion && dataCargada) {
      setTipoDoc(Number(params.tipdoc_id));
      setTipoGasto(Number(params.tipgas_id));
      setCentroCosto(params.fk_centro_costo);
      setProveedor(params.soc_id);

      setNumeroDoc(params.ndocto);
      setMonto(params.total_ttc);
      setDescripcion(params.comments);

      if (params.date) setFecha(new Date(params.date));

      if (params.image_url) {
        setImagenExistente(params.image_url);
      }

      setLoadingForm(false);
    } else {
      setLoadingForm(false);
    }
  }, [dataCargada]);

  // 🔥 abrir imagen en modal
  const abrirImagen = (url: string) => {
  if (!token) return;
  setImagenSeleccionada(`${url}&DOLAPIKEY=${token}`);
  setModalImagenVisible(true);
};

  if (esEdicion && loadingForm) {
    return (
      <View style={styles.center}>
        <Text>Cargando datos...</Text>
      </View>
    );
  }

  const abrirSelect = (tipo) => {
    setTipoSelect(tipo);
    setSearch("");
    setModalVisible(true);
  };

  const getData = () => {
    switch (tipoSelect) {
      case "DOC": return docs;
      case "GASTO": return gastos;
      case "CECO": return cecos;
      case "PROV": return sociedades;
      default: return [];
    }
  };

  const getLabel = (item) =>
    item.label || item.descripcion || item.name || item.codigo || item.nom;

  const dataFiltrada = getData().filter((item) =>
    getLabel(item)?.toLowerCase().includes(search.toLowerCase())
  );

  const getSelectedText = (list, value) => {
    const item = list.find(
      (i) =>
        String(i.id) === String(value) ||
        String(i.codigo) === String(value) ||
        String(i.rowid) === String(value)
    );
    return item ? getLabel(item) : "Seleccionar";
  };

  const abrirCamara = async () => {
    const result = await ImagePicker.launchCameraAsync({ quality: 0.7 });
    if (!result.canceled) {
      setImagen(result.assets[0].uri);
      setImagenExistente(null);
    }
  };

  const abrirGaleria = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ quality: 0.7 });
    if (!result.canceled) {
      setImagen(result.assets[0].uri);
      setImagenExistente(null);
    }
  };

  const obtenerNombreArchivo = (uri: string) => uri.split("/").pop();

  const guardarLinea = async () => {
    try {
      if (!tipoDoc || !tipoGasto || !centroCosto || !proveedor) {
        alert("Completa todos los campos");
        return;
      }

      const token = await AsyncStorage.getItem("token");

      const formData = new FormData();

      formData.append("date", fecha.toISOString().split("T")[0]);
      formData.append("fk_c_type_fees", tipoGasto);
      formData.append("fk_c_exp_tax_cat", tipoDoc);
      formData.append("fk_centro_costo", centroCosto);
      formData.append("socid", proveedor);
      formData.append("ndocto", numeroDoc);
      formData.append("total_ttc", monto);
      formData.append("value_unit", monto);
      formData.append("total_ht", monto);
      formData.append("comments", descripcion);

      if (imagen) {
        formData.append("file", {
          uri: imagen,
          type: "image/jpeg",
          name: obtenerNombreArchivo(imagen),
        });
      }

      const url = esEdicion
        ? `${API_URL}/expensereports/lines/${lineId}`
        : `${API_URL}/expensereports/${id}/linesnew`;

      const method = "POST";

      const response = await fetch(url, {
        method,
        headers: {
          Accept: "application/json",
          DOLAPIKEY: token,
        },
        body: formData,
      });

      if (!response.ok) throw new Error();

      alert(esEdicion ? "✏️ Actualizado" : "✅ Creado");

      router.replace({
        pathname: "informes/DetalleSolicitud",
        params: { id },
      });

    } catch (error) {
      alert("❌ Error");
    }
  };

  return (
    <>
      <ScrollView style={styles.container}>

        <Text style={styles.title}>
          {esEdicion ? "Editar Línea" : "Nueva Línea"}
        </Text>

        {/* FECHA */}
        <Text style={styles.label}>Fecha</Text>
        <TouchableOpacity style={styles.input} onPress={() => setShowDatePicker(true)}>
          <Text>{fecha.toLocaleDateString()}</Text>
        </TouchableOpacity>

        {showDatePicker && (
          <DateTimePicker
            value={fecha}
            mode="date"
            onChange={(e, d) => {
              setShowDatePicker(false);
              if (d) setFecha(d);
            }}
          />
        )}

        {/* SELECTS */}
        <Text style={styles.label}>Tipo Documento</Text>
        <TouchableOpacity style={styles.input} onPress={() => abrirSelect("DOC")}>
          <Text>{getSelectedText(docs, tipoDoc)}</Text>
        </TouchableOpacity>

        <Text style={styles.label}>Tipo Gasto</Text>
        <TouchableOpacity style={styles.input} onPress={() => abrirSelect("GASTO")}>
          <Text>{getSelectedText(gastos, tipoGasto)}</Text>
        </TouchableOpacity>

        <Text style={styles.label}>Centro de Costo</Text>
        <TouchableOpacity style={styles.input} onPress={() => abrirSelect("CECO")}>
          <Text>{getSelectedText(cecos, centroCosto)}</Text>
        </TouchableOpacity>

        <Text style={styles.label}>Proveedor</Text>
        <TouchableOpacity style={styles.input} onPress={() => abrirSelect("PROV")}>
          <Text>{getSelectedText(sociedades, proveedor)}</Text>
        </TouchableOpacity>

        {/* INPUTS */}
        <Text style={styles.label}>Número Documento</Text>
        <TextInput
          style={styles.input}
          placeholder="Ej: 12345"
          value={numeroDoc}
          onChangeText={setNumeroDoc}
        />

        <Text style={styles.label}>Monto</Text>
        <TextInput
          style={styles.input}
          placeholder="Ej: 15000"
          value={monto}
          onChangeText={setMonto}
        />

        <Text style={styles.label}>Descripción</Text>
        <TextInput
          style={[styles.input, { height: 80 }]}
          placeholder="Detalle del gasto..."
          value={descripcion}
          onChangeText={setDescripcion}
          multiline
        />

        {/* BOTONES IMAGEN */}
        <View style={styles.imageActions}>
          <TouchableOpacity style={styles.imageBtn} onPress={abrirCamara}>
            <Ionicons name="camera-outline" size={20} />
            <Text> Cámara</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.imageBtn} onPress={abrirGaleria}>
            <Ionicons name="image-outline" size={20} />
            <Text> Galería</Text>
          </TouchableOpacity>
        </View>

        {/* 👇 IMAGEN EXISTENTE CLICKABLE */}
        {!imagen && imagenExistente && token && (
          <TouchableOpacity onPress={() => abrirImagen(imagenExistente)}>
            <View style={styles.previewContainer}>
              <Image
                source={{
                  uri: `${imagenExistente}&DOLAPIKEY=${token}`,
                }}
                style={styles.previewImage}
              />
            </View>
          </TouchableOpacity>
        )}

        {/* NUEVA */}
        {imagen && (
          <View style={styles.previewContainer}>
            <Image source={{ uri: imagen }} style={styles.previewImage} />
          </View>
        )}

        <TouchableOpacity style={styles.button} onPress={guardarLinea}>
          <Text style={styles.buttonText}>
            {esEdicion ? "Actualizar Línea" : "Guardar Línea"}
          </Text>
        </TouchableOpacity>

      </ScrollView>
      {/* 🔥 MODAL SELECT */}
<Modal visible={modalVisible} animationType="slide">
  <View style={{ flex: 1, padding: 16, backgroundColor: "#F5F7FB" }}>

    <TextInput
      placeholder="Buscar..."
      value={search}
      onChangeText={setSearch}
      style={styles.input}
    />

    <ScrollView style={{ marginTop: 10 }}>
      {dataFiltrada.map((item, index) => (
        <TouchableOpacity
          key={index}
          style={{
            backgroundColor: "#fff",
            padding: 14,
            borderRadius: 12,
            marginBottom: 10,
          }}
          onPress={() => {
            if (tipoSelect === "DOC") setTipoDoc(item.id);
            if (tipoSelect === "GASTO") setTipoGasto(item.id);
            if (tipoSelect === "CECO") setCentroCosto(item.codigo || item.id);
            if (tipoSelect === "PROV") setProveedor(item.rowid);

            setModalVisible(false);
          }}
        >
          <Text>{getLabel(item)}</Text>
        </TouchableOpacity>
      ))}
    </ScrollView>

    <TouchableOpacity
      style={{
        backgroundColor: "#111",
        padding: 14,
        borderRadius: 12,
        alignItems: "center",
        marginTop: 10,
      }}
      onPress={() => setModalVisible(false)}
    >
      <Text style={{ color: "#fff" }}>Cerrar</Text>
    </TouchableOpacity>

  </View>
</Modal>

      {/* 🔥 MODAL FULLSCREEN */}
      <Modal visible={modalImagenVisible} transparent animationType="fade">
        <View style={styles.modalContainer}>
          <TouchableOpacity
            style={styles.modalClose}
            onPress={() => setModalImagenVisible(false)}
          >
            <Text style={{ color: "white" }}>Cerrar</Text>
          </TouchableOpacity>

          {imagenSeleccionada && (
            <Image
              source={{ uri: imagenSeleccionada }}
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
  container: { flex: 1, padding: 16 },
  title: { fontSize: 20, fontWeight: "900" },
  input: { backgroundColor: "#fff", padding: 14, borderRadius: 14, marginTop: 6 },
  button: { marginTop: 20, backgroundColor: "#111", padding: 16, borderRadius: 14 },
  buttonText: { color: "#fff", textAlign: "center" },

  imageActions: { flexDirection: "row", gap: 10, marginTop: 15 },
  imageBtn: { flex: 1, padding: 12, backgroundColor: "#fff", borderRadius: 12, alignItems: "center" },

  previewContainer: { marginTop: 12 },
  previewImage: { width: "100%", height: 180, borderRadius: 14 },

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
    backgroundColor: "rgba(255,255,255,0.2)",
    padding: 10,
    borderRadius: 10,
  },

  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  label: {
    marginTop: 12,
    fontWeight: "700",
    color: "#6B7280",
  },
});