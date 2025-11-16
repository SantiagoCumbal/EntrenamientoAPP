import { Usuario } from './Usuario';
import { Rutina } from './Rutina';

/**
 * Mapea una rutina asignada de un Entrenador a un Usuario específico.
 */
export interface Asignacion {
    id: string;
    entrenador_id: string; // KF al entrenador
    usuario_id: string; // KF al usuario asignado
    rutina_id: string; // KF a la rutina asignada
    created_at: string;

    // Relaciones (para Joins de Supabase)
    entrenador?: Usuario; 
    usuario?: Usuario;
    rutina?: Rutina;
}