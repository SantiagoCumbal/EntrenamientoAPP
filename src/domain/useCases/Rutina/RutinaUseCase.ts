import { supabase } from "@/src/data/services/supabaseClient";
import * as FileSystem from "expo-file-system";
import { PlanEntrenamiento } from "../../models/PlanEntrenamiento";
import { Rutina } from "../../models/Rutina";

type RutinaData = Omit<Rutina, 'id' | 'created_at' | 'entrenador'>;
type PlanEntrenamientoData = Omit<PlanEntrenamiento, 'id' | 'created_at' | 'rutina'>;

export class RutinasUseCase {
  private uriToBlob(uri: string): Promise<Blob> {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.onerror = () => reject(new TypeError("Network request failed"));
      xhr.onload = () => {
        const blob = xhr.response as Blob;
        resolve(blob);
      };
      xhr.responseType = "blob";
      xhr.open("GET", uri, true);
      xhr.send(null);
    });
  }
  private getExtensionFromMime(mime?: string) {
    if (!mime) return "mp4";
    const map: Record<string, string> = {
      "video/mp4": "mp4",
      "video/quicktime": "mov",
      "video/x-matroska": "mkv",
      "video/webm": "webm",
    };
    return map[mime] || "mp4";
  }

  async subirVideoEjercicio(uri: string, mime?: string): Promise<{ success: boolean; url?: string; error?: string }> {
    try {
      const { data: authData, error: authErr } = await supabase.auth.getUser();
      if (authErr) throw authErr;
      const user = authData.user;
      if (!user) return { success: false, error: "Usuario no autenticado" };

      const ext = this.getExtensionFromMime(mime);
      const fileName = `${user.id}/${Date.now()}_${Math.random().toString(36).slice(2,8)}.${ext}`;

      // Usar Signed Upload URL + FileSystem.uploadAsync (evita Blob/FormData)
      const { data: signed, error: signedErr } = await supabase.storage
        .from("videos-ejercicios")
        .createSignedUploadUrl(fileName);
      if (signedErr || !signed?.signedUrl || !signed?.path) throw signedErr || new Error("No se pudo obtener URL firmada");

      const uploadRes = await FileSystem.uploadAsync(signed.signedUrl, uri, {
        httpMethod: "PUT",
        headers: {
          "Content-Type": mime || "video/mp4",
          "x-upsert": "false",
        },
        uploadType: FileSystem.FileSystemUploadType.BINARY_CONTENT,
      });
      if (uploadRes.status >= 400) {
        throw new Error(`Fallo subida (HTTP ${uploadRes.status})`);
      }

      const { data: pub } = supabase.storage
        .from("videos-ejercicios")
        .getPublicUrl(signed.path);

      return { success: true, url: pub.publicUrl };
    } catch (e: any) {
      console.error("Error al subir video:", e);
      return { success: false, error: e.message || String(e) };
    }
  }
  async obtenerMisRutinas(entrenadorId: string): Promise<Rutina[]> {
    try {
      const { data, error } = await supabase
        .from("rutinas")
        .select(`
          *,
          entrenador:usuarios(id, nombre, email, rol)
        `)
        .eq("entrenador_id", entrenadorId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return (data || []) as Rutina[];
    } catch (error) {
      console.error("Error al obtener rutinas del entrenador:", error);
      return [];
    }
  }

  async crearRutina(data: Omit<RutinaData, 'entrenador_id'>) {
    try {
      const { data: authData, error: authErr } = await supabase.auth.getUser();
      if (authErr) throw authErr;
      const user = authData.user;
      if (!user) return { success: false, error: "Usuario no autenticado" };

      const payload = { ...data, entrenador_id: user.id };

      const { data: newRutina, error } = await supabase
        .from("rutinas")
        .insert(payload)
        .select()
        .single();

      if (error) throw error;
      return { success: true, rutina: newRutina as Rutina };
    } catch (error: any) {
      console.error("Error al crear rutina:", error);
      return { success: false, error: error.message || String(error) };
    }
  }

  async eliminarRutina(rutinaId: string) {
    try {
      const { error } = await supabase.from("rutinas").delete().eq("id", rutinaId);
      if (error) throw error;
      return { success: true };
    } catch (error: any) {
      console.error("Error al eliminar rutina:", error);
      return { success: false, error: error.message || String(error) };
    }
  }

  async obtenerPlanesPorRutina(rutinaId: string): Promise<PlanEntrenamiento[]> {
    try {
      const { data, error } = await supabase
        .from("planes_entrenamiento")
        .select("*")
        .eq("rutina_id", rutinaId)
        .order("nombre", { ascending: true });

      if (error) throw error;
      return (data || []) as PlanEntrenamiento[];
    } catch (error) {
      console.error("Error al obtener planes:", error);
      return [];
    }
  }

  async agregarPlanEntrenamiento(data: PlanEntrenamientoData) {
    try {
      const { data: newPlan, error } = await supabase
        .from("planes_entrenamiento")
        .insert(data)
        .select()
        .single();

      if (error) throw error;
      return { success: true, plan: newPlan as PlanEntrenamiento };
    } catch (error: any) {
      console.error("Error al agregar plan de entrenamiento:", error);
      return { success: false, error: error.message || String(error) };
    }
  }

  async eliminarPlanEntrenamiento(planId: string) {
    try {
      const { error } = await supabase.from("planes_entrenamiento").delete().eq("id", planId);
      if (error) throw error;
      return { success: true };
    } catch (error: any) {
      console.error("Error al eliminar plan:", error);
      return { success: false, error: error.message || String(error) };
    }
  }

  // Opcional: obtener por id
  async obtenerRutinaPorId(rutinaId: string): Promise<Rutina | null> {
    try {
      const { data, error } = await supabase
        .from("rutinas")
        .select("*, entrenador:usuarios(id, nombre, email)")
        .eq("id", rutinaId)
        .single();

      if (error) throw error;
      return data as Rutina;
    } catch (error) {
      console.error("Error al obtener rutina por id:", error);
      return null;
    }
  }

  async actualizarRutina(rutinaId: string, cambios: Partial<Rutina>) {
    try {
      const { data, error } = await supabase
        .from("rutinas")
        .update(cambios)
        .eq("id", rutinaId)
        .select()
        .single();

      if (error) throw error;
      return { success: true, rutina: data as Rutina };
    } catch (error: any) {
      console.error("Error al actualizar rutina:", error);
      return { success: false, error: error.message || String(error) };
    }
  }
}
