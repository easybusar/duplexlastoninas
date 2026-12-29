#!/usr/bin/env python3
"""
Motor local de producción audiovisual — Dúplex Las Toninas (@duplexlastoninas_)
Modo Opción B ($0 API) · Dirección de Arte Exclusiva: Cinema Split Poster (Costa Lujo)

Formatos soportados:
  - reel      : Video 9:16 (1080x1920, 30fps H.264 + AAC 48kHz -14 LUFS) con animación en 3 capas
                Cinema Split Poster, partiendo de 1 clip (real o Veo de Google Flow), 1 foto o un
                JSON multi-escena (cortes dinámicos entre video real de dron y fotos reales).
  - post      : Imagen vertical 4:5 (1080x1350) en Estilo Cinema Split Poster.
  - carrusel  : Secuencia completa de slides 4:5 (1080x1350) desde un archivo JSON de especificación.
  - miniatura : Miniatura horizontal 16:9 (1280x720) para YouTube en Estilo Cinema Split Poster.
"""

import argparse
import html
import json
import os
import re
import shutil
import subprocess
import tempfile

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
CONFIG_PATH = os.path.join(BASE_DIR, "config_toninas.json")

WA_SVG = """<svg viewBox="0 0 24 24" fill="currentColor" style="width:1em;height:1em;display:block;">
<path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91C2.13 13.66 2.59 15.36 3.45 16.86L2.05 22L7.3 20.62C8.75 21.41 10.38 21.83 12.04 21.83C17.5 21.83 21.95 17.38 21.95 11.92C21.95 9.27 20.92 6.78 19.05 4.91C17.18 3.03 14.69 2 12.04 2ZM12.05 20.16C10.57 20.16 9.11 19.76 7.84 19.01L7.54 18.83L4.42 19.65L5.25 16.61L5.06 16.3C4.23 14.98 3.79 13.46 3.79 11.91C3.79 7.37 7.49 3.67 12.04 3.67C14.24 3.67 16.31 4.53 17.87 6.09C19.42 7.65 20.28 9.72 20.28 11.92C20.28 16.46 16.58 20.16 12.05 20.16ZM16.57 13.99C16.32 13.87 15.1 13.27 14.87 13.18C14.64 13.1 14.48 13.06 14.31 13.31C14.15 13.56 13.67 14.12 13.53 14.28C13.38 14.45 13.24 14.47 12.99 14.34C12.74 14.22 11.94 13.96 10.99 13.11C10.25 12.45 9.75 11.63 9.61 11.38C9.46 11.13 9.59 11.0 9.72 10.87C9.83 10.76 9.97 10.58 10.09 10.44C10.22 10.29 10.26 10.19 10.34 10.02C10.42 9.85 10.38 9.71 10.32 9.58C10.26 9.46 9.76 8.24 9.55 7.74C9.35 7.26 9.15 7.32 9.0 7.32C8.85 7.31 8.69 7.31 8.52 7.31C8.35 7.31 8.08 7.37 7.86 7.62C7.63 7.87 7.0 8.46 7.0 9.67C7.0 10.88 7.88 12.05 8.0 12.22C8.13 12.39 9.73 14.87 12.2 15.94C12.79 16.19 13.25 16.34 13.61 16.46C14.2 16.65 14.74 16.62 15.17 16.56C15.65 16.49 16.64 15.96 16.85 15.38C17.05 14.8 17.05 14.3 16.99 14.2C16.93 14.1 16.77 14.04 16.57 13.99Z"/>
</svg>"""

FORBIDDEN_RX = [
    re.compile(r"aire\s*acondicionado", re.I),
    re.compile(r"calefacci[oó]n", re.I),
    re.compile(r"cochera\s*(cubierta|techada)?", re.I),
    re.compile(r"estacionamiento\s*cubierto", re.I),
]


def assert_product_fidelity(*texts):
    for t in texts:
        if not t:
            continue
        for rx in FORBIDDEN_RX:
            if rx.search(str(t)):
                raise ValueError(
                    f"ERROR DE FIDELIDAD: Se detectó un término prohibido ({rx.pattern}) en '{t}'. "
                    "Las unidades NO cuentan con aire acondicionado, calefacción ni cochera cubierta."
                )


def load_config():
    with open(CONFIG_PATH, "r", encoding="utf-8") as f:
        cfg = json.load(f)
    # Sincronización dinámica del teléfono con src/lib/content.js si existe
    content_js = cfg.get("herramientas_locales", {}).get("content_js", "")
    if content_js and os.path.exists(content_js):
        try:
            with open(content_js, "r", encoding="utf-8") as cf:
                raw_js = cf.read()
            m = re.search(r'whatsappNumber\s*:\s*["\'](\d+)["\']', raw_js)
            if m:
                digits = m.group(1)
                if digits.startswith("549") and len(digits) == 13:
                    cfg["canales"]["whatsapp_display"] = f"{digits[3:5]} {digits[5:9]}-{digits[9:]}"
                    cfg["canales"]["whatsapp_raw"] = digits
        except Exception:
            pass
    return cfg


def font_faces_css(fonts_dir):
    return f"""
@font-face {{ font-family: 'PJS'; src: url('file://{fonts_dir}/PlusJakartaSans-ExtraLight.ttf'); font-weight: 200; font-style: normal; }}
@font-face {{ font-family: 'PJS'; src: url('file://{fonts_dir}/PlusJakartaSans-Light.ttf'); font-weight: 300; font-style: normal; }}
@font-face {{ font-family: 'PJS'; src: url('file://{fonts_dir}/PlusJakartaSans-Regular.ttf'); font-weight: 400; font-style: normal; }}
@font-face {{ font-family: 'PJS'; src: url('file://{fonts_dir}/PlusJakartaSans-Medium.ttf'); font-weight: 500; font-style: normal; }}
@font-face {{ font-family: 'PJS'; src: url('file://{fonts_dir}/PlusJakartaSans-SemiBold.ttf'); font-weight: 600; font-style: normal; }}
@font-face {{ font-family: 'PJS'; src: url('file://{fonts_dir}/PlusJakartaSans-Bold.ttf'); font-weight: 700; font-style: normal; }}
@font-face {{ font-family: 'PJS'; src: url('file://{fonts_dir}/PlusJakartaSans-ExtraBold.ttf'); font-weight: 800; font-style: normal; }}
"""


def auto_word_font_size(word, max_px=152, canvas_w=1080):
    n = max(1, len(word.strip()))
    if n <= 6:
        return min(max_px, 152)
    if n <= 8:
        return min(max_px, 132)
    if n <= 10:
        return min(max_px, 114)
    return min(104, max(72, int((canvas_w - 170) / (n * 0.78))))


def render_html_via_chrome(chrome_bin, html_str, out_png, width, height, transparent=False):
    with tempfile.NamedTemporaryFile(suffix=".html", mode="w", encoding="utf-8", delete=False) as tf:
        tf.write(html_str)
        html_path = tf.name
    try:
        cmd = [
            chrome_bin,
            "--headless=new",
            "--disable-gpu",
            "--hide-scrollbars",
            f"--window-size={width},{height}",
            "--force-device-scale-factor=1",
            f"--screenshot={out_png}",
        ]
        if transparent:
            cmd.append("--default-background-color=00000000")
        cmd.append(f"file://{html_path}")
        subprocess.run(cmd, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    finally:
        if os.path.exists(html_path):
            os.remove(html_path)


def build_cinema_split_html(
    cfg,
    width,
    height,
    edition,
    word,
    sub,
    desc,
    cta_main="RESERVAR →",
    cta_sub="100% Dueño Directo",
    foot_l="★ 4.8 GOOGLE MAPS",
    foot_r="4 DÚPLEX (6P) · 1 DEPTO (5P)",
    bg_img=None,
    layer="all",
    mode="reel",
):
    """
    Construye HTML Cinema Split Poster completo o separado por capa de animación:
      - layer='all'    : Todas las capas juntas (para post 4:5, portada carrusel o miniatura 16:9)
      - layer='layer1' : Viñetas + Marco 1px + Top Strip
      - layer='layer2' : Titular Monumental + Subtítulo Arena Dorada + Bajada
      - layer='layer3' : Barra Bicolor Split CTA + Pie Técnico
    """
    fonts_dir = cfg["brand_kit"]["fuentes_dir"]
    logo_png = cfg["brand_kit"]["logo_png"]
    phone = cfg["canales"]["whatsapp_display"]
    web = cfg["canales"]["web"].lower()  # Siempre en minúscula

    is_reel = mode == "reel"
    is_thumb = mode == "miniatura"

    if is_thumb:
        # Layout horizontal 16:9 (1280x720) Cinema Split Poster
        w_size = auto_word_font_size(word, max_px=108, canvas_w=860)
        bg_tag = f'<img class="bg" src="file://{bg_img}" alt=""/>' if bg_img else ""
        return f"""<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><style>
{font_faces_css(fonts_dir)}
* {{ box-sizing: border-box; margin: 0; padding: 0; }}
html, body {{ width: {width}px; height: {height}px; overflow: hidden; font-family: 'PJS', sans-serif; -webkit-font-smoothing: antialiased; }}
.canvas {{ position: relative; width: {width}px; height: {height}px; background: {'#0F172A' if bg_img else 'transparent'}; }}
.bg {{ position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }}
.vig {{ position: absolute; inset: 0; background: linear-gradient(95deg, rgba(15,23,42,0.92) 0%, rgba(15,23,42,0.68) 48%, rgba(15,23,42,0.18) 100%); }}
.frame {{ position: absolute; inset: 26px; border: 1px solid rgba(248,250,252,0.28); pointer-events: none; }}
.top {{ position: absolute; top: 48px; left: 56px; right: 56px; display: flex; justify-content: space-between; align-items: center; }}
.lockup {{ display: flex; align-items: center; gap: 12px; }}
.lockup img {{ width: 38px; height: 38px; border-radius: 50%; border: 1.5px solid rgba(255,255,255,0.7); }}
.bname {{ font-size: 18px; font-weight: 800; letter-spacing: 0.14em; color: #F8FAFC; text-transform: uppercase; }}
.bname span {{ font-weight: 300; color: #FDE68A; }}
.ed {{ font-size: 14px; font-weight: 600; letter-spacing: 0.24em; color: rgba(248,250,252,0.82); text-transform: uppercase; }}
.hero {{ position: absolute; top: 150px; left: 56px; max-width: 760px; }}
.word {{ font-size: {w_size}px; font-weight: 800; letter-spacing: 0.03em; line-height: 0.92; color: #F8FAFC; }}
.sub {{ margin-top: 16px; font-size: 20px; font-weight: 700; letter-spacing: 0.28em; color: #F2A65A; text-transform: uppercase; }}
.desc {{ margin-top: 10px; font-size: 22px; font-weight: 500; color: rgba(248,250,252,0.90); }}
.split {{ position: absolute; bottom: 54px; left: 56px; width: 650px; display: flex; border-radius: 10px; overflow: hidden; border: 1px solid rgba(217,138,60,0.5); box-shadow: 0 14px 36px rgba(15,23,42,0.5); }}
.sl {{ flex: 1.45; background: #F8FAFC; padding: 16px 22px; display: flex; align-items: center; gap: 14px; }}
.swa {{ color: #9E4D1B; font-size: 34px; display: flex; }}
.snum {{ font-size: 28px; font-weight: 800; color: #1E293B; line-height: 1.05; }}
.sweb {{ font-size: 15px; font-weight: 600; color: #64748B; margin-top: 2px; }}
.sr {{ flex: 1; background: linear-gradient(135deg, #D98A3C 0%, #9E4D1B 100%); color: #FFF; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 14px 18px; }}
.srm {{ font-size: 18px; font-weight: 800; letter-spacing: 0.14em; text-transform: uppercase; }}
.srs {{ font-size: 12px; font-weight: 600; letter-spacing: 0.12em; opacity: 0.94; margin-top: 3px; text-transform: uppercase; }}
</style></head><body>
<div class="canvas">
  {bg_tag}
  <div class="vig"></div>
  <div class="frame"></div>
  <div class="top">
    <div class="lockup"><img src="file://{logo_png}" alt=""/><div class="bname">DÚPLEX <span>LAS TONINAS</span></div></div>
    <div class="ed">{html.escape(edition)}</div>
  </div>
  <div class="hero">
    <div class="word">{html.escape(word)}</div>
    <div class="sub">{html.escape(sub)}</div>
    <div class="desc">{html.escape(desc)}</div>
  </div>
  <div class="split">
    <div class="sl"><div class="swa">{WA_SVG}</div><div><div class="snum">{html.escape(phone)}</div><div class="sweb">{html.escape(web)}</div></div></div>
    <div class="sr"><div class="srm">{html.escape(cta_main)}</div><div class="srs">{html.escape(cta_sub)}</div></div>
  </div>
</div></body></html>"""

    # Layout Vertical 9:16 (1080x1920) o 4:5 (1080x1350)
    top_frame = 64 if is_reel else 40
    bot_frame = 128 if is_reel else 44
    top_strip_y = 90 if is_reel else 64
    mon_y = 186 if is_reel else 142
    cta_bot = 186 if is_reel else 96
    foot_bot = 144 if is_reel else 58
    vig_top_h = 620 if is_reel else 490
    vig_bot_h = 520 if is_reel else 380
    w_size = auto_word_font_size(word, max_px=148 if is_reel else 152, canvas_w=width)

    show_bg = (bg_img is not None) and (layer == "all")
    show_l1 = layer in ("all", "layer1")
    show_l2 = layer in ("all", "layer2")
    show_l3 = layer in ("all", "layer3")

    bg_html = f'<img class="bg" src="file://{bg_img}" alt=""/>' if show_bg else ""
    l1_html = f"""
  <div class="vignette-top"></div>
  <div class="vignette-bot"></div>
  <div class="hairline-frame"></div>
  <div class="top-strip">
    <div class="brand-lockup">
      <img src="file://{logo_png}" alt="Dúplex Las Toninas"/>
      <div class="brand-name">DÚPLEX <span class="brand-tag">LAS TONINAS</span></div>
    </div>
    <div class="edition">{html.escape(edition)}</div>
  </div>""" if show_l1 else ""

    l2_html = f"""
  <div class="monumental">
    <div class="monumental-word">{html.escape(word)}</div>
    <div class="monumental-sub">{html.escape(sub)}</div>
    <div class="monumental-desc">{html.escape(desc)}</div>
  </div>""" if show_l2 else ""

    l3_html = f"""
  <div class="split-cta">
    <div class="split-cta-left">
      <div class="split-wa">{WA_SVG}</div>
      <div>
        <div class="split-num">{html.escape(phone)}</div>
        <div class="split-web">{html.escape(web)}</div>
      </div>
    </div>
    <div class="split-cta-right">
      <div class="split-cta-right-main">{html.escape(cta_main)}</div>
      <div class="split-cta-right-sub">{html.escape(cta_sub)}</div>
    </div>
  </div>
  <div class="frame-footer">
    <span>{html.escape(foot_l)}</span>
    <span>{html.escape(foot_r)}</span>
  </div>""" if show_l3 else ""

    return f"""<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><style>
{font_faces_css(fonts_dir)}
* {{ box-sizing: border-box; margin: 0; padding: 0; }}
html, body {{
  width: {width}px; height: {height}px; overflow: hidden;
  font-family: 'PJS', sans-serif;
  -webkit-font-smoothing: antialiased;
  background: transparent;
}}
.canvas {{
  position: relative; width: {width}px; height: {height}px;
  background: {'#0F172A' if show_bg else 'transparent'};
}}
.bg {{
  position: absolute; inset: 0; width: 100%; height: 100%;
  object-fit: cover; object-position: center;
}}
.vignette-top {{
  position: absolute; inset: 0 0 auto 0; height: {vig_top_h}px;
  background: linear-gradient(180deg, rgba(15,23,42,0.84) 0%, rgba(30,41,59,0.44) 56%, rgba(15,23,42,0) 100%);
}}
.vignette-bot {{
  position: absolute; inset: auto 0 0 0; height: {vig_bot_h}px;
  background: linear-gradient(0deg, rgba(15,23,42,0.90) 0%, rgba(30,41,59,0.48) 56%, rgba(15,23,42,0) 100%);
}}
.hairline-frame {{
  position: absolute; top: {top_frame}px; left: {72 if is_reel else 40}px; right: {72 if is_reel else 40}px; bottom: {bot_frame}px;
  border: 1px solid rgba(248, 250, 252, 0.28);
  pointer-events: none;
}}
.top-strip {{
  position: absolute; top: {top_strip_y}px; left: {96 if is_reel else 68}px; right: {96 if is_reel else 68}px;
  display: flex; justify-content: space-between; align-items: center;
}}
.brand-lockup {{ display: flex; align-items: center; gap: 13px; }}
.brand-lockup img {{
  width: 42px; height: 42px; border-radius: 50%;
  box-shadow: 0 2px 10px rgba(0,0,0,0.35);
  border: 1.5px solid rgba(255,255,255,0.65);
}}
.brand-name {{ font-size: {18 if is_reel else 20}px; font-weight: 800; letter-spacing: 0.14em; color: #F8FAFC; text-transform: uppercase; }}
.brand-tag {{ font-weight: 300; color: #FDE68A; }}
.edition {{ font-size: {15 if is_reel else 16}px; font-weight: 600; letter-spacing: 0.22em; color: rgba(248,250,252,0.84); text-transform: uppercase; }}
.monumental {{ position: absolute; top: {mon_y}px; left: {92 if is_reel else 56}px; right: {92 if is_reel else 56}px; text-align: center; }}
.monumental-word {{
  font-size: {min(w_size, 118) if is_reel else w_size}px; font-weight: 800; letter-spacing: 0.04em; line-height: 0.90;
  color: rgba(248, 250, 252, 0.96);
  transform: scaleX(0.93);
  text-shadow: 0 8px 30px rgba(15,23,42,0.48);
}}
.monumental-sub {{
  margin-top: 20px;
  font-size: {19 if is_reel else 21}px; font-weight: 700; letter-spacing: 0.28em;
  color: #F2A65A; text-transform: uppercase;
  text-shadow: 0 2px 12px rgba(0,0,0,0.55);
}}
.monumental-desc {{
  margin-top: 11px;
  font-size: {21 if is_reel else 23}px; font-weight: 500; color: rgba(248,250,252,0.93);
  text-shadow: 0 2px 12px rgba(0,0,0,0.5);
}}
.split-cta {{
  position: absolute; bottom: {cta_bot}px; left: {96 if is_reel else 68}px; right: {96 if is_reel else 68}px;
  display: flex; border-radius: 10px; overflow: hidden;
  border: 1px solid rgba(217, 138, 60, 0.48);
  box-shadow: 0 16px 40px rgba(15, 23, 42, 0.48);
}}
.split-cta-left {{
  flex: 1.52; background: #F8FAFC; padding: 22px 26px;
  display: flex; align-items: center; gap: 16px;
}}
.split-wa {{ color: #9E4D1B; font-size: 40px; display: flex; }}
.split-num {{ font-size: 36px; font-weight: 800; color: #1E293B; line-height: 1.05; letter-spacing: -0.01em; }}
.split-web {{ font-size: 17px; font-weight: 600; letter-spacing: 0.03em; color: #64748B; margin-top: 4px; }}
.split-cta-right {{
  flex: 1;
  background: linear-gradient(135deg, #D98A3C 0%, #9E4D1B 100%);
  color: #FFFFFF;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  padding: 20px 20px;
}}
.split-cta-right-main {{ font-size: 22px; font-weight: 800; letter-spacing: 0.14em; text-transform: uppercase; }}
.split-cta-right-sub {{ font-size: 14px; font-weight: 600; letter-spacing: 0.14em; opacity: 0.94; margin-top: 5px; text-transform: uppercase; }}
.frame-footer {{
  position: absolute; bottom: {foot_bot}px; left: 68px; right: 68px;
  display: flex; justify-content: space-between;
  font-size: 15px; font-weight: 600; letter-spacing: 0.20em;
  color: rgba(248,250,252,0.80); text-transform: uppercase;
}}
</style></head><body>
<div class="canvas">{bg_html}{l1_html}{l2_html}{l3_html}</div>
</body></html>"""


def build_carousel_interior_slide_html(cfg, bg_img, slide_idx, total_slides, badge, title, body, highlight_pill):
    """Slide interior editorial 4:5 (1080x1350) en estética Cinema Split Poster."""
    fonts_dir = cfg["brand_kit"]["fuentes_dir"]
    logo_png = cfg["brand_kit"]["logo_png"]
    web = cfg["canales"]["web"].lower()
    return f"""<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><style>
{font_faces_css(fonts_dir)}
* {{ box-sizing: border-box; margin: 0; padding: 0; }}
html, body {{ width: 1080px; height: 1350px; overflow: hidden; font-family: 'PJS', sans-serif; -webkit-font-smoothing: antialiased; }}
.canvas {{ position: relative; width: 1080px; height: 1350px; background: #0F172A; }}
.bg {{ position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }}
.vig-t {{ position: absolute; inset: 0 0 auto 0; height: 260px; background: linear-gradient(180deg, rgba(15,23,42,0.82) 0%, rgba(15,23,42,0) 100%); }}
.vig-b {{ position: absolute; inset: auto 0 0 0; height: 640px; background: linear-gradient(0deg, rgba(15,23,42,0.95) 0%, rgba(15,23,42,0.72) 55%, rgba(15,23,42,0) 100%); }}
.frame {{ position: absolute; top: 40px; left: 40px; right: 40px; bottom: 44px; border: 1px solid rgba(248,250,252,0.28); pointer-events: none; }}
.top {{ position: absolute; top: 64px; left: 68px; right: 68px; display: flex; justify-content: space-between; align-items: center; }}
.lockup {{ display: flex; align-items: center; gap: 12px; }}
.lockup img {{ width: 38px; height: 38px; border-radius: 50%; border: 1.5px solid rgba(255,255,255,0.65); }}
.bname {{ font-size: 18px; font-weight: 800; letter-spacing: 0.14em; color: #F8FAFC; text-transform: uppercase; }}
.bname span {{ font-weight: 300; color: #FDE68A; }}
.counter {{ font-size: 16px; font-weight: 700; letter-spacing: 0.24em; color: #F2A65A; }}
.card {{ position: absolute; bottom: 106px; left: 68px; right: 68px; }}
.badge {{ display: inline-block; font-size: 16px; font-weight: 700; letter-spacing: 0.26em; color: #F2A65A; text-transform: uppercase; margin-bottom: 14px; }}
.title {{ font-size: 48px; font-weight: 800; line-height: 1.12; color: #F8FAFC; letter-spacing: -0.015em; }}
.body {{ margin-top: 16px; font-size: 24px; font-weight: 400; line-height: 1.48; color: rgba(248,250,252,0.88); }}
.pill-bar {{ margin-top: 24px; display: inline-flex; align-items: center; gap: 12px; background: rgba(248,250,252,0.96); color: #1E293B; padding: 12px 22px; border-radius: 8px; font-size: 18px; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; border-left: 5px solid #D98A3C; }}
.foot {{ position: absolute; bottom: 58px; left: 68px; right: 68px; display: flex; justify-content: space-between; font-size: 14px; font-weight: 600; letter-spacing: 0.20em; color: rgba(248,250,252,0.72); text-transform: uppercase; }}
</style></head><body>
<div class="canvas">
  <img class="bg" src="file://{bg_img}" alt=""/>
  <div class="vig-t"></div>
  <div class="vig-b"></div>
  <div class="frame"></div>
  <div class="top">
    <div class="lockup"><img src="file://{logo_png}" alt=""/><div class="bname">DÚPLEX <span>LAS TONINAS</span></div></div>
    <div class="counter">{slide_idx:02d} / {total_slides:02d}</div>
  </div>
  <div class="card">
    <div class="badge">{html.escape(badge)}</div>
    <div class="title">{html.escape(title)}</div>
    <div class="body">{html.escape(body)}</div>
    <div class="pill-bar">{html.escape(highlight_pill)} →</div>
  </div>
  <div class="foot">
    <span>CALLE 12 Nº 495 · LAS TONINAS</span>
    <span style="text-transform:none;letter-spacing:0.08em;">{html.escape(web)}</span>
  </div>
</div></body></html>"""


def save_png_as_jpg(png_path, jpg_path, quality=94):
    from PIL import Image
    os.makedirs(os.path.dirname(os.path.abspath(jpg_path)), exist_ok=True)
    im = Image.open(png_path).convert("RGB")
    im.save(jpg_path, quality=quality, optimize=True)


def build_base_video_track(ffmpeg, scenes, out_raw_mp4, width=1080, height=1920):
    """
    Construye una pista de video limpia 1080x1920 30fps sin audio (-an) a partir de una lista de escenas:
      [{"path": "...", "start": 0.0, "duration": 3.5}, ...]
    Soporta tanto segmentos de video (.mp4/.mov) como imágenes (.jpg/.png) con zoom cinematográfico suave.
    """
    seg_files = []
    tmpdir = tempfile.mkdtemp(prefix="toninas_segs_")
    try:
        for i, sc in enumerate(scenes):
            p = sc["path"]
            dur = float(sc.get("duration", 4.0))
            start = float(sc.get("start", 0.0))
            ext = os.path.splitext(p)[1].lower()
            seg_out = os.path.join(tmpdir, f"seg_{i:02d}.mp4")

            if ext in {".jpg", ".jpeg", ".png", ".webp"}:
                frames = int(dur * 30)
                vf = (
                    f"scale={width*2}:{height*2}:force_original_aspect_ratio=increase,"
                    f"crop={width*2}:{height*2},"
                    f"zoompan=z='min(zoom+0.0006,1.10)':d={frames}:"
                    f"x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s={width}x{height}:fps=30,"
                    f"setsar=1,format=yuv420p"
                )
                cmd = [
                    ffmpeg, "-y", "-loop", "1", "-i", p,
                    "-vf", vf, "-t", f"{dur:.2f}", "-an",
                    "-c:v", "libx264", "-preset", "fast", "-crf", "18",
                    seg_out,
                ]
            else:
                vf = (
                    f"scale={width}:{height}:force_original_aspect_ratio=increase,"
                    f"crop={width}:{height},setsar=1,fps=30,format=yuv420p"
                )
                cmd = [
                    ffmpeg, "-y", "-ss", f"{start:.2f}", "-t", f"{dur:.2f}", "-i", p,
                    "-vf", vf, "-an",
                    "-c:v", "libx264", "-preset", "fast", "-crf", "18",
                    seg_out,
                ]
            subprocess.run(cmd, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
            seg_files.append((seg_out, dur))

        if len(seg_files) == 1:
            shutil.copyfile(seg_files[0][0], out_raw_mp4)
            return seg_files[0][1]

        # Concatenar con xfade suave de 0.45s entre escenas
        xfade_d = 0.45
        inputs = []
        for sf, _ in seg_files:
            inputs.extend(["-i", sf])

        filter_parts = []
        offset = seg_files[0][1] - xfade_d
        prev_label = "[0:v]"
        for i in range(1, len(seg_files)):
            next_label = f"[v{i}]" if i < len(seg_files) - 1 else "[vbase]"
            filter_parts.append(
                f"{prev_label}[{i}:v]xfade=transition=fade:duration={xfade_d:.2f}:offset={offset:.2f}{next_label}"
            )
            prev_label = next_label
            if i < len(seg_files) - 1:
                offset += seg_files[i][1] - xfade_d

        total_dur = sum(d for _, d in seg_files) - xfade_d * (len(seg_files) - 1)
        cmd = [
            ffmpeg, "-y", *inputs,
            "-filter_complex", ";".join(filter_parts),
            "-map", "[vbase]", "-an",
            "-c:v", "libx264", "-preset", "fast", "-crf", "18", "-pix_fmt", "yuv420p",
            out_raw_mp4,
        ]
        subprocess.run(cmd, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        return total_dur
    finally:
        shutil.rmtree(tmpdir, ignore_errors=True)


def compose_cinema_reel(
    cfg,
    scenes,
    out_mp4,
    edition,
    word,
    sub,
    desc,
    cta_main="RESERVAR →",
    cta_sub="100% Dueño Directo",
    foot_l="★ 4.8 GOOGLE MAPS",
    foot_r="4 DÚPLEX (6P) · 1 DEPTO (5P)",
    audio_path=None,
    audio_start=0.5,
):
    assert_product_fidelity(edition, word, sub, desc, cta_main, cta_sub, foot_l, foot_r)
    ffmpeg = cfg["herramientas_locales"]["ffmpeg"]
    chrome = cfg["herramientas_locales"]["chrome"]
    music = audio_path or cfg["herramientas_locales"]["audio_default"]
    width, height = 1080, 1920

    tmpdir = tempfile.mkdtemp(prefix="toninas_reel_")
    try:
        base_mp4 = os.path.join(tmpdir, "base_clean.mp4")
        total_dur = build_base_video_track(ffmpeg, scenes, base_mp4, width, height)

        l1_png = os.path.join(tmpdir, "l1.png")
        l2_png = os.path.join(tmpdir, "l2.png")
        l3_png = os.path.join(tmpdir, "l3.png")

        for l_key, l_out in [("layer1", l1_png), ("layer2", l2_png), ("layer3", l3_png)]:
            h_str = build_cinema_split_html(
                cfg, width, height, edition, word, sub, desc,
                cta_main=cta_main, cta_sub=cta_sub, foot_l=foot_l, foot_r=foot_r,
                bg_img=None, layer=l_key, mode="reel",
            )
            render_html_via_chrome(chrome, h_str, l_out, width, height, transparent=True)

        fade_out_st = max(1.0, total_dur - 1.15)
        fc = (
            "[0:v]format=rgba[bg];"
            "[1:v]format=rgba,fade=t=in:st=0.0:d=0.55:alpha=1[top];"
            "[2:v]format=rgba,fade=t=in:st=0.35:d=0.85:alpha=1[title];"
            "[3:v]format=rgba,fade=t=in:st=1.75:d=0.95:alpha=1[dock];"
            "[bg][top]overlay=0:0:shortest=1[v1];"
            "[v1][title]overlay=x=0:y='34*pow(1-min(1,max(0,(t-0.35)/0.90)),3)':shortest=1[v2];"
            "[v2][dock]overlay=x=0:y='28*pow(1-min(1,max(0,(t-1.75)/1.00)),3)':shortest=1,format=yuv420p[vout];"
            f"[4:a]afade=t=in:st=0:d=0.30,afade=t=out:st={fade_out_st:.2f}:d=1.10,"
            "loudnorm=I=-14:TP=-1.5:LRA=11[aout]"
        )

        os.makedirs(os.path.dirname(os.path.abspath(out_mp4)), exist_ok=True)
        cmd = [
            ffmpeg, "-y",
            "-i", base_mp4,
            "-loop", "1", "-framerate", "30", "-t", f"{total_dur:.2f}", "-i", l1_png,
            "-loop", "1", "-framerate", "30", "-t", f"{total_dur:.2f}", "-i", l2_png,
            "-loop", "1", "-framerate", "30", "-t", f"{total_dur:.2f}", "-i", l3_png,
            "-ss", f"{audio_start:.2f}", "-t", f"{total_dur:.2f}", "-i", music,
            "-filter_complex", fc,
            "-map", "[vout]", "-map", "[aout]",
            "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p",
            "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
            "-shortest", "-movflags", "+faststart",
            out_mp4,
        ]
        subprocess.run(cmd, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        print(f"OK Reel Cinema Split Poster generado: {out_mp4} ({width}x{height}, {total_dur:.1f}s)")
    finally:
        shutil.rmtree(tmpdir, ignore_errors=True)


def compose_static_poster(
    cfg,
    bg_img,
    out_path,
    edition,
    word,
    sub,
    desc,
    cta_main="FECHAS →",
    cta_sub="100% Dueño Directo",
    foot_l="★ 4.8 GOOGLE MAPS",
    foot_r="CALLE 12 Nº 495 · A 400M DEL MAR",
    mode="post",
):
    assert_product_fidelity(edition, word, sub, desc, cta_main, cta_sub, foot_l, foot_r)
    chrome = cfg["herramientas_locales"]["chrome"]
    width, height = (1280, 720) if mode == "miniatura" else (1080, 1350)
    h_str = build_cinema_split_html(
        cfg, width, height, edition, word, sub, desc,
        cta_main=cta_main, cta_sub=cta_sub, foot_l=foot_l, foot_r=foot_r,
        bg_img=os.path.abspath(bg_img), layer="all", mode=mode,
    )
    with tempfile.NamedTemporaryFile(suffix=".png", delete=False) as tf:
        tmp_png = tf.name
    try:
        render_html_via_chrome(chrome, h_str, tmp_png, width, height, transparent=False)
        if out_path.lower().endswith(".png"):
            os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)
            shutil.copyfile(tmp_png, out_path)
        else:
            save_png_as_jpg(tmp_png, out_path)
        print(f"OK {mode} Cinema Split Poster generado: {out_path} ({width}x{height})")
    finally:
        if os.path.exists(tmp_png):
            os.remove(tmp_png)


def compose_carousel(cfg, spec_path, out_dir):
    with open(spec_path, "r", encoding="utf-8") as f:
        spec = json.load(f)
    slides = spec["slides"]
    total = len(slides)
    chrome = cfg["herramientas_locales"]["chrome"]
    os.makedirs(out_dir, exist_ok=True)

    for idx, sl in enumerate(slides, start=1):
        out_jpg = os.path.join(out_dir, f"{idx:02d}-{sl.get('slug', f'slide-{idx}')}.jpg")
        kind = sl.get("kind", "interior")
        if kind in ("cover", "closing"):
            compose_static_poster(
                cfg,
                bg_img=sl["image"],
                out_path=out_jpg,
                edition=sl.get("edition", f"LAS TONINAS · {idx:02d}/{total:02d}"),
                word=sl["word"],
                sub=sl["sub"],
                desc=sl["desc"],
                cta_main=sl.get("cta_main", "RESERVAR →" if kind == "closing" else "DESLIZÁ →"),
                cta_sub=sl.get("cta_sub", "100% Dueño Directo"),
                foot_l=sl.get("foot_l", "★ 4.8 GOOGLE MAPS"),
                foot_r=sl.get("foot_r", "CALLE 12 Nº 495 · A 400M DEL MAR"),
                mode="post",
            )
        else:
            assert_product_fidelity(sl.get("badge"), sl.get("title"), sl.get("body"), sl.get("pill"))
            h_str = build_carousel_interior_slide_html(
                cfg,
                bg_img=os.path.abspath(sl["image"]),
                slide_idx=idx,
                total_slides=total,
                badge=sl["badge"],
                title=sl["title"],
                body=sl["body"],
                highlight_pill=sl.get("pill", "A 400m de las escolleras"),
            )
            with tempfile.NamedTemporaryFile(suffix=".png", delete=False) as tf:
                tmp_png = tf.name
            try:
                render_html_via_chrome(chrome, h_str, tmp_png, 1080, 1350, transparent=False)
                save_png_as_jpg(tmp_png, out_jpg)
                print(f"OK slide carrusel {idx:02d}/{total:02d}: {out_jpg}")
            finally:
                if os.path.exists(tmp_png):
                    os.remove(tmp_png)


def main():
    parser = argparse.ArgumentParser(description="Motor Audiovisual Dúplex Las Toninas — Cinema Split Poster")
    parser.add_argument("--formato", choices=["reel", "post", "carrusel", "miniatura"], required=True)
    parser.add_argument("--entrada", help="Ruta a video/imagen de entrada (o JSON de escenas para reel)")
    parser.add_argument("--spec", help="Ruta a JSON de especificación (para carrusel o reel multi-escena)")
    parser.add_argument("--salida", required=True, help="Ruta de salida (.mp4, .jpg o carpeta de carrusel)")
    parser.add_argument("--edicion", default="CALLE 12 Nº 495 · LAS TONINAS")
    parser.add_argument("--palabra", default="VERANO")
    parser.add_argument("--subtitulo", default="ALQUILER DUEÑO DIRECTO")
    parser.add_argument("--bajada", default="A 400m del mar · Parrilla individual · Espacio al frente")
    parser.add_argument("--cta-main", default="RESERVAR →")
    parser.add_argument("--cta-sub", default="100% Dueño Directo")
    parser.add_argument("--foot-l", default="★ 4.8 GOOGLE MAPS")
    parser.add_argument("--foot-r", default="4 DÚPLEX (6P) · 1 DEPTO (5P)")
    parser.add_argument("--inicio", type=float, default=0.0, help="Segundo inicial si la entrada es video")
    parser.add_argument("--duracion", type=float, default=12.0, help="Duración en segundos para reel de 1 entrada")
    parser.add_argument("--audio", default=None, help="Ruta opcional a pista de audio CC0/PD")
    args = parser.parse_args()

    cfg = load_config()

    if args.formato == "carrusel":
        if not args.spec:
            raise SystemExit("Para --formato carrusel debés indicar --spec ruta.json")
        compose_carousel(cfg, args.spec, args.salida)
    elif args.formato == "reel":
        if args.spec:
            with open(args.spec, "r", encoding="utf-8") as f:
                sp = json.load(f)
            compose_cinema_reel(
                cfg,
                scenes=sp["scenes"],
                out_mp4=args.salida,
                edition=sp.get("edition", args.edicion),
                word=sp.get("word", args.palabra),
                sub=sp.get("sub", args.subtitulo),
                desc=sp.get("desc", args.bajada),
                cta_main=sp.get("cta_main", args.cta_main),
                cta_sub=sp.get("cta_sub", args.cta_sub),
                foot_l=sp.get("foot_l", args.foot_l),
                foot_r=sp.get("foot_r", args.foot_r),
                audio_path=sp.get("audio", args.audio),
                audio_start=float(sp.get("audio_start", 0.5)),
            )
        else:
            if not args.entrada:
                raise SystemExit("Indicá --entrada o --spec para --formato reel")
            scenes = [{"path": os.path.abspath(args.entrada), "start": args.inicio, "duration": args.duracion}]
            compose_cinema_reel(
                cfg, scenes, args.salida,
                args.edicion, args.palabra, args.subtitulo, args.bajada,
                cta_main=args.cta_main, cta_sub=args.cta_sub,
                foot_l=args.foot_l, foot_r=args.foot_r,
                audio_path=args.audio,
            )
    elif args.formato in ("post", "miniatura"):
        if not args.entrada:
            raise SystemExit(f"Indicá --entrada para --formato {args.formato}")
        compose_static_poster(
            cfg, args.entrada, args.salida,
            args.edicion, args.palabra, args.subtitulo, args.bajada,
            cta_main=args.cta_main, cta_sub=args.cta_sub,
            foot_l=args.foot_l, foot_r=args.foot_r,
            mode=args.formato,
        )


if __name__ == "__main__":
    main()
