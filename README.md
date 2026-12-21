# Tablero de indicadores (Excel → página web)

Página web en tonos verdes que se construye **a partir del archivo Excel del tablero**.
No necesita servidor ni compilación: es HTML + JavaScript y el Excel se lee en el navegador.

## Qué muestra

| Sección | Contenido |
|---|---|
| **Resumen** | Encabezado de la hoja *Dashboard* (logo, título y fecha de corte), indicadores clave porcentuales y una tarjeta por sección con su gráfico principal. |
| **Secciones del Dashboard** | La hoja *Dashboard* se divide usando sus rótulos y se muestran en el orden acordado: Mapa Social (incluye Equidad de Género), Estructura, Rotación General (incluye Retiros Generales), Rotación DSC, Control de Retiros, Selección, Administración de personal (Prepensionados, Vacaciones, Ausentismo y Teletrabajo), Desarrollo y SST. El orden y los grupos se cambian en `data/config.json` → `"dashboard"`. Cada sección muestra sus gráficos con el mismo tipo y orden que en Excel, sus indicadores, sus tablas y las tablas pegadas como imagen (EMF). |
| **Una sección por hoja** | Indicadores con último valor, variación y minigráfico; gráfico configurable (barras, apiladas, líneas, área, dona, transponer, elegir columnas); tabla con búsqueda, orden y descarga CSV. Las hojas a las que llevan las macros y las que alimentan el tablero aparecen primero. |
| **Macros** | Módulos y procedimientos VBA: qué hacen (navegar, actualizar tablas dinámicas, filtrar, copiar…), qué hojas usan, botones/controles que los ejecutan y el código. |
| **Archivo y actualización** | Datos del archivo, hojas, nombres definidos e instrucciones. |

Los gráficos se dibujan con la paleta verde; el botón de paleta del encabezado cambia a los colores originales del Excel. Incluye modo oscuro e impresión/PDF.

## Ortografía

La página corrige al mostrar los errores de los textos del Excel (por ejemplo «Dsitribución» → «Distribución»,
«Antiguedad» → «Antigüedad», «Régimen», «período(s)», «Vacantes Cubiertas») y muestra las fechas en español
(«ene-26» en lugar de «Jan-26»). El archivo no se modifica. Las correcciones están en
`assets/js/correcciones.js` y se pueden agregar más en `data/config.json`:

```json
"correcciones": { "texto como está en Excel": "texto corregido" }
```

## Paneles interactivos

Además del tablero principal hay cuatro paneles con filtros por año / empresa / dirección y por mes,
tarjetas con íconos, barras por mes, resultado real vs meta, medidores y anillos:

| Panel | Archivo (en `data/`, cifrado) | Contenido |
|---|---|---|
| **SST** | `sst.enc` ← formato TH-ST-FO-082 | Accidentes, días perdidos, ausentismo, frecuencia/severidad vs meta, plan de trabajo, plan de emergencias, requisitos legales y semáforo de OBJETIVOS |
| **Gestión Humana** | `bases.enc` ← Bases_Tablero, más las hojas BD Vacaciones, BD Ausentismo y Encuesta R Voluntaria del tablero | Pestañas en este orden: **Mapa social** (género, equidad de coordinador en adelante, generación, antigüedad, salario, formación académica desde el reporte consolidado de Kactus, sede), **Estructura** (ejecución HC por mes, tipo de recurso, tipo de contrato con ventana de obra o labor, tabla por dirección con el Total HC resaltado), **Rotación general** (retiros con Rotación = 1 sobre HC, meta máxima 5 %, causales, encuesta de retiro sin totales), **Selección** (estado actual por fase, gestionado mes actual vs anterior, ANS) y **Administración de personal** (prepensionados, vacaciones, ausentismo, teletrabajo). Filtros por mes y por área. |
| **Talento** | `kactus.enc` ← los 8 reportes diarios de Kactus de la carpeta de red (Consolidado, Salarios de activos, Retirados, Planta de personal, Disponible de vacaciones, Familiares, Directorio y Administración) | Filtro por empresa (Fedepalma, Cenipalma o todas). Pestañas: **Resumen ejecutivo** con hallazgos automáticos, **Planta** (plazas provistas y vacantes, personas por jefe), **Perfil** (pirámide de edades, liderazgo femenino, generaciones, nivel académico, profesiones, fondos y EPS, cumpleaños), **Retiros** (2009 a hoy por motivo, mapa de calor mes × año, tiempo antes de irse, rotación aproximada), **Vacaciones y contratos** (días pendientes por persona y por unidad, contratos que vencen en 60 días) y **Familia y bienestar** (hijos por edad, grupo sanguíneo, residencia). |
| **Desarrollo** | `induccion.enc`, `desempeno.enc` y la hoja Engagement del tablero | En este orden: inducción y entrenamiento (cumplimiento mensual), resultados globales de desempeño, ranking de reconocimiento (10 mejores resultados) y clima (eNPS, engagement, agotamiento). Las personas sin calificación cuentan como «Pendiente» o «No entregada». |

Algunas vistas muestran nombres (prepensionados, obra o labor, ranking de reconocimiento y contratos por
vencer), por eso todo queda detrás de la clave. De los reportes de Kactus **no se publica el archivo original**:
`kactus.enc` solo guarda un resumen con cifras agregadas, sin cédulas, direcciones, teléfonos, correos,
cuentas bancarias, nombres de familiares ni **ninguna cifra de salarios** (ni individual ni agregada: no hay
masa salarial, promedios, bandas, brechas ni pasivo de vacaciones). Del reporte de salarios de activos solo se
usan el tipo y la fecha de vencimiento del contrato y el número de personas. Las metas que no vienen en los archivos se definen en `data/config.json`, por
ejemplo `"metas": { "rotacion": 0.05, "ans": 0.9 }`.
Para revisar otra versión de uno de estos archivos basta con subirlo, en modo administrador, en **Archivo y actualización → Actualizar archivos**: la página reconoce
de qué panel es.

## Acceso con clave y privacidad

**Vista para Gestión Humana y modo administrador.** Por defecto la página solo muestra el resumen, los
paneles interactivos y las secciones del Dashboard: no aparecen las hojas sueltas, las bases de datos, las hojas
ocultas, las macros, el nombre del archivo, las fuentes de cada panel ni la opción de cargar archivos.
Para verlo todo, abre la página con `?admin` al final de la dirección (por ejemplo `…/Rob/?admin`); el modo
queda recordado en ese navegador y se apaga con «Salir del modo administrador» en el menú lateral o con `?admin=0`.
Esto solo ordena la vista: no es una segunda clave.

El Excel publicado está en `data/tablero.enc`, **cifrado** (AES-GCM de 256 bits, llave derivada de la clave
con PBKDF2-SHA256). Al abrir la página se pide la clave; el archivo se descifra solo en el navegador y la clave
no se envía a ningún servidor ni está guardada en el repositorio. Sin la clave, el archivo descargado no se
puede leer. La clave queda recordada solo mientras la pestaña esté abierta; el botón del candado vuelve a bloquear.

- Nunca subas el Excel sin cifrar a `data/`: este repositorio es **público** y contiene datos personales.
- Si la clave se comparte con alguien que no debería verla, cámbiala cifrando de nuevo el archivo
  (ten en cuenta que las versiones anteriores de `tablero.enc` siguen en el historial del repositorio).

## Cómo actualizar

1. Actualiza el Excel como siempre y **guárdalo en Excel** (así los gráficos quedan con los valores al día).
2. Abre `cifrar.html` en la página publicada (por ejemplo `…/Rob/cifrar.html`), elige qué archivo es, el Excel,
   escribe la clave dos veces y descarga el `.enc` (todos los archivos deben usar la misma clave).
3. En GitHub reemplaza ese archivo en `data/` (*Add file → Upload files*). En uno o dos minutos se ve publicado.

Para los **reportes diarios de Kactus**, en `cifrar.html` elige «Reportes diarios de Kactus», selecciona los
8 archivos `Reporte…xls` a la vez y sube el `kactus.enc` que se descarga. La fecha de corte se toma del nombre
de los archivos (`…__20261216…`).

Para revisar otro archivo solo en tu navegador, entra con la clave en modo administrador (`?admin`) y ve a **Archivo y actualización → Actualizar archivos** (también acepta los reportes de Kactus; puedes elegir o arrastrar varios a la vez).
Al entrar con la clave el tablero abre directamente con los archivos publicados; no hace falta cargar nada.

## Ver la página

- **GitHub Pages:** *Settings → Pages → Deploy from a branch* y elige la rama y la carpeta raíz.
- **En el equipo:** `python3 -m http.server` en esta carpeta y abre <http://localhost:8000>.
  (Abriendo `index.html` con doble clic también funciona para subir archivos; solo la carga automática desde `data/` necesita un servidor.)

## Encuesta de Semillas 2026

`encuesta-semillas.html` es la encuesta a núcleos vendedores de semillas de palma de aceite, con los colores
de Fedepalma (verde oliva `#516228` y ocre `#d8921e`). Tiene cuatro pasos: datos de la empresa, producción e
inventario, ventas y revisión. Se pueden agregar todos los materiales y ventas que se necesiten; cada material
muestra solo los campos de su categoría y los números se validan (enteros, rangos, porcentaje de 0 a 100).
El avance se guarda en el navegador de quien diligencia, así puede cerrar y volver.

Al enviar, las respuestas se guardan en una base de datos **Cloudflare D1** mediante la función
`functions/api/respuestas.js`, que vuelve a validar todo; la empresa recibe un número de radicado.
En `admin-semillas.html` (con clave) se ven los envíos y se descarga un Excel con tres hojas
(*Empresas*, *Inventario y uso*, *Ventas*). Si una empresa envía otra vez, se toma su envío más reciente.

### Publicar en Cloudflare Pages (plan gratuito)

1. **Base de datos:** en el panel de Cloudflare, *Storage & Databases → D1 → Create*, nombre
   `encuesta-semillas`. Abre su *Console*, pega el contenido de `db/schema.sql` y ejecútalo.
2. **Sitio:** *Workers & Pages → Create → Pages → Connect to Git*, elige este repositorio y la rama `main`.
   Sin framework, sin comando de compilación y con `/` como carpeta de salida.
3. **Conectar la base de datos:** en el proyecto, *Settings → Bindings → Add → D1 database*:
   nombre de variable `DB`, base `encuesta-semillas`.
4. **Clave de administración:** *Settings → Variables and Secrets → Add*, tipo *Secret*, nombre `ADMIN_KEY`
   y una clave larga (mínimo 12 caracteres). No la escribas en el repositorio.
5. Vuelve a desplegar (*Deployments → Retry deployment*) para que tome los pasos 3 y 4.

Quedan en `https://<proyecto>.pages.dev/encuesta-semillas` (para las empresas) y
`https://<proyecto>.pages.dev/admin-semillas` (para descargar las respuestas).

## Estructura

```
index.html
assets/css/styles.css     estilos y paleta verde (modo claro y oscuro)
assets/js/ooxml.js        lee gráficos, cuadros de texto, imágenes y botones del .xlsx/.xlsm
assets/js/cifrado.js      cifra y descifra el Excel publicado con la clave
assets/js/correcciones.js ortografía y meses en español de los textos del Excel
assets/js/paneles-datos.js lee y resume los archivos de los paneles (SST, bases, inducción, desempeño)
assets/js/paneles.js      dibuja los paneles interactivos
assets/js/emf.js          dibuja las imágenes EMF (tablas copiadas como imagen) como SVG
assets/js/analysis.js     detecta tablas e indicadores y resuelve los rangos de los gráficos
assets/js/vba.js          extrae y analiza las macros (vbaProject.bin)
assets/js/app.js          interfaz, secciones y gráficos (Chart.js)
assets/vendor/            SheetJS 0.18.5, JSZip 3.10.1, Chart.js 4.4.1
data/config.json          títulos, archivo cifrado y secciones en torta
data/tablero.enc          Excel publicado, cifrado
data/sst.enc, bases.enc, induccion.enc, desempeno.enc   archivos de los paneles, cifrados
cifrar.html               genera tablero.enc a partir de un Excel nuevo
encuesta-semillas.html    encuesta de semillas 2026 (envía las respuestas a Cloudflare D1)
admin-semillas.html       ver y descargar en Excel las respuestas de la encuesta (con clave)
functions/api/            funciones de Cloudflare Pages: guardar respuestas y exportarlas
db/schema.sql             tablas de la base de datos D1
```
