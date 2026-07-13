import { useEffect, useState } from "react";
import { Sheet, Field, BigFilePicker, inputCls, selectCls, textareaCls, SubmitBtn, ErrorText } from "@/components/Sheet";
import { NOTE_CATEGORIES, type NoteCategory } from "@/lib/garage-data";
import { useAddNote, uploadFile, useVehicles } from "@/lib/api";

export function NoteForm({
  open,
  onClose,
  vehicleId,
}: {
  open: boolean;
  onClose: () => void;
  vehicleId?: string;
}) {
  const { data: vehicles = [] } = useVehicles();
  const [vid, setVid] = useState(vehicleId ?? "");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [category, setCategory] = useState<NoteCategory>("Custom Note");
  const [desc, setDesc] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const add = useAddNote();

  useEffect(() => {
    if (vehicleId) setVid(vehicleId);
    else if (!vid && vehicles[0]) setVid(vehicles[0].id);
  }, [vehicleId, vehicles, vid]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    if (!vid) return setErr("Please choose a vehicle");
    try {
      let attachment_url: string | null = null;
      if (file) attachment_url = await uploadFile("notes-attachments", file);
      await add.mutateAsync({
        vehicle_id: vid,
        date,
        category,
        description: desc || null,
        attachment_url,
      });
      onClose();
      setDesc(""); setFile(null);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to save");
    }
  }

  return (
    <Sheet open={open} onClose={onClose} title="Add note">
      <form onSubmit={submit} className="space-y-4 pt-2">
        {!vehicleId && (
          <Field label="Which vehicle?">
            <select className={selectCls} value={vid} onChange={(e) => setVid(e.target.value)}>
              <option value="">Select vehicle</option>
              {vehicles.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
            </select>
          </Field>
        )}
        <Field label="Category">
          <select className={selectCls} value={category} onChange={(e) => setCategory(e.target.value as NoteCategory)}>
            {NOTE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </Field>
        <Field label="Note">
          <textarea className={textareaCls} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="What happened, cost, observations…" />
        </Field>
        <Field label="Date" optional>
          <input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field label="Photo or file" optional>
          <BigFilePicker label="Add attachment" photo file={file} onFile={setFile} />
        </Field>
        <ErrorText>{err}</ErrorText>
        <SubmitBtn loading={add.isPending}>Save note</SubmitBtn>
      </form>
    </Sheet>
  );
}