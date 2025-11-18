 export function transferReceiptTemplate({ senderName, recipientName, amount, reference, date }) {
  return `
  <div style="font-family: Arial, sans-serif; background: #f9f9f9; padding: 20px;">
    <div style="max-width: 500px; margin: auto; background: #ffffff; border-radius: 10px; padding: 20px; border: 1px solid #eee;">
      <h2 style="text-align: center; color: #2e86de;"> Osave Wallet Transfer Receipt</h2>
      <p style="font-size: 15px;">Hi ${senderName},</p>
      <p style="font-size: 15px;">Your transfer was completed successfully. Below are your transaction details:</p>

      <table style="width: 100%; border-collapse: collapse; margin-top: 10px;">
        <tr><td><strong>Recipient:</strong></td><td>${recipientName}</td></tr>
        <tr><td><strong>Amount:</strong></td><td>₦${Number(amount).toLocaleString()}</td></tr>
        <tr><td><strong>Reference:</strong></td><td>${reference}</td></tr>
        <tr><td><strong>Date:</strong></td><td>${new Date(date).toLocaleString()}</td></tr>
      </table>

      <div style="text-align: center; margin-top: 20px;">
        <p>Thank you for using <strong>Osave Wallet</strong> </p>
        <small>Need help? Contact support@osave.com</small>
      </div>
    </div>
  </div>`
 }