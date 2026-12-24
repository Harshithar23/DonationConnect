import { appUrl, emailLayout } from './layout.js';

export function welcomeEmail({ name }) {
  const displayName = name || 'there';

  return {
    subject: 'Welcome to DonationConnect',
    text: `Hello ${displayName},\n\nWelcome to DonationConnect. Discover admin-approved NGO profiles, support community needs, and follow donation updates in one place.\n\nThank you for joining us.`,
    html: emailLayout({
      heading: `Welcome, ${displayName}!`,
      content: '<p style="line-height:1.7">Discover admin-approved NGO profiles, support community needs, and follow donation updates in one place. We are glad you are here.</p>',
      actionLabel: 'Explore DonationConnect',
      actionUrl: appUrl('/requests')
    })
  };
}
