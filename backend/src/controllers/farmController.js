const mongoose = require('mongoose');
const Farm = require('../models/Farm');
const { writeAudit } = require('../services/integrationService');

const createFarm = async (req, res, next) => {
  try {
    const {
      farmName,
      state,
      district,
      block,
      village,
      address,
      pinCode,
      latitude,
      longitude,
      livestockTypes,
    } = req.body;

    if (!farmName?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Farm name is required.',
      });
    }

    const farm = await Farm.create({
      owner: req.user._id,
      farmName: farmName.trim(),
      state: state?.trim() || '',
      district: district?.trim() || '',
      block: block?.trim() || '',
      village: village?.trim() || '',
      address: address?.trim() || '',
      pinCode: pinCode?.trim() || '',
      latitude: latitude ?? null,
      longitude: longitude ?? null,
      ...(Number.isFinite(Number(latitude)) && Number.isFinite(Number(longitude)) ? { location: { type: 'Point', coordinates: [Number(longitude), Number(latitude)] } } : {}),
      livestockTypes: Array.isArray(livestockTypes)
        ? livestockTypes
        : [],
    });

    await writeAudit(req.user, 'FARM_CREATED', { farmId: String(farm._id), farmName: farm.farmName }, 'Farm');

    return res.status(201).json({
      success: true,
      message: 'Farm created successfully.',
      data: {
        farm,
      },
    });
  } catch (error) {
    next(error);
  }
};

const listFarms = async (req, res, next) => {
  try {
    const farms = await Farm.find({
      owner: req.user._id,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      message: 'Farms fetched successfully.',
      data: {
        farms,
      },
    });
  } catch (error) {
    next(error);
  }
};

const getFarm = async (req, res, next) => {
  try {
    const { farmId } = req.params;

    if (!mongoose.isValidObjectId(farmId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid farm id.',
      });
    }

    const farm = await Farm.findOne({
      _id: farmId,
      owner: req.user._id,
    });

    if (!farm) {
      return res.status(404).json({
        success: false,
        message: 'Farm not found.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Farm fetched successfully.',
      data: {
        farm,
      },
    });
  } catch (error) {
    next(error);
  }
};

const updateFarm = async (req, res, next) => {
  try {
    const { farmId } = req.params;

    if (!mongoose.isValidObjectId(farmId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid farm id.',
      });
    }

    const allowedFields = [
      'farmName',
      'state',
      'district',
      'block',
      'village',
      'address',
      'pinCode',
      'latitude',
      'longitude',
      'livestockTypes',
      'status',
    ];

    const update = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        update[field] = req.body[field];
      }
    }

    if (update.farmName !== undefined) {
      update.farmName = String(update.farmName).trim();

      if (!update.farmName) {
        return res.status(400).json({
          success: false,
          message: 'Farm name cannot be empty.',
        });
      }
    }

    if (update.latitude !== undefined || update.longitude !== undefined) {
      const current = await Farm.findOne({ _id: farmId, owner: req.user._id }).select('latitude longitude').lean();
      const lat = Number(update.latitude ?? current?.latitude);
      const lng = Number(update.longitude ?? current?.longitude);
      update.location = Number.isFinite(lat) && Number.isFinite(lng) ? { type: 'Point', coordinates: [lng, lat] } : undefined;
    }

    const farm = await Farm.findOneAndUpdate(
      {
        _id: farmId,
        owner: req.user._id,
      },
      update,
      {
        new: true,
        runValidators: true,
      }
    );

    if (!farm) {
      return res.status(404).json({
        success: false,
        message: 'Farm not found.',
      });
    }

    await writeAudit(req.user, 'FARM_UPDATED', { farmId: String(farm._id), fields: Object.keys(update) }, 'Farm');

    return res.status(200).json({
      success: true,
      message: 'Farm updated successfully.',
      data: {
        farm,
      },
    });
  } catch (error) {
    next(error);
  }
};

const deleteFarm = async (req, res, next) => {
  try {
    const { farmId } = req.params;

    if (!mongoose.isValidObjectId(farmId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid farm id.',
      });
    }

    if (update.latitude !== undefined || update.longitude !== undefined) {
      const current = await Farm.findOne({ _id: farmId, owner: req.user._id }).select('latitude longitude').lean();
      const lat = Number(update.latitude ?? current?.latitude);
      const lng = Number(update.longitude ?? current?.longitude);
      update.location = Number.isFinite(lat) && Number.isFinite(lng) ? { type: 'Point', coordinates: [lng, lat] } : undefined;
    }

    const farm = await Farm.findOneAndUpdate(
      {
        _id: farmId,
        owner: req.user._id,
      },
      {
        status: 'inactive',
      },
      {
        new: true,
      }
    );

    if (!farm) {
      return res.status(404).json({
        success: false,
        message: 'Farm not found.',
      });
    }

    await writeAudit(req.user, 'FARM_DEACTIVATED', { farmId: String(farm._id) }, 'Farm');

    return res.status(200).json({
      success: true,
      message: 'Farm deactivated successfully.',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createFarm,
  listFarms,
  getFarm,
  updateFarm,
  deleteFarm,
};