// Single source of truth for facts that must stay identical across pages and structured data.
export const SITE = {
  url: 'https://www.atharvawealth.com',
  name: 'Atharva Wealth',
  arn: 'ARN-359582',
  foundingYear: 2012,
  experience: '18+ years',
  phone: '+91 90290 05170',
  phoneIntl: '+919029005170',
  email: 'atharvawealth2011@gmail.com',
  address: {
    street: 'The Gateway, Commercial Building, 11th Floor, Office No. 1104, Mulund Goregaon Link Road',
    locality: 'Mulund West, Mumbai',
    region: 'Maharashtra',
    postalCode: '400080',
    country: 'IN',
  },
  founders: [
    { name: 'Devang Visaria', title: 'Founder', url: '/founder' },
    { name: 'Meghna Visaria', title: 'Co-Founder & CEO', url: '/meghna' },
  ],
  ogImage: 'https://www.atharvawealth.com/og-image.jpg',
};

export const MF_RISK_LINE =
  'Mutual fund investments are subject to market risks, read all scheme related documents carefully.';
export const PAST_PERFORMANCE_LINE =
  'Past performance is not indicative of future returns. Illustrations, calculators and case studies on this website are for general information only and are not guarantees, quotes or investment advice.';

export const BLOG_CATEGORIES = [
  'Mutual Funds',
  'Market Insights',
  'Tax & Planning',
  'Retirement',
  'Alternative Investments',
  'Insurance',
  'Company News',
];

export const BLOG_DISCLAIMER =
  'This article is for general information and education only. It is not investment, tax or legal advice and does not take your personal circumstances into account. ' +
  MF_RISK_LINE + ' ' + PAST_PERFORMANCE_LINE +
  ' Atharva Wealth is an AMFI-registered mutual fund distributor (' + SITE.arn + ') and distributes third-party products; it may receive commission from product providers. Please consult a qualified professional before making financial decisions.';
