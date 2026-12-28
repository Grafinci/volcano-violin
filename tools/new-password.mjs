// Makes a new dashboard password: node tools/new-password.mjs <file to save it in> [password]
// Prints the SQL to run on the database (cf d1 query <id> --sql "..."). The password itself is only written to the file.
import fs from 'node:fs'; import { pbkdf2Sync, randomBytes, randomUUID } from 'node:crypto';
const [, , file, given] = process.argv, pw = given || randomBytes(12).toString('base64url'), salt = randomUUID();
if (file) fs.writeFileSync(file, `داشبورد Volcano\nhttps://volcano-academy.com/dash/\n\nالباسورد: ${pw}\n\nغيّره بعد أول دخول من: الإعدادات، تغيير الباسورد.\n`);
console.log(`DELETE FROM kv WHERE k LIKE 's:%' OR k LIKE 'bad:%'; INSERT INTO kv (k, v, exp) VALUES ('pw', '${salt}:${pbkdf2Sync(pw, salt, 20000, 32, 'sha256').toString('hex')}', NULL) ON CONFLICT(k) DO UPDATE SET v = excluded.v;`);
