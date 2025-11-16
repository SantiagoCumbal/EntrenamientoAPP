export interface Mensaje {
    id: string;
    contenido: string;
    sender_id: string;   // ✔️ Corrección
    receiver_id: string; // ✔️ Falta en tu modelo
    created_at: string;

    usuario?: {
        email: string;
        rol: string;
    };
}

// ✅ NUEVO: Modelo para eventos de escritura
export interface EventoEscritura {
    usuario_id: string;
    usuario_email: string;
    timestamp: number;
}