// PDF export helpers for service history, fuel history and per-vehicle records.
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { formatDate, formatINR, type VehicleRow, type ServiceRow, type FuelRow, type DocumentRow, type NoteRow } from "./garage-data";

const BRAND = "NSR Garage";
const PRIMARY: [number, number, number] = [30, 41, 59]; // slate-800

function header(doc: jsPDF, title: string, subtitle?: string) {
  doc.setFillColor(...PRIMARY);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 22, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text(BRAND, 14, 10);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(title, 14, 17);
  if (subtitle) {
    doc.setFontSize(9);
    doc.text(subtitle, doc.internal.pageSize.getWidth() - 14, 17, { align: "right" });
  }
  doc.setTextColor(0, 0, 0);
}

function footer(doc: jsPDF) {
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(120);
    const w = doc.internal.pageSize.getWidth();
    const h = doc.internal.pageSize.getHeight();
    doc.text(`Generated ${new Date().toLocaleString("en-IN")}`, 14, h - 8);
    doc.text(`Page ${i} of ${pages}`, w - 14, h - 8, { align: "right" });
  }
}

function save(doc: jsPDF, filename: string) {
  footer(doc);
  doc.save(filename);
}

const vName = (vehicles: VehicleRow[], id: string) =>
  vehicles.find((v) => v.id === id)?.name ?? "Vehicle";
const vReg = (vehicles: VehicleRow[], id: string) =>
  vehicles.find((v) => v.id === id)?.registration_number ?? "";

export function exportServiceHistoryPdf(services: ServiceRow[], vehicles: VehicleRow[], scope?: string) {
  const doc = new jsPDF();
  header(doc, "Service History", scope);
  const rows = [...services]
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .map((s) => [
      formatDate(s.date),
      vName(vehicles, s.vehicle_id),
      vReg(vehicles, s.vehicle_id),
      s.service_center || "—",
      s.odometer ? `${Number(s.odometer).toLocaleString("en-IN")} km` : "—",
      s.description || "—",
      formatINR(Number(s.cost)),
    ]);
  const total = services.reduce((sum, s) => sum + Number(s.cost), 0);
  autoTable(doc, {
    head: [["Date", "Vehicle", "Reg. No.", "Service centre", "Odometer", "Description", "Cost"]],
    body: rows.length ? rows : [["—", "—", "—", "—", "—", "No services logged", "—"]],
    startY: 28,
    styles: { fontSize: 9, cellPadding: 2.5 },
    headStyles: { fillColor: PRIMARY, textColor: 255 },
    columnStyles: { 6: { halign: "right" } },
    foot: [[
      { content: `Total (${rows.length} services)`, colSpan: 6, styles: { halign: "right", fontStyle: "bold" } },
      { content: formatINR(total), styles: { halign: "right", fontStyle: "bold" } },
    ]],
    footStyles: { fillColor: [240, 240, 240], textColor: 20 },
  });
  save(doc, `service-history-${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function exportFuelHistoryPdf(fuel: FuelRow[], vehicles: VehicleRow[], scope?: string) {
  const doc = new jsPDF();
  header(doc, "Fuel History", scope);
  const rows = [...fuel]
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .map((f) => {
      const litres = Number(f.litres);
      const cost = Number(f.cost);
      const rate = litres > 0 ? cost / litres : 0;
      return [
        formatDate(f.date),
        vName(vehicles, f.vehicle_id),
        vReg(vehicles, f.vehicle_id),
        f.odometer ? `${Number(f.odometer).toLocaleString("en-IN")} km` : "—",
        `${litres.toFixed(2)} L`,
        `₹${rate.toFixed(2)}/L`,
        formatINR(cost),
      ];
    });
  const totalCost = fuel.reduce((s, f) => s + Number(f.cost), 0);
  const totalL = fuel.reduce((s, f) => s + Number(f.litres), 0);
  autoTable(doc, {
    head: [["Date", "Vehicle", "Reg. No.", "Odometer", "Litres", "Rate", "Cost"]],
    body: rows.length ? rows : [["—", "—", "—", "—", "—", "—", "No fuel entries"]],
    startY: 28,
    styles: { fontSize: 9, cellPadding: 2.5 },
    headStyles: { fillColor: PRIMARY, textColor: 255 },
    columnStyles: { 4: { halign: "right" }, 5: { halign: "right" }, 6: { halign: "right" } },
    foot: [[
      { content: `Total (${rows.length} fill-ups)`, colSpan: 4, styles: { halign: "right", fontStyle: "bold" } },
      { content: `${totalL.toFixed(2)} L`, styles: { halign: "right", fontStyle: "bold" } },
      { content: "", styles: {} },
      { content: formatINR(totalCost), styles: { halign: "right", fontStyle: "bold" } },
    ]],
    footStyles: { fillColor: [240, 240, 240], textColor: 20 },
  });
  save(doc, `fuel-history-${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function exportVehicleRecordsPdf(
  vehicle: VehicleRow,
  services: ServiceRow[],
  fuel: FuelRow[],
  documents: DocumentRow[],
  notes: NoteRow[],
) {
  const doc = new jsPDF();
  header(doc, `${vehicle.name}`, vehicle.registration_number);

  // Vehicle summary
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.text("Vehicle summary", 14, 32);
  autoTable(doc, {
    startY: 35,
    theme: "plain",
    styles: { fontSize: 9, cellPadding: 1.5 },
    body: [
      ["Name", vehicle.name],
      ["Registration", vehicle.registration_number],
      ["Type", vehicle.type],
      ["Odometer", `${Number(vehicle.odometer).toLocaleString("en-IN")} km`],
      ["Insurance expiry", vehicle.insurance_expiry ? formatDate(vehicle.insurance_expiry) : "—"],
      ["PUC expiry", vehicle.puc_expiry ? formatDate(vehicle.puc_expiry) : "—"],
    ],
    columnStyles: { 0: { fontStyle: "bold", cellWidth: 40 } },
  });

  const section = (title: string) => {
    // @ts-expect-error autotable augments lastAutoTable on doc
    const y = (doc.lastAutoTable?.finalY ?? 40) + 8;
    if (y > doc.internal.pageSize.getHeight() - 30) doc.addPage();
    // @ts-expect-error see above
    const y2 = (doc.lastAutoTable?.finalY ?? 40) + 8;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text(title, 14, y2);
    return y2 + 3;
  };

  // Services
  let startY = section(`Services (${services.length})`);
  autoTable(doc, {
    startY,
    head: [["Date", "Service centre", "Odometer", "Description", "Cost"]],
    body: services.length
      ? [...services].sort((a, b) => (a.date < b.date ? 1 : -1)).map((s) => [
          formatDate(s.date),
          s.service_center || "—",
          s.odometer ? `${Number(s.odometer).toLocaleString("en-IN")} km` : "—",
          s.description || "—",
          formatINR(Number(s.cost)),
        ])
      : [["—", "—", "—", "No services logged", "—"]],
    styles: { fontSize: 9, cellPadding: 2.5 },
    headStyles: { fillColor: PRIMARY, textColor: 255 },
    columnStyles: { 4: { halign: "right" } },
  });

  // Fuel
  startY = section(`Fuel (${fuel.length})`);
  autoTable(doc, {
    startY,
    head: [["Date", "Odometer", "Litres", "Rate", "Cost"]],
    body: fuel.length
      ? [...fuel].sort((a, b) => (a.date < b.date ? 1 : -1)).map((f) => {
          const l = Number(f.litres);
          const c = Number(f.cost);
          return [
            formatDate(f.date),
            f.odometer ? `${Number(f.odometer).toLocaleString("en-IN")} km` : "—",
            `${l.toFixed(2)} L`,
            l > 0 ? `₹${(c / l).toFixed(2)}/L` : "—",
            formatINR(c),
          ];
        })
      : [["—", "—", "—", "—", "No fuel entries"]],
    styles: { fontSize: 9, cellPadding: 2.5 },
    headStyles: { fillColor: PRIMARY, textColor: 255 },
    columnStyles: { 2: { halign: "right" }, 3: { halign: "right" }, 4: { halign: "right" } },
  });

  // Documents
  startY = section(`Documents (${documents.length})`);
  autoTable(doc, {
    startY,
    head: [["Type", "Uploaded", "Expiry"]],
    body: documents.length
      ? documents.map((d) => [
          d.document_type,
          formatDate(d.upload_date),
          d.expiry_date ? formatDate(d.expiry_date) : "—",
        ])
      : [["—", "—", "No documents"]],
    styles: { fontSize: 9, cellPadding: 2.5 },
    headStyles: { fillColor: PRIMARY, textColor: 255 },
  });

  // Notes
  startY = section(`Notes (${notes.length})`);
  autoTable(doc, {
    startY,
    head: [["Date", "Category", "Note"]],
    body: notes.length
      ? [...notes].sort((a, b) => (a.date < b.date ? 1 : -1)).map((n) => [
          formatDate(n.date),
          n.category,
          n.description || "—",
        ])
      : [["—", "—", "No notes"]],
    styles: { fontSize: 9, cellPadding: 2.5 },
    headStyles: { fillColor: PRIMARY, textColor: 255 },
  });

  const safeName = `${vehicle.name}-${vehicle.registration_number}`.replace(/[^a-z0-9]+/gi, "-").toLowerCase();
  save(doc, `${safeName}-records.pdf`);
}