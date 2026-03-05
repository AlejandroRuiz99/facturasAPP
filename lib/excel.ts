import ExcelJS from "exceljs";
import { TemplateRow } from "./field-mapping";

// Column headers in exact order as the template (47 columns)
export const TEMPLATE_HEADERS = [
  "NÚMERO FACTURA",
  "AÑO",
  "USUARIO FACT.",
  "REFERENCIA",
  "SERIE",
  "FECHA FACTURA",
  "CUENTA IVA",
  "CUENTA IRPF",
  "%DESCUENTO",
  "CLIENTE",
  "NIF/CIF",
  "DIRECCIÓN",
  "POBLACIÓN",
  "C. POSTAL",
  "PROVINCIA",
  "PAÍS",
  "NÚMERO EXP.",
  "AÑO EXP.",
  "FECHA LÍNEA",
  "TIPO LÍNEA",
  "CTA. INGRESO",
  "DESCRIPCIÓN",
  "UNIDAD MEDIDA",
  "UNIDADES",
  "PRECIO UNIDAD",
  "%DESCUENTO LÍNEA",
  "USUARIO LÍNEA",
  "NOTAS LÍNEA",
  "%IVA/IGIC LÍNEA",
  "%IRPF LÍNEA",
  "REFERENCIA LÍNEA",
  "UBICACIÓN",
  "TIPOLOGÍAS1",
  "TIPOLOGÍAS2",
  "TIPOLOGÍAS3",
  "NOTAS",
  "NOTAS2",
  "NOTAS3",
  "NOTAS4",
  "NOTAS5",
  "NOTAS6",
  "FORMA DE COBRO",
  "FRECUENCIA",
  "Nº COBROS",
  "FECHA 1er VENCIMIENTO",
  "CUENTA COBRO",
  "TIPO DE BASE DE DATOS",
];

function rowToArray(row: TemplateRow): (string | number | Date)[] {
  return [
    row.NUMERO_FACTURA,
    row.ANO,
    row.USUARIO_FACT,
    row.REFERENCIA,
    row.SERIE,
    row.FECHA_FACTURA instanceof Date ? row.FECHA_FACTURA : (row.FECHA_FACTURA ? new Date(row.FECHA_FACTURA) : ""),
    row.CUENTA_IVA,
    row.CUENTA_IRPF,
    row.PORCENTAJE_DESCUENTO,
    row.CLIENTE,
    row.NIF_CIF,
    row.DIRECCION,
    row.POBLACION,
    row.C_POSTAL,
    row.PROVINCIA,
    row.PAIS,
    row.NUMERO_EXP,
    row.ANO_EXP,
    row.FECHA_LINEA instanceof Date ? row.FECHA_LINEA : (row.FECHA_LINEA ? new Date(row.FECHA_LINEA) : ""),
    row.TIPO_LINEA,
    row.CTA_INGRESO,
    row.DESCRIPCION,
    row.UNIDAD_MEDIDA,
    row.UNIDADES,
    row.PRECIO_UNIDAD,
    row.PORCENTAJE_DESCUENTO_LINEA,
    row.USUARIO_LINEA,
    row.NOTAS_LINEA,
    row.PORCENTAJE_IVA,
    row.PORCENTAJE_IRPF,
    row.REFERENCIA_LINEA,
    row.UBICACION,
    row.TIPOLOGIAS1,
    row.TIPOLOGIAS2,
    row.TIPOLOGIAS3,
    row.NOTAS,
    row.NOTAS2,
    row.NOTAS3,
    row.NOTAS4,
    row.NOTAS5,
    row.NOTAS6,
    row.FORMA_COBRO,
    row.FRECUENCIA,
    row.N_COBROS,
    row.FECHA_PRIMER_VENCIMIENTO,
    row.CUENTA_COBRO,
    row.TIPO_BASE_DATOS,
  ] as (string | number | Date)[];
}

export async function generateExcel(rows: TemplateRow[]): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();

  // Sheet 1: Info sheet (as in the original template)
  const infoSheet = workbook.addWorksheet("Hoja1");
  infoSheet.addRow(["Facturas", "Desde esta plantilla podrás importar facturas"]);

  // Sheet 2: Data sheet (Hoja2)
  const dataSheet = workbook.addWorksheet("Hoja2");

  // Header row
  const headerRow = dataSheet.addRow(TEMPLATE_HEADERS);
  headerRow.eachCell((cell) => {
    cell.font = { bold: true };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFD3D3D3" },
    };
    cell.border = {
      bottom: { style: "thin" },
    };
    cell.alignment = { wrapText: false };
  });

  // Set column widths for readability
  dataSheet.columns = TEMPLATE_HEADERS.map((header) => ({
    header,
    width: header.length < 10 ? 12 : header.length + 4,
  }));

  // Date format for Excel
  const dateFormat = "dd/mm/yyyy";

  // Data rows
  for (const row of rows) {
    const values = rowToArray(row);
    const excelRow = dataSheet.addRow(values);

    // Apply date format to FECHA FACTURA (col 6) and FECHA LÍNEA (col 19)
    const fechaFacturaCell = excelRow.getCell(6);
    const fechaLineaCell = excelRow.getCell(19);

    if (fechaFacturaCell.value instanceof Date) {
      fechaFacturaCell.numFmt = dateFormat;
    }
    if (fechaLineaCell.value instanceof Date) {
      fechaLineaCell.numFmt = dateFormat;
    }
  }

  // Freeze header row
  dataSheet.views = [{ state: "frozen", ySplit: 1 }];

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
