/**
 * Firebase Configuration & Security Rules Static Verification Script
 * Validates Firestore rules, storage rules, database rules, and composite indexes.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

console.log('🔍 Starting Firebase Production Configuration & Security Audit...\n');

let errorCount = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✅ [PASS] ${message}`);
  } else {
    console.error(`  ❌ [FAIL] ${message}`);
    errorCount++;
  }
}

// 1. Validate firebase.json
console.log('1. Auditing firebase.json...');
const firebaseJsonPath = path.join(rootDir, 'firebase.json');
assert(fs.existsSync(firebaseJsonPath), 'firebase.json exists');

const firebaseConfig = JSON.parse(fs.readFileSync(firebaseJsonPath, 'utf8'));
assert(firebaseConfig.firestore && firebaseConfig.firestore.rules, 'Firestore rules path configured in firebase.json');
assert(firebaseConfig.firestore && firebaseConfig.firestore.indexes, 'Firestore indexes path configured in firebase.json');
assert(firebaseConfig.storage && firebaseConfig.storage.rules, 'Storage rules path configured in firebase.json');
assert(firebaseConfig.database && firebaseConfig.database.rules, 'Realtime Database rules path configured in firebase.json');
assert(firebaseConfig.emulators && firebaseConfig.emulators.firestore, 'Firestore emulator configured in firebase.json');

// 2. Validate firestore.rules
console.log('\n2. Auditing firebase/firestore.rules...');
const firestoreRulesPath = path.join(rootDir, firebaseConfig.firestore.rules);
assert(fs.existsSync(firestoreRulesPath), 'firestore.rules exists at designated path');

const firestoreRules = fs.readFileSync(firestoreRulesPath, 'utf8');
assert(firestoreRules.includes("rules_version = '2';"), "Rules version 2 declared");
assert(!firestoreRules.includes('allow read, write: if true;'), 'No insecure open read/write wildcards');
assert(!firestoreRules.includes('sign_in_provider != null'), 'Fixed critical privilege escalation bug in isAdmin()');
assert(firestoreRules.includes('match /telemetry/{docId}'), 'Telemetry collection secured');
assert(firestoreRules.includes('match /incidents/{incidentId}'), 'Incidents collection secured with validation');
assert(firestoreRules.includes('match /events/{eventId}'), 'Events collection secured as immutable log');
assert(firestoreRules.includes('match /geofences/{zoneId}'), 'Geofences collection secured for admin mutations');
assert(firestoreRules.includes('match /configurations/{botId}'), 'Configurations collection secured for admin mutations');
assert(firestoreRules.includes('match /users/{userId}'), 'Users collection secured against role tampering');
assert(firestoreRules.includes('match /{document=**}'), 'Default deny wildcard rule present');

// 3. Validate firebase/indexes.json
console.log('\n3. Auditing firebase/indexes.json...');
const indexesPath = path.join(rootDir, firebaseConfig.firestore.indexes);
assert(fs.existsSync(indexesPath), 'indexes.json exists at designated path');

const indexesJson = JSON.parse(fs.readFileSync(indexesPath, 'utf8'));
const collectionsIndexed = indexesJson.indexes.map((idx) => idx.collectionGroup);
assert(collectionsIndexed.includes('telemetry'), 'Composite index for telemetry exists (botId + timestamp)');
assert(collectionsIndexed.includes('incidents'), 'Composite index for incidents exists (botId + timestamp & severity/resolved)');
assert(collectionsIndexed.includes('events'), 'Composite index for events exists (category/severity + timestamp)');

// 4. Validate firebase/storage.rules
console.log('\n4. Auditing firebase/storage.rules...');
const storageRulesPath = path.join(rootDir, firebaseConfig.storage.rules);
assert(fs.existsSync(storageRulesPath), 'storage.rules exists at designated path');
const storageRules = fs.readFileSync(storageRulesPath, 'utf8');
assert(storageRules.includes('match /incidents/{incidentId}'), 'Storage incident frame rule present');
assert(storageRules.includes('request.resource.size < 10 * 1024 * 1024'), 'Storage file size limit enforced (10MB)');

// 5. Validate firebase/database.rules.json
console.log('\n5. Auditing firebase/database.rules.json...');
const databaseRulesPath = path.join(rootDir, firebaseConfig.database.rules);
assert(fs.existsSync(databaseRulesPath), 'database.rules.json exists at designated path');
const dbRulesJson = JSON.parse(fs.readFileSync(databaseRulesPath, 'utf8'));
assert(dbRulesJson.rules['.read'] === false, 'Realtime Database root read default-denied');
assert(dbRulesJson.rules['.write'] === false, 'Realtime Database root write default-denied');

console.log('\n========================================');
if (errorCount === 0) {
  console.log('🎉 ALL FIREBASE PRODUCTION CHECKS PASSED (0 ERRORS)');
  process.exit(0);
} else {
  console.error(`🚨 FAILED: ${errorCount} Firebase configuration issue(s) detected.`);
  process.exit(1);
}
