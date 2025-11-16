import { supabase } from "@/src/data/services/supabaseClient";
import { Mensaje } from "@/src/domain/models/Mensaje";
import { ChatUseCase } from "@/src/domain/useCases/chat/ChatUseCase";
import { useAuth } from "@/src/presentation/hooks/useAuth";
import { useChat } from "@/src/presentation/hooks/useChat";
import { globalStyles } from "@/src/styles/globalStyles";
import { borderRadius, colors, spacing } from "@/src/styles/theme";
import React, { useEffect, useRef, useState } from "react";
import { Alert, FlatList, KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";

export default function ChatIndexScreen() {
  const { enviando, enviarMensaje, notificarEscribiendo, usuariosEscribiendo } = useChat();
  const [mensajes, setMensajes] = useState<Mensaje[]>([]);
  const { usuario } = useAuth();

  const [receiverEmail, setReceiverEmail] = useState<string>("");
  const [receiverId, setReceiverId] = useState<string | null>(null);
  const [texto, setTexto] = useState("");

  const listRef = useRef<FlatList>(null);

  useEffect(() => {
    if (mensajes.length) listRef.current?.scrollToEnd({ animated: true });
  }, [mensajes]);

  const chatUseCase = useRef(new ChatUseCase()).current;
  const unsubRef = useRef<(() => void) | null>(null);

  const limpiarSuscripcion = () => {
    if (unsubRef.current) {
      try { unsubRef.current(); } catch {}
      unsubRef.current = null;
    }
  };

  const cargarConversacion = async (otherId: string) => {
    const data = await chatUseCase.obtenerConversacionConUsuario(otherId);
    setMensajes(data);
    limpiarSuscripcion();
    unsubRef.current = chatUseCase.suscribirseAConversacion(otherId, (m) => {
      setMensajes(prev => prev.some(x => x.id === m.id) ? prev : [...prev, m]);
      listRef.current?.scrollToEnd({ animated: true });
    });
  };

  const buscarUsuario = async () => {
    if (!receiverEmail.trim()) return;
    const { data, error } = await supabase.from("usuarios").select("id, email").ilike("email", receiverEmail.trim());
    if (error || !data || data.length === 0) {
      Alert.alert("No encontrado", "No existe un usuario con ese email");
      setReceiverId(null);
      return;
    }
    setReceiverId(data[0].id);
    await cargarConversacion(data[0].id);
    Alert.alert("Listo", `Chateando con: ${data[0].email}`);
  };

  const handleEnviar = async () => {
    if (!receiverId) {
      Alert.alert("Selecciona receptor", "Ingresa un email válido y busca");
      return;
    }
    if (!texto.trim()) return;
    const toSend = texto;
    setTexto("");
    const res = await enviarMensaje(toSend, receiverId);
    if (!res.success) {
      Alert.alert("Error", res.error || "No se pudo enviar");
      setTexto(toSend);
    }
  };

  const renderItem = ({ item }: { item: Mensaje }) => {
    const esMio = item.sender_id === usuario?.id;
    return (
      <View style={[styles.bubble, esMio ? styles.mine : styles.theirs]}>
        {!esMio && <Text style={styles.small}>{item.usuario?.email || "Usuario"}</Text>}
        <Text style={[styles.msg, esMio && { color: colors.white }]}>{item.contenido}</Text>
        <Text style={[styles.small, esMio && { color: "#fff9" }]}>
          {new Date(item.created_at).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })}
        </Text>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView style={globalStyles.container} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <View style={globalStyles.contentPadding}>
        <Text style={globalStyles.title}>Chat</Text>

        <View style={styles.receiverBox}>
          <TextInput
            style={globalStyles.input}
            placeholder="Email del receptor"
            value={receiverEmail}
            onChangeText={(t) => { setReceiverEmail(t); setReceiverId(null); }}
            autoCapitalize="none"
            keyboardType="email-address"
          />
          <TouchableOpacity style={[globalStyles.button, globalStyles.buttonSecondary]} onPress={buscarUsuario}>
            <Text style={globalStyles.buttonText}>Buscar</Text>
          </TouchableOpacity>
          {receiverId ? <Text style={globalStyles.textSecondary}>Receptor seleccionado ✓</Text> : null}
        </View>

        {usuariosEscribiendo.length > 0 && (
          <Text style={globalStyles.textSecondary}>
            {usuariosEscribiendo.map(u => u.usuario_email.split("@")[0]).join(", ")} está(n) escribiendo…
          </Text>
        )}

        {receiverId == null ? (
          <Text style={globalStyles.textSecondary}>Busca un usuario para iniciar la conversación.</Text>
        ) : mensajes.length === 0 ? (
          <Text style={globalStyles.textSecondary}>Sin mensajes aún. Escribe el primero.</Text>
        ) : (
          <FlatList
            ref={listRef}
            data={mensajes}
            keyExtractor={(i) => i.id}
            contentContainerStyle={{ paddingVertical: spacing.sm }}
            renderItem={renderItem}
            onContentSizeChange={() => listRef.current?.scrollToEnd()}
          />
        )}
      </View>

      <View style={styles.inputBar}>
        <TextInput
          style={styles.input}
          placeholder="Escribe un mensaje…"
          value={texto}
          onChangeText={(t) => { setTexto(t); if (t.trim()) notificarEscribiendo(); }}
          multiline
        />
        <TouchableOpacity style={[styles.sendBtn, (!texto.trim() || enviando || !receiverId) && { backgroundColor: "#ccc" }]} onPress={handleEnviar} disabled={!texto.trim() || enviando || !receiverId}>
          <Text style={{ color: colors.white, fontWeight: "600" }}>{enviando ? "…" : "Enviar"}</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  receiverBox: { gap: spacing.sm, marginBottom: spacing.sm },
  bubble: {
    maxWidth: "78%",
    padding: spacing.sm,
    marginVertical: 4,
    borderRadius: 14,
  },
  mine: { alignSelf: "flex-end", backgroundColor: colors.primary },
  theirs: { alignSelf: "flex-start", backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border },
  msg: { fontSize: 16, color: colors.textPrimary },
  small: { fontSize: 12, color: colors.textSecondary, marginTop: 4, alignSelf: "flex-end" },
  inputBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    backgroundColor: colors.white,
  },
  input: {
    flex: 1,
    minHeight: 40,
    maxHeight: 100,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.background,
    borderRadius: borderRadius.round,
  },
  sendBtn: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, backgroundColor: colors.primary, borderRadius: borderRadius.round },
});
