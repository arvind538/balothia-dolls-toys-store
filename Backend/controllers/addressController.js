const Address = require('../models/Address');
const { asyncHandler, httpError } = require('../middleware/error');
const { isName, isPhone } = require('../utils/validate');

const MAX_ADDRESSES = 10;
const PIN = /^[1-9]\d{5}$/;
const TYPES = ['home', 'work', 'other'];

// Validates and cleans the address sent from the form.
const clean = (b) => {
    const name = String(b.name || '').trim();
    const phone = String(b.phone || '').trim();
    const pincode = String(b.pincode || '').trim();
    const city = String(b.city || '').trim();
    const state = String(b.state || '').trim();
    const line1 = String(b.line1 || '').trim();
    const area = String(b.area || '').trim().slice(0, 120);
    const landmark = String(b.landmark || '').trim().slice(0, 80);
    const type = TYPES.includes(b.type) ? b.type : 'home';

    if (!isName(name)) throw httpError(400, 'Please enter a valid full name');
    if (!isPhone(phone)) throw httpError(400, 'Please enter a valid 10-digit mobile number');
    if (!PIN.test(pincode)) throw httpError(400, 'Please enter a valid 6-digit PIN code');
    if (city.length < 2) throw httpError(400, 'Please enter the city');
    if (state.length < 2) throw httpError(400, 'Please enter the state');
    if (line1.length < 3) throw httpError(400, 'Please enter your house number, flat or building');

    return { name, phone, pincode, city, state, line1, area, landmark, type };
};

exports.list = asyncHandler(async (req, res) => {
    res.json(await Address.find({ user: req.user._id }).sort({ isDefault: -1, updatedAt: -1 }));
});

exports.create = asyncHandler(async (req, res) => {
    const data = clean(req.body);
    const count = await Address.countDocuments({ user: req.user._id });
    if (count >= MAX_ADDRESSES) throw httpError(400, `You can save up to ${MAX_ADDRESSES} addresses`);

    const makeDefault = count === 0 || !!req.body.isDefault; // the first address is always the default
    if (makeDefault) await Address.updateMany({ user: req.user._id }, { isDefault: false });

    const address = await Address.create({ ...data, user: req.user._id, isDefault: makeDefault });
    res.status(201).json(address);
});

exports.update = asyncHandler(async (req, res) => {
    const a = await Address.findOne({ _id: req.params.id, user: req.user._id });
    if (!a) throw httpError(404, 'Address not found');

    a.set(clean(req.body));
    if (req.body.isDefault) {
        await Address.updateMany({ user: req.user._id, _id: { $ne: a._id } }, { isDefault: false });
        a.isDefault = true;
    }
    await a.save();
    res.json(a);
});

exports.setDefault = asyncHandler(async (req, res) => {
    const a = await Address.findOne({ _id: req.params.id, user: req.user._id });
    if (!a) throw httpError(404, 'Address not found');
    await Address.updateMany({ user: req.user._id }, { isDefault: false });
    a.isDefault = true;
    await a.save();
    res.json(a);
});

exports.remove = asyncHandler(async (req, res) => {
    const a = await Address.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!a) throw httpError(404, 'Address not found');

    // If the default address was removed, the most recent remaining one becomes the default.
    if (a.isDefault) {
        const next = await Address.findOne({ user: req.user._id }).sort({ updatedAt: -1 });
        if (next) {
            next.isDefault = true;
            await next.save();
        }
    }
    res.json({ message: 'Address removed' });
});