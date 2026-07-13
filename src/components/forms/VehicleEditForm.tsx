import { useEffect, useState } from "react";
import { Sheet, Field, BigFilePicker, inputCls, selectCls, SubmitBtn, ErrorText } from "@/components/Sheet";
import { VEHICLE_TYPES, vehicleTypeLabel, type VehicleRow, type VehicleType } from "@/lib/garage-data";
import { useUpdateVehicle, uploadFile } from "@/lib/api";

export function VehicleEditForm({
  open,
  onClose,
  vehicle,
}: {
  open: boolean;
  onClose: () => void;
  vehicle: VehicleRow;
}) {
  const [name, setName] = useState(vehicle.name);
  const [type, setType] = useState<VehicleType>(vehicle.type);
  const [reg, setReg] = useState(vehicle.registration_number);
  const [odo, setOdo] = useState(String(vehicle.odometer));
  const [ins, setIns] = useState(vehicle.insurance_expiry ?? "");
  const [puc, setPuc] = useState(vehicle.puc_expiry ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const update = useUpdateVehicle();

  useEffect(() => {
    if (open) {
      setName(vehicle.name);
      setType(vehicle.type);
      setReg(vehicle.registration_number);
      setOdo(String(vehicle.odometer));
      setIns(vehicle.insurance_expiry ?? "");
      setPuc(vehicle.puc_expiry ?? "");
      setFile(null);
      setErr(null);
    }
  }, [open, vehicle]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    const trimmedName = name.trim();
    const trimmedReg = reg.trim();
    const odoNum = Number(odo);
    if (!trimmedName) { setErr("Vehicle name is required"); return; }
    if (!trimmedReg) { setErr("Registration number is required"); return; }
    if (!Number.isFinite(odoNum) || odoNum < 0) { setErr("Odometer must be a positive number"); return; }
    try {
      let image_url: string | undefined;
      if (file) image_url = await uploadFile("vehicle-images", file);
      await update.mutateAsync({
        id: vehicle.id,
        name: trimmedName,
        type,
        registration_number: trimmedReg.toUpperCase(),
        odometer: Math.floor(odoNum),
        insurance_expiry: ins || null,
        puc_expiry: puc || null,
        ...(image_url ? { image_url } : {}),
      });
      onClose();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to save");
    }
  }

  return (
    <Sheet open={open} onClose={onClose} title="Edit vehicle">
      <form onSubmit={submit} className="space-y-5 pt-2">
        <Field label="Vehicle name">
          <input required className={inputCls} value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Type">
          <select className={selectCls} value={type} onChange={(e) => setType(e.target.value as VehicleType)}>
            {VEHICLE_TYPES.map((t) => <option key={t} value={t}>{vehicleTypeLabel(t)}</option>)}
          </select>
        </Field>
        <Field label="Photo" hint="Upload a new photo to replace the current one" optional>
          <BigFilePicker label="Change photo" photo file={file} onFile={setFile} />
        </Field>
        <Field label="Registration number">
          <input required className={inputCls} value={reg} onChange={(e) => setReg(e.target.value)} placeholder="TN 14 AA 0000" />
        </Field>
        <Field label="Odometer (km)">
          <input type="number" inputMode="numeric" min={0} step={1} required className={inputCls} value={odo} onChange={(e) => setOdo(e.target.value)} />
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
        <SubmitBtn loading={update.isPending}>Save changes</SubmitBtn>
      </form>
    </Sheet>
  );
}