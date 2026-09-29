const mongoose = require('mongoose');
const RoleRecord = require('../models/RoleRecord');
const User = require('../models/User');
const Animal = require('../models/Animal');
const Farm = require('../models/Farm');
const { getDbConnectionInfo } = require('../config/db');
const { normalizeRole, ROLES } = require('../utils/roles');
const { writeAudit } = require('../services/integrationService');

const animalToLivestockItem = (animal) => ({
  id: animal.animalId || String(animal._id),
  _recordId: String(animal._id),
  animalId: animal.animalId || String(animal._id),
  category: animal.species === 'Goat' || animal.species === 'Sheep' ? 'Small Ruminant' : (animal.species === 'Cow' || animal.species === 'Buffalo' ? 'Cattle' : (animal.species === 'Poultry' ? 'Poultry' : 'Livestock')),
  species: animal.species || 'Cattle',
  registrationType: (animal.quantity && animal.quantity > 1) ? 'group' : 'individual',
  billaNumber: animal.tagNumber || animal.animalId || '',
  tagNumber: animal.tagNumber || animal.animalId || '',
  tagId: animal.tagNumber || animal.animalId || '',
  breed: animal.breed || '',
  gender: animal.sex || 'Female',
  sex: animal.sex || 'Female',
  ageGroup: animal.age != null ? `${animal.age} years` : '',
  age: animal.age != null ? `${animal.age} years` : '',
  healthStatus: animal.healthStatus || 'Healthy',
  vaccinationStatus: animal.vaccinationStatus || 'Not Vaccinated',
  quantity: Number(animal.quantity) || 1,
  numberOfBirds: Number(animal.numberOfBirds) || 0,
  batchName: '',
  name: animal.name || '',
  location: '',
  farmId: animal.farm ? String(animal.farm) : '',
  farm: animal.farm ? String(animal.farm) : '',
  createdAt: animal.createdAt,
  updatedAt: animal.updatedAt,
  _createdAt: animal.createdAt,
  _updatedAt: animal.updatedAt,
  __sourceModel: 'Animal',
});

const farmToFarmItem = (farm) => ({
  id: String(farm._id),
  _recordId: String(farm._id),
  farmName: farm.farmName || '',
  village: farm.village || '',
  taluka: farm.block || '',
  district: farm.district || '',
  state: farm.state || 'Maharashtra',
  address: farm.address || '',
  pinCode: farm.pinCode || '',
  livestockTypes: farm.livestockTypes || [],
  createdAt: farm.createdAt,
  updatedAt: farm.updatedAt,
  _createdAt: farm.createdAt,
  _updatedAt: farm.updatedAt,
  __sourceModel: 'Farm',
});

const COLLECTION_PATTERN =
  /^[a-z][a-z0-9_-]{1,80}$/;

// The generic RoleRecord gateway exists for legacy role workspaces, but it is
// not a free-form database API. Dedicated clinical/laboratory/government
// controllers remain authoritative for cross-role records.
const READ_COLLECTIONS = {
  [ROLES.FARMER]: new Set([
    'livestock', 'farm', 'health_records', 'health_reports', 'health_report_drafts',
    'vaccinations', 'assistance_requests', 'mortality_reports', 'alerts', 'assigned_vets',
  ]),
  [ROLES.VETERINARIAN]: new Set([
    'diagnoses', 'lab_samples', 'vaccinations', 'mortality', 'surveillance',
    'alerts', 'followups', 'advisories', 'profile_settings',
  ]),
  dealer: new Set(['purchases', 'farmers', 'quality', 'payments', 'alerts', 'profile_settings']),
};

const WRITE_COLLECTIONS = {
  [ROLES.FARMER]: new Set(['livestock', 'farm', 'health_report_drafts', 'alerts']),
  [ROLES.VETERINARIAN]: new Set(['diagnoses', 'lab_samples', 'vaccinations', 'surveillance', 'alerts', 'followups', 'advisories', 'profile_settings']),
  dealer: new Set(['purchases', 'farmers', 'quality', 'payments', 'alerts', 'profile_settings']),
};

const roleKey = (user) => normalizeRole(user?.role);
const allowedCollection = (user, collection, mode = 'read') => {
  const map = mode === 'write' ? WRITE_COLLECTIONS : READ_COLLECTIONS;
  return Boolean(map[roleKey(user)]?.has(collection));
};

const requireCollectionPermission = (req, res, collection, mode = 'read') => {
  if (!allowedCollection(req.user, collection, mode)) {
    res.status(403).json({
      success: false,
      message: `The ${collection} collection is not available for this role through the generic data API.`,
    });
    return false;
  }
  return true;
};

const assignedToVeterinarian = async (vetId, item = {}) => {
  const caseId = String(item.caseId || '').trim();
  if (caseId) {
    const id = String(vetId);
    const report = await RoleRecord.findOne({
      collection: 'health_reports',
      'data.caseId': caseId,
      $or: [
        { 'data.assignedVeterinarianId': id },
        { 'data.veterinarianId': id },
        { 'data.assignedVetId': id },
      ],
    }).select('_id owner').lean();
    if (report) return true;
  }

  const farmerId = String(item.farmerId || item.ownerId || item._sourceOwnerId || '').trim();
  if (!mongoose.isValidObjectId(farmerId)) return false;
  const farmer = await User.findOne({
    _id: farmerId,
    role: { $in: ['Farmer', 'farmer'] },
    status: 'active',
    $or: [
      { 'profile.assignedVeterinarianIds': vetId },
      { 'profile.assignedVetIds': vetId },
    ],
  }).select('_id').lean();
  return Boolean(farmer);
};

const validateWriteItems = async (req, collection, items) => {
  if (roleKey(req.user) !== ROLES.VETERINARIAN) return;
  if (!['diagnoses', 'lab_samples', 'vaccinations', 'followups'].includes(collection)) return;
  for (const item of items) {
    if (!(await assignedToVeterinarian(req.user._id, item))) {
      const error = new Error(`${collection} records must reference an assigned Farmer/canonical case.`);
      error.statusCode = 403;
      throw error;
    }
    if (['diagnoses', 'lab_samples', 'followups'].includes(collection) && !String(item.caseId || '').trim()) {
      const error = new Error(`${collection} records require the canonical Case ID.`);
      error.statusCode = 400;
      throw error;
    }
  }
};


// ============================================================
// VALIDATION
// ============================================================

const validateCollection = (
  collection
) =>
  COLLECTION_PATTERN.test(
    collection
  );

const validateBodyObject = (
  body
) =>
  body &&
  typeof body === 'object' &&
  !Array.isArray(body);

// ============================================================
// DATABASE RECORD → FRONTEND RECORD
// ============================================================

const toItem = (
  record
) => ({
  id:
    record._id.toString(),

  ...record.data,

  _recordId:
    record._id.toString(),

  _createdAt:
    record.createdAt,

  _updatedAt:
    record.updatedAt,
});

// ============================================================
// LIST
// ============================================================

const list = async (
  req,
  res,
  next
) => {
  try {
    const {
      collection,
    } = req.params;

    if (
      !validateCollection(
        collection
      )
    ) {
      return res
        .status(400)
        .json({
          success: false,
          message:
            'Invalid collection name.',
        });
    }

    if (!requireCollectionPermission(req, res, collection, 'read')) return;

    const filter = {
      owner: req.user._id,
      collection,
    };

    // Active livestock is the default view throughout the farmer
    // dashboard. Deceased animals remain permanently stored for
    // mortality/history/audit purposes, but must not be returned as
    // active livestock.
    if (collection === 'livestock') {
      filter.$nor = [
        { 'data.status': { $in: ['deceased', 'Deceased'] } },
        { 'data.healthStatus': { $in: ['deceased', 'Deceased'] } },
      ];
    }

    // Mortality is a separate historical record type. Keep it in
    // MongoDB, but do not mix it into the farmer's normal Health
    // Records list. It is available through /api/mortality/reports.
    if (collection === 'health_records') {
      filter['data.issue'] = { $nin: ['Mortality', 'mortality'] };
      filter['data.recordType'] = { $nin: ['Mortality', 'mortality'] };
    }

    const records =
      await RoleRecord.find(filter)
        .sort({
          createdAt: -1,
        })
        .lean();

    let items = records.map(toItem);

    if (collection === 'livestock') {
      const canonicalAnimals = await Animal.find({
        owner: req.user._id,
        status: { $ne: 'deleted' },
      }).lean();

      for (const animal of canonicalAnimals) {
        const healthStatus = String(animal.healthStatus || 'Healthy');
        const status = String(animal.status || 'active');
        if (['deceased', 'dead'].includes(status.toLowerCase()) || ['deceased', 'dead'].includes(healthStatus.toLowerCase())) {
          continue;
        }

        const item = animalToLivestockItem(animal);
        const exists = items.some((existing) => {
          if (existing.id && item.id && existing.id.toLowerCase() === item.id.toLowerCase()) return true;
          if (existing.animalId && item.animalId && existing.animalId.toLowerCase() === item.animalId.toLowerCase()) return true;
          if (existing.tagNumber && item.tagNumber && existing.tagNumber.toLowerCase() === item.tagNumber.toLowerCase()) return true;
          if (existing._recordId === item._recordId) return true;
          return false;
        });

        if (!exists) {
          items.push(item);
        }
      }
    }

    if (collection === 'farm') {
      const canonicalFarms = await Farm.find({
        owner: req.user._id,
        status: { $ne: 'inactive' },
      }).lean();

      for (const farm of canonicalFarms) {
        const item = farmToFarmItem(farm);
        const exists = items.some((existing) => {
          if (existing.farmName && item.farmName && existing.farmName.toLowerCase() === item.farmName.toLowerCase()) return true;
          if (existing._recordId === item._recordId) return true;
          return false;
        });

        if (!exists) {
          items.push(item);
        }
      }
    }

    return res.status(200).json({
      success: true,
      message: 'Records fetched successfully.',
      data: {
        collection,
        items,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ============================================================
// CREATE
// ============================================================

const create = async (
  req,
  res,
  next
) => {
  try {
    const {
      collection,
    } = req.params;

    if (
      !validateCollection(
        collection
      )
    ) {
      return res
        .status(400)
        .json({
          success: false,
          message:
            'Invalid collection name.',
        });
    }

    if (!requireCollectionPermission(req, res, collection, 'write')) return;

    if (
      !validateBodyObject(
        req.body
      )
    ) {
      return res
        .status(400)
        .json({
          success: false,
          message:
            'Record data must be an object.',
        });
    }

    await validateWriteItems(req, collection, [req.body]);

    const record =
      await RoleRecord.create({
        owner:
          req.user._id,

        role:
          req.user.role,

        collection,

        data:
          req.body,
      });

    await writeAudit(req.user, 'ROLE_RECORD_CREATED', { collection, recordId: String(record._id) }, 'Data API');

    return res
      .status(201)
      .json({
        success: true,

        message:
          'Record created successfully.',

        data: {
          item:
            toItem(record),
        },
      });
  } catch (error) {
    next(error);
  }
};

// ============================================================
// REPLACE COLLECTION
// ============================================================

const replace = async (
  req,
  res,
  next
) => {
  try {
    const {
      collection,
    } = req.params;

    if (
      !validateCollection(
        collection
      )
    ) {
      return res
        .status(400)
        .json({
          success: false,
          message:
            'Invalid collection name.',
        });
    }

    if (!requireCollectionPermission(req, res, collection, 'write')) return;

    const items =
      Array.isArray(
        req.body?.items
      )
        ? req.body.items.filter(
          validateBodyObject
        )
        : [];

    await validateWriteItems(req, collection, items);

    // Delete only this authenticated owner's allowed records.
    await RoleRecord.deleteMany({
      owner:
        req.user._id,

      collection,
    });

    if (items.length) {
      await RoleRecord.insertMany(
        items.map(
          (item) => ({
            owner:
              req.user._id,

            role:
              req.user.role,

            collection,

            data:
              item,
          })
        ),
        {
          ordered: true,
        }
      );
    }

    await writeAudit(req.user, 'ROLE_COLLECTION_REPLACED', { collection, count: items.length }, 'Data API');

    return res
      .status(200)
      .json({
        success: true,

        message:
          'Collection saved successfully.',

        data: {
          collection,

          count:
            items.length,
        },
      });
  } catch (error) {
    next(error);
  }
};

// ============================================================
// SAVE SINGLE RECORD
// ============================================================

const saveSingle = async (
  req,
  res,
  next
) => {
  try {
    const {
      collection,
    } = req.params;

    if (
      !validateCollection(
        collection
      )
    ) {
      return res
        .status(400)
        .json({
          success: false,
          message:
            'Invalid collection name.',
        });
    }

    if (!requireCollectionPermission(req, res, collection, 'write')) return;

    if (
      !validateBodyObject(
        req.body
      )
    ) {
      return res
        .status(400)
        .json({
          success: false,
          message:
            'Record data must be an object.',
        });
    }

    await validateWriteItems(req, collection, [req.body]);

    await RoleRecord.deleteMany({
      owner:
        req.user._id,

      collection,
    });

    const record =
      await RoleRecord.create({
        owner:
          req.user._id,

        role:
          req.user.role,

        collection,

        data:
          req.body,
      });

    await writeAudit(req.user, 'ROLE_RECORD_SAVED', { collection, recordId: String(record._id) }, 'Data API');

    return res
      .status(200)
      .json({
        success: true,

        message:
          'Record saved successfully.',

        data: {
          item:
            toItem(record),
        },
      });
  } catch (error) {
    next(error);
  }
};

// ============================================================
// DELETE
// ============================================================

const remove = async (
  req,
  res,
  next
) => {
  try {
    const {
      collection,
      recordId,
    } = req.params;

    if (
      !validateCollection(
        collection
      )
    ) {
      return res
        .status(400)
        .json({
          success: false,
          message:
            'Invalid collection name.',
        });
    }

    if (!requireCollectionPermission(req, res, collection, 'write')) return;

    if (
      !mongoose.isValidObjectId(
        recordId
      )
    ) {
      return res
        .status(400)
        .json({
          success: false,
          message:
            'Invalid record id.',
        });
    }

    const result =
      await RoleRecord.deleteOne({
        _id:
          recordId,

        owner:
          req.user._id,

        collection,
      });

    if (
      !result.deletedCount
    ) {
      return res
        .status(404)
        .json({
          success: false,
          message:
            'Record not found.',
        });
    }

    await writeAudit(req.user, 'ROLE_RECORD_DELETED', { collection, recordId }, 'Data API');

    return res
      .status(200)
      .json({
        success: true,

        message:
          'Record deleted successfully.',
      });
  } catch (error) {
    next(error);
  }
};

// ============================================================
// HYDRATE MULTIPLE COLLECTIONS
// ============================================================

const hydrate = async (
  req,
  res,
  next
) => {
  try {
    const collections =
      Array.isArray(
        req.body?.collections
      )
        ? req.body.collections
          .filter(validateCollection)
          .filter((collection) => allowedCollection(req.user, collection, 'read'))
          .slice(0, 80)
        : [];

    const records =
      await RoleRecord.find({
        owner:
          req.user._id,

        collection: {
          $in:
            collections,
        },
      })
        .sort({
          createdAt: -1,
        })
        .lean();

    const data =
      Object.fromEntries(
        collections.map(
          (collection) => [
            collection,
            [],
          ]
        )
      );

    records.forEach(
      (record) => {
        if (
          !data[
          record.collection
          ]
        ) {
          data[
            record.collection
          ] = [];
        }

        data[
          record.collection
        ].push(
          toItem(record)
        );
      }
    );

    // Merge canonical animals if livestock collection was requested
    if (collections.includes('livestock')) {
      const canonicalAnimals = await Animal.find({
        owner: req.user._id,
        status: { $ne: 'deleted' },
      }).lean();

      for (const animal of canonicalAnimals) {
        const item = animalToLivestockItem(animal);
        const exists = data.livestock.some((existing) => {
          if (existing.id && item.id && existing.id.toLowerCase() === item.id.toLowerCase()) return true;
          if (existing.animalId && item.animalId && existing.animalId.toLowerCase() === item.animalId.toLowerCase()) return true;
          if (existing.tagNumber && item.tagNumber && existing.tagNumber.toLowerCase() === item.tagNumber.toLowerCase()) return true;
          if (existing._recordId === item._recordId) return true;
          return false;
        });
        if (!exists) {
          data.livestock.push(item);
        }
      }
    }

    // Merge canonical farms if farm collection was requested
    if (collections.includes('farm')) {
      const canonicalFarms = await Farm.find({
        owner: req.user._id,
        status: { $ne: 'inactive' },
      }).lean();

      for (const farm of canonicalFarms) {
        const item = farmToFarmItem(farm);
        const exists = data.farm.some((existing) => {
          if (existing.farmName && item.farmName && existing.farmName.toLowerCase() === item.farmName.toLowerCase()) return true;
          if (existing._recordId === item._recordId) return true;
          return false;
        });
        if (!exists) {
          data.farm.push(item);
        }
      }
    }

    // Log diagnostic info during development
    if (process.env.NODE_ENV !== 'production') {
      const dbInfo = getDbConnectionInfo();
      console.log('[DATA HYDRATE]');
      console.log(`  User:     ${req.user._id}`);
      console.log(`  Role:     ${req.user.role}`);
      console.log(`  Database: ${dbInfo.database || 'jeevraksha'}`);
      for (const col of collections) {
        console.log(`  ${col}: ${(data[col] || []).length}`);
      }
    }

    return res
      .status(200)
      .json({
        success: true,
        message: 'Role data hydrated successfully.',
        data: {
          data,
        },
      });
  } catch (error) {
    next(error);
  }
};

// ============================================================
// BUNDLE
// ============================================================
// Used for business events such as:
//
// Health Issue
//   ├── Health Report
//   ├── Health Record
//   ├── Alert
//   └── Livestock Status Update
//
// Mortality
//   ├── Mortality Report
//   ├── Health Record
//   ├── Alert
//   └── Livestock Status Update
// ============================================================

const bundle = async (
  req,
  res,
  next
) => {
  const session =
    await mongoose.startSession();

  try {
    const records =
      Array.isArray(
        req.body?.records
      )
        ? req.body.records.slice(
          0,
          40
        )
        : [];

    const updates =
      Array.isArray(
        req.body?.updates
      )
        ? req.body.updates.slice(
          0,
          40
        )
        : [];

    if (
      !records.length &&
      !updates.length
    ) {
      return res
        .status(400)
        .json({
          success: false,
          message:
            'No data supplied.',
        });
    }

    const docs =
      records.map(
        (entry) => {
          const collection =
            entry?.collection;

          const data =
            entry?.data;

          if (
            !validateCollection(
              collection
            ) || !allowedCollection(req.user, collection, 'write')
          ) {
            throw new Error(
              `Invalid collection name: ${collection}`
            );
          }

          if (
            !validateBodyObject(
              data
            )
          ) {
            throw new Error(
              `Invalid record data for ${collection}.`
            );
          }

          return {
            owner:
              req.user._id,

            role:
              req.user.role,

            collection,

            data,
          };
        }
      );

    const created =
      [];

    const updated =
      [];

    await session.withTransaction(
      async () => {
        if (docs.length) {
          const inserted =
            await RoleRecord.insertMany(
              docs,
              {
                ordered: true,
                session,
              }
            );

          created.push(
            ...inserted
          );
        }

        for (
          const update of updates
        ) {
          if (
            !validateCollection(
              update?.collection
            ) || !allowedCollection(req.user, update?.collection, 'write')
          ) {
            throw new Error(
              'Invalid update collection.'
            );
          }

          if (
            !mongoose.isValidObjectId(
              update?.recordId
            )
          ) {
            throw new Error(
              'Invalid update record id.'
            );
          }

          if (
            !validateBodyObject(
              update?.patch
            )
          ) {
            throw new Error(
              'Invalid update patch.'
            );
          }

          const record =
            await RoleRecord.findOne({
              _id:
                update.recordId,

              owner:
                req.user._id,

              collection:
                update.collection,
            }).session(
              session
            );

          if (!record) {
            throw new Error(
              `Record not found for update: ${update.recordId}`
            );
          }

          record.data = {
            ...(record.data || {}),
            ...update.patch,
          };

          await record.save({
            session,
          });

          updated.push(
            toItem(record)
          );
        }
      }
    );

    return res
      .status(201)
      .json({
        success: true,

        message:
          'Related records saved successfully.',

        data: {
          items:
            created.map(
              toItem
            ),

          updated,

          updatedCount:
            updated.length,
        },
      });
  } catch (error) {
    next(error);
  } finally {
    await session.endSession();
  }
};

module.exports = {
  list,
  create,
  replace,
  saveSingle,
  remove,
  hydrate,
  bundle,
};