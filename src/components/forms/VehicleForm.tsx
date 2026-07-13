import { useState } from "react";
import { Sheet, Field, BigFilePicker, inputCls, selectCls, SubmitBtn, ErrorText } from "@/components/Sheet";
import { VEHICLE_TYPES, vehicleTypeLabel, type VehicleType } from "@/lib/garage-data";
import { useAddVehicle, uploadFile } from "@/lib/api";

export function VehicleForm({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [name, setName] = useState("");
  const [type, setType] = useState<VehicleType>("car");
  const [reg, setReg] = useState("");
  const [odo, setOdo] = useState("0");
  const [ins, setIns] = useState("");
  const [puc, setPuc] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const add = useAddVehicle();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    try {
      let image_url: string | null = null;
      if (file) image_url = await uploadFile("vehicle-images", file);
      await add.mutateAsync({
        name,
        type,
        registration_number: reg,
        odometer: Number(odo) || 0,
        insurance_expiry: ins || null,
        puc_expiry: puc || null,
        image_url,
      });
      onClose();
      setName(""); setReg(""); setOdo("0"); setIns(""); setPuc(""); setFile(null);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to save");
    }
  }

  return (
    <Sheet open={open} onClose={onClose} title="Add vehicle">
      <form onSubmit={submit} className="space-y-5 pt-2">
        <Field label="Vehicle name" hint="e.g. Kia Carens, Activa">
          <input required className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Kia Carens" />
        </Field>
        <Field label="Type">
          <select className={selectCls} value={type} onChange={(e) => setType(e.target.value as VehicleType)}>
            {VEHICLE_TYPES.map((t) => <option key={t} value={t}>{vehicleTypeLabel(t)}</option>)}
          </select>
        </Field>
        <Field label="Photo" optional>
          <BigFilePicker label="Add a photo" photo file={file} onFile={setFile} />
        </Field>
        <Field label="Registration number" optional>
          <input className={inputCls} value={reg} onChange={(e) => setReg(e.target.value)} placeholder="KA 01 AA 0001" />
        </Field>
        <Field label="Odometer (km)" optional>
          <input type="number" inputMode="numeric" min={0} className={inputCls} value={odo} onChange={(e) => setOdo(e.target.value)} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Insurance expiry" optional>
            <input type="date" className={inputCls} value={ins} onChange={(e) => setIns(e.target.value)} />
          </Field>
          <Field label="PUC expiry" optional>
            <input type="date" className={inputCls} value={puc} onChange={(e) => setPuc(e.target.value)} />
          </Field>
        </div>
        <ErrorText>{err}</ErrorText>
        <SubmitBtn loading={add.isPending}>Save vehicle</SubmitBtn>
      </form>
    </Sheet>
  );
}