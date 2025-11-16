import { Usuario } from './Usuario';

/**
 * Representa una Rutina de entrenamiento (un plan o conjunto de ejercicios).
 */
export interface Rutina {
    id: string;
    titulo: string;
    descripcion?: string;
    entrenador_id: string; // Clave Foránea (KF) al creador
    created_at: string;
    // Relaciones (para Joins de Supabase)
    entrenador?: Usuario; // Datos del entrenador que creó la rutina
}