import { ProgresoUseCase } from '@/src/domain/useCases/Progreso/ProgresoUseCase';
import { useCallback, useEffect, useState } from 'react';
import { Progreso } from '../../domain/models/Progreso';
import { useAuth } from './useAuth';

const progresoUseCase = new ProgresoUseCase();

export const useProgreso = () => {
    const { usuario: currentUser, cargando: isLoadingAuth } = useAuth();
    const userId = currentUser?.id ?? null;

    const [historial, setHistorial] = useState<Progreso[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // ============================================================
    // CARGAR HISTORIAL DE PROGRESO
    // ============================================================
    const fetchHistorial = useCallback(async () => {
        if (!userId || isLoadingAuth) return;

        setIsLoading(true);
        setError(null);

        try {
            const fetchedHistorial = await progresoUseCase.obtenerHistorialProgreso(userId);
            setHistorial(fetchedHistorial);
        } catch (e: any) {
            setError(e.message || "Error al cargar el historial de progreso.");
        } finally {
            setIsLoading(false);
        }
    }, [userId, isLoadingAuth]);

    useEffect(() => {
        fetchHistorial();
    }, [fetchHistorial]);

    // ============================================================
    // REGISTRAR PROGRESO
    // ============================================================
    const handleRegistrarProgreso = useCallback(async (
        rutinaId: string,
        fecha: string,
        notas?: string,
        fotoUri?: string
    ) => {
        if (!userId) {
            setError("Usuario no autenticado.");
            return { success: false, error: "Usuario no autenticado" };
        }

        const result = await progresoUseCase.registrarProgreso(
            {
                usuario_id: userId,   // ✔ NECESARIO
                rutina_id: rutinaId,
                fecha,
                notas,
            },
            fotoUri
        );

        if (result.success && result.progreso) {
            setHistorial(prev => [result.progreso as Progreso, ...prev]);
        } else {
            setError(result.error || "Error desconocido al registrar progreso.");
        }

        return result;
    }, [userId]);

    const handleActualizarProgreso = useCallback(async (
        progresoId: string,
        cambios: { fecha?: string; notas?: string },
        nuevaFotoUri?: string
    ) => {
        const result = await progresoUseCase.actualizarProgreso(progresoId, cambios, nuevaFotoUri);
        if (result.success && result.progreso) {
            setHistorial(prev => prev.map(p => p.id === progresoId ? result.progreso as Progreso : p));
        } else if (!result.success) {
            setError(result.error || "Error desconocido al actualizar progreso.");
        }
        return result;
    }, []);

    const handleEliminarProgreso = useCallback(async (progresoId: string) => {
        const result = await progresoUseCase.eliminarProgreso(progresoId);
        if (result.success) {
            setHistorial(prev => prev.filter(p => p.id !== progresoId));
        } else {
            setError(result.error || "Error desconocido al eliminar progreso.");
        }
        return result;
    }, []);

    // ============================================================
    // MANEJO DE FOTO
    // ============================================================
    const seleccionarImagenProgreso = useCallback(async () => {
        return progresoUseCase.seleccionarImagen();
    }, []);

    const tomarFotoProgreso = useCallback(async () => {
        return progresoUseCase.seleccionarImagenCamara();
    }, []);

    // ============================================================
    // EXPORTAR HOOK
    // ============================================================
    return {
        historial,
        isLoading: isLoadingAuth || isLoading,
        error,
        fetchHistorial,
        handleRegistrarProgreso,
        handleActualizarProgreso,
        handleEliminarProgreso,
        seleccionarImagenProgreso,
        tomarFotoProgreso,
    };
};
