import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useRoute } from "@react-navigation/native";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
  FlatList,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

const API_URL =
  "http://192.168.1.208/rendicionesdesa.wss.cl/api/index.php";

export default function NuevaLinea() {
  const [token, setToken] = useState(null);

  const route = useRoute();
  const { id } = route.params as { id: number };
  console.log(id);
  const [tipoDoc, setTipoDoc] = useState("");
  const [tipoGasto, setTipoGasto] = useState("");
  const [centroCosto, setCentroCosto] = useState("");
  const [proveedor, setProveedor] = useState("");
  const [numeroDoc, setNumeroDoc] = useState("");
  const [monto, setMonto] = useState("");
  const [descripcion, setDescripcion] = useState("");

  const [docs, setDocs] = useState([]);
  const [gastos, setGastos] = useState([]);
  const [cecos, setCecos] = useState([]);
  const [sociedades, setSociedades] = useState([]);

  const [showDatePicker, setShowDatePicker] = useState(false);
  const [fecha, setFecha] = useState(new Date());

  const formatearFecha = (date) => {
    return date.toLocaleDateString("es-CL"); // ✅ 14-04-2026
  };

  // MODAL
  const [modalVisible, setModalVisible] = useState(false);
  const [tipoSelect, setTipoSelect] = useState("");
  const [search, setSearch] = useState("");

  const [imagen, setImagen] = useState(null);


  const abrirCamara = async () => {
  const permiso = await ImagePicker.requestCameraPermissionsAsync();

  if (!permiso.granted) {
    alert("Permiso de cámara requerido");
    return;
  }

  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: ImagePicker.MediaTypeOptions.Images,
    quality: 0.7,
  });

  if (!result.canceled) {
    setImagen(result.assets[0].uri);
  }
};

const abrirGaleria = async () => {
  const permiso = await ImagePicker.requestMediaLibraryPermissionsAsync();

  if (!permiso.granted) {
    alert("Permiso de galería requerido");
    return;
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ImagePicker.MediaTypeOptions.Images,
    quality: 0.7,
  });

  if (!result.canceled) {
    setImagen(result.assets[0].uri);
  }
};

  useEffect(() => {
    cargarData();
  }, []);

  const cargarData = async () => {
    const t = await AsyncStorage.getItem("token");
    setToken(t);

    const headers = {
      Accept: "application/json",
      DOLAPIKEY: t,
    };

    const [typedoc, typeacc, typececo, soc] = await Promise.all([
      fetch(`${API_URL}/expensereports/typedoc`, { headers }).then((r) =>
        r.json()
      ),
      fetch(`${API_URL}/expensereports/typeacc`, { headers }).then((r) =>
        r.json()
      ),
      fetch(`${API_URL}/expensereports/typececo`, { headers }).then((r) =>
        r.json()
      ),
      fetch(`${API_URL}/expensereports/societe`, { headers }).then((r) =>
        r.json()
      ),
    ]);

    setDocs(typedoc);
    setGastos(typeacc);
    setCecos(typececo);
    setSociedades(soc);
  };
 // console.log("PROVEEDORES:", sociedades);

  // 🔥 ABRIR SELECT
  const abrirSelect = (tipo) => {
    setTipoSelect(tipo);
    setSearch("");
    setModalVisible(true);
  };

  // 🔥 DATA SEGÚN TIPO
  const getData = () => {
    switch (tipoSelect) {
      case "DOC":
        return docs;
      case "GASTO":
        return gastos;
      case "CECO":
        return cecos;
      case "PROV":
        return sociedades;
      default:
        return [];
    }
  };
//console.log("PROVEEDORES:", sociedades);
  // 🔥 TEXTO DINÁMICO (CLAVE PARA TU API)
 const getLabel = (item) => {
  return (
    item.label ||
    item.descripcion ||
    item.name ||
    item.codigo ||
   `${item.nom || item.id}`
  );
};

  const dataFiltrada = getData().filter((item) =>
  getLabel(item).toLowerCase().includes(search.toLowerCase())
);

  const formatearCLP = (valor) =>
    new Intl.NumberFormat("es-CL", {
      style: "currency",
      currency: "CLP",
      minimumFractionDigits: 0,
    }).format(Number(valor || 0));

  const renderItem = ({ item }) => (
  <TouchableOpacity
    style={styles.option}
    onPress={() => {
      if (tipoSelect === "DOC") setTipoDoc(item.id);
      if (tipoSelect === "GASTO") setTipoGasto(item.id);
      if (tipoSelect === "CECO") setCentroCosto(item.codigo || item.id);
      if (tipoSelect === "PROV") setProveedor(item.rowid);

      setModalVisible(false);
    }}
  >
    <Text style={styles.optionText}>{getLabel(item)}</Text>
  </TouchableOpacity>
);

 const getSelectedText = (list, value) => {
  const item = list.find(
    (i) =>
      i.id === value ||
      i.codigo === value ||
      i.rowid === value // 👈 ESTE ES EL FIX
  );

  return item ? getLabel(item) : "Seleccionar";
};
const obtenerNombreArchivo = (uri) => {
  return uri.split("/").pop(); // 👈 toma lo último del path
};

const guardarLinea = async () => {
  try {
    
      if (!tipoDoc) {
        alert("Selecciona el tipo de documento");
        return;
      }

      if (!tipoGasto) {
        alert("Selecciona el tipo de gasto");
        return;
      }

      if (!centroCosto) {
        alert("Selecciona el centro de costo");
        return;
      }

      if (!proveedor) {
        alert("Selecciona un proveedor");
        return;
      }

      if (!numeroDoc.trim()) {
        alert("Ingresa el número de documento");
        return;
      }

      if (!monto || Number(monto) <= 0) {
        alert("Ingresa un monto válido");
        return;
      }

      if (!descripcion.trim()) {
        alert("Ingresa una descripción");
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
    formData.append("comments", descripcion);

    if (imagen) {
      const nombreArchivo = obtenerNombreArchivo(imagen);

      formData.append("file", {
        uri: imagen,
        type: "image/jpeg",
        name: nombreArchivo,
      });
    }

    // 👇 👇 👇 AQUÍ VA EL DEBUG
    console.log("========= FORM DATA =========");
    for (let [key, value] of formData.entries()) {
      console.log(key, value);
    }
    console.log("============================");

    const response = await fetch(
      `${API_URL}/expensereports/${id}/linesnew`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          DOLAPIKEY: token,
        },
        body: formData,
      }
    );

    const text = await response.text();

    if (!response.ok) {
      console.log("ERROR API:", text);
      throw new Error("Error al guardar");
    }

    alert("✅ Línea creada correctamente");
    //router.back();
     router.replace({
      pathname: "informes/DetalleSolicitud",
      params: { id },
    });

  } catch (error) {
    console.log("ERROR:", error);
    alert("❌ Error al guardar");
  }
};

  return (
    <ScrollView style={styles.container}>
      {/* HEADER */}
      <View style={styles.header}>
        <Ionicons name="add-circle-outline" size={26} color="#111" />
        <Text style={styles.title}>Nueva Línea de Gasto</Text>
      </View>

      {/* FECHA */}
    <Text style={styles.label}>Fecha</Text>

    <TouchableOpacity
      style={styles.selectBox}
      onPress={() => setShowDatePicker(true)}
    >
      <Text style={styles.selectText}>
        {formatearFecha(fecha)}
      </Text>
    
    </TouchableOpacity>

    {showDatePicker && (
      <DateTimePicker
        value={fecha}
        mode="date"
        display="default"
        onChange={(event, selectedDate) => {
          setShowDatePicker(false);
          if (selectedDate) {
            setFecha(selectedDate);
          }
        }}
      />
    )}

      {/* DOC */}
      <Text style={styles.label}>Tipo de documento</Text>
      <TouchableOpacity
        style={styles.selectBox}
        onPress={() => abrirSelect("DOC")}
      >
        <Text style={styles.selectText}>
          {getSelectedText(docs, tipoDoc)}
        </Text>
      </TouchableOpacity>

      {/* GASTO */}
      <Text style={styles.label}>Tipo de gasto</Text>
      <TouchableOpacity
        style={styles.selectBox}
        onPress={() => abrirSelect("GASTO")}
      >
        <Text style={styles.selectText}>
          {getSelectedText(gastos, tipoGasto)}
        </Text>
      </TouchableOpacity>

      {/* CECO */}
      <Text style={styles.label}>Centro de costo</Text>
      <TouchableOpacity
        style={styles.selectBox}
        onPress={() => abrirSelect("CECO")}
      >
        <Text style={styles.selectText}>
          {getSelectedText(cecos, centroCosto)}
        </Text>
      </TouchableOpacity>

      {/* PROV */}
      <Text style={styles.label}>Proveedor</Text>
      <TouchableOpacity
        style={styles.selectBox}
        onPress={() => abrirSelect("PROV")}
      >
        <Text style={styles.selectText}>
          {getSelectedText(sociedades, proveedor)}
        </Text>
      </TouchableOpacity>

      {/* NUM DOC */}
      <Text style={styles.label}>N° Documento</Text>
      <TextInput
        value={numeroDoc}
        onChangeText={setNumeroDoc}
        style={styles.input}
      />

      {/* MONTO */}
      <Text style={styles.label}>Monto</Text>
      <TextInput
        value={monto}
        onChangeText={setMonto}
        style={styles.input}
        keyboardType="numeric"
      />
      <Text style={styles.preview}>{formatearCLP(monto)}</Text>

      {/* DESC */}
      <Text style={styles.label}>Descripción</Text>
      <TextInput
        value={descripcion}
        onChangeText={setDescripcion}
        style={[styles.input, { height: 80 }]}
        multiline
      />
      <Text style={styles.label}>Adjuntar imagen</Text>

      <View style={styles.imageActions}>
        <TouchableOpacity style={styles.imageBtn} onPress={abrirCamara}>
          <Ionicons name="camera-outline" size={20} color="#111" />
          <Text style={styles.imageBtnText}>Cámara</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.imageBtn} onPress={abrirGaleria}>
          <Ionicons name="image-outline" size={20} color="#111" />
          <Text style={styles.imageBtnText}>Galería</Text>
        </TouchableOpacity>
      </View>

      {/* PREVIEW */}
      {imagen && (
        <View style={styles.previewContainer}>
          <Image source={{ uri: imagen }} style={styles.previewImage} />

          <TouchableOpacity
            style={styles.removeImage}
            onPress={() => setImagen(null)}
          >
            <Ionicons name="close-circle" size={22} color="#fff" />
          </TouchableOpacity>
        </View>
      )}

      {/* BOTÓN */}
      <TouchableOpacity style={styles.button} onPress={guardarLinea}>
        <Text style={styles.buttonText}>Guardar Línea</Text>
      </TouchableOpacity>

      {/* MODAL */}
      <Modal visible={modalVisible} animationType="slide">
        <View style={styles.modal}>
          <Text style={styles.modalTitle}>Seleccionar</Text>

          <TextInput
            placeholder="Buscar..."
            value={search}
            onChangeText={setSearch}
            style={styles.search}
          />

          <FlatList
            data={dataFiltrada}
            keyExtractor={(item, index) => index.toString()}
            renderItem={renderItem}
          />

          <TouchableOpacity
            onPress={() => setModalVisible(false)}
            style={styles.closeBtn}
          >
            <Text style={{ color: "#fff" }}>Cerrar</Text>
          </TouchableOpacity>
        </View>
      </Modal>
    </ScrollView>
  );
}
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7FB",
    padding: 16,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 20,
  },

  title: {
    fontSize: 20,
    fontWeight: "900",
  },

  label: {
    marginTop: 14,
    fontSize: 12,
    fontWeight: "800",
    color: "#6B7280",
  },

  input: {
    backgroundColor: "#fff",
    padding: 14,
    borderRadius: 14,
    marginTop: 6,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },

  selectBox: {
    backgroundColor: "#fff",
    padding: 14,
    borderRadius: 14,
    marginTop: 6,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },

  selectText: {
    fontWeight: "600",
  },

  preview: {
    marginTop: 6,
    fontWeight: "800",
  },

  button: {
    marginTop: 25,
    backgroundColor: "#111",
    padding: 16,
    borderRadius: 14,
    alignItems: "center",
  },

  buttonText: {
    color: "#fff",
    fontWeight: "900",
  },

  modal: {
    flex: 1,
    padding: 16,
    backgroundColor: "#F5F7FB",
  },

  modalTitle: {
    fontSize: 18,
    fontWeight: "900",
    marginBottom: 10,
  },

  search: {
    backgroundColor: "#fff",
    padding: 12,
    borderRadius: 12,
    marginBottom: 10,
  },

  option: {
    backgroundColor: "#fff",
    padding: 14,
    borderRadius: 12,
    marginBottom: 10,
  },

  optionText: {
  fontWeight: "600",
  color: "#111",
},

  closeBtn: {
    backgroundColor: "#111",
    padding: 14,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 10,
  },
  imageActions: {
  flexDirection: "row",
  gap: 10,
  marginTop: 10,
},

imageBtn: {
  flexDirection: "row",
  alignItems: "center",
  gap: 6,

  backgroundColor: "#fff",
  padding: 12,
  borderRadius: 12,

  borderWidth: 1,
  borderColor: "#E5E7EB",

  flex: 1,
  justifyContent: "center",
},

imageBtnText: {
  fontWeight: "700",
  color: "#111",
},

previewContainer: {
  marginTop: 12,
  position: "relative",
},

previewImage: {
  width: "100%",
  height: 180,
  borderRadius: 14,
},

removeImage: {
  position: "absolute",
  top: 8,
  right: 8,
  backgroundColor: "rgba(0,0,0,0.6)",
  borderRadius: 20,
  padding: 4,
},
});