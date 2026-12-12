from io import BytesIO
from pathlib import Path
from tempfile import TemporaryDirectory
import shutil
import subprocess
import textwrap
from fastapi import HTTPException
from PIL import Image,ImageDraw,ImageFont
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import SimpleDocTemplate,Paragraph,Spacer
from xml.sax.saxutils import escape

def pdf(title,sections):
    output=BytesIO()
    styles=getSampleStyleSheet()
    story=[Paragraph(escape(title),styles["Title"])]
    for section in sections:
        story.extend([Spacer(1,14),Paragraph(escape(section["heading"]),styles["Heading2"]),
                      Paragraph(escape(section["text"]).replace("\n","<br/>"),styles["BodyText"])])
    SimpleDocTemplate(output,pagesize=A4).build(story)
    return output.getvalue()

def render_slide(title,section):
    image=Image.new("RGB",(960,540),"#f8f6ef")
    draw=ImageDraw.Draw(image)
    draw.rectangle((40,36,920,506),outline="#1a191d",width=3)
    draw.rectangle((40,36,920,88),fill="#d7c8fa",outline="#1a191d",width=3)
    draw.text((60,51),title[:60],font=ImageFont.load_default(size=20),fill="#161616")
    draw.multiline_text((60,110),"\n".join(textwrap.wrap(section["heading"],45)[:2]),font=ImageFont.load_default(size=32),fill="#161616")
    body="\n".join(textwrap.wrap(section["text"],74)[:10])
    draw.multiline_text((60,208),body,font=ImageFont.load_default(size=21),spacing=6,fill="#212121")
    return image

def render_media(title,sections,video):
    ffmpeg=shutil.which("ffmpeg")
    speaker=shutil.which("espeak-ng") or shutil.which("say")
    if not ffmpeg or not speaker:
        raise HTTPException(503,"Audio and video rendering require FFmpeg and eSpeak NG or macOS speech.")
    if len(sections)>8 or sum(len(s["text"])+len(s["heading"]) for s in sections)>6000:
        raise HTTPException(422,"Shorten the overview to eight sections and 6,000 characters before rendering.")
    with TemporaryDirectory() as tmp:
        work=Path(tmp)
        def run(args):
            try:
                subprocess.run(args,cwd=work,stdin=subprocess.DEVNULL,stdout=subprocess.DEVNULL,
                               stderr=subprocess.PIPE,timeout=75,check=True)
            except (subprocess.CalledProcessError,subprocess.TimeoutExpired) as exc:
                raise HTTPException(503,"Narration or video rendering failed on this host.") from exc
        names=[]
        for i,section in enumerate(sections):
            (work/"narration.txt").write_text(section["heading"]+". "+section["text"])
            if Path(speaker).name=="say":
                run([speaker,"-f","narration.txt","-o","speech.aiff"])
                audio="speech.aiff"
            else:
                run([speaker,"-f","narration.txt","-w","speech.wav"])
                audio="speech.wav"
            args=[ffmpeg,"-nostdin","-y","-loglevel","error"]
            if video:
                render_slide(title,section).save(work/"frame.png")
                name=f"part{i}.mp4"
                run(args+["-loop","1","-framerate","5","-i","frame.png","-i",audio,"-shortest","-c:v","libx264",
                          "-preset","ultrafast","-pix_fmt","yuv420p","-c:a","aac","-ar","44100",name])
            else:
                name=f"part{i}.wav"
                run(args+["-i",audio,"-ar","22050","-ac","1",name])
            names.append(name)
        (work/"parts.txt").write_text("\n".join(f"file '{n}'" for n in names))
        out="overview.mp4" if video else "overview.wav"
        run([ffmpeg,"-nostdin","-y","-loglevel","error","-f","concat","-safe","1","-i","parts.txt","-c","copy",out])
        return (work/out).read_bytes()
