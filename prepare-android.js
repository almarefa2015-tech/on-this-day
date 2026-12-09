// Runs after `npx cap add android` / `cap sync`: AdMob app id, permissions, version, release signing.
const fs = require('fs');
const manifestPath = 'android/app/src/main/AndroidManifest.xml';
let xml = fs.readFileSync(manifestPath, 'utf8');
if (!xml.includes('xmlns:tools=')) xml = xml.replace('<manifest ', '<manifest xmlns:tools="http://schemas.android.com/tools" ');
if (process.env.ENABLE_ADS === '1' && !xml.includes('com.google.android.gms.ads.APPLICATION_ID')) {
  xml = xml.replace('</application>', '        <meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" android:value="ca-app-pub-2190356904946294~4400577603"/>\n    </application>');
}
// Daily messages do not need exact alarms (Play restricts this permission); plugin falls back to inexact scheduling.
if (!xml.includes('SCHEDULE_EXACT_ALARM" tools:node="remove"')) {
  xml = xml.replace('</manifest>', '    <uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" tools:node="remove"/>\n</manifest>');
}
fs.writeFileSync(manifestPath, xml, 'utf8');

const gradlePath = 'android/app/build.gradle';
let g = fs.readFileSync(gradlePath, 'utf8');
const code = process.env.VERSION_CODE || '1';
const name = process.env.VERSION_NAME || '1.0.0';
g = g.replace(/versionCode\s+\d+/, 'versionCode ' + code).replace(/versionName\s+"[^"]*"/, 'versionName "' + name + '"');
if (process.env.KEYSTORE_FILE && !g.includes('signingConfigs {')) {
  g = g.replace(/android\s*\{/, `android {
    signingConfigs {
        release {
            storeFile file(System.getenv("KEYSTORE_FILE"))
            storePassword System.getenv("KEYSTORE_PASSWORD")
            keyAlias "upload"
            keyPassword System.getenv("KEYSTORE_PASSWORD")
        }
    }`);
  g = g.replace(/buildTypes\s*\{\s*release\s*\{/, 'buildTypes {\n        release {\n            signingConfig signingConfigs.release');
}
fs.writeFileSync(gradlePath, g, 'utf8');
console.log('prepared android: version', code, name, 'signed:', !!process.env.KEYSTORE_FILE);
