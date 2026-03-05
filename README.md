# Conversor de Facturas WooCommerce

Exporta pedidos de WooCommerce filtrados por fecha y estado a la plantilla Excel de importación de facturas.

## Configuración local

1. Copia el archivo de ejemplo de variables de entorno:

```bash
cp .env.local.example .env.local
```

2. Edita `.env.local` con tus credenciales:

```env
WC_URL=https://tutienda.es
WC_CONSUMER_KEY=ck_...
WC_CONSUMER_SECRET=cs_...
```

> Genera las claves en **WooCommerce → Ajustes → Avanzado → REST API** (permisos de solo lectura son suficientes).

3. Instala dependencias y arranca:

```bash
npm install
npm run dev
```

4. Abre [http://localhost:3000](http://localhost:3000)

## Despliegue en Vercel

1. Sube la carpeta `app/` a un repositorio de GitHub.
2. Importa el proyecto en [vercel.com](https://vercel.com).
3. En la configuración del proyecto, añade las variables de entorno:
   - `WC_URL`
   - `WC_CONSUMER_KEY`
   - `WC_CONSUMER_SECRET`
4. Despliega.

## Uso

- Selecciona el **rango de fechas** y el **estado** de los pedidos.
- Ajusta la **serie** si es necesario (por defecto `W-S{AÑO}`).
- Pulsa **Convertir y descargar Excel**.
- El archivo `.xlsx` se descargará listo para importar.
