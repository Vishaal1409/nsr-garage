import { useEffect, useState } from "react";
import { Sheet, Field, inputCls, selectCls, textareaCls, SubmitBtn, ErrorText } from "@/components/Sheet";
import { useAddService, useVehicles } from "@/lib/api";

export function ServiceForm({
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
  const [cost, setCost] = useState("");
  const [odo, setOdo] = useState("");
  const [center, setCenter] = useState("");
  const [desc, setDesc] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const add = useAddService();

  useEffect(() => {
    if (vehicleId) setVid(vehicleId);
    else if (!vid && vehicles[0]) setVid(vehicles[0].id);
  }, [vehicleId, vehicles, vid]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    if (!vid) return setErr("Please choose a vehicle");
    try {
      await add.mutateAsync({
        vehicle_id: vid,
        date,
        cost: Number(cost) || 0,
        odometer: odo ? Number(odo) : null,
        service_center: center || null,
        description: desc || null,
      });
      onClose();
      setCost(""); setOdo(""); setCenter(""); setDesc("");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to save");
    }
  }

  return (
    <Sheet open={open} onClose={onClose} title="Add service">
      <form onSubmit={submit} className="space-y-4 pt-2">
        {!vehicleId && (
          <Field label="Which vehicle?">
            <select className={selectCls} value={vid} onChange={(e) => setVid(e.target.value)}>
              <option value="">Select vehicle</option>
              {vehicles.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
            </select>
          </Field>
        )}
        <Field label="Cost (₹)">
          <input type="number" inputMode="numeric" min={0} required className={inputCls} value={cost} onChange={(e) => setCost(e.target.value)} placeholder="0" />
        </Field>
        <Field label="Date">
          <input type="date" required className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field label="What was done?" optional>
          <textarea className={textareaCls} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Oil change, filters, wheel alignment…" />
        </Field>
        <Field label="Service center" optional>
          <input className={inputCls} value={center} onChange={(e) => setCenter(e.target.value)} placeholder="e.g. Kia Motors, Whitefield" />
        </Field>
        <Field label="Odometer (km)" optional>
          <input type="number" inputMode="numeric" min={0} className={inputCls} value={odo} onChange={(e) => setOdo(e.target.value)} />
        </Field>
        <ErrorText>{err}</ErrorText>
        <SubmitBtn loading={add.isPending}>Save service</SubmitBtn>
      </form>
    </Sheet>
  );
}