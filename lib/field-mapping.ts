import { WCOrder, WCLineItem, WCMetaData } from "./woocommerce";

// Known meta_data keys for NIF/CIF across common WooCommerce plugins
const NIF_KEYS = [
  "_billing_nif",
  "_billing_dni",
  "_billing_vat",
  "_billing_vat_number",
  "billing_nif",
  "_eu_vat_number",
  "vat_number",
  "_billing_cf",
  "billing_vat_number",
  "_vat_number",
];

// Known meta_data keys for invoice number across common invoice plugins
const INVOICE_NUMBER_KEYS = [
  "_wcpdf_invoice_number",
  "_wcpdf_invoice_number_data",
  "_invoice_number",
  "_invoice_num",
  "invoice_number",
  "_wc_invoice_number",
];

function findMetaValue(metaData: WCMetaData[], keys: string[]): string {
  for (const key of keys) {
    const entry = metaData.find((m) => m.key === key);
    if (entry && entry.value) {
      // If value is an object (e.g. wcpdf stores formatted number), extract it
      if (typeof entry.value === "object") {
        const obj = entry.value as Record<string, unknown>;
        const formatted = obj.formatted_number ?? obj.number ?? obj.plain_text;
        if (formatted) return String(formatted);
      }
      return String(entry.value);
    }
  }
  return "";
}

export interface TemplateRow {
  // Column order matches the Excel template (47 columns)
  NUMERO_FACTURA: string | number;
  ANO: string | number;
  USUARIO_FACT: string;
  REFERENCIA: string;
  SERIE: string;
  FECHA_FACTURA: Date | string;
  CUENTA_IVA: string;
  CUENTA_IRPF: string;
  PORCENTAJE_DESCUENTO: string;
  CLIENTE: string;
  NIF_CIF: string;
  DIRECCION: string;
  POBLACION: string;
  C_POSTAL: string;
  PROVINCIA: string;
  PAIS: string;
  NUMERO_EXP: string;
  ANO_EXP: string;
  FECHA_LINEA: Date | string;
  TIPO_LINEA: string;
  CTA_INGRESO: string;
  DESCRIPCION: string;
  UNIDAD_MEDIDA: string;
  UNIDADES: number | string;
  PRECIO_UNIDAD: number | string;
  PORCENTAJE_DESCUENTO_LINEA: string;
  USUARIO_LINEA: string;
  NOTAS_LINEA: string;
  PORCENTAJE_IVA: number | string;
  PORCENTAJE_IRPF: string;
  REFERENCIA_LINEA: string;
  UBICACION: string;
  TIPOLOGIAS1: string;
  TIPOLOGIAS2: string;
  TIPOLOGIAS3: string;
  NOTAS: string;
  NOTAS2: string;
  NOTAS3: string;
  NOTAS4: string;
  NOTAS5: string;
  NOTAS6: string;
  FORMA_COBRO: string;
  FRECUENCIA: string;
  N_COBROS: string;
  FECHA_PRIMER_VENCIMIENTO: string;
  CUENTA_COBRO: string;
  TIPO_BASE_DATOS: string;
}

function emptyRow(): TemplateRow {
  return {
    NUMERO_FACTURA: "",
    ANO: "",
    USUARIO_FACT: "",
    REFERENCIA: "",
    SERIE: "",
    FECHA_FACTURA: "",
    CUENTA_IVA: "",
    CUENTA_IRPF: "",
    PORCENTAJE_DESCUENTO: "",
    CLIENTE: "",
    NIF_CIF: "",
    DIRECCION: "",
    POBLACION: "",
    C_POSTAL: "",
    PROVINCIA: "",
    PAIS: "",
    NUMERO_EXP: "",
    ANO_EXP: "",
    FECHA_LINEA: "",
    TIPO_LINEA: "",
    CTA_INGRESO: "",
    DESCRIPCION: "",
    UNIDAD_MEDIDA: "",
    UNIDADES: "",
    PRECIO_UNIDAD: "",
    PORCENTAJE_DESCUENTO_LINEA: "",
    USUARIO_LINEA: "",
    NOTAS_LINEA: "",
    PORCENTAJE_IVA: "",
    PORCENTAJE_IRPF: "",
    REFERENCIA_LINEA: "",
    UBICACION: "",
    TIPOLOGIAS1: "",
    TIPOLOGIAS2: "",
    TIPOLOGIAS3: "",
    NOTAS: "",
    NOTAS2: "",
    NOTAS3: "",
    NOTAS4: "",
    NOTAS5: "",
    NOTAS6: "",
    FORMA_COBRO: "",
    FRECUENCIA: "",
    N_COBROS: "",
    FECHA_PRIMER_VENCIMIENTO: "",
    CUENTA_COBRO: "",
    TIPO_BASE_DATOS: "",
  };
}

function calculateIVAPercent(item: WCLineItem): number {
  const subtotal = parseFloat(item.subtotal);
  const subtotalTax = parseFloat(item.subtotal_tax);
  if (!subtotal || subtotal === 0) return 0;
  return Math.round((subtotalTax / subtotal) * 100);
}

function getClientName(order: WCOrder): string {
  const { first_name, last_name, company } = order.billing;
  if (company && company.trim()) return company.trim();
  return `${first_name} ${last_name}`.trim();
}

function getAddress(order: WCOrder): string {
  const { address_1, address_2 } = order.billing;
  if (address_2 && address_2.trim()) {
    return `${address_1}, ${address_2}`.trim();
  }
  return address_1?.trim() ?? "";
}

function getInvoiceNumber(order: WCOrder): string {
  const fromMeta = findMetaValue(order.meta_data, INVOICE_NUMBER_KEYS);
  if (fromMeta) return fromMeta;
  // Fallback: use WooCommerce order number (sequential)
  return order.number;
}

export function detectMissingFields(orders: WCOrder[]): {
  missingNif: boolean;
  missingInvoiceNumber: boolean;
} {
  if (orders.length === 0)
    return { missingNif: false, missingInvoiceNumber: false };

  const sample = orders[0];
  const nif = findMetaValue(sample.meta_data, NIF_KEYS);
  const invoice = findMetaValue(sample.meta_data, INVOICE_NUMBER_KEYS);

  return {
    missingNif: !nif,
    missingInvoiceNumber: !invoice,
  };
}

export function mapOrdersToRows(
  orders: WCOrder[],
  serie: string
): TemplateRow[] {
  const rows: TemplateRow[] = [];

  for (const order of orders) {
    const invoiceNumber = getInvoiceNumber(order);
    const date = new Date(order.date_created);
    const year = date.getFullYear();
    const clientName = getClientName(order);
    const nif = findMetaValue(order.meta_data, NIF_KEYS);
    const address = getAddress(order);
    const note = order.customer_note?.trim() ?? "";

    const lineItems: WCLineItem[] = order.line_items ?? [];

    lineItems.forEach((item, index) => {
      const row = emptyRow();

      // Header fields — only on first line item of each order
      if (index === 0) {
        row.NUMERO_FACTURA = invoiceNumber;
        row.ANO = year;
        row.SERIE = serie;
        row.FECHA_FACTURA = date;
        row.CLIENTE = clientName;
        row.NIF_CIF = nif;
        row.DIRECCION = address;
        row.POBLACION = order.billing.city ?? "";
        row.C_POSTAL = order.billing.postcode ?? "";
        row.PROVINCIA = order.billing.state ?? "";
        row.PAIS = order.billing.country ?? "";
        row.NOTAS = note;
        row.FORMA_COBRO = order.payment_method_title ?? "";
      } else {
        // Repeat SERIE on continuation rows (required by the template format)
        row.SERIE = serie;
      }

      // Line-level fields
      const subtotal = parseFloat(item.subtotal);
      const qty = item.quantity;
      const pricePerUnit = qty > 0 ? subtotal / qty : subtotal;
      const ivaPercent = calculateIVAPercent(item);

      row.FECHA_LINEA = date;
      row.DESCRIPCION = item.name ?? "";
      row.UNIDADES = qty;
      row.PRECIO_UNIDAD = Math.round(pricePerUnit * 100) / 100;
      row.PORCENTAJE_IVA = ivaPercent;

      rows.push(row);
    });

    // If no line items, still add a single empty row for the order header
    if (lineItems.length === 0) {
      const row = emptyRow();
      row.NUMERO_FACTURA = invoiceNumber;
      row.ANO = year;
      row.SERIE = serie;
      row.FECHA_FACTURA = date;
      row.CLIENTE = clientName;
      row.NIF_CIF = nif;
      row.DIRECCION = address;
      row.POBLACION = order.billing.city ?? "";
      row.C_POSTAL = order.billing.postcode ?? "";
      row.PROVINCIA = order.billing.state ?? "";
      row.PAIS = order.billing.country ?? "";
      row.NOTAS = note;
      row.FORMA_COBRO = order.payment_method_title ?? "";
      rows.push(row);
    }
  }

  return rows;
}
