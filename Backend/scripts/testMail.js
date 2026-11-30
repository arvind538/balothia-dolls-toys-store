// Run this with: node scripts/testMail.js
// It sends one test email using the SMTP settings in your .env file.
require('dotenv').config();
const nodemailer = require('nodemailer');

const required = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'MAIL_FROM'];
const missing = required.filter((k) => !process.env[k] || !process.env[k].trim());

console.log('--- Checking .env values ---');
required.forEach((k) => {
    const v = process.env[k];
    // The password is partly hidden, so it is safe to show in the terminal.
    const show = k === 'SMTP_PASS' ? (v ? `${v.slice(0, 4)}********` : undefined) : v;
    console.log(`${k} = ${show || '(MISSING)'}`);
});

if (missing.length) {
    console.log(`\nStop: these keys are missing or empty in your .env file: ${missing.join(', ')}`);
    console.log('Fill them in Backend/.env and run this script again.');
    process.exit(1);
}

// Extra check: hidden spaces or invisible characters often break a password silently,
// without showing up when you simply look at the .env file.
const rawUser = process.env.SMTP_USER || '';
const rawPass = process.env.SMTP_PASS || '';

console.log('\n--- SMTP_USER deep check ---');
console.log('Length:', rawUser.length);
console.log('Has leading/trailing space:', rawUser !== rawUser.trim());

console.log('\n--- SMTP_PASS deep check ---');
console.log('Length:', rawPass.length);
console.log('Has leading/trailing space:', rawPass !== rawPass.trim());
console.log('Character codes (first 10):', [...rawPass.slice(0, 10)].map((c) => c.charCodeAt(0)));
console.log('Character codes (last 10):', [...rawPass.slice(-10)].map((c) => c.charCodeAt(0)));
// A normal character code is between 33 and 126 (standard keyboard characters).
// Anything outside that range (for example 160, 8216, 8217) is an invisible or "smart" character
// that likely came from copying out of Word, a PDF, or a web page instead of plain text.
const oddChars = [...rawPass].filter((c) => c.charCodeAt(0) < 33 || c.charCodeAt(0) > 126);
if (oddChars.length) {
    console.log('WARNING: Found unusual (non-standard) characters in SMTP_PASS:', oddChars.map((c) => c.charCodeAt(0)));
} else {
    console.log('No unusual characters found in SMTP_PASS — it looks like plain text.');
}

const to = process.argv[2] || process.env.SMTP_USER;

(async () => {
    console.log(`\n--- Connecting to ${process.env.SMTP_HOST}:${process.env.SMTP_PORT} ---`);
    const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT),
        secure: Number(process.env.SMTP_PORT) === 465, // true only for port 465
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });

    try {
        await transporter.verify();
        console.log('Connection and login successful.');
    } catch (err) {
        console.log('\nCONNECTION/LOGIN FAILED:');
        console.log(err.message);
        process.exit(1);
    }

    try {
        console.log(`\nSending a test email to: ${to}`);
        const info = await transporter.sendMail({
            from: process.env.MAIL_FROM,
            to,
            subject: 'Balothia Toys & Dolls - SMTP test email',
            text: 'If you are reading this, your email settings are working correctly.',
        });
        console.log('Email sent successfully. Message ID:', info.messageId);
        console.log('Check the inbox (and the spam folder) of:', to);
    } catch (err) {
        console.log('\nSEND FAILED:');
        console.log(err.message);
        process.exit(1);
    }
})();