import { useAuth } from '@/src/presentation/hooks/useAuth';
import { globalStyles } from '@/src/styles/globalStyles';
import { borderRadius, colors, fontSize, spacing } from '@/src/styles/theme';
import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function HomeScreen() {
  const router = useRouter();
  const { usuario, cerrarSesion } = useAuth();

  const go = (href: string) => router.push(href as any);
  const salir = async () => {
    // Solo cerrar sesión; el guard en app/_layout.tsx hará la redirección segura
    await cerrarSesion();
  };

  return (
    <View style={globalStyles.container}>
      <View style={[globalStyles.contentPadding, { gap: spacing.md }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={styles.title}>
            Bienvenido{usuario?.nombre ? `, ${usuario.nombre}` : ''}{'\n'}
            <Text style={styles.rolBadge}>{usuario?.rol === 'entrenador' ? 'Entrenador' : 'Usuario'}</Text>
          </Text>
          <TouchableOpacity onPress={salir} style={{ paddingHorizontal: spacing.md, paddingVertical: 8, backgroundColor: colors.danger, borderRadius: borderRadius.round }}>
            <Text style={{ color: colors.white, fontWeight: '700' }}>Salir</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.grid}>
          <TouchableOpacity style={[styles.card, { backgroundColor: '#E8F5E9' }]} onPress={() => go('/(tabs)/rutinas')}>
            <Text style={styles.cardEmoji}>💪</Text>
            <Text style={styles.cardTitle}>Rutinas</Text>
            <Text style={styles.cardText}>Crea o revisa tus rutinas</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.card, { backgroundColor: '#E3F2FD' }]} onPress={() => go('/(tabs)/planes')}>
            <Text style={styles.cardEmoji}>📋</Text>
            <Text style={styles.cardTitle}>Planes</Text>
            <Text style={styles.cardText}>Ejercicios dentro de una rutina</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.card, { backgroundColor: '#FFF3E0' }]} onPress={() => go('/(tabs)/progreso')}>
            <Text style={styles.cardEmoji}>📸</Text>
            <Text style={styles.cardTitle}>Progreso</Text>
            <Text style={styles.cardText}>Registra notas y fotos</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.card, { backgroundColor: '#F3E5F5' }]} onPress={() => go('/(tabs)/chat')}>
            <Text style={styles.cardEmoji}>💬</Text>
            <Text style={styles.cardTitle}>Chat</Text>
            <Text style={styles.cardText}>Habla con tu entrenador/usuario</Text>
          </TouchableOpacity>
        </View>

        {/** Botón inferior de salir eliminado para evitar duplicado; ahora está arriba a la derecha */}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: fontSize.xxxl, fontWeight: '800', color: colors.textPrimary, marginTop: spacing.lg },
  rolBadge: { fontSize: fontSize.lg, fontWeight: '700', color: colors.primary },
  subtitle: { fontSize: fontSize.md, color: colors.textSecondary },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, marginVertical: spacing.md },
  card: { flexBasis: '47%', borderRadius: borderRadius.lg, padding: spacing.md },
  cardEmoji: { fontSize: 28, marginBottom: spacing.sm },
  cardTitle: { fontSize: fontSize.lg, fontWeight: '700', color: colors.textPrimary },
  cardText: { fontSize: fontSize.sm, color: colors.textSecondary, marginTop: 2 },
});
