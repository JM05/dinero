/**
 * Respaldo en Google Drive para la app "Dinero".
 * Guarda tus datos en un archivo JSON de tu propio Drive (dinero-datos.json).
 * Solo responde si la app le manda tu clave secreta (se crea con crearClave).
 *
 * Pasos:
 * 1. Pega este código en un proyecto nuevo de script.google.com y guarda.
 * 2. Elige la función crearClave arriba y pulsa Ejecutar. Autoriza el acceso a tu Drive.
 *    Copia la clave que aparece en el Registro de ejecución.
 * 3. Implementar → Nueva implementación → Aplicación web.
 *    Ejecutar como: Yo. Quién tiene acceso: Cualquier persona.
 * 4. Copia la URL que termina en /exec y pégala en la app (Más → Respaldo en Drive) junto con la clave.
 *
 * Además, la primera sincronización de cada semana guarda una copia semanal
 * (dinero-AAAA-semanaNN.json) en la misma carpeta que dinero-datos.json y deja solo las últimas 12.
 * Si ya tienes el script instalado y solo lo actualizas: pega este código, guarda y luego
 * Implementar → Gestionar implementaciones → lápiz → Versión: Nueva versión → Implementar.
 * Así la URL y la clave no cambian.
 */
const FILE_NAME = 'dinero-datos.json';
const BACKUP_NAME = 'dinero-datos-dia-anterior.json';
const WEEKLY_KEEP = 12; // copias semanales que se conservan

function crearClave() {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  let key = '';
  for (let i = 0; i < 28; i++) key += abc.charAt(Math.floor(Math.random() * abc.length));
  PropertiesService.getScriptProperties().setProperty('SYNC_KEY', key);
  DriveApp.getRootFolder(); // pide el permiso de Drive en esta misma ejecución
  Logger.log('Tu clave para la app Dinero: ' + key);
  Logger.log('Pégala en la app junto con la URL de la implementación. Si vuelves a ejecutar crearClave, la clave cambia y tendrás que pegarla otra vez en tus dispositivos.');
}

function doPost(e) {
  let req;
  try { req = JSON.parse(e.postData.contents); } catch (err) { return reply_({ok: false, error: 'bad_request'}); }
  const props = PropertiesService.getScriptProperties();
  const secret = props.getProperty('SYNC_KEY');
  if (!secret) return reply_({ok: false, error: 'no_key_set'});
  if (!req || req.key !== secret) return reply_({ok: false, error: 'bad_key'});

  if (req.action === 'get') {
    const file = getFile_('FILE_ID', FILE_NAME, false);
    const data = file ? read_(file) : null;
    return reply_({ok: true, data: data, rev: data && data.rev ? data.rev : 0});
  }

  if (req.action === 'put') {
    if (!req.data || typeof req.data !== 'object' || !req.data.version) return reply_({ok: false, error: 'bad_request'});
    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      const file = getFile_('FILE_ID', FILE_NAME, true);
      const current = read_(file);
      const curRev = current && current.rev ? current.rev : 0;
      // Si otro dispositivo guardó primero, regresa lo que hay para que la app lo junte con lo suyo.
      if ((req.base || 0) !== curRev) return reply_({ok: false, conflict: true, data: current, rev: curRev});
      // Una vez al día guarda la versión anterior en un segundo archivo, por si acaso.
      const day = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
      if (current && props.getProperty('BACKUP_DAY') !== day) {
        getFile_('BACKUP_ID', BACKUP_NAME, true).setContent(JSON.stringify(current));
        props.setProperty('BACKUP_DAY', day);
      }
      req.data.rev = curRev + 1;
      file.setContent(JSON.stringify(req.data));
      // La primera sincronización de cada semana guarda una copia semanal. Si falla, la sincronización sigue.
      try { weeklyCopy_(file, req.data); } catch (err) { Logger.log('Copia semanal: ' + err); }
      return reply_({ok: true, rev: req.data.rev});
    } finally {
      lock.releaseLock();
    }
  }
  return reply_({ok: false, error: 'bad_request'});
}

function weeklyCopy_(file, data) {
  const props = PropertiesService.getScriptProperties();
  const tz = Session.getScriptTimeZone();
  const ymd = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd').split('-').map(Number);
  const w = isoWeek_(ymd[0], ymd[1], ymd[2]);
  const tag = w.year + '-semana' + (w.week < 10 ? '0' : '') + w.week;
  if (props.getProperty('WEEKLY_TAG') === tag) return;
  const parents = file.getParents();
  const folder = parents.hasNext() ? parents.next() : DriveApp.getRootFolder();
  const name = 'dinero-' + tag + '.json';
  const same = folder.getFilesByName(name);
  if (same.hasNext()) same.next().setContent(JSON.stringify(data));
  else folder.createFile(name, JSON.stringify(data), MimeType.PLAIN_TEXT);
  props.setProperty('WEEKLY_TAG', tag);
  // Deja solo las últimas WEEKLY_KEEP copias semanales (manda las viejas a la papelera, 30 días para recuperarlas).
  const re = /^dinero-\d{4}-semana\d{2}\.json$/;
  const list = [];
  const it = folder.getFiles();
  while (it.hasNext()) { const f = it.next(); if (re.test(f.getName())) list.push(f); }
  list.sort((a, b) => a.getName() < b.getName() ? 1 : -1);
  list.slice(WEEKLY_KEEP).forEach(f => f.setTrashed(true));
}

// Semana ISO (lunes a domingo; la semana 1 es la que trae el primer jueves del año).
function isoWeek_(y, m, d) {
  const t = new Date(Date.UTC(y, m - 1, d));
  const dow = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - dow);
  const y1 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return {year: t.getUTCFullYear(), week: Math.ceil(((t - y1) / 86400000 + 1) / 7)};
}

function doGet() {
  return reply_({ok: true, app: 'dinero-sync'});
}

function getFile_(prop, name, create) {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty(prop);
  if (id) {
    try { const f = DriveApp.getFileById(id); if (!f.isTrashed()) return f; } catch (err) {}
  }
  if (!create) return null;
  const f = DriveApp.createFile(name, 'null', MimeType.PLAIN_TEXT);
  props.setProperty(prop, f.getId());
  return f;
}

function read_(file) {
  try {
    const d = JSON.parse(file.getBlob().getDataAsString() || 'null');
    return d && typeof d === 'object' && d.version ? d : null;
  } catch (err) {
    return null;
  }
}

function reply_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
