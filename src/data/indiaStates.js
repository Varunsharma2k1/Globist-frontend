/**
 * Every Indian state and UT, one hub each. Mirror of the server list
 * (server/src/modules/regionHub/states.js): keep the two in step. The
 * server's /regions/directory adds live flags and tape counts; this list
 * paints Explore instantly and offline.
 */
// [code, key, name, zone]
const ROWS = [
  ['HP', 'himachal-pradesh', 'Himachal Pradesh', 'North'],
  ['UK', 'uttarakhand', 'Uttarakhand', 'North'],
  ['LA', 'ladakh', 'Ladakh', 'North'],
  ['JK', 'jammu-kashmir', 'Jammu & Kashmir', 'North'],
  ['PB', 'punjab', 'Punjab', 'North'],
  ['HR', 'haryana', 'Haryana', 'North'],
  ['CH', 'chandigarh', 'Chandigarh', 'North'],
  ['DL', 'delhi', 'Delhi', 'North'],
  ['UP', 'uttar-pradesh', 'Uttar Pradesh', 'North'],
  ['RJ', 'rajasthan', 'Rajasthan', 'West'],
  ['GJ', 'gujarat', 'Gujarat', 'West'],
  ['MH', 'maharashtra', 'Maharashtra', 'West'],
  ['GA', 'goa', 'Goa', 'West'],
  ['DH', 'dadra-nagar-haveli-daman-diu', 'Dadra & Nagar Haveli and Daman & Diu', 'West'],
  ['MP', 'madhya-pradesh', 'Madhya Pradesh', 'Central'],
  ['CG', 'chhattisgarh', 'Chhattisgarh', 'Central'],
  ['KL', 'kerala', 'Kerala', 'South'],
  ['KA', 'karnataka', 'Karnataka', 'South'],
  ['TN', 'tamil-nadu', 'Tamil Nadu', 'South'],
  ['AP', 'andhra-pradesh', 'Andhra Pradesh', 'South'],
  ['TS', 'telangana', 'Telangana', 'South'],
  ['PY', 'puducherry', 'Puducherry', 'South'],
  ['WB', 'west-bengal', 'West Bengal', 'East'],
  ['OD', 'odisha', 'Odisha', 'East'],
  ['BR', 'bihar', 'Bihar', 'East'],
  ['JH', 'jharkhand', 'Jharkhand', 'East'],
  ['SK', 'sikkim', 'Sikkim', 'Northeast'],
  ['ML', 'meghalaya', 'Meghalaya', 'Northeast'],
  ['AS', 'assam', 'Assam', 'Northeast'],
  ['AR', 'arunachal-pradesh', 'Arunachal Pradesh', 'Northeast'],
  ['NL', 'nagaland', 'Nagaland', 'Northeast'],
  ['MN', 'manipur', 'Manipur', 'Northeast'],
  ['MZ', 'mizoram', 'Mizoram', 'Northeast'],
  ['TR', 'tripura', 'Tripura', 'Northeast'],
  ['AN', 'andaman-nicobar', 'Andaman & Nicobar', 'Islands'],
  ['LD', 'lakshadweep', 'Lakshadweep', 'Islands'],
];

export const STATES = ROWS.map(([code, key, name, zone]) => ({ code, key, name, zone }));
export const STATE_BY_CODE = Object.fromEntries(STATES.map((s) => [s.code, s]));

// The 8 union territories in the list above. Everything else is a state.
// India today: 28 states + 8 UTs = 36 hubs.
const UT_CODES = new Set(['AN', 'CH', 'DH', 'DL', 'JK', 'LA', 'LD', 'PY']);
export const UT_COUNT = STATES.filter((s) => UT_CODES.has(s.code)).length; // 8
export const STATE_COUNT = STATES.length - UT_COUNT; // 28

// Where trips and operators are live today (the directory call confirms).
export const LIVE_REGION_KEYS = ['himachal-pradesh', 'uttarakhand'];

// Explore groups the rest of India by zone, in this order.
export const ZONES = ['North', 'Northeast', 'West', 'South', 'East', 'Central', 'Islands'];
