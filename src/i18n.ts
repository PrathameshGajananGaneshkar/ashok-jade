import type {Language} from './types';

export interface CopyDict {
  liveRatesHeading: string;
  heroEyebrow: string;
  heroSubtitle: string;
  bookGold: string;
  calculator: string;
  lastUpdated: string;
  ratePlusGst: string;
  baseRate: string;
  baseRateSub: string;
  purchaseRate: string;
  purchaseRateSub: string;
  perGram: string;
  oldRateWarningTitle: string;
  oldRateWarningBody: string;
  reconnecting: string;
  calcTitle: string;
  calcSubtitle: string;
  selectMetal: string;
  modeGramsToAmount: string;
  modeAmountToGrams: string;
  weightLabel: string;
  amountLabel: string;
  gramsUnit: string;
  estimatedAmount: string;
  estimatedWeight: string;
  quickWeights: string;
  bookThisEstimate: string;
  liveBaseRateLabel: string;
  gstNote: string;
  bookingTitle: string;
  bookingStep1: string;
  bookingStep2: string;
  bookingDone: string;
  chooseMetalWeight: string;
  continueStep2: string;
  backToStep1: string;
  fullName: string;
  fullNamePlaceholder: string;
  mobileNumber: string;
  mobilePlaceholder: string;
  address: string;
  addressPlaceholder: string;
  sendOtp: string;
  sendingOtp: string;
  verifyOtp: string;
  verifyingOtp: string;
  otpLabel: string;
  otpPlaceholder: string;
  otpVerified: string;
  otpResend: string;
  smsNoticeTitle: string;
  smsNoticeBody: string;
  submitBooking: string;
  submittingBooking: string;
  bookingDisclaimer: string;
  bookingIdLabel: string;
  rateAtBooking: string;
  timeAtBooking: string;
  sendOnWhatsApp: string;
  doneButton: string;
  requestReceivedTitle: string;
  requestReceivedBody: string;
  footerAddressLabel: string;
  footerPhoneLabel: string;
  callShop: string;
  whatsappShop: string;
  shareApp: string;
  mapsLocation: string;
  copiedLink: string;
  installApp: string;
  installGuideTitle: string;
  installGuideIntro: string;
  androidTab: string;
  iphoneTab: string;
  androidSteps: string[];
  iphoneSteps: string[];
  close: string;
  adminPortal: string;
  navHome: string;
  navCalculator: string;
  navBook: string;
  navInstall: string;
  alreadyInstalled: string;
  installNowButton: string;
  showroomLabel: string;
  copyright: string;
  bookCardCta: string;
  metalPurityLabel: string;
  invalidName: string;
  invalidMobile: string;
  invalidAddress: string;
  invalidWeight: string;
  verifyMobileFirst: string;
  rateLoadError: string;
  refreshRates: string;
}

const EN: CopyDict = {
  liveRatesHeading: "Today's Bullion Rates",
  heroEyebrow: 'Chikhli · Hallmark Jewellery & Bullion',
  heroSubtitle: 'Live shop selling and buying rates updated directly from our counter in real time.',
  bookGold: 'Book Gold',
  calculator: 'Calculator',
  lastUpdated: 'Last updated',
  ratePlusGst: 'Rate + GST',
  baseRate: 'Base Rate',
  baseRateSub: 'Shop selling',
  purchaseRate: 'Purchase Rate',
  purchaseRateSub: 'Shop buying',
  perGram: 'per gram',
  oldRateWarningTitle: 'Showing old cached rate',
  oldRateWarningBody:
    'You are offline or the live rate server could not be reached. Please call the shop before transacting.',
  reconnecting: 'Live updates paused · Reconnecting...',
  calcTitle: 'Rate Calculator',
  calcSubtitle: 'Convert weight to amount or amount to weight using live base rates.',
  selectMetal: 'Select metal',
  modeGramsToAmount: 'Grams → Amount',
  modeAmountToGrams: 'Amount → Grams',
  weightLabel: 'Weight in grams',
  amountLabel: 'Amount in INR',
  gramsUnit: 'g',
  estimatedAmount: 'Estimated amount',
  estimatedWeight: 'Estimated weight',
  quickWeights: 'Quick weights',
  bookThisEstimate: 'Book at this estimate',
  liveBaseRateLabel: 'Live base rate',
  gstNote: 'All calculations use the live Base Rate. Final bill is Rate + GST and making charges (if applicable).',
  bookingTitle: 'Book Gold & Silver',
  bookingStep1: 'Step 1 · Metal & Weight',
  bookingStep2: 'Step 2 · Details & OTP',
  bookingDone: 'Request Saved',
  chooseMetalWeight: 'Choose your metal and weight to lock in a booking request.',
  continueStep2: 'Continue to Details',
  backToStep1: 'Back',
  fullName: 'Full name',
  fullNamePlaceholder: 'Enter your full name',
  mobileNumber: '10-digit Indian mobile',
  mobilePlaceholder: 'e.g. 9876543210',
  address: 'Full address',
  addressPlaceholder: 'Street, locality, city, PIN code',
  sendOtp: 'Send OTP',
  sendingOtp: 'Sending...',
  verifyOtp: 'Verify OTP',
  verifyingOtp: 'Verifying...',
  otpLabel: 'Enter 6-digit OTP',
  otpPlaceholder: '6-digit code',
  otpVerified: 'Mobile verified',
  otpResend: 'Resend OTP',
  smsNoticeTitle: 'In-app OTP preview',
  smsNoticeBody:
    'Firebase Phone Auth was skipped, so this OTP is shown here for verification. Use code:',
  submitBooking: 'Submit Booking Request',
  submittingBooking: 'Saving request...',
  bookingDisclaimer:
    'Important: This is only a booking request. Your rate and order are confirmed only after our shop contacts you directly.',
  bookingIdLabel: 'Booking ID',
  rateAtBooking: 'Rate at booking',
  timeAtBooking: 'Booking time',
  sendOnWhatsApp: 'Send Details on WhatsApp',
  doneButton: 'Done',
  requestReceivedTitle: 'Booking Request Received',
  requestReceivedBody:
    'Please share your request details on WhatsApp so our counter team can call and confirm your booking.',
  footerAddressLabel: 'Visit our showroom',
  footerPhoneLabel: 'Direct counter line',
  callShop: 'Call',
  whatsappShop: 'WhatsApp',
  shareApp: 'Share',
  mapsLocation: 'Google Maps',
  copiedLink: 'Shop link copied to clipboard.',
  installApp: 'Install',
  installGuideTitle: 'Install App',
  installGuideIntro:
    'Install our app on your phone for one-tap live rates, offline viewing, and quick bookings.',
  androidTab: 'Android (Chrome)',
  iphoneTab: 'iPhone (Safari)',
  androidSteps: [
    'Open this site in Google Chrome on your Android phone.',
    'Tap the three-dot menu (⋮) in the top-right corner, or tap the Install button below.',
    'Select "Add to Home screen" or "Install app".',
    'Confirm by tapping "Install" to place the A icon on your home screen.',
  ],
  iphoneSteps: [
    'Open this site in Safari on your iPhone or iPad.',
    'Tap the Share icon (square with arrow pointing up) at the bottom toolbar.',
    'Scroll down the menu and tap "Add to Home Screen".',
    'Tap "Add" in the top-right corner to place the A icon on your home screen.',
  ],
  close: 'Close',
  adminPortal: 'Owner Admin',
  navHome: 'Rates',
  navCalculator: 'Calculator',
  navBook: 'Book',
  navInstall: 'Install',
  alreadyInstalled: 'Installed on this device',
  installNowButton: 'Install App Now',
  showroomLabel: 'Showroom',
  copyright: 'Ashok Jade & Sons Rajureshwar Jewellers · Chikhli',
  bookCardCta: 'Book this metal',
  metalPurityLabel: 'Purity',
  invalidName: 'Please enter your full name.',
  invalidMobile: 'Enter a valid 10-digit Indian mobile number starting with 6–9.',
  invalidAddress: 'Please enter your complete address.',
  invalidWeight: 'Enter a valid weight greater than 0 grams.',
  verifyMobileFirst: 'Please verify your mobile number with OTP before submitting.',
  rateLoadError: 'Unable to reach server for latest rates.',
  refreshRates: 'Refresh',
};

const MR: CopyDict = {
  liveRatesHeading: 'आजचे सोने व चांदीचे दर',
  heroEyebrow: 'चिखली · हॉलमार्क दागिने आणि बुलियन',
  heroSubtitle: 'आमच्या दुकानातील ताजे विक्री आणि खरेदी दर थेट रिअल-टाइममध्ये अपडेट होतात.',
  bookGold: 'सोने बुक करा',
  calculator: 'कॅल्क्युलेटर',
  lastUpdated: 'शेवटचे अपडेट',
  ratePlusGst: 'दर + GST',
  baseRate: 'बेस दर',
  baseRateSub: 'दुकानाचा विक्री दर',
  purchaseRate: 'खरेदी दर',
  purchaseRateSub: 'दुकानाचा खरेदी दर',
  perGram: 'प्रति ग्रॅम',
  oldRateWarningTitle: 'जुना जतन केलेला दर दिसत आहे',
  oldRateWarningBody:
    'तुम्ही सध्या ऑफलाइन आहात किंवा सर्व्हरशी संपर्क होऊ शकला नाही. व्यवहारापूर्वी कृपया दुकानात फोन करा.',
  reconnecting: 'थेट अपडेट थांबले · पुन्हा जोडत आहे...',
  calcTitle: 'दर कॅल्क्युलेटर',
  calcSubtitle: 'ताज्या बेस दरानुसार ग्रॅमवरून रक्कम किंवा रकमेवरून ग्रॅम काढा.',
  selectMetal: 'धातू निवडा',
  modeGramsToAmount: 'ग्रॅम → रक्कम',
  modeAmountToGrams: 'रक्कम → ग्रॅम',
  weightLabel: 'वजन (ग्रॅममध्ये)',
  amountLabel: 'रक्कम (रुपयांमध्ये)',
  gramsUnit: 'ग्रॅम',
  estimatedAmount: 'अंदाजे रक्कम',
  estimatedWeight: 'अंदाजे वजन',
  quickWeights: 'त्वरित वजन निवडा',
  bookThisEstimate: 'या अंदाजावर बुक करा',
  liveBaseRateLabel: 'ताजा बेस दर',
  gstNote: 'सर्व गणना ताज्या बेस दरानुसार आहेत. अंतिम बिल दर + GST आणि घडणावळीनुसार असेल.',
  bookingTitle: 'सोने व चांदी बुकिंग',
  bookingStep1: 'पायरी १ · धातू व वजन',
  bookingStep2: 'पायरी २ · माहिती व OTP',
  bookingDone: 'विनंती जतन झाली',
  chooseMetalWeight: 'बुकिंग विनंतीसाठी धातू आणि वजन निवडा.',
  continueStep2: 'माहिती भरण्यासाठी पुढे जा',
  backToStep1: 'मागे',
  fullName: 'पूर्ण नाव',
  fullNamePlaceholder: 'तुमचे पूर्ण नाव लिहा',
  mobileNumber: '१०-अंकी भारतीय मोबाईल नंबर',
  mobilePlaceholder: 'उदा. 9876543210',
  address: 'पूर्ण पत्ता',
  addressPlaceholder: 'रस्ता, परिसर, शहर, पिन कोड',
  sendOtp: 'OTP पाठवा',
  sendingOtp: 'पाठवत आहे...',
  verifyOtp: 'OTP तपासा',
  verifyingOtp: 'तपासत आहे...',
  otpLabel: '६-अंकी OTP टाका',
  otpPlaceholder: '६-अंकी कोड',
  otpVerified: 'मोबाईल नंबर सत्यापित झाला',
  otpResend: 'पुन्हा OTP पाठवा',
  smsNoticeTitle: 'अ‍ॅपमधील OTP पडताळणी',
  smsNoticeBody:
    'Firebase Phone Auth निवडलेले नसल्याने हा OTP येथे दाखवला आहे. पडताळणी कोड:',
  submitBooking: 'बुकिंग विनंती पाठवा',
  submittingBooking: 'विनंती जतन होत आहे...',
  bookingDisclaimer:
    'महत्त्वाची सूचना: ही फक्त बुकिंग विनंती आहे. दुकानदाराशी संपर्क झाल्यानंतरच तुमचे बुकिंग निश्चित मानले जाईल.',
  bookingIdLabel: 'बुकिंग आयडी',
  rateAtBooking: 'बुकिंगवेळचा दर',
  timeAtBooking: 'बुकिंगची वेळ',
  sendOnWhatsApp: 'WhatsApp वर माहिती पाठवा',
  doneButton: 'पूर्ण झाले',
  requestReceivedTitle: 'बुकिंग विनंती प्राप्त झाली',
  requestReceivedBody:
    'कृपया WhatsApp वर ही माहिती पाठवा जेणेकरून आमचे दुकानदार तुम्हाला फोन करून बुकिंग निश्चित करतील.',
  footerAddressLabel: 'आमच्या शोरूमला भेट द्या',
  footerPhoneLabel: 'थेट संपर्क नंबर',
  callShop: 'कॉल करा',
  whatsappShop: 'WhatsApp',
  shareApp: 'शेअर करा',
  mapsLocation: 'Google Maps',
  copiedLink: 'दुकानाची लिंक कॉपी झाली आहे.',
  installApp: 'इन्स्टॉल',
  installGuideTitle: 'अ‍ॅप इन्स्टॉल करा',
  installGuideIntro:
    'ताजे दर एका टॅपवर पाहण्यासाठी आणि ऑफलाइन वापरासाठी आमचे अ‍ॅप फोनवर इन्स्टॉल करा.',
  androidTab: 'Android (Chrome)',
  iphoneTab: 'iPhone (Safari)',
  androidSteps: [
    'हे अ‍ॅप तुमच्या Android फोनवरील Google Chrome मध्ये उघडा.',
    'वरच्या उजव्या कोपऱ्यातील तीन ठिपक्यांवर (⋮) टॅप करा किंवा खालील इन्स्टॉल बटण दाबा.',
    '"Add to Home screen" किंवा "Install app" निवडा.',
    '"Install" वर टॅप करा — A चिन्ह तुमच्या होम स्क्रीनवर येईल.',
  ],
  iphoneSteps: [
    'हे अ‍ॅप तुमच्या iPhone वरील Safari ब्राउझरमध्ये उघडा.',
    'खालच्या बारमधील Share बटणावर (बाण असलेला चौकोन) टॅप करा.',
    'मेनूमध्ये खाली स्क्रोल करा आणि "Add to Home Screen" निवडा.',
    'वरच्या उजव्या कोपऱ्यातील "Add" वर टॅप करा.',
  ],
  close: 'बंद करा',
  adminPortal: 'मालक अ‍ॅडमिन',
  navHome: 'दर',
  navCalculator: 'कॅल्क्युलेटर',
  navBook: 'बुक करा',
  navInstall: 'इन्स्टॉल',
  alreadyInstalled: 'या फोनवर इन्स्टॉल आहे',
  installNowButton: 'अ‍ॅप आत्ता इन्स्टॉल करा',
  showroomLabel: 'शोरूम',
  copyright: 'अशोक जड़े & सन्स राजुरेश्वर ज्वैलर्स · चिखली',
  bookCardCta: 'हा धातू बुक करा',
  metalPurityLabel: 'शुद्धता',
  invalidName: 'कृपया तुमचे पूर्ण नाव लिहा.',
  invalidMobile: 'कृपया ६ ते ९ ने सुरू होणारा १०-अंकी भारतीय मोबाईल नंबर टाका.',
  invalidAddress: 'कृपया तुमचा पूर्ण पत्ता लिहा.',
  invalidWeight: 'कृपया ० पेक्षा जास्त ग्रॅम वजन टाका.',
  verifyMobileFirst: 'विनंती पाठवण्यापूर्वी कृपया OTP द्वारे मोबाईल नंबर सत्यापित करा.',
  rateLoadError: 'ताजे दर मिळू शकले नाहीत.',
  refreshRates: 'रिफ्रेश',
};

export function getCopy(lang: Language): CopyDict {
  return lang === 'mr' ? MR : EN;
}
