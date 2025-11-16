import { Rutina } from './Rutina';

/**
 * Representa un Plan específico, ejercicio o paso individual dentro de una Rutina.
 */
export interface PlanEntrenamiento {
    id: string;
    rutina_id: string; // KF a la Rutina a la que pertenece
    nombre: string;
    descripcion?: string;
    video_url?: string; // URL de video/archivo en Supabase Storage
    created_at: string;
    
    // Relaciones (para Joins de Supabase)
    rutina?: Rutina;
}