// Run: npm run club:accounts                    creates a login for every club that has none
//      npm run club:accounts -- --reset ALANKAR@CLUB   new president: fresh login, old one stops working
//
// Writes the access sheet private/club-access.csv (opens in Excel; private/ is gitignored).
// Needs the service key in .env.admin.local (gitignored, never loaded by the app):
//   SUPABASE_SERVICE_ROLE_KEY=sb_secret_...   (Supabase > Project Settings > API Keys > Secret key)
import { createClient } from '@supabase/supabase-js';
import { randomInt } from 'node:crypto';
import fs from 'node:fs';

import { clubEmailToLogin, clubLoginId, clubLoginToEmail, normalizeRegNo } from '../src/features/auth/validation.ts';

for (const f of ['.env', '.env.admin.local']) if (fs.existsSync(f)) process.loadEnvFile(f);
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error('Add SUPABASE_SERVICE_ROLE_KEY to .env.admin.local (see the top of this file).');
  process.exit(1);
}
const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

const SHEET = 'private/club-access.csv';
const BOM = '﻿';
const HEADER = ['Club', 'Login ID', 'Temporary password', 'President', 'Status'];
const resetIdx = process.argv.indexOf('--reset');
const reset = resetIdx > 0 ? normalizeRegNo(process.argv[resetIdx + 1] ?? '') : null;

// No look-alike characters (0/O, 1/l/I), so it can be read out or typed from paper.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
const newPassword = () => Array.from({ length: 12 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');

const csvRow = (cells: string[]) => cells.map((c) => `"${c.replace(/"/g, '""')}"`).join(',');
// Reads both this script's quoted cells and the unquoted ones Excel writes when the sheet is saved.
const parseRow = (line: string) =>
  [...line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map((m) => (m[1] !== undefined ? m[1].replace(/""/g, '"') : m[2]));

// Temporary passwords are known only from the run that made them, so keep them from the last sheet.
const oldPasswords = new Map<string, string>();
if (fs.existsSync(SHEET)) {
  for (const line of fs.readFileSync(SHEET, 'utf8').replace(BOM, '').split(/\r?\n/).slice(1)) {
    if (!line) continue;
    const [, id, pw] = parseRow(line);
    if (id) oldPasswords.set(id, pw ?? '');
  }
  // Fail now, before any login changes, if Excel has the sheet open (Windows locks it).
  fs.closeSync(fs.openSync(SHEET, 'r+'));
}

const must = <T>(r: { data: T | null; error: { message: string } | null }): T => {
  if (r.error) throw new Error(r.error.message);
  return r.data as T;
};

async function deleteAuthUserByEmail(email: string) {
  for (let page = 1; ; page++) {
    const { users } = must(await db.auth.admin.listUsers({ page, perPage: 1000 }));
    const u = users.find((x) => x.email === email);
    if (u) return must(await db.auth.admin.deleteUser(u.id));
    if (users.length < 1000) return;
  }
}

const clubs = must(await db.from('clubs').select('id, name').order('name'));
const logins = must(await db.from('club_logins').select('club_id, email, user_id'));
const profiles = must(await db.from('profiles').select('id, full_name').eq('role', 'club_head'));

if (reset && !logins.some((l) => clubEmailToLogin(l.email) === reset)) {
  console.error(`No club login called ${reset}. Check the Login ID column in ${SHEET}.`);
  process.exit(1);
}

const rows: string[][] = [];
let made = 0;
let failed = 0;
for (const club of clubs) {
  const existing = logins.find((l) => l.club_id === club.id);
  // A renamed club keeps its first login ID; the president already knows it.
  const email = existing?.email ?? clubLoginToEmail(clubLoginId(club.name));
  const id = clubEmailToLogin(email);
  const password = oldPasswords.get(id) ?? '';

  try {
    if (!existing?.user_id || reset === id) {
      // Deleting the user ends the old president's sessions and clears the old profile.
      if (existing?.user_id) must(await db.auth.admin.deleteUser(existing.user_id));
      must(await db.from('club_logins').upsert({ club_id: club.id, email, user_id: null }));
      const fresh = newPassword();
      let created = await db.auth.admin.createUser({ email, password: fresh, email_confirm: true });
      if (created.error && /already/i.test(created.error.message)) {
        await deleteAuthUserByEmail(email); // left over from a failed run, or made by someone else
        created = await db.auth.admin.createUser({ email, password: fresh, email_confirm: true });
      }
      const user = must(created).user;
      must(await db.from('club_logins').update({ user_id: user.id }).eq('club_id', club.id));
      made++;
      rows.push([club.name, id, fresh, '', 'Not set up yet']);
      continue;
    }
  } catch (e) {
    // One club failing must not stop the run and lose the passwords already made for the others.
    // Its login has no stored user now, so the next run makes it again.
    failed++;
    console.error(`${club.name}: ${e instanceof Error ? e.message : e}`);
    rows.push([club.name, id, '', '', 'Failed: run the script again']);
    continue;
  }

  const president = profiles.find((p) => p.id === existing.user_id)?.full_name;
  rows.push(president
    ? [club.name, id, 'Changed by the president', president, 'Set up']
    : [club.name, id, password || `Unknown: run with --reset ${id}`, '', 'Not set up yet']);
}

const text = BOM + [HEADER, ...rows].map(csvRow).join('\r\n') + '\r\n';
try {
  // Owner-only where the OS supports it (Windows ignores these modes; keep the folder off shared drives).
  fs.mkdirSync('private', { recursive: true, mode: 0o700 });
  if (fs.existsSync(SHEET)) fs.chmodSync(SHEET, 0o600);
  fs.writeFileSync(SHEET, text, { mode: 0o600 });
} catch (e) {
  // Last resort so new passwords are not lost: print the sheet. Copy it, then clear the terminal.
  console.error(`Could not write ${SHEET} (${e instanceof Error ? e.message : e}). The sheet:\n${text}`);
  process.exit(1);
}
console.log(`${clubs.length} clubs, ${made} new login(s)${failed ? `, ${failed} failed (run again)` : ''}. Access sheet: ${SHEET}`);
