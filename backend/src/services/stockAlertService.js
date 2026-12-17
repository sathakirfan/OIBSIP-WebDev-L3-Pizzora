const Ingredient = require('../models/Ingredient');
const Notification = require('../models/Notification');
const User = require('../models/User');
const env = require('../config/env');
const { sendEmail } = require('./emailService');
const { lowStockAlertEmailTemplate } = require('../templates/emailTemplates');

const ALERT_COOLDOWN_MS = 6 * 60 * 60 * 1000;

const resolveAdminRecipients = async () => {
  const admins = await User.find({ role: 'admin', isActive: true })
    .select('email')
    .lean();

  const emails = admins.map((a) => a.email).filter(Boolean);
  if (emails.length > 0) return emails;
  if (process.env.ADMIN_EMAIL) return [process.env.ADMIN_EMAIL];
  if (env.smtpUser) return [env.smtpUser];
  return [];
};

/**
 * Checks for ingredients at or below lowStockThreshold, deduplicates alerts using
 * lastAlertSentAt cooldown, sends Nodemailer alerts to admin(s), and logs Notifications.
 */
const checkAndSendLowStockAlerts = async ({ force = false } = {}) => {
  const now = Date.now();
  const lowItems = await Ingredient.find({
    $expr: { $lte: ['$stock', '$lowStockThreshold'] },
  }).sort({ stock: 1 });

  const dueItems = lowItems.filter((item) => {
    if (force) return true;
    if (!item.lastAlertSentAt) return true;
    return now - new Date(item.lastAlertSentAt).getTime() >= ALERT_COOLDOWN_MS;
  });

  if (dueItems.length === 0) {
    return {
      checkedCount: lowItems.length,
      alertedCount: 0,
      skippedByCooldown: lowItems.length,
      notifications: [],
    };
  }

  const recipients = await resolveAdminRecipients();
  if (recipients.length === 0) {
    return {
      checkedCount: lowItems.length,
      alertedCount: 0,
      reason: 'No admin recipient email available',
      notifications: [],
    };
  }

  const template = lowStockAlertEmailTemplate({ items: dueItems });
  let emailResult = { deliveredViaSmtp: false, messageId: null, previewUrl: null };
  let deliveryStatus = 'logged';

  try {
    emailResult = await sendEmail({
      to: recipients.join(','),
      subject: template.subject,
      html: template.html,
      text: template.text,
    });
    deliveryStatus = emailResult.deliveredViaSmtp ? 'sent' : 'logged';
  } catch (err) {
    deliveryStatus = 'failed';
    console.error('[StockAlertService] Email delivery failed:', err.message);
  }

  const sentAt = new Date();
  const notifications = [];

  for (const item of dueItems) {
    const targetRestock = Math.max(item.lowStockThreshold * 3 - item.stock, 20);
    const recommendedAction =
      item.stock === 0
        ? `Restock at least ${targetRestock} ${item.unit} immediately.`
        : `Order at least ${targetRestock} ${item.unit} to restore safe buffer.`;

    const notif = await Notification.create({
      type: 'low_stock',
      ingredient: item._id,
      recipientEmail: recipients.join(', '),
      subject: template.subject,
      message: `${item.name}: ${item.stock} ${item.unit} remaining (threshold: ${item.lowStockThreshold}). ${recommendedAction}`,
      status: deliveryStatus,
      meta: {
        stock: item.stock,
        lowStockThreshold: item.lowStockThreshold,
        recommendedAction,
        messageId: emailResult.messageId,
        previewUrl: emailResult.previewUrl,
      },
    });
    notifications.push(notif);

    item.lastAlertSentAt = sentAt;
    await item.save();
  }

  return {
    checkedCount: lowItems.length,
    alertedCount: dueItems.length,
    skippedByCooldown: lowItems.length - dueItems.length,
    deliveryStatus,
    previewUrl: emailResult.previewUrl || null,
    notifications,
  };
};

const getNotificationHistory = async (limit = 30) => {
  return Notification.find({ type: 'low_stock' })
    .sort({ createdAt: -1 })
    .limit(Math.min(100, Math.max(1, Number(limit) || 30)))
    .populate('ingredient', 'name category stock lowStockThreshold unit')
    .lean();
};

module.exports = {
  ALERT_COOLDOWN_MS,
  checkAndSendLowStockAlerts,
  getNotificationHistory,
};
