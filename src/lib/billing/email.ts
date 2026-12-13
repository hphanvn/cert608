export async function sendOtpEmail(options: {
  to: string;
  code: string;
  purpose: 'login' | 'restore';
}): Promise<{ sent: boolean; simulated?: boolean }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from =
    process.env.RESEND_FROM_EMAIL?.trim() || 'Cert608 <noreply@cert608.com>';

  if (!apiKey) {
    if (process.env.NODE_ENV !== 'production') {
      console.info(
        `[Cert608 Dev] ${options.purpose.toUpperCase()} verification code for ${options.to}: ${options.code}`,
      );
      return { sent: true, simulated: true };
    }
    return { sent: false };
  }

  const subject =
    options.purpose === 'restore'
      ? 'Your Cert608 Restore Purchase Code'
      : 'Your Cert608 Sign-In Code';
  const headline =
    options.purpose === 'restore'
      ? 'Use this 6-digit verification code to restore your Cert608 Pro access:'
      : 'Use this 6-digit verification code to sign in to Cert608 and sync your study progress:';

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [options.to],
      subject,
      text: [
        headline,
        '',
        options.code,
        '',
        'This code expires in 10 minutes. If you did not request it, you can ignore this email.',
      ].join('\n'),
    }),
  });

  if (!res.ok) {
    const msg = await res.text().catch(() => '');
    console.error(`Resend email delivery failed (${res.status}): ${msg}`);
    return { sent: false };
  }

  return { sent: true };
}

export async function sendRestoreCodeEmail(options: {
  to: string;
  code: string;
}): Promise<{ sent: boolean; simulated?: boolean }> {
  return sendOtpEmail({ ...options, purpose: 'restore' });
}

export async function sendDailyReportEmail(options: {
  to: string;
  subject: string;
  text: string;
  html: string;
  unsubscribeUrl: string;
}): Promise<{ sent: boolean; simulated?: boolean }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from =
    process.env.RESEND_FROM_EMAIL?.trim() || 'Cert608 <noreply@cert608.com>';

  if (!apiKey) {
    if (process.env.NODE_ENV !== 'production') {
      console.info(
        `[Cert608 Dev] Daily report email for ${options.to}: ${options.subject}\n${options.text}`,
      );
      return { sent: true, simulated: true };
    }
    return { sent: false };
  }

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [options.to],
      subject: options.subject,
      text: options.text,
      html: options.html,
      headers: {
        'List-Unsubscribe': `<${options.unsubscribeUrl}>`,
        'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
      },
    }),
  });

  if (!res.ok) {
    const msg = await res.text().catch(() => '');
    console.error(`Resend daily report delivery failed (${res.status}): ${msg}`);
    return { sent: false };
  }

  return { sent: true };
}

export async function sendReferralRewardEmail(options: {
  to: string;
  code: string;
  rewardCents: number;
  redemptionsCount: number;
  maxRedemptions: number;
  refundedCentsTotal: number;
  shareUrl: string;
}): Promise<{ sent: boolean; simulated?: boolean }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from =
    process.env.RESEND_FROM_EMAIL?.trim() || 'Cert608 <noreply@cert608.com>';
  const rewardDollars = `$${(options.rewardCents / 100).toFixed(0)}`;
  const totalDollars = `$${(options.refundedCentsTotal / 100).toFixed(0)}`;
  const subject = `You earned ${rewardDollars} back on Cert608! (${options.redemptionsCount}/${options.maxRedemptions} classmates)`;

  const text = [
    `Nice work! A classmate just unlocked Cert608 Pro using your referral code (${options.code}).`,
    '',
    `We automatically issued a ${rewardDollars} partial refund back to your original payment method (allow 3-5 business days to appear on your statement).`,
    '',
    `Cashback progress: ${options.redemptionsCount}/${options.maxRedemptions} classmates · ${totalDollars} total refunded`,
    '',
    `Share your link with another classmate (they get $5 off the 90-Day Pass):`,
    options.shareUrl,
  ].join('\n');

  if (!apiKey) {
    if (process.env.NODE_ENV !== 'production') {
      console.info(
        `[Cert608 Dev] Referral reward email for ${options.to}: ${subject}`,
      );
      return { sent: true, simulated: true };
    }
    return { sent: false };
  }

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [options.to],
      subject,
      text,
    }),
  });

  if (!res.ok) {
    const msg = await res.text().catch(() => '');
    console.error(
      `Resend referral reward email failed (${res.status}): ${msg}`,
    );
    return { sent: false };
  }

  return { sent: true };
}
