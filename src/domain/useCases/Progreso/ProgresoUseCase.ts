import { supabase } from "@/src/data/services/supabaseClient";
import * as FileSystem from "expo-file-system";
import * as ImagePicker from "expo-image-picker";
import { Progreso } from "../../models/Progreso";

type ProgresoData = Omit<Progreso, 'id' | 'created_at' | 'usuario' | 'rutina' | 'foto_url'>;

export class ProgresoUseCase {
  private readonly BUCKET = "fotos-progreso";
  private async subirFoto(uri: string, userId: string): Promise<string> {
    // Subida compatible con React Native: URL firmada + FileSystem.uploadAsync
    const extMatch = uri.split("?")[0].split(".");
    const ext = (extMatch.length > 1 ? extMatch.pop() : "jpg") || "jpg";
    const fileName = `${userId}/${Date.now()}_${Math.random().toString(36).substring(2, 9)}.${ext}`;

    const { data: signed, error: signedErr } = await supabase.storage
      .from(this.BUCKET)
      .createSignedUploadUrl(fileName);
    if (signedErr || !signed?.signedUrl || !signed?.path) {
      const msg = (signedErr as any)?.message || String(signedErr);
      if (msg?.toLowerCase?.().includes("does not exist")) {
        throw new Error(`Bucket '${this.BUCKET}' no existe. Créalo en Supabase Storage o actualiza el nombre en el código.`);
      }
      throw signedErr || new Error("No se pudo obtener URL firmada");
    }

    const uploadRes = await FileSystem.uploadAsync(signed.signedUrl, uri, {
      httpMethod: "PUT",
      headers: {
        "Content-Type": "image/jpeg",
        "x-upsert": "false",
      },
      uploadType: FileSystem.FileSystemUploadType.BINARY_CONTENT,
    });
    if (uploadRes.status >= 400) throw new Error(`Fallo subida (HTTP ${uploadRes.status})`);

    // Preferir URL firmada de lectura para funcionar con buckets privados o públicos
    const { data: signedView, error: signedViewErr } = await supabase.storage
      .from(this.BUCKET)
      .createSignedUrl(signed.path, 60 * 60 * 24 * 365); // 1 año
    if (!signedViewErr && signedView?.signedUrl) return signedView.signedUrl;

    // Fallback a URL pública si el bucket es público
    const { data: publicData } = supabase.storage.from(this.BUCKET).getPublicUrl(signed.path);
    return publicData.publicUrl;
  }

  async seleccionarImagen(): Promise<string | null> {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== "granted") {
        console.error("Permiso de librería no concedido");
        return null;
      }

      const imagePickerOptions: any = {
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      };
      // Usar nueva API si está disponible para evitar el warning
      const anyPicker = ImagePicker as any;
      if (anyPicker?.MediaType) {
        imagePickerOptions.mediaTypes = [anyPicker.MediaType.Images];
      } else {
        imagePickerOptions.mediaTypes = ImagePicker.MediaTypeOptions.Images;
      }

      const result = await ImagePicker.launchImageLibraryAsync(imagePickerOptions);

      if (!result.canceled && result.assets && result.assets.length > 0) {
        return result.assets[0].uri;
      }
      return null;
    } catch (error) {
      console.error("Error al seleccionar imagen:", error);
      return null;
    }
  }

  async seleccionarImagenCamara(): Promise<string | null> {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== "granted") {
        console.error("Permiso de cámara no concedido");
        return null;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        return result.assets[0].uri;
      }
      return null;
    } catch (error) {
      console.error("Error al tomar foto:", error);
      return null;
    }
  }

  async registrarProgreso(data: ProgresoData, fotoUri?: string) {
    try {
      const { data: authData, error: authErr } = await supabase.auth.getUser();
      if (authErr) throw authErr;
      const user = authData.user;
      if (!user) return { success: false, error: "Usuario no autenticado" };

      let fotoUrl: string | null = null;
      if (fotoUri) {
        fotoUrl = await this.subirFoto(fotoUri, user.id);
      }

      const payload = { ...data, usuario_id: user.id, foto_url: fotoUrl };

      const { data: newProgreso, error } = await supabase
        .from("progreso")
        .insert(payload)
        .select()
        .single();

      if (error) throw error;
      return { success: true, progreso: newProgreso as Progreso };
    } catch (error: any) {
      console.error("Error al registrar progreso:", error);
      return { success: false, error: error.message || String(error) };
    }
  }

  async obtenerHistorialProgreso(userId: string): Promise<Progreso[]> {
    try {
      const { data, error } = await supabase
        .from("progreso")
        .select(`
          *,
          rutina:rutinas(id, titulo, entrenador_id)
        `)
        .eq("usuario_id", userId)
        .order("fecha", { ascending: false });

      if (error) throw error;
      return (data || []) as Progreso[];
    } catch (error) {
      console.error("Error al obtener historial de progreso:", error);
      return [];
    }
  }

  async actualizarProgreso(
    progresoId: string,
    data: { fecha?: string; notas?: string },
    nuevaFotoUri?: string
  ) {
    try {
      const { data: authData, error: authErr } = await supabase.auth.getUser();
      if (authErr) throw authErr;
      const user = authData.user;
      if (!user) return { success: false, error: "Usuario no autenticado" };

      const updatePayload: any = {};
      if (typeof data.fecha !== "undefined") updatePayload.fecha = data.fecha;
      if (typeof data.notas !== "undefined") updatePayload.notas = data.notas;

      if (nuevaFotoUri) {
        const nuevaUrl = await this.subirFoto(nuevaFotoUri, user.id);
        updatePayload.foto_url = nuevaUrl;
      }

      const { data: updated, error } = await supabase
        .from("progreso")
        .update(updatePayload)
        .eq("id", progresoId)
        .select()
        .single();

      if (error) throw error;
      return { success: true, progreso: updated as Progreso };
    } catch (error: any) {
      console.error("Error al actualizar progreso:", error);
      return { success: false, error: error.message || String(error) };
    }
  }

  async eliminarProgreso(progresoId: string) {
    try {
      const { error } = await supabase.from("progreso").delete().eq("id", progresoId);
      if (error) throw error;
      return { success: true };
    } catch (error: any) {
      console.error("Error al eliminar progreso:", error);
      return { success: false, error: error.message || String(error) };
    }
  }
}
