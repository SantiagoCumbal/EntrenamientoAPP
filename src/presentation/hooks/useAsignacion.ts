import { useState, useEffect, useCallback } from 'react';
import { Asignacion } from '@/src/domain/models/Asignaciones';
import { Usuario } from '../../domain/models/Usuario';
import { Rutina } from '../../domain/models/Rutina';
import { AsignacionesUseCase } from '@/src/domain/useCases/Asignaciones/AsignacionesUseCase';
import { RutinasUseCase } from '@/src/domain/useCases/Rutina/RutinaUseCase';
import { useAuth } from './useAuth';

const asignacionesUseCase = new AsignacionesUseCase();
const rutinasUseCase = new RutinasUseCase();

export const useAsignaciones = () => {
    const { usuario: currentUser, cargando: isLoadingAuth } = useAuth();
    const userId = currentUser?.id ?? null;
    const role = currentUser?.rol ?? null;

    const [asignaciones, setAsignaciones] = useState<Asignacion[]>([]);
    const [usuariosDisponibles, setUsuariosDisponibles] = useState<Usuario[]>([]);
    const [rutinasDelEntrenador, setRutinasDelEntrenador] = useState<Rutina[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchAsignaciones = useCallback(async () => {
        if (!userId || isLoadingAuth) return;

        setIsLoading(true);
        setError(null);

        try {
        if (role === 'entrenador') {
            const fetchedAsignaciones = await asignacionesUseCase.obtenerAsignacionesPorEntrenador(userId);
            setAsignaciones(fetchedAsignaciones);

            const fetchedUsers = await asignacionesUseCase.obtenerTodosLosUsuarios();
            setUsuariosDisponibles(fetchedUsers.filter(u => u.id !== userId));

            const fetchedRutinas = await rutinasUseCase.obtenerMisRutinas(userId);
            setRutinasDelEntrenador(fetchedRutinas);
        } else {
            const fetchedAsignaciones = await asignacionesUseCase.obtenerMisAsignaciones(userId);
            setAsignaciones(fetchedAsignaciones);
        }
        } catch (e: any) {
        setError(e.message || "Error al cargar las asignaciones.");
        console.error("Error en useAsignaciones:", e);
        } finally {
        setIsLoading(false);
        }
    }, [userId, role, isLoadingAuth]);

    useEffect(() => {
        fetchAsignaciones();
    }, [fetchAsignaciones]);

    const handleCrearAsignacion = useCallback(async (usuarioId: string, rutinaId: string) => {
        if (role !== 'entrenador' || !userId) {
        setError("Permiso denegado: Solo entrenadores pueden asignar rutinas.");
        return { success: false, error: "Permiso denegado" };
        }

        if (!rutinasDelEntrenador.some(r => r.id === rutinaId)) {
        setError("Error: La rutina no pertenece a este entrenador.");
        return { success: false, error: "Rutina no válida" };
        }

        try {
        // NO enviamos entrenador_id: el UseCase lo obtiene desde auth
        const result = await asignacionesUseCase.crearAsignacion({
            usuario_id: usuarioId,
            rutina_id: rutinaId,
        } as any);

        if (result.success && result.asignacion) {
            await fetchAsignaciones();
            return { success: true, asignacion: result.asignacion as Asignacion };
        }

        setError(result.error || "Error desconocido al crear asignación.");
        return { success: false, error: result.error };
        } catch (err: any) {
        setError(err.message || "Error al crear asignación.");
        return { success: false, error: err.message || String(err) };
        }
    }, [userId, role, rutinasDelEntrenador, fetchAsignaciones]);

    return {
        asignaciones,
        usuariosDisponibles,
        rutinasDelEntrenador,
        isLoading: isLoadingAuth || isLoading,
        error,
        fetchAsignaciones,
        handleCrearAsignacion,
    };
};
