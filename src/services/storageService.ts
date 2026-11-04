import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

import { supabase } from '@/lib/supabase';

const BUCKET = 'notice-images';
const MAX_WIDTH = 1280; // plenty for a phone screen
const QUALITY = 0.7; // keeps most photos well under the bucket's 1 MB limit

/** Lets the user pick a photo, then shrinks it. Returns a local file URI, or null if they cancelled. */
export async function pickImage(): Promise<string | null> {
  const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
  if (result.canceled || !result.assets[0]) return null;
  const asset = result.assets[0];
  const context = ImageManipulator.manipulate(asset.uri);
  if (asset.width > MAX_WIDTH) context.resize({ width: MAX_WIDTH });
  const image = await context.renderAsync();
  const saved = await image.saveAsync({ compress: QUALITY, format: SaveFormat.JPEG });
  return saved.uri;
}

/** Uploads a picked image and returns its public URL. Lost & Found photos go into the student's own folder. */
export async function uploadNoticeImage(localUri: string, bucket = BUCKET, folder = ''): Promise<string> {
  const body = await fetch(localUri).then((r) => r.arrayBuffer());
  if (body.byteLength > 1024 * 1024) throw new Error('This photo is still larger than 1 MB. Please choose a smaller one.');
  const path = `${folder ? `${folder}/` : ''}${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  const { error } = await supabase.storage.from(bucket).upload(path, body, { contentType: 'image/jpeg', upsert: false });
  if (error) throw new Error(error.message);
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}
