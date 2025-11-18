// utils/smsTemplate.js
export function transferReceiptSMSTemplate({ senderName, recipientName, amount, reference, date }) {
  return `
Osave Wallet Transfer Receipt

Hi ${senderName},
You sent ₦${Number(amount).toLocaleString()} to ${recipientName}.
Ref: ${reference}
Date: ${new Date(date).toLocaleString()}

Thank you for using Osave Wallet.
`;
}

export function receiveMoneySMSTemplate({ senderName, recipientName, amount, reference, date }) {
  return `
Osave Wallet Notification

Hi ${recipientName},
You received ₦${Number(amount).toLocaleString()} from ${senderName}.
Ref: ${reference}
Date: ${new Date(date).toLocaleString()}

Thank you for using Osave Wallet.
`;
}
