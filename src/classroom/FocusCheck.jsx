import React, { useEffect, useRef, useState } from 'react';

export default function FocusCheck({ active, onReset }) {
  const [enabled, toggle] = useState(false),
    [status, setStatus] = useState(''),
    [left, count] = useState(null);
  const reset = useRef(onReset),
    watch = useRef(active);
  reset.current = onReset;
  watch.current = active;
  useEffect(() => {
    if (!enabled) return;
    let cancelled = false,
      stream,
      detector,
      timer,
      away = null;
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    function stop() {
      clearInterval(timer);
      stream?.getTracks().forEach((t) => t.stop());
      video.srcObject = null;
      detector?.close();
      detector = null;
    }
    function fail() {
      if (!cancelled) {
        setStatus('Camera unavailable. Continue without the camera or retry.');
        toggle(false);
        count(null);
      }
    }
    async function start() {
      setStatus('Starting local camera check…');
      stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 320, height: 240 },
        audio: false,
      });
      if (cancelled) return stop();
      stream.getVideoTracks()[0].onended = fail;
      video.srcObject = stream;
      await video.play();
      const { createDetector, facingCamera } = await import('./vision');
      if (cancelled) return;
      detector = await createDetector();
      if (cancelled) return stop();
      function sample() {
        try {
          const missing = watch.current && (document.hidden || !facingCamera(detector, video));
          if (!missing) {
            away = null;
            count(null);
            setStatus(watch.current ? 'Face in view' : 'Camera ready');
            return;
          }
          away ??= Date.now();
          const remaining = Math.ceil(10 - (Date.now() - away) / 1000);
          count(remaining);
          setStatus('Face out of view or tab hidden');
          if (remaining <= 0) {
            away = null;
            count(null);
            reset.current();
          }
        } catch {
          fail();
        }
      }
      timer = setInterval(sample, 400);
    }
    start().catch(fail);
    return () => {
      cancelled = true;
      stop();
    };
  }, [enabled]);
  return (
    <div className="camera-check">
      <button
        type="button"
        className="secondary"
        aria-pressed={enabled}
        onClick={() => {
          toggle(!enabled);
          count(null);
          setStatus('');
        }}
      >
        {enabled ? 'Stop camera' : 'Enable focus camera'}
      </button>
      <small>
        Optional. Face position is estimated locally and can be wrong. Ten continuous seconds out of view or
        in a hidden tab restart this segment or quiz. No images or camera results are saved or sent.
      </small>
      <output data-warning={left !== null}>
        {status}
        {left !== null && ' · Restart in ' + left + 's'}
      </output>
    </div>
  );
}
