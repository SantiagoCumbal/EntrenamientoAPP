import { useAsignaciones } from "@/src/presentation/hooks/useAsignacion";
import { useAuth } from "@/src/presentation/hooks/useAuth";
import { globalStyles } from "@/src/styles/globalStyles";
import { borderRadius, colors, spacing } from "@/src/styles/theme";
import React, { useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";

export default function AsignacionesScreen() {
  const { usuario } = useAuth();
  const { 
    asignaciones, 
    usuariosDisponibles, 
    rutinasDelEntrenador, 
    isLoading, 
    handleCrearAsignacion,
    fetchAsignaciones 
  } = useAsignaciones();

  const [usuarioSeleccionado, setUsuarioSeleccionado] = useState<string | null>(null);
  const [rutinaSeleccionada, setRutinaSeleccionada] = useState<string | null>(null);
  const [asignando, setAsignando] = useState(false);

  const soyEntrenador = usuario?.rol === "entrenador";

  const asignar = async () => {
    if (!usuarioSeleccionado || !rutinaSeleccionada) {
      Alert.alert("Error", "Selecciona un usuario y una rutina");
      return;
    }
    setAsignando(true);
    const res = await handleCrearAsignacion(usuarioSeleccionado, rutinaSeleccionada);
    setAsignando(false);
    if (!res.success) {
      Alert.alert("Error", res.error || "No se pudo asignar");
    } else {
      Alert.alert("Éxito", "Rutina asignada correctamente");
      setUsuarioSeleccionado(null);
      setRutinaSeleccionada(null);
    }
  };

  if (!soyEntrenador) {
    return (
      <View style={globalStyles.container}>
        <View style={globalStyles.contentPadding}>
          <Text style={globalStyles.title}>Asignaciones</Text>
          <Text style={globalStyles.textSecondary}>Solo los entrenadores pueden asignar rutinas.</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={globalStyles.container}>
      <ScrollView style={globalStyles.contentPadding}>
        <Text style={globalStyles.title}>Asignaciones</Text>

        <View style={styles.form}>
          <Text style={globalStyles.subtitle}>Asignar rutina a usuario</Text>
          
          <Text style={styles.label}>Selecciona un usuario:</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginBottom: spacing.md }}>
            {usuariosDisponibles.filter(u => u.rol === 'usuario').map((u) => (
              <TouchableOpacity
                key={u.id}
                onPress={() => setUsuarioSeleccionado(u.id)}
                style={[
                  styles.chip,
                  usuarioSeleccionado === u.id && { backgroundColor: colors.primary },
                ]}
              >
                <Text style={{ color: usuarioSeleccionado === u.id ? colors.white : colors.textPrimary }}>
                  {u.email}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>Selecciona una rutina:</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginBottom: spacing.md }}>
            {rutinasDelEntrenador.map((r) => (
              <TouchableOpacity
                key={r.id}
                onPress={() => setRutinaSeleccionada(r.id)}
                style={[
                  styles.chip,
                  rutinaSeleccionada === r.id && { backgroundColor: colors.primary },
                ]}
              >
                <Text style={{ color: rutinaSeleccionada === r.id ? colors.white : colors.textPrimary }}>
                  {r.titulo}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity
            style={[globalStyles.button, globalStyles.buttonPrimary, { opacity: asignando ? 0.7 : 1 }]}
            onPress={asignar}
            disabled={asignando}
          >
            <Text style={globalStyles.buttonText}>{asignando ? "Asignando..." : "Asignar"}</Text>
          </TouchableOpacity>
        </View>

        <Text style={[globalStyles.subtitle, { marginTop: spacing.lg }]}>Mis asignaciones</Text>
        {isLoading ? (
          <Text style={globalStyles.textSecondary}>Cargando...</Text>
        ) : asignaciones.length === 0 ? (
          <Text style={globalStyles.emptyState}>No hay asignaciones</Text>
        ) : (
          <>
            {asignaciones.map((a) => (
              <View key={a.id} style={globalStyles.card}>
                <Text style={globalStyles.textPrimary}>
                  <Text style={{ fontWeight: "700" }}>Usuario:</Text> {a.usuario?.email || "N/A"}
                </Text>
                <Text style={globalStyles.textSecondary}>
                  <Text style={{ fontWeight: "700" }}>Rutina:</Text> {a.rutina?.titulo || "N/A"}
                </Text>
                <Text style={[globalStyles.textSecondary, { fontSize: 12 }]}>
                  Asignada: {new Date(a.created_at).toLocaleDateString()}
                </Text>
              </View>
            ))}
          </>
        )}

        <TouchableOpacity onPress={fetchAsignaciones} style={styles.refreshBtn}>
          <Text style={styles.refreshText}>Refrescar</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  form: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  chip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: colors.primaryLight,
  },
  refreshBtn: {
    alignSelf: "center",
    padding: spacing.sm,
    marginVertical: spacing.lg,
  },
  refreshText: {
    color: colors.primary,
    fontSize: 14,
  },
});
