const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const { getUsers, updatePassword, saveResetToken } = require('./sheets');
const nodemailer = require('nodemailer');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(bodyParser.json());

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT),
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
});

// LOGIN
app.post('/login', async (req, res) => {
  const { email, password } = req.body;
  const users = await getUsers();
  const user = users.find(u => u[0] === email && u[1] === password);
  if(user) res.json({ success: true });
  else res.json({ success: false, error: 'Invalid credentials' });
});

// FORGOT PASSWORD
app.post('/forgot-password', async (req, res) => {
  const { email } = req.body;
  try {
    const users = await getUsers();
    const user = users.find(u => u[0] === email);
    if(!user) return res.json({ error: 'Email not found' });

    const token = Math.floor(100000 + Math.random() * 900000).toString();
    await saveResetToken(email, token);

    await transporter.sendMail({
      from: process.env.SMTP_FROM,
      to: email,
      subject: 'VIP Vault Password Reset',
      text: `Your reset token is: ${token}`
    });

    res.json({ message: 'Reset link sent!' });
  } catch(err) { 
    console.error(err); 
    res.json({ error: 'Server error' });
  }
});

// RESET PASSWORD
app.post('/reset-password', async (req, res) => {
  const { email, token, newPassword } = req.body;
  try {
    const users = await getUsers();
    const user = users.find(u => u[0] === email);
    if(!user) return res.json({ error: 'Email not found' });
    if(user[2] !== token) return res.json({ error: 'Invalid token' });

    await updatePassword(email, newPassword);
    await saveResetToken(email, ''); // clear token

    res.json({ message: 'Password reset successfully!' });
  } catch(err) {
    console.error(err);
    res.json({ error: 'Server error' });
  }
});

app.listen(process.env.PORT || 3000, () => console.log(`Server running on port ${process.env.PORT || 3000}`));
