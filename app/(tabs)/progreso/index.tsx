import { supabase } from "@/src/data/services/supabaseClient";
import { PlanEntrenamiento } from "@/src/domain/models/PlanEntrenamiento";
import { RutinasUseCase } from "@/src/domain/useCases/Rutina/RutinaUseCase";
import { useAsignaciones } from "@/src/presentation/hooks/useAsignacion";
import { useAuth } from "@/src/presentation/hooks/useAuth";
import { useProgreso } from "@/src/presentation/hooks/useProgreso";
import { globalStyles } from "@/src/styles/globalStyles";
import { colors, spacing } from "@/src/styles/theme";
import React, { useEffect, useState } from "react";
import { Alert, Image, ScrollView, Text, TextInput, TouchableOpacity, View } from "react-native";

const rutinasUseCase = new RutinasUseCase();

export default function ProgresoScreen() {
  const { usuario } = useAuth();
  const soyEntrenador = usuario?.rol === "entrenador";
  const { historial, isLoading, handleRegistrarProgreso, handleActualizarProgreso, handleEliminarProgreso, seleccionarImagenProgreso, tomarFotoProgreso } = useProgreso();
  const { asignaciones } = useAsignaciones();

  const [rutinaId, setRutinaId] = useState<string | null>(null);
  const [fecha, setFecha] = useState<string>(new Date().toISOString().slice(0, 10));
  const [notas, setNotas] = useState<string>("");
  const [fotoUri, setFotoUri] = useState<string | undefined>(undefined);
  const [rutinaExpandida, setRutinaExpandida] = useState<string | null>(null);
  const [planesRutina, setPlanesRutina] = useState<PlanEntrenamiento[]>([]);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [fotoActualUrl, setFotoActualUrl] = useState<string | undefined>(undefined);

  // Para entrenadores: buscar progreso de usuario por email
  const [emailBuscar, setEmailBuscar] = useState("");
  const [progresoUsuario, setProgresoUsuario] = useState<any[]>([]);
  const [buscando, setBuscando] = useState(false);

  useEffect(() => {
    if (rutinaExpandida) {
      rutinasUseCase.obtenerPlanesPorRutina(rutinaExpandida).then(setPlanesRutina);
    } else {
      setPlanesRutina([]);
    }
  }, [rutinaExpandida]);

  const seleccionarFoto = async () => {
    const uri = await seleccionarImagenProgreso();
    if (uri) setFotoUri(uri);
  };
  const tomarFoto = async () => {
    const uri = await tomarFotoProgreso();
    if (uri) setFotoUri(uri);
  };

  const guardar = async () => {
    if (editandoId) {
      const res = await handleActualizarProgreso(editandoId, { fecha, notas: notas || undefined }, fotoUri);
      if (!res.success) Alert.alert("Error", res.error || "No se pudo actualizar");
      else {
        setEditandoId(null);
        setFotoActualUrl(undefined);
        setFotoUri(undefined);
        setNotas("");
        Alert.alert("Éxito", "Progreso actualizado");
      }
      return;
    }
    if (!rutinaId) {
      Alert.alert("Error", "Selecciona una rutina asignada");
      return;
    }
    const res = await handleRegistrarProgreso(rutinaId, fecha, notas || undefined, fotoUri);
    if (!res.success) Alert.alert("Error", res.error || "No se pudo guardar");
    else {
      setNotas("");
      setFotoUri(undefined);
      Alert.alert("Éxito", "Progreso guardado");
    }
  };

  const cancelarEdicion = () => {
    setEditandoId(null);
    setFotoActualUrl(undefined);
    setFotoUri(undefined);
    setNotas("");
  };

  const buscarProgresoUsuario = async () => {
    if (!emailBuscar.trim()) {
      Alert.alert("Error", "Ingresa un email");
      return;
    }
    setBuscando(true);
    try {
      const { data: usuarioData, error: userErr } = await supabase
        .from("usuarios")
        .select("id")
        .eq("email", emailBuscar.trim())
        .single();
      if (userErr || !usuarioData) {
        Alert.alert("Error", "Usuario no encontrado");
        setBuscando(false);
        return;
      }
      const { data: progData, error: progErr } = await supabase
        .from("progreso")
        .select("*, rutina:rutinas(titulo)")
        .eq("usuario_id", usuarioData.id)
        .order("fecha", { ascending: false });
      if (progErr) throw progErr;
      setProgresoUsuario(progData || []);
    } catch (e: any) {
      Alert.alert("Error", e.message || "No se pudo buscar");
    } finally {
      setBuscando(false);
    }
  };

  const rutinaSeleccionadaTitulo = asignaciones.find(a => a.rutina_id === rutinaId)?.rutina?.titulo;

  return (
    <View style={globalStyles.container}>
      <ScrollView style={globalStyles.contentPadding}>
        <Text style={globalStyles.title}>Progreso</Text>

        {soyEntrenador ? (
          <>
            <Text style={globalStyles.subtitle}>Ver progreso de un usuario</Text>
            <View style={{ backgroundColor: colors.white, padding: spacing.md, borderRadius: 12, marginBottom: spacing.md }}>
              <TextInput
                style={globalStyles.input}
                placeholder="Email del usuario"
                value={emailBuscar}
                onChangeText={setEmailBuscar}
                autoCapitalize="none"
                keyboardType="email-address"
              />
              <TouchableOpacity
                style={[globalStyles.button, globalStyles.buttonPrimary, { opacity: buscando ? 0.7 : 1 }]}
                onPress={buscarProgresoUsuario}
                disabled={buscando}
              >
                <Text style={globalStyles.buttonText}>{buscando ? "Buscando..." : "Buscar"}</Text>
              </TouchableOpacity>
            </View>

            {progresoUsuario.length > 0 && (
              <>
                <Text style={globalStyles.subtitle}>Progreso de {emailBuscar}</Text>
                {progresoUsuario.map((p) => (
                  <View key={p.id} style={globalStyles.card}>
                    <Text style={globalStyles.textPrimary}>{p.fecha} - {p.rutina?.titulo || "Rutina"}</Text>
                    {p.notas ? <Text style={globalStyles.textSecondary}>{p.notas}</Text> : null}
                    {p.foto_url ? (
                      <Image source={{ uri: p.foto_url }} style={{ width: "100%", height: 200, borderRadius: 8, marginTop: spacing.sm }} />
                    ) : null}
                  </View>
                ))}
              </>
            )}
          </>
        ) : (
          <>
            <Text style={globalStyles.subtitle}>Registrar progreso</Text>
            <Text style={globalStyles.textSecondary}>Selecciona una rutina asignada (toca para ver planes):</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginVertical: spacing.sm }}>
              {asignaciones.map((a) => (
                <View key={a.id}>
                  <TouchableOpacity
                    onPress={() => {
                      setRutinaId(a.rutina_id);
                      setRutinaExpandida(rutinaExpandida === a.rutina_id ? null : a.rutina_id);
                    }}
                    style={{
                      paddingHorizontal: spacing.sm,
                      paddingVertical: 6,
                      borderRadius: 20,
                      backgroundColor: rutinaId === a.rutina_id ? colors.primary : colors.primaryLight,
                    }}
                  >
                    <Text style={{ color: rutinaId === a.rutina_id ? colors.white : colors.textPrimary }}>
                      {a.rutina?.titulo || "Rutina"} {rutinaExpandida === a.rutina_id ? "▼" : "▶"}
                    </Text>
                  </TouchableOpacity>
                  {rutinaExpandida === a.rutina_id && planesRutina.length > 0 && (
                    <View style={{ marginTop: spacing.sm, paddingLeft: spacing.md }}>
                      {planesRutina.map((plan) => (
                        <View key={plan.id} style={{ backgroundColor: colors.primaryLight, padding: spacing.sm, borderRadius: 8, marginBottom: 4 }}>
                          <Text style={{ fontWeight: "600" }}>{plan.nombre}</Text>
                          {plan.descripcion ? <Text style={{ fontSize: 12, color: colors.textSecondary }}>{plan.descripcion}</Text> : null}
                        </View>
                      ))}
                    </View>
                  )}
                </View>
              ))}
            </View>
            {rutinaSeleccionadaTitulo && (
              <Text style={{ fontWeight: "700", color: colors.primary, marginBottom: spacing.sm }}>Registrando en: {rutinaSeleccionadaTitulo}</Text>
            )}

            <View style={{ backgroundColor: colors.white, padding: spacing.md, borderRadius: 12 }}>
              <TextInput style={globalStyles.input} placeholder="Fecha (YYYY-MM-DD)" value={fecha} onChangeText={setFecha} />
              <TextInput
                style={[globalStyles.input, globalStyles.inputMultiline]}
                placeholder="Notas"
                value={notas}
                onChangeText={setNotas}
                multiline
              />

              {fotoUri ? (
                <Image source={{ uri: fotoUri }} style={{ width: "100%", height: 200, borderRadius: 8, marginBottom: spacing.md }} />
              ) : null}
              {!fotoUri && editandoId && fotoActualUrl ? (
                <Image source={{ uri: fotoActualUrl }} style={{ width: "100%", height: 200, borderRadius: 8, marginBottom: spacing.md }} />
              ) : null}
              {editandoId ? (
                <Text style={[globalStyles.textSecondary, { marginBottom: spacing.sm }]}>Si no eliges una nueva foto, se mantendrá la actual.</Text>
              ) : null}

              <View style={{ flexDirection: "row", gap: spacing.sm }}>
                <TouchableOpacity style={[globalStyles.button, { backgroundColor: colors.secondary, flex: 1 }]} onPress={seleccionarFoto}>
                  <Text style={globalStyles.buttonText}>Elegir foto</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[globalStyles.button, { backgroundColor: colors.secondary, flex: 1 }]} onPress={tomarFoto}>
                  <Text style={globalStyles.buttonText}>Tomar foto</Text>
                </TouchableOpacity>
              </View>

              <View style={{ flexDirection: "row", gap: spacing.sm, marginTop: spacing.md }}>
                <TouchableOpacity style={[globalStyles.button, globalStyles.buttonPrimary, { flex: 1 }]} onPress={guardar}>
                  <Text style={globalStyles.buttonText}>{editandoId ? "Actualizar" : "Guardar"}</Text>
                </TouchableOpacity>
                {editandoId && (
                  <TouchableOpacity style={[globalStyles.button, { backgroundColor: colors.secondary, flex: 1 }]} onPress={cancelarEdicion}>
                    <Text style={globalStyles.buttonText}>Cancelar</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>

            <Text style={[globalStyles.subtitle, { marginTop: spacing.lg }]}>Mi historial</Text>
            {isLoading ? (
              <Text style={globalStyles.textSecondary}>Cargando...</Text>
            ) : historial.length === 0 ? (
              <Text style={globalStyles.emptyState}>Sin registros</Text>
            ) : (
              <>
                {historial.map((item) => (
                  <View key={item.id} style={globalStyles.card}>
                    <Text style={globalStyles.textPrimary}>{item.fecha}</Text>
                    {item.notas ? <Text style={globalStyles.textSecondary}>{item.notas}</Text> : null}
                    {item.foto_url ? (
                      <Image source={{ uri: item.foto_url }} style={{ width: "100%", height: 200, borderRadius: 8, marginTop: spacing.sm }} />
                    ) : null}
                    <View style={{ flexDirection: "row", gap: spacing.sm, marginTop: spacing.sm }}>
                      <TouchableOpacity
                        style={[globalStyles.button, { flex: 1, backgroundColor: colors.secondary }]}
                        onPress={() => {
                          setEditandoId(item.id);
                          setRutinaId(item.rutina_id);
                          setFecha(item.fecha);
                          setNotas(item.notas || "");
                          setFotoUri(undefined);
                          setFotoActualUrl(item.foto_url || undefined);
                        }}
                      >
                        <Text style={globalStyles.buttonText}>Editar</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[globalStyles.button, { flex: 1, backgroundColor: colors.danger }]}
                        onPress={() =>
                          Alert.alert("Confirmar", "¿Eliminar este registro?", [
                            { text: "Cancelar", style: "cancel" },
                            {
                              text: "Eliminar",
                              style: "destructive",
                              onPress: async () => {
                                const res = await handleEliminarProgreso(item.id);
                                if (!res.success) Alert.alert("Error", res.error || "No se pudo eliminar");
                              },
                            },
                          ])
                        }
                      >
                        <Text style={globalStyles.buttonText}>Eliminar</Text>
                      </TouchableOpacity>
                    </View>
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
