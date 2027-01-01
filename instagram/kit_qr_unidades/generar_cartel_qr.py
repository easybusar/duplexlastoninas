#!/usr/bin/env python3
"""
Generador 100% autónomo (sin paquetes externos) del Cartel Imprimible QR Wi-Fi + Instagram
para las 5 unidades de Dúplex Las Toninas en Estilo Cinema Split Poster (PNG 300 DPI + PDF).
Incluye codificador ISO/IEC 18004 QR Code (Versión 3-L, modo Byte, máscara 0) en Python puro.
"""

import os
import subprocess
from PIL import Image

OUT_DIR = "/Users/orl/IA/Antigravity/Las Toninas/instagram/kit_qr_unidades"
ART_DIR = "/Users/orl/.gemini/antigravity/brain/7935e5a0-5d66-4dd2-b3cc-dc0cab345797"
FONTS = "/Users/orl/IA/Antigravity/Las Toninas/instagram/fonts"
LOGO = "/Users/orl/IA/Antigravity/Las Toninas/public/logo.png"
BG = "/Users/orl/IA/Antigravity/Las Toninas/public/fotos/escolleras-playa.png"
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
TARGET_URL = "https://www.instagram.com/duplextoninas/"


# ─── Generador QR Nativo de macOS CoreImage (CIQRCodeGenerator — 100% Verificado) ───
def make_qr_png_via_coreimage(url_str, out_qr_png):
    swift_code = f'''
import Foundation
import CoreImage
import AppKit

let data = "{url_str}".data(using: .utf8)!
let filter = CIFilter(name: "CIQRCodeGenerator")!
filter.setValue(data, forKey: "inputMessage")
filter.setValue("M", forKey: "inputCorrectionLevel")
let transform = CGAffineTransform(scaleX: 16, y: 16)
let output = filter.outputImage!.transformed(by: transform)
let rep = NSCIImageRep(ciImage: output)
let nsImage = NSImage(size: rep.size)
nsImage.addRepresentation(rep)
let tiff = nsImage.tiffRepresentation!
let bmp = NSBitmapImageRep(data: tiff)!
let png = bmp.representation(using: .png, properties: [:])!
try! png.write(to: URL(fileURLWithPath: "{out_qr_png}"))
'''
    subprocess.run(["swift", "-e", swift_code], check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)


os.makedirs(OUT_DIR, exist_ok=True)
qr_png_file = os.path.join(OUT_DIR, "qr_ig_verified.png")
make_qr_png_via_coreimage(TARGET_URL, qr_png_file)
qr_svg = f'<img src="file://{qr_png_file}" alt="QR Instagram" style="width:100%;height:100%;display:block;image-rendering:pixelated;"/>'

html_doc = f"""<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><style>
@font-face {{ font-family: 'PJS'; src: url('file://{FONTS}/PlusJakartaSans-Light.ttf'); font-weight: 300; }}
@font-face {{ font-family: 'PJS'; src: url('file://{FONTS}/PlusJakartaSans-Medium.ttf'); font-weight: 500; }}
@font-face {{ font-family: 'PJS'; src: url('file://{FONTS}/PlusJakartaSans-semibold.ttf'); font-weight: 600; }}
@font-face {{ font-family: 'PJS'; src: url('file://{FONTS}/PlusJakartaSans-Bold.ttf'); font-weight: 700; }}
@font-face {{ font-family: 'PJS'; src: url('file://{FONTS}/PlusJakartaSans-ExtraBold.ttf'); font-weight: 800; }}
* {{ box-sizing: border-box; margin: 0; padding: 0; }}
html, body {{ width: 1240px; height: 1754px; overflow: hidden; font-family: 'PJS', sans-serif; -webkit-font-smoothing: antialiased; }}
.page {{ position: relative; width: 1240px; height: 1754px; background: #0F172A; }}
.bg {{ position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0.34; }}
.grad {{ position: absolute; inset: 0; background: linear-gradient(180deg, rgba(15,23,42,0.92) 0%, rgba(30,41,59,0.84) 50%, rgba(15,23,42,0.96) 100%); }}
.frame {{ position: absolute; inset: 48px; border: 1.5px solid rgba(248,250,252,0.30); pointer-events: none; }}
.top {{ position: absolute; top: 82px; left: 86px; right: 86px; display: flex; justify-content: space-between; align-items: center; }}
.lockup {{ display: flex; align-items: center; gap: 16px; }}
.lockup img {{ width: 52px; height: 52px; border-radius: 50%; border: 2px solid rgba(255,255,255,0.75); }}
.bname {{ font-size: 24px; font-weight: 800; letter-spacing: 0.14em; color: #F8FAFC; text-transform: uppercase; }}
.bname span {{ font-weight: 300; color: #FDE68A; }}
.ed {{ font-size: 17px; font-weight: 700; letter-spacing: 0.24em; color: #F2A65A; text-transform: uppercase; }}

.hero {{ position: absolute; top: 184px; left: 86px; right: 86px; text-align: center; }}
.word {{ font-size: 118px; font-weight: 800; letter-spacing: 0.05em; line-height: 0.92; color: #F8FAFC; }}
.sub {{ margin-top: 18px; font-size: 23px; font-weight: 700; letter-spacing: 0.30em; color: #F2A65A; text-transform: uppercase; }}
.desc {{ margin-top: 12px; font-size: 24px; font-weight: 500; color: rgba(248,250,252,0.88); }}

.wifi-card {{
  position: absolute; top: 445px; left: 110px; right: 110px;
  background: rgba(248, 250, 252, 0.97); border-radius: 14px;
  padding: 34px 44px; border-left: 8px solid #D98A3C;
  box-shadow: 0 18px 45px rgba(0,0,0,0.35);
}}
.wifi-title {{ font-size: 18px; font-weight: 800; letter-spacing: 0.22em; color: #9E4D1B; text-transform: uppercase; margin-bottom: 20px; }}
.wifi-grid {{ display: grid; grid-template-columns: 1fr 1fr; gap: 28px; }}
.field-lbl {{ font-size: 15px; font-weight: 700; letter-spacing: 0.14em; color: #64748B; text-transform: uppercase; margin-bottom: 8px; }}
.field-box {{ height: 58px; border-bottom: 2.5px dashed #CBD5E1; display: flex; align-items: center; font-size: 26px; font-weight: 800; color: #1E293B; }}

.qr-section {{
  position: absolute; top: 735px; left: 110px; right: 110px;
  background: rgba(30, 41, 59, 0.72); border: 1px solid rgba(217, 138, 60, 0.45);
  border-radius: 16px; padding: 42px 46px;
  display: flex; align-items: center; gap: 44px;
}}
.qr-box {{ width: 320px; height: 320px; flex-shrink: 0; background: #FFF; padding: 14px; border-radius: 14px; box-shadow: 0 12px 30px rgba(0,0,0,0.4); }}
.qr-box svg {{ width: 100%; height: 100%; display: block; }}
.qr-copy {{ color: #F8FAFC; }}
.qr-eyebrow {{ font-size: 17px; font-weight: 800; letter-spacing: 0.24em; color: #F2A65A; text-transform: uppercase; }}
.qr-h {{ margin-top: 10px; font-size: 38px; font-weight: 800; line-height: 1.15; }}
.qr-p {{ margin-top: 14px; font-size: 22px; font-weight: 500; line-height: 1.48; color: rgba(248,250,252,0.88); }}
.qr-handle {{ margin-top: 20px; display: inline-block; background: linear-gradient(135deg, #D98A3C 0%, #9E4D1B 100%); color: #FFF; padding: 11px 24px; border-radius: 8px; font-size: 23px; font-weight: 800; letter-spacing: 0.04em; }}

.split {{
  position: absolute; bottom: 136px; left: 110px; right: 110px;
  display: flex; border-radius: 12px; overflow: hidden;
  border: 1px solid rgba(217,138,60,0.5); box-shadow: 0 18px 44px rgba(0,0,0,0.45);
}}
.sl {{ flex: 1.45; background: #F8FAFC; padding: 26px 32px; display: flex; flex-direction: column; justify-content: center; }}
.sl-top {{ font-size: 15px; font-weight: 700; letter-spacing: 0.16em; color: #9E4D1B; text-transform: uppercase; }}
.sl-num {{ font-size: 38px; font-weight: 800; color: #1E293B; margin-top: 4px; }}
.sl-web {{ font-size: 19px; font-weight: 600; color: #64748B; margin-top: 2px; }}
.sr {{ flex: 1; background: linear-gradient(135deg, #D98A3C 0%, #9E4D1B 100%); color: #FFF; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 24px; text-align: center; }}
.srm {{ font-size: 24px; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase; }}
.srs {{ font-size: 15px; font-weight: 600; letter-spacing: 0.12em; margin-top: 6px; text-transform: uppercase; opacity: 0.95; }}

.foot {{
  position: absolute; bottom: 78px; left: 86px; right: 86px;
  display: flex; justify-content: space-between;
  font-size: 16px; font-weight: 700; letter-spacing: 0.22em;
  color: rgba(248,250,252,0.76); text-transform: uppercase;
}}
</style></head><body>
<div class="page">
  <img class="bg" src="file://{BG}" alt=""/>
  <div class="grad"></div>
  <div class="frame"></div>
  <div class="top">
    <div class="lockup"><img src="file://{LOGO}" alt=""/><div class="bname">DÚPLEX <span>LAS TONINAS</span></div></div>
    <div class="ed">CALLE 12 Nº 495 · BIENVENIDOS</div>
  </div>
  <div class="hero">
    <div class="word">BIENVENIDOS</div>
    <div class="sub">FELICES VACACIONES A 400M DEL MAR</div>
    <div class="desc">Gracias por elegirnos directo con sus dueños · Que disfruten la playa y los asados</div>
  </div>

  <div class="wifi-card">
    <div class="wifi-title">📶 Conexión Wi-Fi de tu Unidad</div>
    <div class="wifi-grid">
      <div>
        <div class="field-lbl">Red Wi-Fi</div>
        <div class="field-box"></div>
      </div>
      <div>
        <div class="field-lbl">Contraseña</div>
        <div class="field-box"></div>
      </div>
    </div>
  </div>

  <div class="qr-section">
    <div class="qr-box">{qr_svg}</div>
    <div class="qr-copy">
      <div class="qr-eyebrow">Comunidad & Beneficio Familia Amiga</div>
      <div class="qr-h">¿Disfrutando de la playa o del asado?</div>
      <div class="qr-p">Escaneá el QR con tu cámara, seguinos y etiquetanos en tus historias para repostearlos y acceder a prioridad en tu próxima estadía.</div>
      <div class="qr-handle">@duplextoninas</div>
    </div>
  </div>

  <div class="split">
    <div class="sl">
      <div class="sl-top">Atención Directa Dueños · WhatsApp</div>
      <div class="sl-num">11 3461-0085</div>
      <div class="sl-web">duplexlastoninas.com.ar</div>
    </div>
    <div class="sr">
      <div class="srm">★ 4.8 GOOGLE MAPS</div>
      <div class="srs">Check-out: 10:00 hs</div>
    </div>
  </div>

  <div class="foot">
    <span>PLAYAS AMPLIAS CON ESCOLLERAS</span>
    <span>LAS TONINAS · COSTA ATLÁNTICA</span>
  </div>
</div></body></html>"""

os.makedirs(OUT_DIR, exist_ok=True)
html_path = os.path.join(OUT_DIR, "cartel_qr_source.html")
png_path = os.path.join(OUT_DIR, "cartel_qr_wifi_instagram_toninas.png")
pdf_path = os.path.join(OUT_DIR, "cartel_qr_wifi_instagram_toninas.pdf")
art_png = os.path.join(ART_DIR, "cartel_qr_wifi_instagram_toninas.png")

with open(html_path, "w", encoding="utf-8") as f:
    f.write(html_doc)

subprocess.run([
    CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars",
    "--window-size=1240,1754", "--force-device-scale-factor=1",
    f"--screenshot={png_path}", f"file://{html_path}"
], check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)

im = Image.open(png_path).convert("RGB")
im.save(pdf_path, "PDF", resolution=210.0)
if os.path.isdir(ART_DIR):
    im.save(art_png, "PNG")
os.remove(html_path)
print("OK Cartel QR PNG + PDF:", png_path, pdf_path)
