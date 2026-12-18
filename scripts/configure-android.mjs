import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const manifestPath = 'android/app/src/main/AndroidManifest.xml';

if (!existsSync(manifestPath)) {
  console.error(`Android manifest not found: ${manifestPath}`);
  process.exit(1);
}

let manifest = readFileSync(manifestPath, 'utf8');
const permissions = [
  'android.permission.INTERNET',
  'android.permission.RECORD_AUDIO',
  'android.permission.MODIFY_AUDIO_SETTINGS',
];

for (const permission of permissions) {
  const declaration = `    <uses-permission android:name="${permission}" />`;
  if (!manifest.includes(`android:name="${permission}"`)) {
    manifest = manifest.replace('<application', `${declaration}\n    <application`);
  }
}

writeFileSync(manifestPath, manifest);
console.log(`Configured Android permissions in ${manifestPath}`);
console.log('Speaker output uses the device audio route and does not require a runtime speaker permission.');
