// DRAFT policy text. Must be reviewed by a legal professional before launch.
// Do not add registrations, addresses or compliance claims that are not real.
type Page = { title: string; body: string };

export const pages: Record<string, { hi: Page; en: Page }> = {
  about: {
    en: { title: "About Us", body: "LIVE NK NEWS is an independent digital news platform covering India in Hindi and English.\n\nOur aim is responsible, clear and useful journalism, from national affairs to local districts." },
    hi: { title: "हमारे बारे में", body: "LIVE NK NEWS एक स्वतंत्र डिजिटल समाचार मंच है, जो हिन्दी और अंग्रेज़ी में भारत की खबरें देता है।\n\nहमारा लक्ष्य राष्ट्रीय मुद्दों से लेकर ज़िले तक की ज़िम्मेदार, साफ़ और उपयोगी पत्रकारिता है।" },
  },
  contact: {
    en: { title: "Contact Us", body: "Reach LIVE NK NEWS for news tips, corrections, complaints and advertising. Official details will be published here before launch.\n\n## News desk\n\n- Email: coming soon\n- Phone / WhatsApp: coming soon\n\n## Office\n\n- Address: coming soon\n\n## Advertising\n\n- Contact: coming soon\n\n## Complaints and corrections\n\n- Grievance officer: coming soon" },
    hi: { title: "संपर्क करें", body: "खबर की सूचना, सुधार, शिकायत और विज्ञापन के लिए LIVE NK NEWS से संपर्क करें। आधिकारिक जानकारी लॉन्च से पहले यहाँ प्रकाशित होगी।\n\n## न्यूज़ डेस्क\n\n- ईमेल: जल्द\n- फ़ोन / WhatsApp: जल्द\n\n## कार्यालय\n\n- पता: जल्द\n\n## विज्ञापन\n\n- संपर्क: जल्द\n\n## शिकायत और सुधार\n\n- शिकायत अधिकारी: जल्द" },
  },
  privacy: {
    en: { title: "Privacy Policy", body: "## What we collect\n\nReading the site needs no account. We may show advertisements from third-party networks such as Adsterra. Their code runs in an isolated frame; the network may receive technical data such as your IP address and browser type, and may use its own tracking. We do not run analytics trackers.\n\nOur hosting and database providers (Cloudflare and Supabase) process technical data such as IP addresses to deliver and protect the service.\n\n## Notifications\n\nIf you turn notifications on, we store a random browser ID, the delivery ID from OneSignal, your topic and place choices, device type and the time you agreed. We do not ask for your name, phone or email. OneSignal delivers the messages and processes technical data to do so. Turn notifications off any time on the 🔔 page.\n\n## Newsroom accounts\n\nFor staff we store name, email, role and editorial activity. The sign-in session is kept in the browser.\n\n## Changes\n\nThis policy will be updated before analytics or public forms are switched on." },
    hi: { title: "गोपनीयता नीति", body: "## हम क्या जानकारी लेते हैं\n\nखबरें पढ़ने के लिए खाता ज़रूरी नहीं है। साइट पर Adsterra जैसे बाहरी नेटवर्क के विज्ञापन दिख सकते हैं। उनका code एक अलग (isolated) frame में चलता है; नेटवर्क को आपका IP पता और ब्राउज़र जैसी तकनीकी जानकारी मिल सकती है और वह अपनी tracking इस्तेमाल कर सकता है। हम एनालिटिक्स ट्रैकर नहीं चलाते।\n\nसेवा चलाने और सुरक्षित रखने के लिए हमारे होस्टिंग और डेटाबेस प्रदाता (Cloudflare और Supabase) IP पते जैसी तकनीकी जानकारी संसाधित करते हैं।\n\n## Notification\n\nNotification चालू करने पर हम एक random browser ID, OneSignal की delivery ID, आपके चुने विषय और इलाके, device का प्रकार और सहमति का समय रखते हैं। नाम, फ़ोन या email नहीं माँगते। संदेश OneSignal पहुँचाता है और इसके लिए तकनीकी जानकारी संसाधित करता है। 🔔 page से कभी भी बंद कर सकते हैं।\n\n## न्यूज़रूम खाते\n\nस्टाफ़ का नाम, ईमेल, भूमिका और संपादकीय गतिविधि रखी जाती है। साइन-इन सत्र ब्राउज़र में रहता है।\n\n## बदलाव\n\nएनालिटिक्स या सार्वजनिक फ़ॉर्म चालू करने से पहले यह नीति अपडेट की जाएगी।" },
  },
  terms: {
    en: { title: "Terms and Conditions", body: "Content on this site is for general information.\n\nDo not copy or republish our reports or photos without permission. You may share links.\n\nDo not misuse the site or try to access restricted areas." },
    hi: { title: "नियम और शर्तें", body: "इस साइट की सामग्री सामान्य जानकारी के लिए है।\n\nअनुमति के बिना हमारी खबरें या तस्वीरें कॉपी या दोबारा प्रकाशित न करें। आप लिंक शेयर कर सकते हैं।\n\nसाइट का दुरुपयोग या प्रतिबंधित हिस्सों तक पहुँचने की कोशिश न करें।" },
  },
  "editorial-policy": {
    en: { title: "Editorial Policy", body: "- We verify facts before publishing and name sources where we can.\n- News and opinion are kept separate.\n- We do not invent quotes, sources or figures.\n- We take care with privacy, children and victims.\n- AI may help draft, but a person reviews and publishes every story." },
    hi: { title: "संपादकीय नीति", body: "- हम प्रकाशन से पहले तथ्य जाँचते हैं और जहाँ संभव हो स्रोत बताते हैं।\n- खबर और राय अलग रखी जाती है।\n- हम बयान, स्रोत या आँकड़े नहीं गढ़ते।\n- निजता, बच्चों और पीड़ितों का ध्यान रखते हैं।\n- AI मसौदे में मदद कर सकता है, पर हर खबर इंसान जाँचकर प्रकाशित करता है।" },
  },
  corrections: {
    en: { title: "Correction Policy", body: "When we find a factual error we correct the story promptly. The article shows when it was last updated, and significant corrections are noted in the story." },
    hi: { title: "सुधार नीति", body: "तथ्य की गलती पता चलने पर हम खबर जल्द सुधारते हैं। खबर पर आख़िरी अपडेट का समय दिखता है, और बड़े सुधार का उल्लेख खबर में किया जाता है।" },
  },
  grievance: {
    en: { title: "Grievance Redressal", body: "To complain about a story, send its link and the reason for your concern.\n\nThe name and contact of our grievance officer will be published here before launch." },
    hi: { title: "शिकायत निवारण", body: "किसी खबर पर शिकायत के लिए उसका लिंक और अपनी आपत्ति का कारण भेजें।\n\nहमारे शिकायत अधिकारी का नाम और संपर्क लॉन्च से पहले यहाँ प्रकाशित होगा।" },
  },
  advertising: {
    en: { title: "Advertising Disclosure", body: "Advertisements and sponsored content will be clearly labelled. Advertisers do not decide our news coverage." },
    hi: { title: "विज्ञापन घोषणा", body: "विज्ञापन और प्रायोजित सामग्री पर साफ़ लेबल होगा। विज्ञापनदाता हमारी खबरें तय नहीं करते।" },
  },
};
