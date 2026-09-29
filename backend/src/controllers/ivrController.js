const User = require('../models/User');
const RoleRecord = require('../models/RoleRecord');

const saveAnimalType = async (req, res) => {
  try {
    console.log('\n========== REAL IVR REQUEST ==========');

    console.log('Method:', req.method);
    console.log('Query:', req.query);
    console.log('Body:', req.body);
    console.log('Headers:', req.headers);

    // Exotel Passthru sends GET query parameters
    const callerNumber =
      req.query?.CallFrom ||
      req.query?.Callfrom ||
      req.query?.From ||
      req.body?.CallFrom ||
      req.body?.From ||
      req.body?.Call?.From;

    // Exotel sends the keypad input as "digits"
    let digits =
      req.query?.digits ||
      req.body?.digits ||
      req.body?.Digits ||
      req.body?.animalType;

    // Exotel digits may contain quotes, for example:
    // digits = '"1"'
    if (typeof digits === 'string') {
      digits = digits.trim().replace(/^"+|"+$/g, '');
    }

    console.log('Caller Number:', callerNumber);
    console.log('Digits Pressed:', digits);

    // Validate caller
    if (!callerNumber) {
      console.log('ERROR: Caller number not received.');

      return res.status(400).json({
        success: false,
        message: 'Caller number not received.',
      });
    }

    // Validate digits
    if (!digits) {
      console.log('ERROR: Digits not received.');

      return res.status(400).json({
        success: false,
        message: 'Digits not received.',
      });
    }

    // Convert keypad number to animal
    let animalType;

    switch (digits) {
      case '1':
        animalType = 'Cow';
        break;

      case '2':
        animalType = 'Buffalo';
        break;

      case '3':
        animalType = 'Goat';
        break;

      case '4':
        animalType = 'Sheep';
        break;

      default:
        animalType = `Unknown (${digits})`;
    }

    console.log('Animal Type:', animalType);

    // Find farmer
    console.log('Searching farmer:', callerNumber);

    const user = await User.findOne({
      mobile: callerNumber,
      role: 'Farmer',
    });

    if (!user) {
      console.log('Farmer NOT found:', callerNumber);

      return res.status(404).json({
        success: false,
        message: 'Farmer not found.',
      });
    }

    console.log('Farmer found:', user._id);

    // Save record
    const record = await RoleRecord.create({
      owner: user._id,
      role: user.role,
      collection: 'ivr_animal_type',

      data: {
        animalType,
        digits,
        callerNumber,
        source: 'IVR',
      },
    });

    console.log('\n========== IVR DATA SAVED ==========');
    console.log('Record ID:', record._id);
    console.log('Caller:', callerNumber);
    console.log('Digits:', digits);
    console.log('Animal:', animalType);
    console.log('====================================\n');

    // Exotel only needs a successful response
    return res.status(200).json({
      success: true,
      message: 'Animal type recorded successfully.',

      data: {
        recordId: record._id,
        animalType,
        digits,
        callerNumber,
      },
    });

  } catch (error) {
    console.error('\n========== IVR ERROR ==========');
    console.error(error);
    console.error('================================\n');

    return res.status(500).json({
      success: false,
      message: 'Failed to save animal type.',
    });
  }
};

module.exports = {
  saveAnimalType,
};