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

const SPANISH_REGION_NAMES =
  typeof Intl.DisplayNames === "function"
    ? new Intl.DisplayNames(["es"], { type: "region" })
    : null;

const TITLE_CASE_EXCEPTIONS = new Set([
  "a",
  "al",
  "da",
  "das",
  "de",
  "del",
  "do",
  "dos",
  "e",
  "el",
  "i",
  "la",
  "las",
  "los",
  "o",
  "u",
  "y",
]);

const SPAIN_PROVINCE_NAMES: Record<string, string> = {
  A: "Alicante",
  AB: "Albacete",
  AL: "Almería",
  AV: "Ávila",
  B: "Barcelona",
  BA: "Badajoz",
  BI: "Bizkaia",
  BU: "Burgos",
  C: "A Coruña",
  CA: "Cádiz",
  CC: "Cáceres",
  CE: "Ceuta",
  CR: "Ciudad Real",
  CS: "Castellón",
  CO: "Córdoba",
  CU: "Cuenca",
  GC: "Las Palmas",
  GI: "Girona",
  GR: "Granada",
  GU: "Guadalajara",
  H: "Huelva",
  HU: "Huesca",
  J: "Jaén",
  L: "Lleida",
  LE: "León",
  LO: "La Rioja",
  LU: "Lugo",
  M: "Madrid",
  MA: "Málaga",
  ML: "Melilla",
  MU: "Murcia",
  NA: "Navarra",
  O: "Asturias",
  OR: "Ourense",
  P: "Palencia",
  PM: "Islas Baleares",
  PO: "Pontevedra",
  S: "Cantabria",
  SA: "Salamanca",
  SE: "Sevilla",
  SG: "Segovia",
  SO: "Soria",
  SS: "Gipuzkoa",
  T: "Tarragona",
  TE: "Teruel",
  TF: "Santa Cruz de Tenerife",
  TO: "Toledo",
  V: "Valencia",
  VA: "Valladolid",
  VI: "Araba",
  Z: "Zaragoza",
  ZA: "Zamora",
};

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
  // Column order matches the Excel template (46 columns)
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

function toTitleCase(value: string): string {
  return value
    .trim()
    .replace(/[_]+/g, " ")
    .split(/\s+/)
    .map((word, wordIndex) =>
      word
        .split("-")
        .map((part, partIndex) => {
          const normalized = part.toLocaleLowerCase("es");
          if (
            (wordIndex > 0 || partIndex > 0) &&
            TITLE_CASE_EXCEPTIONS.has(normalized)
          ) {
            return normalized;
          }

          return normalized.charAt(0).toLocaleUpperCase("es") + normalized.slice(1);
        })
        .join("-")
    )
    .join(" ");
}

function formatCountry(country: string): string {
  const normalized = country.trim();
  if (!normalized) return "";

  if (/^[A-Za-z]{2}$/.test(normalized)) {
    const countryName = SPANISH_REGION_NAMES?.of(normalized.toUpperCase());
    if (countryName) {
      return toTitleCase(countryName);
    }
  }

  return toTitleCase(normalized);
}

function formatProvince(state: string, country: string): string {
  const normalizedState = state.trim();
  if (!normalizedState) return "";

  const normalizedCountry = country.trim().toUpperCase();
  if (normalizedCountry === "ES") {
    const provinceName =
      SPAIN_PROVINCE_NAMES[normalizedState.toUpperCase()] ?? normalizedState;
    return toTitleCase(provinceName);
  }

  return toTitleCase(normalizedState);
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
        row.PROVINCIA = formatProvince(
          order.billing.state ?? "",
          order.billing.country ?? ""
        );
        row.PAIS = formatCountry(order.billing.country ?? "");
        row.NOTAS = note;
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
      row.PROVINCIA = formatProvince(
        order.billing.state ?? "",
        order.billing.country ?? ""
      );
      row.PAIS = formatCountry(order.billing.country ?? "");
      row.NOTAS = note;
      rows.push(row);
    }
  }

  return rows;
}
