import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type {
  VehicleRow,
  DocumentRow,
  ServiceRow,
  FuelRow,
  NoteRow,
  ReminderRow,
  VehicleType,
  DocumentType,
  NoteCategory,
} from "@/lib/garage-data";

/* ---------- session ---------- */

export function useSession() {
  return useQuery({
    queryKey: ["session"],
    queryFn: async () => {
      const { data } = await supabase.auth.getSession();
      return data.session;
    },
    staleTime: 60_000,
  });
}

/* ---------- vehicles ---------- */

export function useVehicles() {
  return useQuery({
    queryKey: ["vehicles"],
    queryFn: async (): Promise<VehicleRow[]> => {
      const { data, error } = await supabase
        .from("vehicles")
        .select("*")
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useVehicle(id: string) {
  return useQuery({
    queryKey: ["vehicle", id],
    queryFn: async (): Promise<VehicleRow | null> => {
      const { data, error } = await supabase
        .from("vehicles")
        .select("*")
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });
}

export type NewVehicle = {
  name: string;
  type: VehicleType;
  registration_number: string;
  odometer: number;
  insurance_expiry?: string | null;
  puc_expiry?: string | null;
  image_url?: string | null;
};

export function useAddVehicle() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: NewVehicle) => {
      const { data: userData } = await supabase.auth.getUser();
      const user = userData.user;
      if (!user) throw new Error("Not signed in");
      const { data, error } = await supabase
        .from("vehicles")
        .insert({
          user_id: user.id,
          name: input.name,
          type: input.type,
          registration_number: input.registration_number,
          odometer: input.odometer,
          insurance_expiry: input.insurance_expiry ?? null,
          puc_expiry: input.puc_expiry ?? null,
          image_url: input.image_url ?? null,
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["vehicles"] }),
  });
}

export function useUpdateVehicle() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      id: string;
      name?: string;
      type?: VehicleType;
      registration_number?: string;
      odometer?: number;
      insurance_expiry?: string | null;
      puc_expiry?: string | null;
      image_url?: string | null;
    }) => {
      const { id, ...patch } = input;
      const { data, error } = await supabase
        .from("vehicles")
        .update(patch)
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (d) => {
      qc.invalidateQueries({ queryKey: ["vehicles"] });
      if (d) qc.invalidateQueries({ queryKey: ["vehicle", d.id] });
    },
  });
}

/* ---------- documents ---------- */

export function useDocuments(vehicleId?: string) {
  return useQuery({
    queryKey: vehicleId ? ["documents", vehicleId] : ["documents"],
    queryFn: async (): Promise<DocumentRow[]> => {
      let q = supabase.from("documents").select("*").order("upload_date", { ascending: false });
      if (vehicleId) q = q.eq("vehicle_id", vehicleId);
      const { data, error } = await q;
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useAddDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      vehicle_id: string;
      document_type: DocumentType;
      file_url: string;
      upload_date?: string;
      expiry_date?: string | null;
    }) => {
      const { data: userData } = await supabase.auth.getUser();
      const user = userData.user;
      if (!user) throw new Error("Not signed in");
      const { data, error } = await supabase
        .from("documents")
        .insert({
          user_id: user.id,
          vehicle_id: input.vehicle_id,
          document_type: input.document_type,
          file_url: input.file_url,
          upload_date: input.upload_date ?? new Date().toISOString().slice(0, 10),
          expiry_date: input.expiry_date ?? null,
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (_d, v) => {
      qc.invalidateQueries({ queryKey: ["documents"] });
      qc.invalidateQueries({ queryKey: ["documents", v.vehicle_id] });
    },
  });
}

/* ---------- services ---------- */

export function useServices(vehicleId?: string) {
  return useQuery({
    queryKey: vehicleId ? ["services", vehicleId] : ["services"],
    queryFn: async (): Promise<ServiceRow[]> => {
      let q = supabase.from("services").select("*").order("date", { ascending: false });
      if (vehicleId) q = q.eq("vehicle_id", vehicleId);
      const { data, error } = await q;
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useAddService() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      vehicle_id: string;
      date: string;
      cost: number;
      odometer?: number | null;
      service_center?: string | null;
      description?: string | null;
    }) => {
      const { data: userData } = await supabase.auth.getUser();
      const user = userData.user;
      if (!user) throw new Error("Not signed in");
      const { data, error } = await supabase
        .from("services")
        .insert({ ...input, user_id: user.id })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (_d, v) => {
      qc.invalidateQueries({ queryKey: ["services"] });
      qc.invalidateQueries({ queryKey: ["services", v.vehicle_id] });
    },
  });
}

/* ---------- fuel ---------- */

export function useFuelLogs(vehicleId?: string) {
  return useQuery({
    queryKey: vehicleId ? ["fuel", vehicleId] : ["fuel"],
    queryFn: async (): Promise<FuelRow[]> => {
      let q = supabase.from("fuel_logs").select("*").order("date", { ascending: false });
      if (vehicleId) q = q.eq("vehicle_id", vehicleId);
      const { data, error } = await q;
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useAddFuel() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      vehicle_id: string;
      date: string;
      litres: number;
      cost: number;
      odometer?: number | null;
    }) => {
      const { data: userData } = await supabase.auth.getUser();
      const user = userData.user;
      if (!user) throw new Error("Not signed in");
      const { data, error } = await supabase
        .from("fuel_logs")
        .insert({ ...input, user_id: user.id })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (_d, v) => {
      qc.invalidateQueries({ queryKey: ["fuel"] });
      qc.invalidateQueries({ queryKey: ["fuel", v.vehicle_id] });
    },
  });
}

/* ---------- notes ---------- */

export function useNotes(vehicleId?: string) {
  return useQuery({
    queryKey: vehicleId ? ["notes", vehicleId] : ["notes"],
    queryFn: async (): Promise<NoteRow[]> => {
      let q = supabase.from("notes").select("*").order("date", { ascending: false });
      if (vehicleId) q = q.eq("vehicle_id", vehicleId);
      const { data, error } = await q;
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useAddNote() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      vehicle_id: string;
      date: string;
      category: NoteCategory;
      description?: string | null;
      attachment_url?: string | null;
    }) => {
      const { data: userData } = await supabase.auth.getUser();
      const user = userData.user;
      if (!user) throw new Error("Not signed in");
      const { data, error } = await supabase
        .from("notes")
        .insert({ ...input, user_id: user.id })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (_d, v) => {
      qc.invalidateQueries({ queryKey: ["notes"] });
      qc.invalidateQueries({ queryKey: ["notes", v.vehicle_id] });
    },
  });
}

/* ---------- reminders ---------- */

export function useReminders() {
  return useQuery({
    queryKey: ["reminders"],
    queryFn: async (): Promise<ReminderRow[]> => {
      const { data, error } = await supabase.from("reminders").select("*");
      if (error) throw error;
      return data ?? [];
    },
  });
}

/* ---------- storage ---------- */

export async function uploadFile(
  bucket: "vehicle-images" | "documents" | "notes-attachments",
  file: File,
): Promise<string> {
  const { data: userData } = await supabase.auth.getUser();
  const user = userData.user;
  if (!user) throw new Error("Not signed in");
  const ext = file.name.split(".").pop() || "bin";
  const path = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    cacheControl: "3600",
    upsert: false,
  });
  if (error) throw error;
  return path;
}

export async function signedUrl(
  bucket: "vehicle-images" | "documents" | "notes-attachments",
  path: string,
  expiresIn = 3600,
): Promise<string | null> {
  if (!path) return null;
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, expiresIn);
  if (error) return null;
  return data.signedUrl;
}

export function useSignedUrl(
  bucket: "vehicle-images" | "documents" | "notes-attachments",
  path: string | null | undefined,
) {
  return useQuery({
    queryKey: ["signed", bucket, path],
    queryFn: () => (path ? signedUrl(bucket, path) : Promise.resolve(null)),
    enabled: !!path,
    staleTime: 55 * 60 * 1000,
  });
}