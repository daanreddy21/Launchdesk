import { isAdSenseLive } from '../lib/adsense';

/**
 * Public site contact & legal metadata.
 * Replace bracketed [PLACEHOLDER] values with your verified details before public launch.
 */
export const SITE_META = {
  contactEmail: 'launchdesk.jobs@gmail.com',
  whatsappCommunityUrl:
    'https://chat.whatsapp.com/J7rOir9g3QS5zuOacnFCp6?s=cl&p=a&iam=2',

  // Configuration placeholders — must be completed and reviewed before production launch
  operatorLegalName: 'LaunchDesk Jobs',
  registeredLocation: 'Tirupati, Andhra Pradesh, India',
  grievanceOfficerName: 'Daan Reddy A',
  governingJurisdiction: 'Tirupati, Andhra Pradesh, India',
  policyEffectiveDate: '30 December 2026',
  get adsenseStatusNote() {
    return isAdSenseLive()
      ? 'Google AdSense advertising is active on permitted public content pages.'
      : 'Google AdSense advertising is NOT currently enabled on this website (ADSENSE_ENABLED=false). The AdSense provisions below apply only if and when Google AdSense is activated.';
  },
};
