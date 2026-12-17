const nodemailer = require('nodemailer');
const env = require('../config/env');

let cachedTransporter = null;

const isSmtpConfigured = () =>
  Boolean(env.smtpHost && env.smtpUser && env.smtpPass);

const getTransporter = () => {
  if (cachedTransporter) return cachedTransporter;

  if (isSmtpConfigured()) {
    cachedTransporter = nodemailer.createTransport({
      host: env.smtpHost,
      port: env.smtpPort,
      secure: env.smtpSecure,
      auth: {
        user: env.smtpUser,
        pass: env.smtpPass,
      },
    });
  } else {
    cachedTransporter = nodemailer.createTransport({
      jsonTransport: true,
    });
  }

  return cachedTransporter;
};

/**
 * Send email via Nodemailer SMTP when configured, or capture safely in dev/test mode.
 */
const sendEmail = async ({ to, subject, html, text }) => {
  const transporter = getTransporter();
  const configured = isSmtpConfigured();

  const info = await transporter.sendMail({
    from: env.emailFrom,
    to,
    subject,
    text,
    html,
  });

  if (!configured && env.nodeEnv !== 'test') {
    console.info(
      `[EmailService] SMTP credentials not configured; simulated email to ${to} (${subject}).`
    );
  } else if (configured && env.nodeEnv === 'development') {
    const previewUrl = nodemailer.getTestMessageUrl(info);
    if (previewUrl) {
      console.info(`[EmailService] Ethereal Preview URL: ${previewUrl}`);
    }
  }

  return {
    deliveredViaSmtp: configured,
    messageId: info.messageId || null,
    previewUrl: configured ? nodemailer.getTestMessageUrl(info) || null : null,
  };
};

module.exports = {
  sendEmail,
  isSmtpConfigured,
};
