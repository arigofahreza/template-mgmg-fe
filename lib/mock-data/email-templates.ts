import { EmailTemplate } from '@/lib/store/types'

export const mockEmailTemplates: EmailTemplate[] = [
  {
    id: 'email-1',
    name: 'Welcome Email',
    channel: 'email',
    subject: 'Welcome to {{company}}! Get started today',
    fromName: 'Team {{company}}',
    fromEmail: 'noreply@example.com',
    previewText: 'Welcome aboard! Here is everything you need to get started.',
    htmlContent: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Welcome</title>
</head>
<body style="margin:0;padding:0;font-family:Inter,sans-serif;background:#f9f9f9;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f9f9f9;padding:40px 0;">
    <tr><td>
      <table width="600" align="center" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:8px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.1);">
        <tr><td style="background:#18181b;padding:32px 40px;">
          <h1 style="color:#ffffff;margin:0;font-size:24px;font-weight:700;letter-spacing:-0.5px;">TemplateHub</h1>
        </td></tr>
        <tr><td style="padding:40px;">
          <h2 style="color:#18181b;font-size:28px;font-weight:700;margin:0 0 16px;letter-spacing:-0.5px;">Welcome, {{name}}!</h2>
          <p style="color:#52525b;font-size:16px;line-height:1.7;margin:0 0 24px;">Your account at <strong>{{company}}</strong> is ready. We are excited to have you on board.</p>
          <a href="{{cta_link}}" style="display:inline-block;background:#8b5cf6;color:#ffffff;text-decoration:none;padding:14px 28px;border-radius:6px;font-weight:600;font-size:15px;">Get Started →</a>
          <p style="color:#a1a1aa;font-size:14px;margin:32px 0 0;line-height:1.6;">If you have any questions, just reply to this email.</p>
        </td></tr>
        <tr><td style="padding:24px 40px;background:#f4f4f5;border-top:1px solid #e4e4e7;">
          <p style="color:#a1a1aa;font-size:13px;margin:0;">© 2024 {{company}}. All rights reserved.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    status: 'active',
    createdAt: '2024-01-15T08:00:00Z',
    updatedAt: '2024-03-10T14:22:00Z',
    tags: ['onboarding', 'transactional'],
  },
  {
    id: 'email-2',
    name: 'Password Reset',
    channel: 'email',
    subject: 'Reset your {{company}} password',
    fromName: 'Security Team',
    fromEmail: 'security@example.com',
    previewText: 'We received a request to reset your password.',
    htmlContent: `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /><title>Password Reset</title></head>
<body style="margin:0;padding:0;font-family:Inter,sans-serif;background:#f9f9f9;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f9f9f9;padding:40px 0;">
    <tr><td>
      <table width="600" align="center" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:8px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.1);">
        <tr><td style="background:#18181b;padding:32px 40px;">
          <h1 style="color:#ffffff;margin:0;font-size:24px;font-weight:700;">TemplateHub</h1>
        </td></tr>
        <tr><td style="padding:40px;">
          <h2 style="color:#18181b;font-size:24px;font-weight:700;margin:0 0 16px;">Reset your password</h2>
          <p style="color:#52525b;font-size:16px;line-height:1.7;margin:0 0 24px;">Hi {{name}}, we received a request to reset your password. Click the button below to choose a new one.</p>
          <a href="{{reset_link}}" style="display:inline-block;background:#dc2626;color:#ffffff;text-decoration:none;padding:14px 28px;border-radius:6px;font-weight:600;font-size:15px;">Reset Password</a>
          <p style="color:#a1a1aa;font-size:13px;margin:24px 0 0;">This link expires in 1 hour. If you did not request a reset, ignore this email.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    status: 'active',
    createdAt: '2024-01-20T09:00:00Z',
    updatedAt: '2024-03-08T11:00:00Z',
    tags: ['security', 'transactional'],
  },
  {
    id: 'email-3',
    name: 'Invoice Notification',
    channel: 'email',
    subject: 'Invoice #{{invoice_number}} — {{amount}} due',
    fromName: 'Billing Team',
    fromEmail: 'billing@example.com',
    previewText: 'Your invoice is ready for payment.',
    htmlContent: `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /><title>Invoice</title></head>
<body style="margin:0;padding:0;font-family:Inter,sans-serif;background:#f9f9f9;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 0;background:#f9f9f9;">
    <tr><td>
      <table width="600" align="center" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:8px;overflow:hidden;">
        <tr><td style="padding:32px 40px;background:#18181b;">
          <h1 style="color:#fff;margin:0;font-size:24px;font-weight:700;">TemplateHub</h1>
        </td></tr>
        <tr><td style="padding:40px;">
          <h2 style="color:#18181b;margin:0 0 8px;font-size:22px;font-weight:700;">Invoice #{{invoice_number}}</h2>
          <p style="color:#52525b;margin:0 0 32px;">Hi {{name}}, please find your invoice details below.</p>
          <table width="100%" style="border:1px solid #e4e4e7;border-radius:6px;overflow:hidden;">
            <tr style="background:#f4f4f5;"><td style="padding:12px 16px;color:#71717a;font-size:13px;font-weight:600;">DESCRIPTION</td><td style="padding:12px 16px;color:#71717a;font-size:13px;font-weight:600;text-align:right;">AMOUNT</td></tr>
            <tr><td style="padding:16px;color:#18181b;">{{plan_name}} — {{billing_period}}</td><td style="padding:16px;color:#18181b;text-align:right;font-weight:600;">{{amount}}</td></tr>
          </table>
          <p style="margin:24px 0;color:#52525b;font-size:14px;">Due date: <strong>{{due_date}}</strong></p>
          <a href="{{payment_link}}" style="display:inline-block;background:#8b5cf6;color:#fff;text-decoration:none;padding:14px 28px;border-radius:6px;font-weight:600;">Pay Now</a>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    status: 'active',
    createdAt: '2024-02-01T08:00:00Z',
    updatedAt: '2024-03-12T09:30:00Z',
    tags: ['billing', 'transactional'],
  },
  {
    id: 'email-4',
    name: 'Account Verification',
    channel: 'email',
    subject: 'Verify your email address',
    fromName: 'Team {{company}}',
    fromEmail: 'noreply@example.com',
    previewText: 'Please verify your email to activate your account.',
    htmlContent: `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /><title>Verify Email</title></head>
<body style="margin:0;padding:0;font-family:Inter,sans-serif;background:#f9f9f9;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 0;background:#f9f9f9;">
    <tr><td>
      <table width="600" align="center" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:8px;overflow:hidden;">
        <tr><td style="padding:32px 40px;background:#18181b;">
          <h1 style="color:#fff;margin:0;font-size:24px;font-weight:700;">TemplateHub</h1>
        </td></tr>
        <tr><td style="padding:40px;text-align:center;">
          <div style="width:64px;height:64px;background:#f0fdf4;border-radius:50%;margin:0 auto 24px;display:flex;align-items:center;justify-content:center;">
            <span style="font-size:28px;">✉</span>
          </div>
          <h2 style="color:#18181b;margin:0 0 16px;font-size:24px;font-weight:700;">Verify your email</h2>
          <p style="color:#52525b;font-size:16px;line-height:1.7;margin:0 0 8px;">Hi {{name}}, use the code below to verify your email address:</p>
          <div style="background:#f4f4f5;border-radius:8px;padding:24px;margin:24px 0;font-size:36px;font-weight:700;letter-spacing:12px;color:#18181b;font-family:monospace;">{{otp_code}}</div>
          <p style="color:#a1a1aa;font-size:13px;">This code expires in 15 minutes.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    status: 'draft',
    createdAt: '2024-02-10T10:00:00Z',
    updatedAt: '2024-02-10T10:00:00Z',
    tags: ['onboarding', 'verification'],
  },
  {
    id: 'email-5',
    name: 'Monthly Report',
    channel: 'email',
    subject: '{{month}} Report — {{company}}',
    fromName: 'Analytics Team',
    fromEmail: 'reports@example.com',
    previewText: 'Your monthly performance report is ready.',
    htmlContent: `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /><title>Monthly Report</title></head>
<body style="margin:0;padding:0;font-family:Inter,sans-serif;background:#f9f9f9;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 0;background:#f9f9f9;">
    <tr><td>
      <table width="600" align="center" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:8px;overflow:hidden;">
        <tr><td style="padding:32px 40px;background:#18181b;">
          <h1 style="color:#fff;margin:0;font-size:24px;font-weight:700;">TemplateHub</h1>
          <p style="color:#a1a1aa;margin:8px 0 0;font-size:14px;">{{month}} Performance Report</p>
        </td></tr>
        <tr><td style="padding:40px;">
          <h2 style="color:#18181b;margin:0 0 8px;font-size:22px;font-weight:700;">Hi {{name}},</h2>
          <p style="color:#52525b;margin:0 0 32px;line-height:1.7;">Here is your {{month}} summary.</p>
          <table width="100%" cellspacing="0" style="border-collapse:collapse;">
            <tr>
              <td style="padding:16px;background:#f4f4f5;border-radius:6px;text-align:center;width:33%;">
                <p style="font-size:28px;font-weight:700;color:#18181b;margin:0;">{{total_sent}}</p>
                <p style="color:#71717a;font-size:13px;margin:4px 0 0;">Emails Sent</p>
              </td>
              <td style="width:16px;"></td>
              <td style="padding:16px;background:#f4f4f5;border-radius:6px;text-align:center;width:33%;">
                <p style="font-size:28px;font-weight:700;color:#8b5cf6;margin:0;">{{open_rate}}%</p>
                <p style="color:#71717a;font-size:13px;margin:4px 0 0;">Open Rate</p>
              </td>
              <td style="width:16px;"></td>
              <td style="padding:16px;background:#f4f4f5;border-radius:6px;text-align:center;width:33%;">
                <p style="font-size:28px;font-weight:700;color:#22c55e;margin:0;">{{click_rate}}%</p>
                <p style="color:#71717a;font-size:13px;margin:4px 0 0;">Click Rate</p>
              </td>
            </tr>
          </table>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    status: 'archived',
    createdAt: '2024-01-05T08:00:00Z',
    updatedAt: '2024-01-31T23:59:00Z',
    tags: ['reporting', 'analytics'],
  },
]
