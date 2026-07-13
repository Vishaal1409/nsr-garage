import { useState, useEffect } from "react";
import { Sheet, Field, BigFilePicker, inputCls, selectCls, SubmitBtn, ErrorText } from "@/components/Sheet";
import { DOCUMENT_TYPES, type DocumentType } from "@/lib/garage-data";
import { useAddDocument, uploadFile, useVehicles } from "@/lib/api";

export function DocumentForm({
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
  const [type, setType] = useState<DocumentType>("RC");
  const [expiry, setExpiry] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const add = useAddDocument();

  useEffect(() => {
    if (vehicleId) setVid(vehicleId);
    else if (!vid && vehicles[0]) setVid(vehicles[0].id);
  }, [vehicleId, vehicles, vid]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    if (!file) return setErr("Please choose a file");
    if (!vid) return setErr("Please choose a vehicle");
    try {
      const path = await uploadFile("documents", file);
      await add.mutateAsync({
        vehicle_id: vid,
        document_type: type,
        file_url: path,
        expiry_date: expiry || null,
      });
      onClose();
      setFile(null); setExpiry("");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to upload");
    }
  }

  return (
    <Sheet open={open} onClose={onClose} title="Upload document">
      <form onSubmit={submit} className="space-y-5 pt-2">
        {!vehicleId && (
          <Field label="Which vehicle?">
            <select className={selectCls} value={vid} onChange={(e) => setVid(e.target.value)}>
              <option value="">Select vehicle</option>
              {vehicles.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
            </select>
          </Field>
        )}
        <Field label="What is this document?">
          <select className={selectCls} value={type} onChange={(e) => setType(e.target.value as DocumentType)}>
            {DOCUMENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </Field>
        <Field label="File or photo">
          <BigFilePicker
            label="Add document"
            photo
            accept="image/*,application/pdf"
            file={file}
            onFile={setFile}
          />
        </Field>
        <Field label="Expiry date" optional>
          <input type="date" className={inputCls} value={expiry} onChange={(e) => setExpiry(e.target.value)} />
        </Field>
        <ErrorText>{err}</ErrorText>
        <SubmitBtn loading={add.isPending}>Save document</SubmitBtn>
      </form>
    </Sheet>
  );
}