import WooCommerceRestApi from "@woocommerce/woocommerce-rest-api";

export interface WCMetaData {
  id: number;
  key: string;
  value: string;
}

export interface WCLineItem {
  id: number;
  name: string;
  product_id: number;
  quantity: number;
  subtotal: string;
  subtotal_tax: string;
  total: string;
  total_tax: string;
  taxes: Array<{ id: number; rate_code: string; rate_id: number; label: string; compound: boolean; tax_total: string; shipping_tax_total: string }>;
  meta_data: WCMetaData[];
  sku: string;
}

export interface WCOrder {
  id: number;
  number: string;
  date_created: string;
  status: string;
  customer_note: string;
  billing: {
    first_name: string;
    last_name: string;
    company: string;
    address_1: string;
    address_2: string;
    city: string;
    state: string;
    postcode: string;
    country: string;
    email: string;
    phone: string;
  };
  line_items: WCLineItem[];
  payment_method_title: string;
  meta_data: WCMetaData[];
}

export interface FetchOrdersParams {
  dateFrom: string;
  dateTo: string;
  status: string;
}

function createClient() {
  const url = process.env.WC_URL ?? process.env.WC_API_URL;
  const consumerKey = process.env.WC_CONSUMER_KEY;
  const consumerSecret = process.env.WC_CONSUMER_SECRET;

  if (!url || !consumerKey || !consumerSecret) {
    throw new Error(
      "Faltan variables de entorno: WC_URL (o WC_API_URL), WC_CONSUMER_KEY o WC_CONSUMER_SECRET"
    );
  }

  return new WooCommerceRestApi({
    url,
    consumerKey,
    consumerSecret,
    version: "wc/v3",
  });
}

export async function fetchAllOrders(
  params: FetchOrdersParams
): Promise<WCOrder[]> {
  const api = createClient();
  const allOrders: WCOrder[] = [];
  let page = 1;
  let hasMore = true;

  while (hasMore) {
    const response = await api.get("orders", {
      after: params.dateFrom ? `${params.dateFrom}T00:00:00` : undefined,
      before: params.dateTo ? `${params.dateTo}T23:59:59` : undefined,
      status: params.status !== "any" ? params.status : undefined,
      per_page: 100,
      page,
      orderby: "date",
      order: "asc",
    });

    const orders: WCOrder[] = response.data;

    if (!orders || orders.length === 0) {
      hasMore = false;
    } else {
      allOrders.push(...orders);
      // WooCommerce sends X-WP-TotalPages header
      const totalPages = parseInt(
        response.headers?.["x-wp-totalpages"] ?? "1",
        10
      );
      if (page >= totalPages) {
        hasMore = false;
      } else {
        page++;
      }
    }
  }

  return allOrders;
}
