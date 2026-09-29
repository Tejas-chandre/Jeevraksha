const mongoose = require('mongoose');
require('dotenv').config();

const getSafeDbInfo = (uri) => {
  try {
    if (!uri) return { host: 'unknown', database: 'unknown' };
    const cleanUri = uri
      .replace(/^mongodb\+srv:\/\//, 'http://')
      .replace(/^mongodb:\/\//, 'http://');
    const parsed = new URL(cleanUri);
    const host = parsed.hostname || 'unknown';
    const database = parsed.pathname ? parsed.pathname.replace(/^\/+/, '').split('?')[0] : 'jeevraksha';
    return { host, database: database || 'jeevraksha' };
  } catch {
    return { host: 'unknown', database: 'jeevraksha' };
  }
};

async function auditDataOwnership() {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    console.error('MONGODB_URI is not set in environment.');
    process.exit(1);
  }

  const { host, database } = getSafeDbInfo(mongoUri);

  console.log('============================================================');
  console.log('📊 JEEVRAKSHA DATA OWNERSHIP AUDIT');
  console.log('============================================================');
  console.log(`Database Host:     ${host}`);
  console.log(`Database Name:     ${database}`);

  try {
    await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 8000 });
    console.log('Connection Status: CONNECTED');
    console.log('------------------------------------------------------------');

    const db = mongoose.connection.db;

    // USERS SUMMARY
    const users = await db.collection('users').find({}).toArray();
    console.log(`Total Users: ${users.length}`);

    const roleCounts = {};
    let activeCount = 0;
    let pendingCount = 0;

    for (const u of users) {
      roleCounts[u.role] = (roleCounts[u.role] || 0) + 1;
      if (u.status === 'active') activeCount += 1;
      if (u.status === 'pending') pendingCount += 1;
    }

    console.log('Users by Role:', roleCounts);
    console.log(`Active: ${activeCount} | Pending: ${pendingCount}`);
    console.log('------------------------------------------------------------');

    // OVERALL COLLECTION COUNTS
    const animalTotal = await db.collection('animals').countDocuments();
    const farmTotal = await db.collection('farms').countDocuments();
    const caseTotal = await db.collection('cases').countDocuments();
    const sampleTotal = await db.collection('samples').countDocuments();
    const treatmentTotal = await db.collection('treatments').countDocuments();
    const healthEventTotal = await db.collection('healthevents').countDocuments();
    const roleRecordTotal = await db.collection('rolerecords').countDocuments();

    console.log('OVERALL RECORD TOTALS:');
    console.log(`  Animals:       ${animalTotal}`);
    console.log(`  Farms:         ${farmTotal}`);
    console.log(`  Cases:         ${caseTotal}`);
    console.log(`  Samples:       ${sampleTotal}`);
    console.log(`  Treatments:    ${treatmentTotal}`);
    console.log(`  HealthEvents:  ${healthEventTotal}`);
    console.log(`  RoleRecords:   ${roleRecordTotal}`);
    console.log('------------------------------------------------------------');

    // ROLE RECORD BREAKDOWN
    const rrCollections = await db.collection('rolerecords').distinct('collection');
    console.log('RoleRecord collections breakdown:');
    for (const c of rrCollections) {
      const cnt = await db.collection('rolerecords').countDocuments({ collection: c });
      console.log(`  - ${c}: ${cnt}`);
    }
    console.log('------------------------------------------------------------');

    // PER-USER AUDIT (Focusing on Farmers and active accounts)
    console.log('USER-LEVEL OWNERSHIP BREAKDOWN:');
    for (const user of users) {
      const uid = user._id;

      // RoleRecord counts for this user
      const userRRs = await db.collection('rolerecords').find({ owner: uid }).toArray();
      const rrBreakdown = {};
      for (const r of userRRs) {
        rrBreakdown[r.collection] = (rrBreakdown[r.collection] || 0) + 1;
      }

      const animalCount = await db.collection('animals').countDocuments({ owner: uid });
      const farmCount = await db.collection('farms').countDocuments({ owner: uid });
      const caseCount = await db.collection('cases').countDocuments({ $or: [{ owner: uid }, { reportedBy: uid }, { farmer: uid }] });
      const sampleCount = await db.collection('samples').countDocuments({ $or: [{ collectedBy: uid }, { farmerId: uid }] });
      const treatmentCount = await db.collection('treatments').countDocuments({ $or: [{ veterinarian: uid }, { administeredBy: uid }] });

      const hasData = userRRs.length > 0 || animalCount > 0 || farmCount > 0 || caseCount > 0;

      if (hasData || String(user.role).toLowerCase().includes('farmer')) {
        console.log(`\nUser: ${user.fullName} (${user.role})`);
        console.log(`  ID:     ${uid.toString()}`);
        console.log(`  Mobile: ${user.mobile}`);
        console.log(`  Email:  ${user.email || 'N/A'}`);
        console.log(`  Status: ${user.status} | Verified: ${user.isMobileVerified}`);
        console.log('  RoleRecord counts:', Object.keys(rrBreakdown).length ? rrBreakdown : 'None');
        console.log(`  Canonical Animals: ${animalCount} | Canonical Farms: ${farmCount}`);
        console.log(`  Cases: ${caseCount} | Samples: ${sampleCount} | Treatments: ${treatmentCount}`);
      }
    }

    console.log('============================================================');
  } catch (err) {
    console.error('Audit failed:', err.message);
  } finally {
    await mongoose.disconnect();
  }
}

auditDataOwnership();
