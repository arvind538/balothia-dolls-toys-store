
const METROS = ['delhi', 'mumbai', 'kolkata', 'chennai', 'bengaluru', 'bangalore', 'hyderabad', 'pune', 'ahmedabad'];
const REMOTE_STATES = [
    'jammu', 'ladakh', 'himachal', 'uttarakhand', 'sikkim', 'arunachal', 'nagaland', 'manipur',
    'mizoram', 'tripura', 'meghalaya', 'assam', 'andaman', 'lakshadweep',
];

export const deliveryEstimate = (state = '', city = '') => {
    const s = String(state).toLowerCase();
    const c = String(city).toLowerCase();
    if (s.includes('rajasthan')) return '2 to 4 business days';
    if (METROS.some((m) => c.includes(m))) return '3 to 5 business days';
    if (REMOTE_STATES.some((r) => s.includes(r))) return '7 to 10 business days';
    return '4 to 7 business days';
};

// Indian PIN codes have 6 digits and never start with 0.
export const isPin = (v = '') => /^[1-9]\d{5}$/.test(v);