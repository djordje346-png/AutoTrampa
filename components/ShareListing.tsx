'use client';

import { useCallback, useEffect, useState } from 'react';
import { Copy, Download, Share2 } from 'lucide-react';
import { createPortal } from 'react-dom';
import { toast } from '@/lib/toast';
import { BottomSheet } from '@/components/BottomSheet';
import { renderShareImage, shareText, shareTitle, wishLine, type ShareCar } from '@/lib/share-card';

/** A picture and ready-made text the owner can post in a Facebook swap group. */
export function ShareListing({ car, className, label = 'Podeli u Facebook grupe' }: { car: ShareCar; className: string; label?: string }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [failed, setFailed] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  // Built before the tap on "Podeli": the share sheet only opens straight from a tap.
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    let url = '';
    setFile(null);
    setPreview('');
    setFailed(false);
    void (async () => {
      const wishes = await wishLine(car.id);
      if (cancelled) return;
      setText(shareText(car, `${window.location.origin}/car/${car.id}`, wishes));
      const blob = await renderShareImage(car, wishes);
      if (cancelled) return;
      if (!blob) { setFailed(true); return; }
      url = URL.createObjectURL(blob);
      setPreview(url);
      setFile(new File([blob], 'autotrampa-oglas.jpg', { type: 'image/jpeg' }));
    })();
    return () => { cancelled = true; if (url) URL.revokeObjectURL(url); };
  }, [open, car]);

  async function copyText(message = 'Tekst je kopiran.') {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(message);
    } catch {
      toast.error('Kopiranje nije uspelo. Označi tekst i kopiraj ga ručno.');
    }
  }

  function download() {
    const link = document.createElement('a');
    link.href = preview;
    link.download = 'autotrampa-oglas.jpg';
    link.click();
  }

  async function share() {
    if (!file) return;
    if (!navigator.canShare?.({ files: [file] })) {
      download();
      await copyText('Slika je sačuvana, a tekst kopiran.');
      return;
    }
    // Facebook drops the text of a shared picture, so it also goes on the clipboard.
    void copyText('Tekst je kopiran. Nalepi ga uz sliku.');
    try {
      await navigator.share({ files: [file], title: shareTitle(car) });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) toast.error('Deljenje nije uspelo. Sačuvaj sliku pa je dodaj ručno.');
    }
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>
        <Share2 size={16} className="shrink-0" aria-hidden="true" />{label}
      </button>
      {/* Portal: a transformed card would otherwise trap the fixed sheet inside itself. */}
      {open && createPortal(<BottomSheet open={open} onClose={close} title="Podeli u Facebook grupe">
        {preview
          ? <img src={preview} alt="Slika oglasa za deljenje" className="mx-auto max-h-[38vh] w-auto rounded-lg border border-surface" />
          : <p role="status" className="rounded-lg border border-surface bg-elevated p-6 text-center text-sm text-app-secondary">{failed ? 'Slika nije mogla da se napravi. Tekst i dalje možeš da kopiraš.' : 'Pravim sliku…'}</p>}
        {text && <pre className="mt-3 whitespace-pre-wrap break-words rounded-lg border border-surface bg-elevated p-3 font-sans text-[14px] leading-relaxed text-app-secondary">{text}</pre>}
        <button type="button" onClick={() => void share()} disabled={!file} className="btn-primary text-[16px] mt-4 min-h-[48px] w-full disabled:opacity-60"><Share2 size={17} aria-hidden="true" />Podeli</button>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button type="button" onClick={() => void copyText()} disabled={!text} className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-surface bg-elevated text-[14px] font-semibold text-app-secondary disabled:opacity-60"><Copy size={15} aria-hidden="true" />Kopiraj tekst</button>
          <button type="button" onClick={download} disabled={!file} className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-surface bg-elevated text-[14px] font-semibold text-app-secondary disabled:opacity-60"><Download size={15} aria-hidden="true" />Sačuvaj sliku</button>
        </div>
      </BottomSheet>, document.body)}
    </>
  );
}
