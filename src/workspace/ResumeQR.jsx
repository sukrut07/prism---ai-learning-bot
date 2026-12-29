import React, { useState, useRef, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { ScanLine, Camera, ImageUp } from 'lucide-react';
import './qr.css';

export function ResumeCode({ url }) {
  const box = useRef(null);
  function save() {
    const svg = new XMLSerializer().serializeToString(box.current.querySelector('svg'));
    const a = document.createElement('a');
    a.download = 'prism-resume.svg';
    a.href = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  const local = ['127.0.0.1', 'localhost', '[::1]'].includes(new URL(url).hostname);
  return (
    <section className="resume-code" ref={box}>
      <QRCodeSVG
        value={url}
        level="M"
        size={186}
        marginSize={4}
        title="Learning résumé verification QR code"
      />
      <div>
        <h3>Scan to view my résumé</h3>
        <p>
          {local
            ? 'This link only works on this computer. Set RESUME_PUBLIC_URL to a phone-accessible PRISM origin.'
            : url.startsWith('http:')
              ? 'For trusted Wi-Fi only. Connect the phone to this network and scan with its camera. Use HTTPS for public sharing.'
              : 'Open the camera on your phone and scan the code. No sign-in required.'}
        </p>
        <button type="button" onClick={save}>
          Download QR code
        </button>
      </div>
    </section>
  );
}

export function ResumeScanner() {
  const [message, say] = useState(''),
    [active, setActive] = useState(false),
    [result, setResult] = useState('');
  const video = useRef(null),
    stream = useRef(null),
    generation = useRef(0);
  function stop() {
    generation.current++;
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = null;
    setActive(false);
  }
  useEffect(
    () => () => {
      generation.current++;
      stream.current?.getTracks().forEach((track) => track.stop());
    },
    [],
  );
  async function read(source, w, h, ticket) {
    const { default: decode } = await import('jsqr');
    if (ticket !== generation.current || !w || !h) return false;
    const canvas = document.createElement('canvas'),
      scale = Math.min(1, 1100 / Math.max(w, h));
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const qr = decode(pixels.data, pixels.width, pixels.height);
    if (!qr) return false;
    stop();
    // Resolve only a PRISM verification token on this installation. Never visit a scanned host.
    const match = qr.data.match(/^https?:\/\/[^/?#]+(\/api\/(?:career|launchpad)\/verify\/[A-Za-z0-9_-]{43})$/);
    if (!match) {
      say('This is not a PRISM résumé QR code.');
      return true;
    }
    setResult(match[1]);
    say('Résumé detected. Open it here to check its current status.');
    return true;
  }
  async function upload(event) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    stop();
    setResult('');
    say('Reading image…');
    const ticket = generation.current;
    let image;
    try {
      if (file.size > 12000000) throw Error();
      image = await createImageBitmap(file);
      if (!(await read(image, image.width, image.height, ticket)) && generation.current === ticket)
        say('No QR found. Try a clear photo of the entire square.');
    } catch {
      if (ticket === generation.current) say('Choose a PNG or JPEG under 12 MB.');
    } finally {
      image?.close();
    }
  }
  async function camera() {
    stop();
    setResult('');
    setActive(true);
    say('Allow camera access, then point it at a résumé QR.');
    const ticket = generation.current;
    try {
      const feed = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      if (ticket !== generation.current) {
        feed.getTracks().forEach((t) => t.stop());
        return;
      }
      stream.current = feed;
      const v = video.current;
      v.srcObject = feed;
      await v.play();
      while (ticket === generation.current) {
        if (await read(v, v.videoWidth, v.videoHeight, ticket)) break;
        await new Promise((resolve) => setTimeout(resolve, 240));
      }
    } catch {
      if (ticket === generation.current) {
        stop();
        say('Camera unavailable. Use HTTPS or upload a photo instead.');
      }
    }
  }
  return (
    <details
      className="scan-resume"
      onToggle={(e) => {
        if (!e.currentTarget.open) stop();
      }}
    >
      <summary>
        <ScanLine size={18} /> Scan a résumé
      </summary>
      <p>Read a PRISM code on this device. Images stay in the browser.</p>
      <div className="scan-actions">
        <button
          type="button"
          onClick={
            active
              ? () => {
                  stop();
                  say('Camera stopped.');
                }
              : camera
          }
        >
          <Camera size={16} /> {active ? 'Stop camera' : 'Use camera'}
        </button>
        <label>
          <ImageUp size={16} /> Upload QR photo
          <input type="file" accept="image/png,image/jpeg,image/webp" onChange={upload} />
        </label>
      </div>
      <video hidden={!active} muted playsInline ref={video} />
      <p aria-live="polite">{message}</p>
      {result && (
        <a href={result} target="_blank" rel="noreferrer">
          Open verified record ↗
        </a>
      )}
    </details>
  );
}
