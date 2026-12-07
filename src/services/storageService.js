import { requireSupabase } from '../lib/supabaseClient';

const BUCKET_MIME_RULES = {
  'product-media': ['image/jpeg', 'image/png', 'image/webp', 'image/avif'],
  'site-assets': ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'],
};

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

export async function uploadImageAsset(file, bucket = 'product-media', folder = 'general') {
  if (!file) throw new Error('No file selected.');
  const allowed = BUCKET_MIME_RULES[bucket] || BUCKET_MIME_RULES['product-media'];
  if (!allowed.includes(file.type)) {
    throw new Error(`Unsupported file type (${file.type}). Allowed: ${allowed.join(', ')}`);
  }
  if (file.size > MAX_BYTES) {
    throw new Error('File exceeds the 5 MB upload limit.');
  }

  const sb = requireSupabase();
  const ext = (file.name.split('.').pop() || 'png').toLowerCase().replace(/[^a-z0-9]/g, '');
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const { error: uploadError } = await sb.storage.from(bucket).upload(path, file, {
    cacheControl: '3600',
    upsert: false,
  });

  if (uploadError) throw new Error(uploadError.message);

  const { data } = sb.storage.from(bucket).getPublicUrl(path);
  return {
    publicUrl: data.publicUrl,
    storagePath: path,
  };
}

export async function deleteImageAsset(bucket, storagePath) {
  if (!storagePath) return;
  const sb = requireSupabase();
  await sb.storage.from(bucket).remove([storagePath]);
}
