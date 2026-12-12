import base64
import json
import shutil
import subprocess
from io import BytesIO
from pathlib import Path
from tempfile import TemporaryDirectory
from fastapi import HTTPException
from PIL import Image

def image_text(raw):
    command=shutil.which("tesseract")
    if not command:
        raise HTTPException(503,"Image OCR requires Tesseract on the server.")
    try:
        with Image.open(BytesIO(raw)) as im:
            if im.width*im.height>12_000_000 or im.format not in ("JPEG","PNG","WEBP"):
                raise ValueError()
            with TemporaryDirectory() as tmp:
                path=Path(tmp)/"page.png"
                im.convert("RGB").save(path)
                run=subprocess.run([command,str(path),"stdout"],capture_output=True,timeout=30,check=True)
                return run.stdout.decode().strip()
    except (OSError,ValueError,subprocess.SubprocessError,Image.DecompressionBombError) as exc:
        raise HTTPException(422,"Cannot read this image. Use a legible PNG, JPEG or WebP under 12 megapixels.") from exc

def audio_text(raw,ext):
    from .tools import gemini
    wave=raw[:4]==b"RIFF" and raw[8:12]==b"WAVE"
    if ext==".wav" and not wave or ext==".mp3" and not (raw.startswith(b"ID3") or raw[:1]==b"\xff"):
        raise HTTPException(422,"Audio type does not match its contents.")
    data=gemini({"contents":[{"parts":[{"text":"Transcribe this academic recording verbatim. Return JSON with transcript as a string."},
        {"inlineData":{"mimeType":"audio/wav" if wave else "audio/mpeg","data":base64.b64encode(raw).decode()}}]}],
        "generationConfig":{"responseMimeType":"application/json"}})
    try:
        text=json.loads(data["candidates"][0]["content"]["parts"][0]["text"])["transcript"]
        if not isinstance(text,str) or not text.strip():
            raise ValueError()
        return text
    except (KeyError,IndexError,TypeError,ValueError) as exc:
        raise HTTPException(502,"The provider returned no usable transcript.") from exc
