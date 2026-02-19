import express from 'express';
import nodemailer from 'nodemailer';
import cors from 'cors';
import multer from 'multer';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

dotenv.config();

const app = express();
const port = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Configure Multer for File Uploads
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

// API Route
app.post('/send-email', upload.single('resume'), async (req, res) => {
    const { name, email, message } = req.body;
    const file = req.file;

    // Gmail SMTP Configuration
    // IMPORTANT: For Gmail, you should use 'App Passwords' instead of your regular password.
    const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
            user: process.env.EMAIL_USER || 'rajatmahadule2004@gmail.com',
            pass: process.env.EMAIL_PASS // This should be your App Password
        }
    });

    const mailOptions = {
        from: email,
        to: 'rajatmahadule2004@gmail.com',
        subject: `New Project Inquiry from ${name}`,
        text: `Name: ${name}\nEmail: ${email}\n\nMessage:\n${message}`,
        attachments: file ? [
            {
                filename: file.originalname,
                content: file.buffer
            }
        ] : []
    };

    try {
        await transporter.sendMail(mailOptions);
        res.status(200).json({ success: true, message: 'Email sent successfully!' });
    } catch (error) {
        console.error('Error sending email:', error);
        res.status(500).json({ success: false, message: 'Failed to send email.' });
    }
});

app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
});
