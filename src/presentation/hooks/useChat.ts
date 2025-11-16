import { useState, useEffect, useCallback, useRef } from "react";
import { ChatUseCase } from "@/src/domain/useCases/chat/ChatUseCase";
import { Mensaje, EventoEscritura } from "@/src/domain/models/Mensaje";
import { useAuth } from "./useAuth";

const chatUseCase = new ChatUseCase();

export const useChat = () => {
    const { usuario } = useAuth();
    const [mensajes, setMensajes] = useState<Mensaje[]>([]);
    const [cargando, setCargando] = useState(true);
    const [enviando, setEnviando] = useState(false);
    const [usuariosEscribiendo, setUsuariosEscribiendo] = useState<Map<string, EventoEscritura>>(new Map());

    // Usamos el tipo cross-env para timeouts
    const timeoutRefs = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

    const cargarMensajes = useCallback(async () => {
        setCargando(true);
        const mensajesObtenidos = await chatUseCase.obtenerMensajes();
        setMensajes(mensajesObtenidos);
        setCargando(false);
    }, []);

    // Ahora requiere receiverId para chats 1:1
    const enviarMensaje = useCallback(async (contenido: string, receiverId: string) => {
        if (!contenido.trim()) return { success: false, error: "El mensaje está vacío" };

        setEnviando(true);
        const resultado = await chatUseCase.enviarMensaje(contenido, receiverId);
        setEnviando(false);

        return resultado;
    }, []);

    const eliminarMensaje = useCallback(async (mensajeId: string) => {
        const resultado = await chatUseCase.eliminarMensaje(mensajeId);
        if (resultado.success) {
        setMensajes((prev) => prev.filter((m) => m.id !== mensajeId));
        }
        return resultado;
    }, []);

    const notificarEscribiendo = useCallback(() => {
        if (usuario?.email) {
        chatUseCase.notificarEscribiendo();
        }
    }, [usuario]);

    const manejarEventoEscritura = useCallback((evento: EventoEscritura) => {
        if (evento.usuario_id === usuario?.id) return;

        setUsuariosEscribiendo((prev) => {
        const nuevo = new Map(prev);
        nuevo.set(evento.usuario_id, evento);
        return nuevo;
        });

        const timeoutAnterior = timeoutRefs.current.get(evento.usuario_id);
        if (timeoutAnterior) clearTimeout(timeoutAnterior);

        const nuevoTimeout = setTimeout(() => {
        setUsuariosEscribiendo((prev) => {
            const nuevo = new Map(prev);
            nuevo.delete(evento.usuario_id);
            return nuevo;
        });
        timeoutRefs.current.delete(evento.usuario_id);
        }, 2000);

        timeoutRefs.current.set(evento.usuario_id, nuevoTimeout);
    }, [usuario?.id]);

    useEffect(() => {
        cargarMensajes();

        const desuscribirMensajes = chatUseCase.suscribirseAMensajes((nuevoMensaje) => {
        setMensajes((prev) => {
            if (prev.some((m) => m.id === nuevoMensaje.id)) return prev;
            return [...prev, nuevoMensaje];
        });
        });

        const desuscribirEscritura = chatUseCase.suscribirseAEscritura(manejarEventoEscritura);

        return () => {
        if (typeof desuscribirMensajes === 'function') desuscribirMensajes();
        if (typeof desuscribirEscritura === 'function') desuscribirEscritura();

        timeoutRefs.current.forEach((timeout) => clearTimeout(timeout));
        timeoutRefs.current.clear();
        };
    }, [cargarMensajes, manejarEventoEscritura]);

    return {
        mensajes,
        cargando,
        enviando,
        enviarMensaje, // ahora requiere (contenido, receiverId)
        eliminarMensaje,
        recargarMensajes: cargarMensajes,
        notificarEscribiendo,
        usuariosEscribiendo: Array.from(usuariosEscribiendo.values()),
    };
};
