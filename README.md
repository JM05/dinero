# Dinero

Tracker de gastos y presupuesto quincenal. Local-first y mobile-first.

- Tus datos viven en tu dispositivo (`localStorage`, clave `dinero.v1`) y, si lo conectas, en tu propio Google Drive. Nunca se suben al repo.
- Sin servidor propio, sin cuentas nuevas, sin dependencias. Un solo `index.html`, más un Apps Script opcional que instalas en tu Google.

## Instalar en el iPhone

1. Abre la URL publicada en Safari.
2. Compartir → **Agregar a pantalla de inicio**.
3. Usa la app **solo desde el ícono**: los datos del ícono y los de una pestaña de Safari son almacenes distintos.

## Novedades de la V0.2

- **Respaldo y sincronización con tu Google Drive** (mismo esquema que tu app del GRE): tus datos quedan en `dinero-datos.json` de tu Drive y la app se mantiene igual en tu iPhone y tu compu.
  - Sincroniza al abrir la app, unos segundos después de cada cambio y al volver a ella, siempre que haya señal. Sin señal sigue funcionando y sube después.
  - Si capturas en los dos dispositivos, **junta los movimientos de ambos** (gana el cambio más reciente de cada registro y lo borrado se queda borrado). No te hace escoger una versión.
  - Botón **Guardar y cerrar** (en Hoy y en Más) para subir todo antes de soltar el celular.
  - Una vez al día el script guarda la versión anterior en `dinero-datos-dia-anterior.json`.
- **Pegar movimientos de tus estados de cuenta** con revisión antes de agregar:
  - Marca como *posible duplicado* lo que se parece a algo que ya capturaste (misma cuenta, mismo monto, hasta 3 días de diferencia) y lo deja sin marcar.
  - Lo que ya estaba registrado igualito sale como *ya registrado*.
  - Reusa la categoría que le diste a ese comercio la última vez (OXXO, Uber…), y puedes cambiarla en cada renglón.
  - Te avisa qué cuentas nuevas se crearían. Nada se crea hasta que tocas Agregar.
- Tus datos de la V0.1 se conservan tal cual (misma clave `dinero.v1`), y la primera vez se guarda una copia intacta en `dinero.v1.respaldo`.

## Privacidad

En la V0.1 tus datos vivían solo en tu iPhone. Al conectar Drive, también quedan en un archivo de tu Google Drive. Solo puede entrar alguien con acceso a tu cuenta de Google, o alguien que tenga **la URL del script y tu clave**. Esas dos se guardan en tus dispositivos y nunca en este repositorio público. El archivo guarda montos, notas y alias de cuentas, sin números de cuenta ni de tarjeta. Si no conectas Drive, la app funciona igual que antes.

## Instalar el respaldo en Drive (una vez, desde la compu, ~5 min)

1. Abre **script.google.com** → **Nuevo proyecto**. Borra lo que trae, pega el contenido de `sync-apps-script.gs` (también lo copia el botón *Copiar código del script* en Más) y guarda con el nombre "Dinero sync".
2. Arriba, en el selector de funciones, elige **crearClave** y pulsa **Ejecutar**. Google pide permiso para tu Drive: acéptalo (si dice "Google no verificó esta app", entra a *Configuración avanzada → Ir a Dinero sync*; es tu propio script). Copia la clave que sale en el **Registro de ejecución**.
3. **Implementar → Nueva implementación →** tipo **Aplicación web**. *Ejecutar como:* Yo. *Quién tiene acceso:* **Cualquier persona**. Implementa y copia la **URL que termina en /exec**.
4. En la app: **Más → Respaldo en Drive**, pega la URL y la clave y toca **Conectar**.
5. En tu otro dispositivo pega **las mismas** URL y clave.

Si cambias el código del script después: *Implementar → Administrar implementaciones → editar → Nueva versión* (así la URL no cambia). Si vuelves a ejecutar `crearClave`, la clave cambia y hay que pegarla otra vez en tus dispositivos.

## Estados de cuenta

Mándale tu estado de cuenta a Claude en el chat y te regresa los movimientos en el formato de abajo. En la app: **Más → Pegar movimientos**, pega, revisa y toca **Agregar**. También puedes usar **Importar archivo** con un `.json`.

### Formato

Un arreglo de movimientos (o `{ "movs": [...] }`). Se usan nombres en lugar de ids:

```json
[
  {"tipo":"gasto","monto":219,"fecha":"2026-11-20","cuenta":"Banamex Platino","categoria":"Suscripciones","fijo":"Netflix","nota":"Netflix"},
  {"tipo":"gasto","monto":45,"fecha":"2026-11-21","cuenta":"Efectivo","categoria":"Comida","tags":["propina"]}
]
```

`tipo`: `gasto` · `ingreso` (con `"esNomina": true` si es nómina) · `transfer` y `pagoTarjeta` (con `"destino"`).
Si la cuenta o categoría no existe, se crea al agregar. Si `fijo` coincide con uno de tus fijos, el gasto cuenta como fijo; `"aplica": "2026-12-01"` indica a qué cobro corresponde (si se omite, el siguiente sin pagar). Si ya le diste categoría a ese comercio antes, la app usa la tuya.

Saldos en el mismo texto: `{ "movs": [...], "saldos": [{"cuenta":"Banamex Platino","saldo":3500,"fecha":"2026-11-25"}] }`. Solo se aplican si son más recientes que el saldo guardado.

## Respaldo manual

**Más → Exportar JSON** sigue funcionando. **Restaurar respaldo** reemplaza todo (con Drive conectado, también en tu Drive).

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

El repo `JM05/dinero` contiene estos archivos en la raíz y Cloudflare Pages publica solo cada cambio.

1. En github.com/JM05/dinero → **Add file → Upload files**. Arrastra `index.html`, `sw.js`, `sync-apps-script.gs` y `README.md` (reemplazan a los anteriores; los íconos y el manifest no cambiaron). **Commit changes**.
2. Espera a que Cloudflare termine de publicar (un par de minutos).
3. En el iPhone abre Dinero **desde el ícono** con internet. Si sigue diciendo V0.1 al fondo de Más, ciérrala y ábrela otra vez.
4. Instala el respaldo en Drive (arriba).
