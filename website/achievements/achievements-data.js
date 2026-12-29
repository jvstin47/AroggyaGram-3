/**
 * AroggyaGram 3 Achievements Data
 *
 * To add a new event or award:
 * 1. Put photos or certificates in `website/assets/achievements/`
 * 2. Add a new object to the ACHIEVEMENTS array below (use `../assets/achievements/<file>` paths).
 */
window.ACHIEVEMENTS = [
  {
    id: 'acm-vibefest-2026',
    title: 'AroggyaGram 3: Intelligent Community Health-Response Network',
    event: 'ACM Vibefest 2026',
    date: '2026',
    location: 'Kerala, India',
    placement: '1st Place',
    summary:
      'Built and demonstrated a unified community health-response platform combining multilingual voice-first intake, deterministic 108 emergency guardrails, 100-point explainable responder matching, and a compiled Capacitor Android APK (v1.0.4).',
    images: [
      {
        src: '../assets/logo.jpg',
        caption: 'AroggyaGram 3 official project mark (add stage & certificate photos in website/assets/achievements/)'
      }
    ],
    links: [
      {
        label: 'Live Triage Simulator',
        url: 'https://aroggyagram-3.vercel.app'
      },
      {
        label: 'GitHub Repository',
        url: 'https://github.com/jvstin47/AroggyaGram-3'
      }
    ],
    tags: ['Gemini Flash', 'Deterministic SafetyEngine', 'Capacitor 6 Android', 'Supabase RLS']
  }
  /*
  ,
  {
    id: 'example-hackathon-2027',
    title: 'Your Next Project Title',
    event: 'Event Name',
    date: 'January 2027',
    location: 'City, State',
    placement: 'Winner / Finalist',
    summary: 'Short factual summary of what was built and demonstrated.',
    images: [
      { src: '../assets/achievements/stage-photo.jpg', caption: 'Live stage demo' },
      { src: '../assets/achievements/certificate.jpg', caption: 'Award certificate' }
    ],
    links: [
      { label: 'Devpost / Unstop', url: 'https://example.com' }
    ],
    tags: ['React', 'Android', 'AI Triage']
  }
  */
];
