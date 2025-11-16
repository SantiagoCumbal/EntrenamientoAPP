import { useAsignaciones } from "@/src/presentation/hooks/useAsignacion";
import { useAuth } from "@/src/presentation/hooks/useAuth";
import { useRutinas } from "@/src/presentation/hooks/useRutina";
import { globalStyles } from "@/src/styles/globalStyles";
import { borderRadius, colors, fontSize, spacing } from "@/src/styles/theme";
import React, { useMemo, useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";

export default function RutinasScreen() {
  const { usuario } = useAuth();
  const { rutinas, isLoading, error, handleCrearRutina, handleEliminarRutina, fetchRutinas } = useRutinas();
  const { asignaciones } = useAsignaciones();

  const [titulo, setTitulo] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [editandoId, setEditandoId] = useState<string | null>(null);

  const soyEntrenador = usuario?.rol === "entrenador";

  const rutinasParaUsuario = useMemo(() => {
    if (soyEntrenador) return rutinas;
    return asignaciones.map((a) => ({
      id: a.rutina?.id || a.rutina_id,
      titulo: a.rutina?.titulo || "(sin título)",
      descripcion: a.rutina?.descripcion,
      entrenador_id: a.entrenador_id,
      created_at: a.created_at,
      entrenador: a.entrenador,
    }));
  }, [soyEntrenador, rutinas, asignaciones]);

  const crear = async () => {
    if (editandoId) {
      // Actualizar rutina existente
      if (!titulo.trim()) {
        Alert.alert("Error", "Ingresa un título");
        return;
      }
      const { RutinasUseCase } = await import("@/src/domain/useCases/Rutina/RutinaUseCase");
      const rutinasUseCase = new RutinasUseCase();
      const res = await rutinasUseCase.actualizarRutina(editandoId, {
        titulo: titulo.trim(),
        descripcion: descripcion.trim() || undefined,
      });
      if (!res.success) {
        Alert.alert("Error", res.error || "No se pudo actualizar");
      } else {
        setTitulo("");
        setDescripcion("");
        setEditandoId(null);
        fetchRutinas();
        Alert.alert("Éxito", "Rutina actualizada");
      }
      return;
    }

    if (!titulo.trim()) {
      Alert.alert("Error", "Ingresa un título");
      return;
    }
    const res = await handleCrearRutina(titulo.trim(), descripcion.trim() || undefined);
    if (!res.success) {
      Alert.alert("Error", res.error || "No se pudo crear");
    } else {
      setTitulo("");
      setDescripcion("");
    }
  };

  const eliminar = async (id: string) => {
    Alert.alert("Confirmar", "¿Eliminar esta rutina?", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Eliminar",
        style: "destructive",
        onPress: async () => {
    const res = await handleEliminarRutina(id);
    if (!res.success) Alert.alert("Error", res.error || "No se pudo eliminar");
        },
      },
    ]);
  };

  const editarRutina = (item: any) => {
    setEditandoId(item.id);
    setTitulo(item.titulo);
    setDescripcion(item.descripcion || "");
  };

  const cancelarEdicion = () => {
    setEditandoId(null);
    setTitulo("");
    setDescripcion("");
  };

  return (
    <View style={globalStyles.container}>
      <ScrollView style={globalStyles.contentPadding}>
        <Text style={globalStyles.title}>Rutinas</Text>
        {!soyEntrenador && (
          <Text style={[globalStyles.textSecondary, { marginBottom: spacing.md }]}>
            Rutinas asignadas a ti por tu entrenador:
          </Text>
        )}
        {soyEntrenador && (
          <View style={styles.form}>
            <Text style={globalStyles.subtitle}>{editandoId ? "Editar rutina" : "Crear nueva rutina"}</Text>
            <TextInput
              style={globalStyles.input}
              placeholder="Título"
              value={titulo}
              onChangeText={setTitulo}
            />
            <TextInput
              style={[globalStyles.input, globalStyles.inputMultiline]}
              placeholder="Descripción (opcional)"
              value={descripcion}
              onChangeText={setDescripcion}
              multiline
            />
            <View style={{ flexDirection: "row", gap: spacing.sm }}>
              <TouchableOpacity style={[globalStyles.button, globalStyles.buttonPrimary, { flex: 1 }]} onPress={crear}>
                <Text style={globalStyles.buttonText}>{editandoId ? "Actualizar" : "Crear"}</Text>
              </TouchableOpacity>
              {editandoId && (
                <TouchableOpacity style={[globalStyles.button, { backgroundColor: colors.secondary, flex: 1 }]} onPress={cancelarEdicion}>
                  <Text style={globalStyles.buttonText}>Cancelar</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}

        {error ? (
          <Text style={globalStyles.textSecondary}>{error}</Text>
        ) : isLoading ? (
          <Text style={globalStyles.textSecondary}>Cargando...</Text>
        ) : rutinasParaUsuario.length === 0 ? (
          <Text style={globalStyles.emptyState}>
            {soyEntrenador ? "No hay rutinas creadas" : "No tienes rutinas asignadas"}
          </Text>
        ) : (
          <>
            {rutinasParaUsuario.map((item) => (
              <View key={item.id} style={globalStyles.card}>
                <Text style={globalStyles.subtitle}>{item.titulo}</Text>
                {item.descripcion ? (
                  <Text style={globalStyles.textSecondary}>{item.descripcion}</Text>
                ) : null}
                {soyEntrenador ? (
                  <View style={{ flexDirection: "row", gap: spacing.sm, marginTop: spacing.sm }}>
                    <TouchableOpacity
                      style={[globalStyles.button, { flex: 1, backgroundColor: colors.secondary }]}
                      onPress={() => editarRutina(item)}
                    >
                      <Text style={globalStyles.buttonText}>Editar</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[globalStyles.button, { flex: 1, backgroundColor: colors.danger }]}
                      onPress={() => eliminar(item.id)}
                    >
                      <Text style={globalStyles.buttonText}>Eliminar</Text>
                    </TouchableOpacity>
                  </View>
                ) : null}
              </View>
            ))}
          </>
        )}

        <TouchableOpacity onPress={fetchRutinas} style={[styles.refreshBtn]}>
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
  refreshBtn: {
    alignSelf: "center",
    padding: spacing.sm,
    marginVertical: spacing.lg,
  },
  refreshText: {
    color: colors.primary,
    fontSize: fontSize.sm,
  },
});
