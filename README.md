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
  {"tipo":"gasto","monto":219,"fecha":"2026-11-20","cuenta":"Banamex Platino","categoria":"Suscripciones","fijo":"Netflix","nota":"Netflix"},
  {"tipo":"gasto","monto":45,"fecha":"2026-11-21","cuenta":"Efectivo","categoria":"Comida","tags":["propina"]}
]
```

`tipo`: `gasto` · `ingreso` (con `"esNomina": true` si es nómina) · `transfer` y `pagoTarjeta` (con `"destino"`).
Si la cuenta o categoría no existe, se crea. Si `fijo` coincide con uno de tus fijos, el gasto cuenta como fijo; `"aplica": "2026-12-01"` indica a qué cobro corresponde (si se omite, el siguiente sin pagar).

Saldos (snapshot) en el mismo archivo: `{ "movs": [...], "saldos": [{"cuenta":"Banamex Platino","saldo":3500,"fecha":"2026-11-25"}] }`. Solo se aplican si son más recientes que el saldo guardado.

## Reglas de cálculo

1. Compra con tarjeta = gasto el día de la compra. Pagar la tarjeta no es gasto.
2. Transferencias, aportaciones o rescates de CETES / JP Morgan no son gasto ni ingreso.
3. Periodo = quincena. Empieza el día que registras tu nómina (fecha en que llegó) y termina el día antes de la siguiente nómina. Mientras no llega, se estima con el 15 y el último del mes (viernes anterior si cae en fin de semana); si se retrasa, la quincena anterior se extiende hasta que la registres.
4. **Disponible variable** = ingreso − fijos − cuotas MSI − apartados anuales − ahorro objetivo.
   El ingreso es la nómina registrada; si aún no llega, la esperada.
5. **Presupuesto de hoy** = (disponible − gastado hasta ayer) ÷ días restantes (incluyendo hoy). **Te queda hoy** = presupuesto de hoy − gastado hoy.
6. Pago de un fijo: pega al flujo del día en que lo pagas (fecha de pago) y marca como pagado el cobro al que aplica (fecha "aplica a"), para que no se descuente otra vez. Ej.: renta de diciembre pagada el 28 nov descuenta en la quincena del 28 nov. No cuenta como gasto variable.
6b. Fijo en "1ª/2ª quincena": lo paga la última nómina de ese tipo antes del cobro (renta del 1 dic → nómina del 15 nov). Los cobros anteriores a que empezaste a usar la app se ignoran.
7. MSI: la cuota mensual cuenta como fijo en la quincena elegida hasta liquidarse; la compra no es gasto variable.
8. Fijos en modo "apartar": se reserva monto ÷ (frecuencia × 2) cada quincena; el pago real sale de lo apartado.
9. Cada quincena arranca limpia; el resultado se ve en el resumen mensual.
10. Patrimonio (líquido + inversión − deuda de tarjetas) es una foto manual de saldos; no afecta el disponible.

## Publicar

El repo `JM05/dinero` contiene estos archivos en la raíz. Funciona igual en GitHub Pages y en Cloudflare Pages (conectado al repo).
