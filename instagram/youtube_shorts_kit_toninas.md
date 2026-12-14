# Ecosistema Cruzado `1 Video → 2 Plataformas`: YouTube Shorts + Instagram Reels

Guía lista para replicar en **Dúplex Las Toninas** la estrategia SEO de YouTube que implementamos en `easybus`: cada Reel vertical (`9:16`) producido los martes en **`Estilo Cinema Split Poster`** se publica simultáneamente como **YouTube Short**, posicionando en **Google Search** y en **YouTube** sin duplicar trabajo.

---

## 1. Configuración Recomendada en YouTube Studio

* **Identificador (`@handle`):** `@duplexlastoninas` (o `@duplexlastoninasarg` si estuviera tomado — recordá no usar `.com.ar` en el `@handle` por el filtro anti-URL de YouTube).
* **Nombre Visible del Canal (SEO en Google y YouTube):**
  `Dúplex Las Toninas | Alquiler Dueño Directo a 400m del Mar`
* **Descripción Oficial del Canal:**
  ```text
  🌊 Dúplex Las Toninas — Alquiler de Temporada 100% Dueño Directo
  Ubicados en Calle 12 Nº 495, Las Toninas (Partido de La Costa, Buenos Aires), a solo 400 metros reales de las playas más amplias protegidas por escolleras.

  🏡 Nuestras 5 Unidades Equipadas:
  • 4 Dúplex de 2 plantas (hasta 6 personas) con patio, parrilla individual y espacio al frente para estacionar
  • 1 Departamento luminoso en 1º piso por escalera (hasta 5 personas)
  • Cocina completa con vajilla, heladera con freezer, microondas, Smart TV y Wi-Fi de alta velocidad
  • Calificación 4.8 ★ en Google Maps · Reserva segura sin comisiones ni intermediarios

  📲 Consultá disponibilidad por WhatsApp:
  👉 https://wa.me/5491134610085?text=Hola!%20Vi%20los%20videos%20de%20D%C3%BAplex%20Las%20Toninas%20en%20YouTube%20y%20quiero%20consultar%20disponibilidad

  🌐 Calendario y Reservas Online: https://duplexlastoninas.com.ar/reservar
  📸 Instagram Oficial: https://www.instagram.com/duplexlastoninas_/
  📞 Teléfono / WhatsApp: +54 9 11 3461-0085
  ```
* **Palabras Clave del Canal:**
  ```text
  duplex las toninas, alquiler las toninas dueño directo, alquiler duplex las toninas, alquiler temporario las toninas, vacaciones en las toninas, playas de las toninas escolleras, alojamiento las toninas 6 personas, departamento las toninas 5 personas, partido de la costa alquiler dueño directo, calle 12 las toninas
  ```

---

## 2. Videos Base Horizontales + Listas de Reproducción

Además de los Shorts semanales (`9:16`), podés subir los recorridos completos ([DUPLEX.mp4](file:///Users/orl/IA/Antigravity/toninas-app/public/videos/DUPLEX.mp4) y [DEPARTAMENTO.mp4](file:///Users/orl/IA/Antigravity/toninas-app/public/videos/DEPARTAMENTO.mp4)) generando sus miniaturas `16:9` con:

```bash
python3 /Users/orl/IA/Antigravity/toninas-app/instagram/generar_pieza_toninas.py \
  --formato miniatura \
  --entrada /Users/orl/IA/Antigravity/toninas-app/public/fotos/FRENTE/DUPLEX1.jpg \
  --salida /Users/orl/IA/Antigravity/toninas-app/instagram/3_publicados/miniatura_tour_duplex_16x9.jpg \
  --edicion "TOUR COMPLETO · CALLE 12 Nº 495" \
  --palabra "DÚPLEX 6P" \
  --subtitulo "RECORRIDO POR DENTRO Y POR FUERA" \
  --bajada "A 400m de las escolleras · Parrilla propia · Espacio al frente"
```
