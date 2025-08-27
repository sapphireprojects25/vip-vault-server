// sheets.js
const { google } = require('googleapis');
require('dotenv').config();

const auth = new google.auth.JWT(
  process.env.GOOGLE_CLIENT_EMAIL,
  null,
  process.env.GOOGLE_PRIVATE_KEY.replace(/\\n/g, '\n'),
  ['https://www.googleapis.com/auth/spreadsheets']
);

const sheets = google.sheets({ version: 'v4', auth });
const SHEET_ID = process.env.SHEET_ID;
const SHEET_NAME = 'Sheet1'; // <- your tab name

async function getUsers() {
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SHEET_ID,
    range: `${SHEET_NAME}!A:C`, // email, password, resetToken
  });
  return res.data.values || [];
}

async function updatePassword(email, newPassword) {
  const users = await getUsers();
  const rowIndex = users.findIndex(u => u[0] === email);
  if (rowIndex === -1) throw new Error('User not found');

  await sheets.spreadsheets.values.update({
    spreadsheetId: SHEET_ID,
    range: `${SHEET_NAME}!B${rowIndex + 1}`,
    valueInputOption: 'RAW',
    requestBody: { values: [[newPassword]] }
  });
  return true;
}

async function saveResetToken(email, token) {
  const users = await getUsers();
  const rowIndex = users.findIndex(u => u[0] === email);
  if (rowIndex === -1) throw new Error('User not found');

  await sheets.spreadsheets.values.update({
    spreadsheetId: SHEET_ID,
    range: `${SHEET_NAME}!C${rowIndex + 1}`,
    valueInputOption: 'RAW',
    requestBody: { values: [[token]] }
  });
  return true;
}

module.exports = { getUsers, updatePassword, saveResetToken };
