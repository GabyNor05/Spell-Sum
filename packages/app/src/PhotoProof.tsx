import { useEffect, useRef, useState } from 'react';
import { useQuest } from './AppContext';
import { Icon } from './components/art';
import { savePhotoBlob, shrinkPhoto } from './services/photos';
import { store, uid } from './services/store';

/**
 * "Show me what you wrote": the child takes a photo of the page in their book.
 * Saves it for the tutor. The step only finishes once a photo is saved.
 */
export function PhotoCapture({ label, prompt, onSaved }: { label: string; prompt: string; onSaved: (photoId: string) => void }) {
  const q = useQuest();
  const input = useRef<HTMLInputElement>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!blob) return;
    const u = URL.createObjectURL(blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [blob]);

  async function picked(f: File | undefined) {
    if (!f) return;
    setErr('');
    setBlob(await shrinkPhoto(f));
  }

  async function save() {
    if (!blob || busy) return;
    setBusy(true);
    try {
      const id = uid();
      await savePhotoBlob(id, blob);
      store.addPhoto({ id, learnerId: q.learner.id, label, prompt, t: Date.now(), hwId: q.hwCtx?.hwId, taskId: q.hwCtx?.taskId });
      q.confetti();
      q.addStars(2);
      onSaved(id);
    } catch {
      setErr("Couldn't save the photo on this device. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function share() {
    if (!blob) return;
    const file = new File([blob], `${q.learner.name}-${label}.jpg`, { type: 'image/jpeg' });
    try {
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: `${q.learner.name}: ${label}` });
      else q.toast("Sharing isn't available here. Your tutor can see the photo in the app.");
    } catch {
      /* cancelled */
    }
  }

  return (
    <div className="photo">
      <input
        ref={input}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={(e) => {
          void picked(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      {!blob ? (
        <>
          <p className="photohint">Put your book flat, then take a photo of what you wrote.</p>
          <button className="btn sun big camerabtn" onClick={() => input.current?.click()}>
            <Icon name="book" size={28} /> Take a photo
          </button>
        </>
      ) : (
        <>
          <img className="photoprev" src={url} alt="Your page" />
          <div className="row">
            <button className="btn lime" onClick={save} disabled={busy}>
              <Icon name="check" size={22} /> {busy ? 'Saving…' : 'Send to my tutor'}
            </button>
            <button className="btn plain" onClick={() => input.current?.click()} disabled={busy}>
              Take it again
            </button>
          </div>
          {'share' in navigator && (
            <button className="btn plain sm" onClick={share}>
              Also send on WhatsApp
            </button>
          )}
        </>
      )}
      {err && <p className="small bad">{err}</p>}
    </div>
  );
}
