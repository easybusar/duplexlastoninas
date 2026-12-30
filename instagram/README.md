# Pipeline Automático de Instagram & Shorts: Dúplex Las Toninas (`@duplextoninas`)

Este directorio organiza la producción audiovisual semanal de **Dúplex Las Toninas** con dirección de arte **`Cinema Split Poster — Edición Costa Lujo`** (Arena Dorada `#D98A3C` + Terracota Médano `#9E4D1B` + Azul Pizarra `#1E293B` + Marfil Mate `#F8FAFC`), escalonada un día después de `easybus` y bajo control estricto de aprobación previa.

## Calendario Escalonado (Sin Superposición con `easybus`)

* **Martes 09:00 AM:** Producción de **1 Reel (`9:16`, `1080×1920`)** animado en 3 capas `Cinema Split Poster` → queda en `2_pendientes_aprobacion/` (listo también para **YouTube Shorts**).
* **Jueves 09:00 AM:** Producción de **1 Carrusel (`4:5`, `1080×1350`)** en `Cinema Split Poster` → queda en `2_pendientes_aprobacion/`.
* **Freno Anti-Acumulación:** Si en `2_pendientes_aprobacion/` ya existe una pieza esperando revisión, el agente **NO genera ni apila otra encima** hasta que apruebes la pendiente.

## Estructura de Carpetas

1. **`1_bandeja_entrada/`**:
   * Subí acá fotos/videos crudos tomados con el celular en Las Toninas o clips `.mp4` limpios descargados de **Google Flow 2.0 (`https://flow.google.com/`)** siguiendo `1_bandeja_entrada/LEEME_GOOGLE_FLOW.md`.
   * Tras procesarlos, el agente elimina el crudo pesado para no ocupar disco.
2. **`2_pendientes_aprobacion/`**:
   * Pieza lista (`.mp4` o carpeta de carrusel `.jpg`) + su archivo `.md` con copy de Instagram, menciones verificadas (`@turismolacosta @laberintolastoninas @lastoninasmilugarenelmundo`), teléfono sincronizado y SEO para YouTube Shorts.
   * Apenas digas en el chat *"apruebo"*, se publica en `@duplextoninas` usando la **Instagram Graph API oficial** (`python3 ~/.config/meta-ig-api/publish_ig.py --account duplex ...`, nunca `--account easybus`) o el navegador integrado, y pasa a `3_publicados/`.
3. **`3_publicados/`**:
   * Historial completo de Reels y Carruseles ya publicados.
4. **`kit_qr_unidades/`**:
   * Carteles listos para imprimir (`PNG` 300 DPI + `PDF`) con **Wi-Fi + Código QR directo a `@duplextoninas`** para colocar en los 4 Dúplex y el Departamento.

## Uso Manual del Motor Local (`generar_pieza_toninas.py`)

```bash
# 1. Generar Reel animado 9:16 (1080x1920) en Cinema Split Poster:
python3 /Users/orl/IA/Antigravity/toninas-app/instagram/generar_pieza_toninas.py \
  --formato reel \
  --entrada /Users/orl/IA/Antigravity/toninas-app/public/videos/portada.mp4 \
  --salida /Users/orl/IA/Antigravity/toninas-app/instagram/2_pendientes_aprobacion/reel_demo.mp4 \
  --edicion "CALLE 12 Nº 495 · EP. 01" \
  --palabra "ESCOLLERAS" \
  --subtitulo "PLAYAS AMPLIAS TODO EL DÍA" \
  --bajada "A solo 400 metros reales del mar · Arena ancha y aguas serenas"

# 2. Generar Portada / Post 4:5 (1080x1350):
python3 /Users/orl/IA/Antigravity/toninas-app/instagram/generar_pieza_toninas.py \
  --formato post \
  --entrada /Users/orl/IA/Antigravity/toninas-app/public/fotos/FRENTE/DUPLEX1.jpg \
  --salida /Users/orl/IA/Antigravity/toninas-app/instagram/2_pendientes_aprobacion/post_demo.jpg \
  --edicion "LAS TONINAS · TEMPORADA" \
  --palabra "VERANO" \
  --subtitulo "ALQUILER DUEÑO DIRECTO" \
  --bajada "Parrilla individual · Espacio al frente · 0% comisiones"

# 3. Generar Carrusel completo 4:5 desde JSON:
python3 /Users/orl/IA/Antigravity/toninas-app/instagram/generar_pieza_toninas.py \
  --formato carrusel \
  --spec ruta/al/carrusel_spec.json \
  --salida /Users/orl/IA/Antigravity/toninas-app/instagram/2_pendientes_aprobacion/carrusel_ep01
```
