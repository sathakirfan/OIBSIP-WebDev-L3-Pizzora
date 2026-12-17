const wrapEmailLayout = (title, bodyHtml) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
</head>
<body style="margin:0;padding:0;background:#FFF9F2;font-family:Arial,Helvetica,sans-serif;color:#242424;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width:560px;background:#FFFFFF;border-radius:16px;border:1px solid #EAE0D5;overflow:hidden;">
          <tr>
            <td style="background:#171717;padding:24px 28px;">
              <span style="font-size:22px;font-weight:700;color:#FFFFFF;letter-spacing:0.5px;">PIZZORA</span>
              <span style="display:inline-block;margin-left:8px;padding:3px 10px;border-radius:999px;background:#FF6B2C;color:#FFFFFF;font-size:11px;font-weight:700;">ARTISAN KITCHEN</span>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              ${bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="padding:18px 28px;background:#FFF9F2;border-top:1px solid #F0E6DC;font-size:12px;color:#777777;">
              PIZZORA Pizza Delivery &amp; Kitchen Platform. If you did not request this email, you can safely ignore it.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`;

const verificationEmailTemplate = ({ name, verificationUrl }) => ({
  subject: 'Verify your PIZZORA account email',
  text: `Hi ${name},\n\nWelcome to PIZZORA! Verify your email address within 24 hours:\n${verificationUrl}\n`,
  html: wrapEmailLayout(
    'Verify Your Email',
    `
    <h2 style="margin:0 0 12px;font-size:20px;color:#171717;">Welcome to PIZZORA, ${name}!</h2>
    <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#444444;">
      Please confirm your email address to unlock full ordering, saved delivery addresses, and live order tracking. This link expires in 24 hours.
    </p>
    <p style="margin:0 0 24px;">
      <a href="${verificationUrl}" style="display:inline-block;background:#FF6B2C;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:14px;padding:12px 24px;border-radius:10px;">
        Verify Email Address
      </a>
    </p>
    <p style="margin:0;font-size:12px;color:#777777;word-break:break-all;">
      Or paste this link into your browser:<br />${verificationUrl}
    </p>
    `
  ),
});

const passwordResetEmailTemplate = ({ name, resetUrl }) => ({
  subject: 'Reset your PIZZORA password',
  text: `Hi ${name},\n\nReset your PIZZORA password within 30 minutes using this link:\n${resetUrl}\n`,
  html: wrapEmailLayout(
    'Reset Your Password',
    `
    <h2 style="margin:0 0 12px;font-size:20px;color:#171717;">Password Reset Request</h2>
    <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#444444;">
      Hi ${name}, we received a request to reset your PIZZORA account password. This link is valid for 30 minutes and can only be used once.
    </p>
    <p style="margin:0 0 24px;">
      <a href="${resetUrl}" style="display:inline-block;background:#171717;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:14px;padding:12px 24px;border-radius:10px;">
        Reset Password
      </a>
    </p>
    <p style="margin:0;font-size:12px;color:#777777;word-break:break-all;">
      Or paste this link into your browser:<br />${resetUrl}
    </p>
    `
  ),
});

const lowStockAlertEmailTemplate = ({ items }) => {
  const rowsHtml = items
    .map((item) => {
      const targetRestock = Math.max(item.lowStockThreshold * 3 - item.stock, 20);
      const recommendedAction =
        item.stock === 0
          ? `URGENT: Out of stock. Restock at least ${targetRestock} ${item.unit} immediately.`
          : `Order at least ${targetRestock} ${item.unit} to restore safe kitchen buffer.`;

      return `
        <tr>
          <td style="padding:10px;border-bottom:1px solid #EAE0D5;font-weight:700;">${item.name} <span style="font-weight:400;color:#777;">(${item.category})</span></td>
          <td style="padding:10px;border-bottom:1px solid #EAE0D5;color:#DC2626;font-weight:700;">${item.stock} ${item.unit}</td>
          <td style="padding:10px;border-bottom:1px solid #EAE0D5;">${item.lowStockThreshold} ${item.unit}</td>
          <td style="padding:10px;border-bottom:1px solid #EAE0D5;font-size:12px;">${recommendedAction}</td>
        </tr>
      `;
    })
    .join('');

  const textLines = items
    .map((item) => {
      const targetRestock = Math.max(item.lowStockThreshold * 3 - item.stock, 20);
      return `- ${item.name} (${item.category}): Current Stock = ${item.stock} ${item.unit}, Minimum Threshold = ${item.lowStockThreshold} ${item.unit}. Recommended Action: Restock at least ${targetRestock} ${item.unit}.`;
    })
    .join('\n');

  return {
    subject: `PIZZORA Low-Stock Alert: ${items.length} ingredient(s) need attention`,
    text: `PIZZORA Kitchen Inventory Alert\n\n${textLines}\n`,
    html: wrapEmailLayout(
      'Low-Stock Inventory Alert',
      `
      <h2 style="margin:0 0 10px;font-size:20px;color:#171717;">Low-Stock Kitchen Alert</h2>
      <p style="margin:0 0 18px;font-size:14px;color:#444444;line-height:1.5;">
        The following ${items.length} ingredient(s) have fallen at or below their configured minimum stock threshold:
      </p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;font-size:13px;">
        <thead>
          <tr style="background:#FFF9F2;text-align:left;">
            <th style="padding:10px;border-bottom:2px solid #EAE0D5;">Ingredient</th>
            <th style="padding:10px;border-bottom:2px solid #EAE0D5;">Current Stock</th>
            <th style="padding:10px;border-bottom:2px solid #EAE0D5;">Min Threshold</th>
            <th style="padding:10px;border-bottom:2px solid #EAE0D5;">Recommended Action</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>
      `
    ),
  };
};

module.exports = {
  wrapEmailLayout,
  verificationEmailTemplate,
  passwordResetEmailTemplate,
  lowStockAlertEmailTemplate,
};
