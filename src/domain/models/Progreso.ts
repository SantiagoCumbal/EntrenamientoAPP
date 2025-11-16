import { Usuario } from './Usuario';
import { Rutina } from './Rutina';

/**
 * Representa un registro de progreso del usuario (notas, fotos) en un día específico.
 */
export interface Progreso {
    id: string;
    usuario_id: string; // KF al usuario dueño
    rutina_id: string; // KF a la Rutina que se estaba siguiendo
    fecha: string; // Fecha del registro (YYYY-MM-DD)
    notas?: string;
    foto_url?: string; // URL de la foto de progreso
    created_at: string;
    
    // Relaciones (para Joins de Supabase)
    usuario?: Usuario;
    rutina?: Rutina;
}