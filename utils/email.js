import nodemailer from "nodemailer";


const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

 export async function sendEmail(to, subject, text, html = null) {
  try {
    await transporter.sendMail({
      from: `"Osave Wallet" ${process.env.EMAIL_USER}`,
      to,
      subject,
      text,
      html: html || text, 
    });
    console.log(`📧 Email sent to ${to}: ${subject}`);
  } catch (error) {
    console.error("❌ Error sending email:", error.message);
  }
}
