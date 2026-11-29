# Dinero

Tracker de gastos y presupuesto quincenal. Local-first y mobile-first.

- **Tus datos viven solo en tu iPhone** (`localStorage`, clave `dinero.v1`). Nunca se suben al repo.
- Sin backend, sin cuentas, sin dependencias. Un solo `index.html`.

## Instalar en el iPhone

1. Abre la URL publicada en Safari.
2. Compartir → **Agregar a pantalla de inicio**.
3. Usa la app **solo desde el ícono**: los datos del ícono y los de una pestaña de Safari son almacenes distintos.

## Respaldo

**Más → Exportar JSON** → "Guardar en Archivos" → iCloud Drive. Copia el archivo a tu laptop cuando quieras.
La app te avisa si llevas 14 días sin respaldar.

- **Restaurar respaldo**: reemplaza todo con un export anterior.
- **Importar y agregar**: suma movimientos sin duplicar. Sirve para estados de cuenta procesados.

### Formato para "Importar y agregar"

Un arreglo de movimientos (o `{ "movs": [...] }`). Puedes usar nombres en lugar de ids:

```json
[
  {"tipo":"gasto","monto":219,"fecha":"2026-11-20","cuenta":"Banamex crédito 1","categoria":"Suscripciones","fijo":"Netflix","nota":"Netflix"},
  {"tipo":"gasto","monto":45,"fecha":"2026-11-21","cuenta":"Efectivo","categoria":"Comida","tags":["propina"]}
]
```

`tipo`: `gasto` · `ingreso` (con `"esNomina": true` si es nómina) · `transfer` y `pagoTarjeta` (con `"destino"`).
Si la cuenta o categoría no existe, se crea. Si `fijo` coincide con uno de tus fijos, el gasto cuenta como fijo.

## Reglas de cálculo

1. Compra con tarjeta = gasto el día de la compra. Pagar la tarjeta no es gasto.
2. Transferencias, aportaciones o rescates de CETES / JP Morgan no son gasto ni ingreso.
3. Periodo = quincena. Empieza el día de pago (15 y último del mes; si cae en fin de semana, el viernes anterior).
4. **Disponible variable** = ingreso − fijos − cuotas MSI − apartados anuales − ahorro objetivo.
   El ingreso es la nómina registrada; si aún no llega, la esperada.
5. **Presupuesto de hoy** = (disponible − gastado hasta ayer) ÷ días restantes (incluyendo hoy). **Te queda hoy** = presupuesto de hoy − gastado hoy.
6. Gastos ligados a un fijo no cuentan como variables; su monto real sustituye al planeado.
7. MSI: la cuota mensual cuenta como fijo en la quincena elegida hasta liquidarse; la compra no es gasto variable.
8. Fijos en modo "apartar": se reserva monto ÷ (frecuencia × 2) cada quincena; el pago real sale de lo apartado.
9. Cada quincena arranca limpia; el resultado se ve en el resumen mensual.

## Publicar

El repo `JM05/dinero` contiene estos archivos en la raíz. Funciona igual en GitHub Pages y en Cloudflare Pages (conectado al repo).
