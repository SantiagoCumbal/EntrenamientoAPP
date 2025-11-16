import { useState, useEffect, useCallback } from 'react';
import { Rutina } from '../../domain/models/Rutina';
import { PlanEntrenamiento } from '../../domain/models/PlanEntrenamiento';
import { RutinasUseCase } from '@/src/domain/useCases/Rutina/RutinaUseCase';
import { useAuth } from './useAuth';

const rutinasUseCase = new RutinasUseCase();

export const useRutinas = () => {
    const { usuario: currentUser, cargando: isLoadingAuth } = useAuth();
    const userId = currentUser?.id ?? null;
    const role = currentUser?.rol ?? null;

    const [rutinas, setRutinas] = useState<Rutina[]>([]);
    const [rutinasCargadas, setRutinasCargadas] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchRutinas = useCallback(async () => {
        if (!userId || isLoadingAuth) return;

        setIsLoading(true);
        setError(null);
        let fetchedRutinas: Rutina[] = [];

        try {
        if (role === 'entrenador') {
            fetchedRutinas = await rutinasUseCase.obtenerMisRutinas(userId);
        } else {
            // Si quieres mostrar rutinas públicas para usuarios, aquí podrías llamar
            // a un método para obtener todas las rutinas públicas o las asignadas.
            fetchedRutinas = []; // por defecto vacío si no es entrenador
        }

        setRutinas(fetchedRutinas);
        } catch (e: any) {
        setError(e.message || "Error al cargar las rutinas.");
        } finally {
        setIsLoading(false);
        setRutinasCargadas(true);
        }
    }, [userId, role, isLoadingAuth]);

    useEffect(() => {
        if (!rutinasCargadas) {
        fetchRutinas();
        }
    }, [fetchRutinas, rutinasCargadas]);

    const handleCrearRutina = useCallback(async (titulo: string, descripcion?: string) => {
        if (role !== 'entrenador' || !userId) {
        setError("Permiso denegado: Solo entrenadores pueden crear rutinas.");
        return { success: false, error: "Permiso denegado" };
        }

        const result = await rutinasUseCase.crearRutina({
        titulo,
        descripcion,
        } as any);

        if (result.success && result.rutina) {
        setRutinas(prev => [result.rutina as Rutina, ...prev]);
        return { success: true, rutina: result.rutina as Rutina };
        }

        setError(result.error || "Error desconocido al crear rutina.");
        return { success: false, error: result.error };
    }, [userId, role]);

    const handleEliminarRutina = useCallback(async (rutinaId: string) => {
        if (role !== 'entrenador') {
        setError("Permiso denegado: Solo entrenadores pueden eliminar rutinas.");
        return { success: false, error: "Permiso denegado" };
        }

        const result = await rutinasUseCase.eliminarRutina(rutinaId);

        if (result.success) {
        setRutinas(prev => prev.filter(r => r.id !== rutinaId));
        return { success: true };
        }

        setError(result.error || "Error desconocido al eliminar rutina.");
        return { success: false, error: result.error };
    }, [role]);

    const obtenerPlanesPorRutina = useCallback((rutinaId: string): Promise<PlanEntrenamiento[]> => {
        return rutinasUseCase.obtenerPlanesPorRutina(rutinaId);
    }, []);

    const handleAgregarPlan = useCallback(async (rutinaId: string, nombre: string, descripcion?: string, video_url?: string) => {
        if (role !== 'entrenador' || !userId) {
        setError("Permiso denegado: Solo entrenadores pueden agregar planes.");
        return { success: false, error: "Permiso denegado" };
        }

        const result = await rutinasUseCase.agregarPlanEntrenamiento({
        rutina_id: rutinaId,
        nombre,
        descripcion,
        video_url,
        } as any);

        if (!result.success) {
        setError(result.error || "Error desconocido al agregar plan.");
        }
        return result;
    }, [userId, role]);

    return {
        rutinas,
        isLoading: isLoadingAuth || isLoading,
        error,
        fetchRutinas,
        handleCrearRutina,
        handleEliminarRutina,
        obtenerPlanesPorRutina,
        handleAgregarPlan,
    };
};
