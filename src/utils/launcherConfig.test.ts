import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import {
  DEFAULT_LAUNCHER_CONFIG,
  buildPresencePayload,
  formatElapsedTime,
  validateLauncherConfig,
} from './launcherConfig';
import { generateAndroidProjectFiles, packageToPath } from './androidProjectGenerator';
import { buildProjectZipUint8Array } from './zipExporter';

test('validates default launcher config cleanly for T6 Requiem', () => {
  assert.equal(DEFAULT_LAUNCHER_CONFIG.bo2Package, 'com.t6requiem.bo2arm');
  const result = validateLauncherConfig(DEFAULT_LAUNCHER_CONFIG);
  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, {});
});

test('rejects invalid discord application ID and identical package names', () => {
  const result = validateLauncherConfig({
    ...DEFAULT_LAUNCHER_CONFIG,
    discordAppId: '12345',
    bo2Package: DEFAULT_LAUNCHER_CONFIG.launcherPackage,
  });
  assert.equal(result.valid, false);
  assert.ok(result.errors.discordAppId);
  assert.ok(result.errors.bo2Package);
});

test('builds presence payload preferring manual state when provided', () => {
  const defaultPayload = buildPresencePayload(DEFAULT_LAUNCHER_CONFIG);
  assert.equal(defaultPayload.details, 'Zombies — Origins');
  assert.equal(defaultPayload.state, 'T6 Requiem · Plutonium (Android)');

  const customPayload = buildPresencePayload({
    ...DEFAULT_LAUNCHER_CONFIG,
    manualState: 'Ronda 45 · Bastón de Hielo',
  });
  assert.equal(customPayload.state, 'Ronda 45 · Bastón de Hielo');
});

test('formats elapsed time with mm:ss and hh:mm:ss', () => {
  assert.equal(formatElapsedTime(0), '00:00');
  assert.equal(formatElapsedTime(65), '01:05');
  assert.equal(formatElapsedTime(3661), '01:01:01');
});

test('generates Android manifest, C++ JNI Rich Presence bridge, and GitHub Actions workflow', () => {
  const files = generateAndroidProjectFiles({
    ...DEFAULT_LAUNCHER_CONFIG,
    launcherPackage: 'com.rikku.bo2_launcher',
    bo2Package: 'com.port.blackops2',
    discordAppId: '987654321012345678',
    autoLaunchEnabled: true,
    autoLaunchDelayMs: 0,
  });

  const manifest = files.find((f) => f.path === 'app/src/main/AndroidManifest.xml');
  assert.ok(manifest);
  assert.match(manifest.content, /<package android:name="com\.port\.blackops2" \/>/);
  assert.match(manifest.content, /android:scheme="discord-987654321012345678"/);
  assert.match(manifest.content, /com\.discord\.socialsdk\.AuthenticationActivity/);

  const expectedPkgPath = packageToPath('com.rikku.bo2_launcher');
  const mainActivity = files.find((f) => f.path === `app/src/main/java/${expectedPkgPath}/MainActivity.kt`);
  assert.ok(mainActivity);
  assert.match(mainActivity.content, /getLaunchIntentForPackage/);
  assert.match(mainActivity.content, /PresenceForegroundService/);

  const discordJni = files.find((f) => f.path === 'app/src/main/cpp/discord_jni.cpp');
  assert.ok(discordJni);
  assert.match(discordJni.content, /Java_com_rikku_bo2_1launcher_DiscordSdkManager_nativeUpdateRichPresence/);
  assert.match(discordJni.content, /UpdateRichPresence/);
  assert.match(discordJni.content, /DISCORDPP_IMPLEMENTATION/);

  const cmake = files.find((f) => f.path === 'app/src/main/cpp/CMakeLists.txt');
  assert.ok(cmake);
  assert.match(cmake.content, /libdiscord_partner_sdk\.so/);

  const workflow = files.find((f) => f.path === '.github/workflows/build-apk.yml');
  assert.ok(workflow);
  assert.match(workflow.content, /gradle assembleDebug/);
  assert.match(workflow.content, /upload-artifact@v4/);

  const gradleProps = files.find((f) => f.path === 'gradle.properties');
  assert.ok(gradleProps);
  assert.match(gradleProps.content, /android\.useAndroidX=true/);
});

test('packages generated project into a valid readable zip archive', async () => {
  const { bytes, files, filename } = await buildProjectZipUint8Array(DEFAULT_LAUNCHER_CONFIG);
  assert.equal(filename, 'bo2-requiem-launcher-android.zip');
  assert.ok(bytes.length > 1000);

  const loaded = await JSZip.loadAsync(bytes);
  for (const file of files) {
    const entry = loaded.file(`bo2-requiem-launcher/${file.path}`);
    assert.ok(entry, `Missing ${file.path} in zip`);
  }
});
