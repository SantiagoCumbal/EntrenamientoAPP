import { PlanEntrenamiento } from "@/src/domain/models/PlanEntrenamiento";
import { RutinasUseCase } from "@/src/domain/useCases/Rutina/RutinaUseCase";
import { useAsignaciones } from "@/src/presentation/hooks/useAsignacion";
import { useAuth } from "@/src/presentation/hooks/useAuth";
import { useRutinas } from "@/src/presentation/hooks/useRutina";
import { globalStyles } from "@/src/styles/globalStyles";
import { borderRadius, colors, spacing } from "@/src/styles/theme";
import { ResizeMode, Video } from "expo-av";
import * as DocumentPicker from "expo-document-picker";
import React, { useEffect, useMemo, useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";

const rutinasUseCase = new RutinasUseCase();

export default function PlanesScreen() {
  const { usuario } = useAuth();
  const { rutinas, isLoading, fetchRutinas, handleAgregarPlan } = useRutinas();
  const { asignaciones, isLoading: isLoadingAsign } = useAsignaciones();

  const soyEntrenador = usuario?.rol === "entrenador";
  const loading = soyEntrenador ? isLoading : isLoadingAsign;
  const [rutinaSeleccionada, setRutinaSeleccionada] = useState<string | null>(null);
  const [planes, setPlanes] = useState<PlanEntrenamiento[]>([]);
  const [nombre, setNombre] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [videoUrl, setVideoUrl] = useState("");

  // Asegurar que las rutinas del entrenador se carguen al entrar
  useEffect(() => {
    if (soyEntrenador) fetchRutinas?.();
  }, [fetchRutinas, soyEntrenador]);

  const [videoLocal, setVideoLocal] = useState<{ uri: string; mimeType?: string; name?: string } | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [videoExpandido, setVideoExpandido] = useState<string | null>(null);
  const [editandoPlanId, setEditandoPlanId] = useState<string | null>(null);
  
  useEffect(() => {
    if (!rutinaSeleccionada) return;
    rutinasUseCase.obtenerPlanesPorRutina(rutinaSeleccionada).then(setPlanes);
  }, [rutinaSeleccionada]);

  const elegirVideo = async () => {
    const res = await DocumentPicker.getDocumentAsync({ type: "video/*", multiple: false, copyToCacheDirectory: true });
    if (res.canceled) return;
    const asset = res.assets?.[0];
    if (!asset) return;
    setVideoLocal({ uri: asset.uri, mimeType: asset.mimeType || undefined, name: asset.name });
  };

  const agregarPlan = async () => {
    if (editandoPlanId) {
      // Actualizar plan existente
      if (!nombre.trim()) {
        Alert.alert("Error", "Ingresa un nombre del ejercicio/plan");
        return;
      }
      setGuardando(true);
      try {
        let urlFinal = videoUrl;
        if (videoLocal && !videoUrl) {
          const up = await rutinasUseCase.subirVideoEjercicio(videoLocal.uri, videoLocal.mimeType);
          if (!up.success || !up.url) {
            Alert.alert("Error", up.error || "No se pudo subir el video");
            setGuardando(false);
            return;
          }
          urlFinal = up.url;
          setVideoUrl(up.url);
        }
        const { error } = await (await import("@/src/data/services/supabaseClient")).supabase
          .from("planes_entrenamiento")
          .update({
            nombre: nombre.trim(),
            descripcion: descripcion.trim() || null,
            video_url: urlFinal.trim() || null,
          })
          .eq("id", editandoPlanId);
        if (error) throw error;
        setNombre("");
        setDescripcion("");
        setVideoUrl("");
        setVideoLocal(null);
        setEditandoPlanId(null);
        const list = await rutinasUseCase.obtenerPlanesPorRutina(rutinaSeleccionada!);
        setPlanes(list);
        Alert.alert("Éxito", "Plan actualizado");
      } catch (e: any) {
        Alert.alert("Error", e.message || "No se pudo actualizar");
      } finally {
        setGuardando(false);
      }
      return;
    }

    if (!soyEntrenador || !rutinaSeleccionada) return;
    if (!nombre.trim()) {
      Alert.alert("Error", "Ingresa un nombre del ejercicio/plan");
      return;
    }

    // Si el usuario eligió un video local pero aún no lo sube, súbelo ahora
    setGuardando(true);
    try {
      let urlFinal = videoUrl;
      if (videoLocal && !videoUrl) {
        const up = await rutinasUseCase.subirVideoEjercicio(videoLocal.uri, videoLocal.mimeType);
        if (!up.success || !up.url) {
          Alert.alert("Error", up.error || "No se pudo subir el video");
          setGuardando(false);
          return;
        }
        urlFinal = up.url;
        setVideoUrl(up.url);
      }
    const res = await handleAgregarPlan(
      rutinaSeleccionada,
      nombre.trim(),
      descripcion.trim() || undefined,
      urlFinal.trim() || undefined
    );

    if (!res.success) {
      Alert.alert("Error", res.error || "No se pudo agregar");
    } else {
      setNombre("");
      setDescripcion("");
      setVideoUrl("");
      setVideoLocal(null);
      const list = await rutinasUseCase.obtenerPlanesPorRutina(rutinaSeleccionada);
      setPlanes(list);
    }
    } finally {
      setGuardando(false);
    }
  };

  const editarPlan = (plan: PlanEntrenamiento) => {
    setEditandoPlanId(plan.id);
    setNombre(plan.nombre);
    setDescripcion(plan.descripcion || "");
    setVideoUrl(plan.video_url || "");
    setVideoLocal(null);
  };

  const cancelarEdicionPlan = () => {
    setEditandoPlanId(null);
    setNombre("");
    setDescripcion("");
    setVideoUrl("");
    setVideoLocal(null);
  };

  const eliminarPlan = async (planId: string) => {
    Alert.alert("Confirmar", "¿Eliminar este plan?", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Eliminar",
        style: "destructive",
        onPress: async () => {
          const res = await rutinasUseCase.eliminarPlanEntrenamiento(planId);
          if (!res.success) {
            Alert.alert("Error", res.error || "No se pudo eliminar");
          } else {
            const list = await rutinasUseCase.obtenerPlanesPorRutina(rutinaSeleccionada!);
            setPlanes(list);
          }
        },
      },
    ]);
  };

  const opcionesRutina = useMemo(() => {
    if (soyEntrenador) return rutinas.map(r => ({ id: r.id, titulo: r.titulo }));
    // Usuario: rutinas derivadas de asignaciones
    const uniq = new Map<string, { id: string; titulo: string }>();
    for (const a of asignaciones) {
      const id = a.rutina?.id || a.rutina_id;
      const titulo = a.rutina?.titulo || "(sin título)";
      if (id && !uniq.has(id)) uniq.set(id, { id, titulo });
    }
    return Array.from(uniq.values());
  }, [soyEntrenador, rutinas, asignaciones]);

  return (
    <View style={globalStyles.container}>
      <ScrollView style={globalStyles.contentPadding}>
        <Text style={globalStyles.title}>Planes de Entrenamiento</Text>

        {/* Nota para usuarios que no son entrenadores */}
        {!soyEntrenador && (
          <Text style={[globalStyles.textSecondary, { marginBottom: spacing.md }]}>Solo entrenadores pueden crear planes. Visualiza planes desde una rutina.</Text>
        )}

        {loading ? (
          <Text style={globalStyles.textSecondary}>Cargando...</Text>
        ) : opcionesRutina.length === 0 ? (
          <Text style={globalStyles.emptyState}>No hay rutinas para mostrar. {soyEntrenador ? 'Crea una en la pestaña Rutinas.' : ''}</Text>
        ) : (
          <View style={styles.selector}>
            <Text style={globalStyles.subtitle}>Selecciona una rutina</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
              {opcionesRutina.map((o) => (
                <TouchableOpacity
                  key={o.id}
                  style={[
                    styles.chip,
                    rutinaSeleccionada === o.id && { backgroundColor: colors.primary },
                  ]}
                  onPress={() => setRutinaSeleccionada(o.id)}
                >
                  <Text style={{ color: rutinaSeleccionada === o.id ? colors.white : colors.textPrimary }}>{o.titulo}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {rutinaSeleccionada && (
          <>
            {soyEntrenador && (
              <View style={styles.form}>
                <Text style={globalStyles.subtitle}>{editandoPlanId ? "Editar plan / ejercicio" : "Agregar plan / ejercicio"}</Text>
                <TextInput style={globalStyles.input} placeholder="Nombre" value={nombre} onChangeText={setNombre} />
                <TextInput
                  style={[globalStyles.input, globalStyles.inputMultiline]}
                  placeholder="Descripción"
                  value={descripcion}
                  onChangeText={setDescripcion}
                  multiline
                />
                <TextInput
                  style={globalStyles.input}
                  placeholder="URL de video (opcional)"
                  value={videoUrl}
                  onChangeText={setVideoUrl}
                  autoCapitalize="none"
                />
                <View style={{ flexDirection: "row", gap: spacing.sm }}>
                  <TouchableOpacity style={[globalStyles.button, { backgroundColor: colors.secondary, flex: 1 }]} onPress={elegirVideo}>
                    <Text style={globalStyles.buttonText}>{videoLocal ? "Cambiar video" : "Elegir video"}</Text>
                  </TouchableOpacity>
                </View>
                {videoLocal && (
                  <Text style={[globalStyles.textSecondary, { marginTop: 6 }]}>
                    Seleccionado: {videoLocal.name || videoLocal.uri.split("/").pop()}
                  </Text>
                )}
                <View style={{ flexDirection: "row", gap: spacing.sm, marginTop: spacing.sm }}>
                  <TouchableOpacity
                    style={[globalStyles.button, globalStyles.buttonPrimary, { flex: 1, opacity: guardando ? 0.7 : 1 }]}
                    onPress={agregarPlan}
                    disabled={guardando}
                  >
                    <Text style={globalStyles.buttonText}>{guardando ? "Guardando..." : editandoPlanId ? "Actualizar" : "Guardar"}</Text>
                  </TouchableOpacity>
                  {editandoPlanId && (
                    <TouchableOpacity
                      style={[globalStyles.button, { backgroundColor: colors.secondary, flex: 1 }]}
                      onPress={cancelarEdicionPlan}
                    >
                      <Text style={globalStyles.buttonText}>Cancelar</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            )}

            <Text style={globalStyles.subtitle}>Listado</Text>
            {planes.length === 0 ? (
              <Text style={globalStyles.emptyState}>No hay planes para esta rutina</Text>
            ) : (
              <>
                {planes.map((item) => (
                  <View key={item.id} style={globalStyles.card}>
                    <Text style={globalStyles.textPrimary}>{item.nombre}</Text>
                    {item.descripcion ? (
                      <Text style={globalStyles.textSecondary}>{item.descripcion}</Text>
                    ) : null}
                    {item.video_url ? (
                      <View style={{ marginTop: 6 }}>
                        <TouchableOpacity onPress={() => setVideoExpandido(videoExpandido === item.id ? null : item.id)}>
                          <Text style={[globalStyles.textSecondary, { color: colors.secondary }]}>
                            {videoExpandido === item.id ? "Ocultar video ▼" : "Ver video ▶"}
                          </Text>
                        </TouchableOpacity>
                        {videoExpandido === item.id && (
                          <Video
                            source={{ uri: item.video_url }}
                            style={{ width: "100%", height: 200, marginTop: 8, borderRadius: borderRadius.md }}
                            useNativeControls
                            resizeMode={ResizeMode.CONTAIN}
                            isLooping={false}
                          />
                        )}
                      </View>
                    ) : null}
                    {soyEntrenador && (
                      <View style={{ flexDirection: "row", gap: spacing.sm, marginTop: spacing.sm }}>
                        <TouchableOpacity
                          style={[globalStyles.button, { flex: 1, backgroundColor: colors.secondary }]}
                          onPress={() => editarPlan(item)}
                        >
                          <Text style={globalStyles.buttonText}>Editar</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[globalStyles.button, { flex: 1, backgroundColor: colors.danger }]}
                          onPress={() => eliminarPlan(item.id)}
                        >
                          <Text style={globalStyles.buttonText}>Eliminar</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                ))}
              </>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  selector: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  chip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.round,
    backgroundColor: colors.primaryLight,
  },
  form: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
});
