'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';

// Supabase Storage bucket that holds event images (must be created as a PUBLIC bucket).
const BUCKET = 'event-images';
const MAX_MB = 5;

/** Uploads the file to Supabase Storage and returns its public URL. */
export async function uploadEventImage(file: File): Promise<string> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
  const path = `${user?.id ?? 'anon'}/${crypto.randomUUID()}.${ext || 'jpg'}`;

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, { contentType: file.type, cacheControl: '3600' });
  if (error) throw new Error(`Image upload failed: ${error.message}`);

  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

export default function EventImageField({
  file,
  onFileChange,
  existingUrl,
  onError,
}: {
  file: File | null;
  onFileChange: (f: File | null) => void;
  existingUrl?: string | null;
  onError?: (message: string) => void;
}) {
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function pick(f: File | undefined) {
    if (!f) return;
    if (!f.type.startsWith('image/')) return onError?.('Please choose an image file (JPG, PNG or WebP).');
    if (f.size > MAX_MB * 1024 * 1024) return onError?.(`Image must be ${MAX_MB} MB or smaller.`);
    onFileChange(f);
  }

  const shown = preview ?? existingUrl ?? null;

  return (
    <div>
      {shown ? (
        <div className="relative overflow-hidden rounded-2xl border-[1.5px] border-night">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={shown} alt="Event cover preview" className="h-48 w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
          <div className="absolute bottom-3 right-3 flex gap-2">
            <label className="cursor-pointer rounded-full bg-white px-4 py-2 text-xs font-bold">
              Change
              <input type="file" accept="image/*" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
            </label>
            {file && (
              <button
                type="button"
                onClick={() => onFileChange(null)}
                className="rounded-full bg-night px-4 py-2 text-xs font-bold text-white"
              >
                Remove
              </button>
            )}
          </div>
        </div>
      ) : (
        <label className="flex h-32 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border-[1.5px] border-dashed border-night text-sm hover:bg-oat">
          <span className="font-bold">Click to upload a cover image</span>
          <span className="text-xs text-night/60">JPG, PNG or WebP · up to {MAX_MB} MB</span>
          <input type="file" accept="image/*" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
        </label>
      )}
    </div>
  );
}
