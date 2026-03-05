import { NextRequest, NextResponse } from "next/server";
import { fetchAllOrders } from "@/lib/woocommerce";
import { mapOrdersToRows, detectMissingFields } from "@/lib/field-mapping";
import { generateExcel } from "@/lib/excel";

export const maxDuration = 60; // Vercel max for hobby plan

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { dateFrom, dateTo, status, serie } = body as {
      dateFrom: string;
      dateTo: string;
      status: string;
      serie: string;
    };

    if (!dateFrom || !dateTo) {
      return NextResponse.json(
        { error: "Los campos 'Fecha desde' y 'Fecha hasta' son obligatorios." },
        { status: 400 }
      );
    }

    const orders = await fetchAllOrders({ dateFrom, dateTo, status });

    if (orders.length === 0) {
      return NextResponse.json(
        { error: "No se encontraron pedidos en el rango de fechas indicado." },
        { status: 404 }
      );
    }

    const warnings: string[] = [];
    const { missingNif, missingInvoiceNumber } = detectMissingFields(orders);

    if (missingNif) {
      warnings.push(
        "No se encontró el campo NIF/CIF en los pedidos. Se ha dejado vacío."
      );
    }
    if (missingInvoiceNumber) {
      warnings.push(
        "No se encontró el número de factura en los metadatos. Se ha usado el número de pedido WooCommerce."
      );
    }

    const rows = mapOrdersToRows(orders, serie || "W-S2026");
    const excelBuffer = await generateExcel(rows);

    const fileName = `facturas_${dateFrom}_${dateTo}.xlsx`;

    const response = new NextResponse(new Uint8Array(excelBuffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${fileName}"`,
        "X-Total-Orders": String(orders.length),
        "X-Warnings": JSON.stringify(warnings),
      },
    });

    return response;
  } catch (err) {
    console.error("Error en /api/convert:", err);
    const message =
      err instanceof Error ? err.message : "Error interno del servidor";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
