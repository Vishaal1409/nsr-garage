// Thin async wrappers that lazy-load jspdf + jspdf-autotable so the ~300 KB
// PDF toolkit doesn't ship in the initial bundle.
import type { VehicleRow, ServiceRow, FuelRow, DocumentRow, NoteRow } from "./garage-data";

export async function exportServiceHistoryPdf(services: ServiceRow[], vehicles: VehicleRow[], scope?: string) {
  const m = await import("./pdf-export.impl");
  return m.exportServiceHistoryPdf(services, vehicles, scope);
}

export async function exportFuelHistoryPdf(fuel: FuelRow[], vehicles: VehicleRow[], scope?: string) {
  const m = await import("./pdf-export.impl");
  return m.exportFuelHistoryPdf(fuel, vehicles, scope);
}

export async function exportVehicleRecordsPdf(
  vehicle: VehicleRow,
  services: ServiceRow[],
  fuel: FuelRow[],
  documents: DocumentRow[],
  notes: NoteRow[],
) {
  const m = await import("./pdf-export.impl");
  return m.exportVehicleRecordsPdf(vehicle, services, fuel, documents, notes);
}