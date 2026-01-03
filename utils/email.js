import nodemailer from "nodemailer";
import crypto from "crypto";

/* ===========================
   SMTP CONFIGURATION
=========================== */
const transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 465,
  secure: true,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS, // Gmail App Password
  },
});

// Verify SMTP (optional but recommended)
transporter.verify((err) => {
  if (err) console.error("❌ SMTP Error:", err);
  else console.log("✅ SMTP server ready");
});

/* ===========================
   OTP HELPERS
=========================== */
export const generateOTP = () =>
  Math.floor(100000 + Math.random() * 900000).toString();

export const hashOTP = (otp) =>
  crypto.createHash("sha256").update(otp).digest("hex");

/* ===========================
   EMAIL TEMPLATE
=========================== */
const generateVerificationEmail = (otp) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>HomeFoods Verification Code</title>
</head>
<body style="margin:0; padding:0; background:#f6f7f9; font-family:Arial, Helvetica, sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:30px 0;">
    <tr>
      <td align="center">
        <table width="100%" style="max-width:520px; background:#ffffff; padding:28px; border-radius:6px; box-shadow:0 2px 6px rgba(0,0,0,0.06);">
          
          <tr>
            <td style="font-size:20px; font-weight:600; color:#222;">
              GharKaaKhana
            </td>
          </tr>

          <tr>
            <td style="padding-top:16px; font-size:15px; color:#333;">
              Your verification code is:
            </td>
          </tr>

          <tr>
            <td align="center" style="padding:20px 0;">
              <div style="
                font-size:28px;
                font-weight:700;
                letter-spacing:6px;
                padding:14px 24px;
                border-radius:5px;
                background:#f1f3f5;
                color:#000;
                font-family: 'Courier New', monospace;
                display:inline-block;">
                ${otp}
              </div>
            </td>
          </tr>

          <tr>
            <td style="font-size:14px; color:#555;">
              This code will expire in <strong>10 minutes</strong>.
            </td>
          </tr>

          <tr>
            <td style="padding-top:10px; font-size:13px; color:#777;">
              If you did not request this code, you can safely ignore this email.
            </td>
          </tr>

          <tr>
            <td style="padding-top:24px; font-size:12px; color:#999;">
              © ${new Date().getFullYear()} GharKaaKhana
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`;

/* ===========================
   SEND EMAIL
=========================== */
export const sendEmail = async (to, otp) => {
  await transporter.sendMail({
    from: `GharKaaKhana <${process.env.SMTP_USER}>`,
    to,
    subject: "Your GharKaaKhana verification code",
    html: generateVerificationEmail(otp),
  });
};
