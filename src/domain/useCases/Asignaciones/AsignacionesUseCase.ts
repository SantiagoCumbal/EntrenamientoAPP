import { supabase } from "@/src/data/services/supabaseClient";
import { Asignacion } from "../../models/Asignaciones";
import { Usuario } from "../../models/Usuario";

type AsignacionData = Omit<Asignacion, 'id' | 'created_at' | 'entrenador' | 'usuario' | 'rutina'>;

export class AsignacionesUseCase {
  // Crear asignación: el entrenador autenticado es quien crea (se forza entrenador_id)
  async crearAsignacion(data: Omit<AsignacionData, 'entrenador_id'>) {
    try {
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      const user = authData.user;
      if (!user) return { success: false, error: "Usuario no autenticado" };

      // Forzar entrenador_id = user.id (RLS y seguridad)
      const payload = { ...data, entrenador_id: user.id };

      const { data: newAsignacion, error } = await supabase
        .from("asignaciones")
        .insert(payload)
        .select()
        .single();

      if (error) throw error;
      return { success: true, asignacion: newAsignacion as Asignacion };
    } catch (error: any) {
      console.error("Error al crear asignación:", error);
      return { success: false, error: error.message || String(error) };
    }
  }

  async obtenerAsignacionesPorEntrenador(entrenadorId: string): Promise<Asignacion[]> {
    try {
      const { data, error } = await supabase
        .from("asignaciones")
        .select(`
          *,
          usuario:usuarios!asignaciones_usuario_id_fkey(id, nombre, email, rol),
          entrenador:usuarios!asignaciones_entrenador_id_fkey(id, nombre, email, rol),
          rutina:rutinas(id, titulo, descripcion)
        `)
        .eq("entrenador_id", entrenadorId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return (data || []) as Asignacion[];
    } catch (error) {
      console.error("Error al obtener asignaciones:", error);
      return [];
    }
  }

  async obtenerTodosLosUsuarios(): Promise<Usuario[]> {
    try {
      const { data, error } = await supabase
        .from("usuarios")
        .select("id, nombre, email, rol")
        .order("nombre", { ascending: true });

      if (error) throw error;
      return (data || []) as Usuario[];
    } catch (error) {
      console.error("Error al obtener lista de usuarios:", error);
      return [];
    }
  }

  async obtenerMisAsignaciones(usuarioId: string): Promise<Asignacion[]> {
    try {
      const { data, error } = await supabase
        .from("asignaciones")
        .select(`
          *,
          entrenador:usuarios!asignaciones_entrenador_id_fkey(id, nombre, email, rol),
          rutina:rutinas(id, titulo, descripcion)
        `)
        .eq("usuario_id", usuarioId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return (data || []) as Asignacion[];
    } catch (error) {
      console.error("Error al obtener mis asignaciones:", error);
      return [];
    }
  }

  // Opcional: eliminar una asignación (solo entrenador creador por RLS)
  async eliminarAsignacion(asignacionId: string) {
    try {
      const { error } = await supabase.from("asignaciones").delete().eq("id", asignacionId);
      if (error) throw error;
      return { success: true };
    } catch (error: any) {
      console.error("Error al eliminar asignacion:", error);
      return { success: false, error: error.message || String(error) };
    }
  }
}
