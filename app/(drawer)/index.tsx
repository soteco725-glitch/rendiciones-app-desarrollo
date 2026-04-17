import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function Dashboard() {

  const [solicitudes, setSolicitudes] = useState([]);
  const [balance, setBalance] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const obtenerDatos = async () => {
      try {
        const token = await AsyncStorage.getItem("token");
        const userId = await AsyncStorage.getItem("userId");

        if (!token) throw new Error("No existe token en sesión");
        if (!userId) throw new Error("No existe userId en sesión");

        const response = await fetch(
          'http://192.168.1.208/rendicionesdesa.wss.cl/api/index.php/expensereports?sortfield=t.rowid&sortorder=ASC&limit=3',
          {
            method: 'GET',
            headers: {
              'Accept': 'application/json',
              'DOLAPIKEY': token,
            },
          }
        );

        const data = await response.json();
        setSolicitudes(data || []);

        try {
          const balanceResponse = await fetch(
            `http://192.168.1.208/rendicionesdesa.wss.cl/api/index.php/expensereports/balance/{s}?id=${userId}`,
            {
              method: 'GET',
              headers: {
                'Accept': 'application/json',
                'DOLAPIKEY': token,
              },
            }
          );

          const balanceData = await balanceResponse.json();
          setBalance(balanceData || null);

        } catch (err) {
          console.error("Error balance:", err);
        }

      } catch (error) {
        console.error('Error al obtener datos:', error);
      } finally {
        setLoading(false);
      }
    };

    obtenerDatos();
  }, []);

  const formatearCLP = (valor) => {
    return new Intl.NumberFormat('es-CL', {
      style: 'currency',
      currency: 'CLP',
      minimumFractionDigits: 0,
    }).format(Number(valor || 0));
  };

  return (
    <ScrollView style={styles.container}>

      {/* HEADER */}
      <View style={styles.header}>
        <Ionicons name="wallet-outline" size={28} color="#000" />
        <Text style={styles.title}>Rendición de gastos</Text>
      </View>

      {/* BALANCE CARDS */}
   
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Ionicons name="cash-outline" size={20} color="#000" />
          <Text style={styles.cardTitle}>Solicitud de dinero</Text>
        </View>
        <Text style={styles.cardValue}>
          {balance ? formatearCLP(balance.tota_solicitud) : 'Cargando...'}
        </Text>
      </View>

      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Ionicons name="document-text-outline" size={20} color="#000" />
          <Text style={styles.cardTitle}>Informe de gastos</Text>
        </View>
        <Text style={styles.cardValue}>
          {balance ? formatearCLP(balance.total_rendiciones) : 'Cargando...'}
        </Text>
      </View>

      <View style={[styles.card, styles.cardHighlight]}>
        <View style={styles.cardHeader}>
          <Ionicons name="analytics-outline" size={20} color="#000" />
          <Text style={styles.cardTitle}>Resumen general</Text>
        </View>
        <Text style={[
          styles.cardValue,
          { color: balance?.saldo < 0 ? '#E74C3C' : '#2ECC71' }
        ]}>
          {balance ? formatearCLP(balance.saldo) : 'Cargando...'}
        </Text>
      </View>

      {/* LISTA */}
      <Text style={styles.sectionTitle}>Últimas solicitudes</Text>

      {loading ? (
        <Text style={{ color: 'gray' }}>Cargando...</Text>
      ) : solicitudes?.length > 0 ? (
        solicitudes.map((item, index) => (
          <TouchableOpacity
            key={index}
            style={styles.requestCard}
            activeOpacity={0.8}
            onPress={() =>
              router.push({
                pathname: "informes/DetalleSolicitud",
                params: { id: item?.id }
              })
            }
          >

            <View style={{ flex: 1 }}>

              <Text style={styles.requestUser}>
                {item?.user_author_infos || 'Sin nombre'}
              </Text>

              <Text style={styles.requestRef}>
                {item?.ref || 'SIN REFERENCIA'}
              </Text>

              <Text style={styles.requestAmount}>
                {formatearCLP(item?.total_ttc)}
              </Text>
            </View>

            <View style={[
              styles.badge,
              item?.status === '1'
                ? styles.badgePending
                : styles.badgeApproved
            ]}>
              <Text style={styles.badgeText}>
                {item?.status === '1' ? 'Pendiente' : 'Aprobado'}
              </Text>
            </View>

          </TouchableOpacity>
        ))
      ) : (
        <Text style={{ color: 'gray' }}>No hay solicitudes</Text>
      )}

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F4F6F8',
    padding: 18,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 25,
    gap: 10,
  },

  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#2C3E50',
  },

  card: {
    backgroundColor: 'white',
    padding: 18,
    borderRadius: 18,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
  },

  cardHighlight: {
    borderLeftWidth: 4,
    borderLeftColor: '#C6B57A',
  },

  cardLabel: {
    color: '#7F8C8D',
    fontSize: 13,
    marginBottom: 6,
  },

  cardValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#2C3E50',
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginVertical: 15,
    color: '#2C3E50',
  },

  requestCard: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },

  requestUser: {
    fontWeight: '700',
    fontSize: 15,
    color: '#2C3E50',
  },

  requestRef: {
    color: '#95A5A6',
    marginTop: 2,
  },

  requestAmount: {
    marginTop: 6,
    fontWeight: '700',
    fontSize: 16,
    color: '#34495E',
  },

  badge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },

  badgePending: {
    backgroundColor: '#F39C12',
  },

  badgeApproved: {
    backgroundColor: '#2ECC71',
  },

  badgeText: {
    color: 'white',
    fontWeight: '700',
    fontSize: 12,
  },
  title: {
  fontSize: 24,
  fontWeight: '800',
  color: '#000',
},

cardTitle: {
  fontSize: 15,
  fontWeight: '700',
  color: '#000',
},

sectionTitle: {
  fontSize: 17,
  fontWeight: '800',
  color: '#000',
  marginTop: 20,
  marginBottom: 15,
},

cardHeader: {
  flexDirection: 'row',
  alignItems: 'center',
  gap: 8,
  marginBottom: 8,
},
});