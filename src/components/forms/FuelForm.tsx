import { useEffect, useState } from "react";
import { Sheet, Field, inputCls, selectCls, SubmitBtn, ErrorText } from "@/components/Sheet";
import { useAddFuel, useVehicles } from "@/lib/api";

export function FuelForm({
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
  const [litres, setLitres] = useState("");
  const [cost, setCost] = useState("");
  const [odo, setOdo] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const add = useAddFuel();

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
        litres: Number(litres),
        cost: Number(cost),
        odometer: odo ? Number(odo) : null,
      });
      onClose();
      setLitres(""); setCost(""); setOdo("");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to save");
    }
  }

  return (
    <Sheet open={open} onClose={onClose} title="Add fuel entry">
      <form onSubmit={submit} className="space-y-4 pt-2">
        {!vehicleId && (
          <Field label="Which vehicle?">
            <select className={selectCls} value={vid} onChange={(e) => setVid(e.target.value)}>
              <option value="">Select vehicle</option>
              {vehicles.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
            </select>
          </Field>
        )}
        <Field label="Amount paid (₹)">
          <input type="number" inputMode="decimal" min={0} required className={inputCls} value={cost} onChange={(e) => setCost(e.target.value)} placeholder="0" />
        </Field>
        <Field label="Litres">
          <input type="number" inputMode="decimal" step="0.01" min={0} required className={inputCls} value={litres} onChange={(e) => setLitres(e.target.value)} placeholder="0.00" />
        </Field>
        <Field label="Date">
          <input type="date" required className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field label="Odometer (km)" optional>
          <input type="number" inputMode="numeric" min={0} className={inputCls} value={odo} onChange={(e) => setOdo(e.target.value)} />
        </Field>
        <ErrorText>{err}</ErrorText>
        <SubmitBtn loading={add.isPending}>Save fuel entry</SubmitBtn>
      </form>
    </Sheet>
  );
}