import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import "./App.css";

const API_BASE_URL = (import.meta.env.VITE_API_URL || "http://localhost:5001").replace(/\/+$/, "");
const LANGUAGE_LOCALES = { English: "en-IN", Hindi: "hi-IN", Telugu: "te-IN" };
const COPY = {
  English: {
    discover: "Find schemes", recommend: "Recommendations", eligibility: "Eligibility", documents: "Documents", compare: "Compare", assistant: "Ask AI", account: "My dashboard", admin: "Admin", hero: "Government schemes, made simple.", subtitle: "Find official scheme information and understand the next steps.", search: "Search schemes by name or need", all: "All categories", explore: "Explore government schemes", benefit: "Benefit", target: "Who it is for", eligibilityInfo: "Eligibility", documentsInfo: "Documents", apply: "How to apply", official: "Official source", verified: "Source reviewed", reviewNeeded: "Needs source review", view: "View details", save: "Save scheme", saved: "Saved", close: "Close", searchButton: "Search", occupation: "Occupation or situation", state: "State or UT", age: "Age (optional)", income: "Income range (optional)", getRecommendations: "Find relevant schemes", resultNotice: "Suggestions show possible relevance, not official eligibility.", chooseScheme: "Choose a scheme", runCheck: "Check my answers", submit: "Submit", complete: "Completed", saveProgress: "Save checklist", chooseCompare: "Select up to three schemes", compareNow: "Compare schemes", askPlaceholder: "Ask about a government scheme", send: "Send", speaking: "Stop speaking", listen: "Listen", login: "Sign in", register: "Create account", name: "Name", email: "Email", password: "Password (12+ characters)", signOut: "Sign out", profile: "Profile", savedSchemes: "Saved schemes", history: "Recent activity", accountDelete: "Delete my account", confirmDelete: "Permanently delete this account and saved progress?", feedback: "Report an issue", feedbackType: "Issue type", feedbackMessage: "Describe the issue", sendFeedback: "Send feedback", helpful: "This answer helped", incorrect: "Incorrect information", brokenLink: "Broken official link", general: "Other feedback", largerText: "Larger text", sourceNotice: "Check current rules and confirm with the government department before applying.", aiUnavailable: "AI is unavailable. This answer uses the local scheme records.", loading: "Loading…", empty: "No results found.", applyOfficial: "Open official portal", notEligible: "Does not appear eligible", moreInfo: "More information needed", appears: "Appears eligible based on answers", verify: "Final eligibility is decided by the department.", adminLogin: "Admin sign in", addScheme: "Add scheme", edit: "Edit", archive: "Archive", reviewStatus: "Source status", answer: "Answer", yes: "Yes", no: "No", unknown: "Not sure", none: "No saved activity yet.", logout: "Sign out", discoverDescription: "Search the current catalogue. Scheme records show whether their source has been reviewed.", privacy: "We do not ask for Aadhaar or bank account numbers.", job: "Job or livelihood (optional)", farmer: "Farmer", student: "Student", woman: "Woman", vendor: "Street vendor", artisan: "Artisan or craftsperson", health: "Health support", housing: "Housing", saveProfile: "Save profile", compareEmpty: "Select two or more schemes to compare.", checkSaved: "Progress saved on this device.", sourceUnknown: "Information not yet source-reviewed.", stepNote: "Use the official portal to confirm the latest process.", status: "Status", reportLink: "Report a broken link", check: "Check", category: "Category", select: "Select", savingsNote: "Only basic profile preferences are saved. Do not enter sensitive identity or bank details.", adminDescription: "Edit published scheme records and maintain source links.", sourceLabel: "Source label", sourceUrl: "Official source URL", lastVerified: "Last verified date", create: "Create", cancel: "Cancel", noQuestions: "A verified rule questionnaire is not available for this scheme yet. Use the official source.", reviewWarning: "This scheme record still needs source review.", searchResult: "schemes found", appTitle: "BhashaSathi", tagline: "AI for Bharat · Vernacular technology · Citizen services", whyMatches: "Why this may match", documentProgress: "Document checklist", clear: "Clear", language: "Language", footer: "Government scheme information with links to official sources. Final decisions are made by the relevant departments.", mic: "Speak", stop: "Stop recording", transcribing: "Transcribing audio…", thinking: "Checking scheme records…", chatHistory: "Chat history", eligibilityHistory: "Eligibility checks", adminFeedback: "User feedback", markReview: "Mark reviewing", resolve: "Mark resolved", noFeedback: "No feedback has been submitted.", dataCoverage: "Coverage is limited to the schemes listed here; this is not a complete national catalogue.", error: "Something went wrong. Please try again.", loginNeeded: "Sign in to save this progress across devices.", profileSaved: "Profile saved.", accountCreated: "Account created.", accountDeleted: "Account deleted.", compareFields: "Feature", lastUpdated: "Updated", report: "Report", verifiedDate: "Verified date", statePrompt: "All India", benefitTable: "Scheme benefit", department: "Department", languageResponse: "Response language",
  },
  Hindi: {
    discover: "योजनाएँ खोजें", recommend: "सुझाव", eligibility: "पात्रता", documents: "दस्तावेज़", compare: "तुलना", assistant: "AI से पूछें", account: "मेरा डैशबोर्ड", admin: "प्रशासन", hero: "सरकारी योजनाएँ, अब आसान।", subtitle: "आधिकारिक योजना जानकारी खोजें और अगले कदम समझें।", search: "नाम या ज़रूरत से योजनाएँ खोजें", all: "सभी श्रेणियाँ", explore: "सरकारी योजनाएँ देखें", benefit: "लाभ", target: "किसके लिए", eligibilityInfo: "पात्रता", documentsInfo: "दस्तावेज़", apply: "आवेदन कैसे करें", official: "आधिकारिक स्रोत", verified: "स्रोत की समीक्षा हुई", reviewNeeded: "स्रोत की समीक्षा आवश्यक", view: "विवरण देखें", save: "योजना सहेजें", saved: "सहेजी गई", close: "बंद करें", searchButton: "खोजें", occupation: "पेशा या परिस्थिति", state: "राज्य या केंद्रशासित प्रदेश", age: "आयु (वैकल्पिक)", income: "आय सीमा (वैकल्पिक)", getRecommendations: "संबंधित योजनाएँ खोजें", resultNotice: "ये सुझाव संभावित प्रासंगिकता दिखाते हैं, आधिकारिक पात्रता नहीं।", chooseScheme: "योजना चुनें", runCheck: "मेरे उत्तर जाँचें", submit: "जमा करें", complete: "पूरा हुआ", saveProgress: "सूची सहेजें", chooseCompare: "तीन तक योजनाएँ चुनें", compareNow: "योजनाओं की तुलना करें", askPlaceholder: "सरकारी योजना के बारे में पूछें", send: "भेजें", speaking: "बोलना रोकें", listen: "सुनें", login: "साइन इन करें", register: "खाता बनाएँ", name: "नाम", email: "ईमेल", password: "पासवर्ड (कम से कम 12 अक्षर)", signOut: "साइन आउट", profile: "प्रोफ़ाइल", savedSchemes: "सहेजी गई योजनाएँ", history: "हाल की गतिविधि", accountDelete: "मेरा खाता हटाएँ", confirmDelete: "क्या यह खाता और सहेजी गई प्रगति स्थायी रूप से हटाएँ?", feedback: "समस्या बताएँ", feedbackType: "समस्या का प्रकार", feedbackMessage: "समस्या का विवरण", sendFeedback: "प्रतिक्रिया भेजें", helpful: "यह उत्तर उपयोगी था", incorrect: "गलत जानकारी", brokenLink: "टूटा हुआ आधिकारिक लिंक", general: "अन्य प्रतिक्रिया", largerText: "बड़ा अक्षर", sourceNotice: "आवेदन से पहले वर्तमान नियम जाँचें और सरकारी विभाग से पुष्टि करें।", aiUnavailable: "AI उपलब्ध नहीं है। यह उत्तर स्थानीय योजना रिकॉर्ड पर आधारित है।", loading: "लोड हो रहा है…", empty: "कोई परिणाम नहीं मिला।", applyOfficial: "आधिकारिक पोर्टल खोलें", notEligible: "उत्तर के आधार पर पात्र नहीं लगते", moreInfo: "और जानकारी चाहिए", appears: "उत्तर के आधार पर पात्र लगते हैं", verify: "अंतिम पात्रता विभाग तय करता है।", adminLogin: "प्रशासन साइन इन", addScheme: "योजना जोड़ें", edit: "संपादित करें", archive: "संग्रहित करें", reviewStatus: "स्रोत की स्थिति", answer: "उत्तर", yes: "हाँ", no: "नहीं", unknown: "पता नहीं", none: "अभी कोई सहेजी गई गतिविधि नहीं।", logout: "साइन आउट", discoverDescription: "मौजूदा सूची खोजें। हर योजना बताती है कि स्रोत की समीक्षा हुई है या नहीं।", privacy: "हम आधार या बैंक खाता संख्या नहीं माँगते।", job: "पेशा या आजीविका (वैकल्पिक)", farmer: "किसान", student: "विद्यार्थी", woman: "महिला", vendor: "रेहड़ी-पटरी विक्रेता", artisan: "कारीगर", health: "स्वास्थ्य सहायता", housing: "आवास", saveProfile: "प्रोफ़ाइल सहेजें", compareEmpty: "तुलना के लिए दो या अधिक योजनाएँ चुनें।", checkSaved: "प्रगति इस डिवाइस पर सहेजी गई।", sourceUnknown: "जानकारी के स्रोत की समीक्षा बाकी है।", stepNote: "नवीनतम प्रक्रिया की पुष्टि आधिकारिक पोर्टल से करें।", status: "स्थिति", reportLink: "टूटा लिंक बताएँ", check: "जाँचें", category: "श्रेणी", select: "चुनें", savingsNote: "केवल बुनियादी प्रोफ़ाइल प्राथमिकताएँ सहेजी जाती हैं। पहचान या बैंक विवरण न भरें।", adminDescription: "योजना रिकॉर्ड संपादित करें और स्रोत लिंक सँभालें।", sourceLabel: "स्रोत का नाम", sourceUrl: "आधिकारिक स्रोत URL", lastVerified: "अंतिम सत्यापन तिथि", create: "बनाएँ", cancel: "रद्द करें", noQuestions: "इस योजना के लिए सत्यापित प्रश्नावली उपलब्ध नहीं है। आधिकारिक स्रोत देखें।", reviewWarning: "इस योजना के स्रोत की समीक्षा बाकी है।", searchResult: "योजनाएँ मिलीं", dataCoverage: "यहाँ केवल सूचीबद्ध योजनाएँ हैं; यह पूरे देश की पूरी सूची नहीं है।", error: "कुछ गड़बड़ हुई। फिर प्रयास करें।", loginNeeded: "अलग-अलग डिवाइस पर प्रगति सहेजने के लिए साइन इन करें।", profileSaved: "प्रोफ़ाइल सहेजी गई।", accountCreated: "खाता बन गया।", accountDeleted: "खाता हटाया गया।", compareFields: "विशेषता", lastUpdated: "अपडेट", statePrompt: "अखिल भारत", department: "विभाग", languageResponse: "उत्तर की भाषा", footer: "आधिकारिक स्रोतों से जुड़ी योजना जानकारी। अंतिम निर्णय संबंधित विभाग लेते हैं।", mic: "बोलें", stop: "रिकॉर्डिंग रोकें", transcribing: "ऑडियो का लिखित रूप बन रहा है…", thinking: "योजना रिकॉर्ड देख रहे हैं…", chatHistory: "चैट इतिहास", eligibilityHistory: "पात्रता जाँच", adminFeedback: "उपयोगकर्ता प्रतिक्रिया", markReview: "समीक्षा में रखें", resolve: "समाधान हुआ", noFeedback: "कोई प्रतिक्रिया नहीं मिली।",  benefitTable: "योजना का लाभ",
  },
  Telugu: {
    discover: "పథకాలను వెతకండి", recommend: "సిఫార్సులు", eligibility: "అర్హత", documents: "పత్రాలు", compare: "పోల్చండి", assistant: "AIని అడగండి", account: "నా డాష్‌బోర్డ్", admin: "నిర్వాహకుడు", hero: "ప్రభుత్వ పథకాలు, ఇప్పుడు సులభం.", subtitle: "అధికారిక పథక సమాచారం తెలుసుకుని తదుపరి దశలను చూడండి.", search: "పేరు లేదా అవసరంతో పథకాలను వెతకండి", all: "అన్ని వర్గాలు", explore: "ప్రభుత్వ పథకాలు", benefit: "ప్రయోజనం", target: "ఎవరి కోసం", eligibilityInfo: "అర్హత", documentsInfo: "పత్రాలు", apply: "ఎలా దరఖాస్తు చేయాలి", official: "అధికారిక మూలం", verified: "మూలం సమీక్షించబడింది", reviewNeeded: "మూల సమీక్ష అవసరం", view: "వివరాలు చూడండి", save: "పథకాన్ని సేవ్ చేయండి", saved: "సేవ్ అయింది", close: "మూసివేయి", searchButton: "వెతకండి", occupation: "వృత్తి లేదా పరిస్థితి", state: "రాష్ట్రం లేదా కేంద్రపాలిత ప్రాంతం", age: "వయస్సు (ఐచ్ఛికం)", income: "ఆదాయ పరిధి (ఐచ్ఛికం)", getRecommendations: "సంబంధిత పథకాలను కనుగొనండి", resultNotice: "ఇవి సాధ్యమైన సంబంధాన్ని మాత్రమే చూపిస్తాయి; అధికారిక అర్హత కాదు.", chooseScheme: "పథకాన్ని ఎంచుకోండి", runCheck: "నా సమాధానాలను తనిఖీ చేయండి", submit: "సమర్పించండి", complete: "పూర్తయింది", saveProgress: "జాబితాను సేవ్ చేయండి", chooseCompare: "మూడు వరకు పథకాలను ఎంచుకోండి", compareNow: "పథకాలను పోల్చండి", askPlaceholder: "ప్రభుత్వ పథకం గురించి అడగండి", send: "పంపండి", speaking: "మాట్లాడటం ఆపండి", listen: "వినండి", login: "సైన్ ఇన్", register: "ఖాతా సృష్టించండి", name: "పేరు", email: "ఇమెయిల్", password: "పాస్‌వర్డ్ (12+ అక్షరాలు)", signOut: "సైన్ అవుట్", profile: "ప్రొఫైల్", savedSchemes: "సేవ్ చేసిన పథకాలు", history: "ఇటీవలి కార్యకలాపం", accountDelete: "నా ఖాతాను తొలగించండి", confirmDelete: "ఈ ఖాతా మరియు సేవ్ చేసిన పురోగతిని శాశ్వతంగా తొలగించాలా?", feedback: "సమస్యను నివేదించండి", feedbackType: "సమస్య రకం", feedbackMessage: "సమస్య వివరాలు", sendFeedback: "అభిప్రాయాన్ని పంపండి", helpful: "ఈ సమాధానం ఉపయోగపడింది", incorrect: "తప్పు సమాచారం", brokenLink: "పని చేయని అధికారిక లింక్", general: "ఇతర అభిప్రాయం", largerText: "పెద్ద అక్షరాలు", sourceNotice: "దరఖాస్తు ముందు ప్రస్తుత నియమాలను తనిఖీ చేసి శాఖతో నిర్ధారించండి.", aiUnavailable: "AI అందుబాటులో లేదు. ఈ సమాధానం స్థానిక పథక రికార్డులపై ఆధారపడింది.", loading: "లోడ్ అవుతోంది…", empty: "ఫలితాలు లేవు.", applyOfficial: "అధికారిక పోర్టల్ తెరవండి", notEligible: "సమాధానాల ప్రకారం అర్హత ఉండకపోవచ్చు", moreInfo: "మరింత సమాచారం అవసరం", appears: "సమాధానాల ప్రకారం అర్హత ఉండవచ్చు", verify: "తుది అర్హతను శాఖ నిర్ణయిస్తుంది.", adminLogin: "నిర్వాహక సైన్ ఇన్", addScheme: "పథకాన్ని జోడించండి", edit: "సవరించండి", archive: "ఆర్కైవ్ చేయండి", reviewStatus: "మూల స్థితి", answer: "సమాధానం", yes: "అవును", no: "కాదు", unknown: "తెలియదు", none: "ఇంకా సేవ్ చేసిన కార్యకలాపం లేదు.", logout: "సైన్ అవుట్", discoverDescription: "ప్రస్తుత జాబితాను వెతకండి. మూలాన్ని సమీక్షించామో ప్రతి పథకం చూపిస్తుంది.", privacy: "ఆధార్ లేదా బ్యాంకు ఖాతా నంబర్లను మేము అడగము.", job: "వృత్తి లేదా జీవనోపాధి (ఐచ్ఛికం)", farmer: "రైతు", student: "విద్యార్థి", woman: "మహిళ", vendor: "వీధి వ్యాపారి", artisan: "కళాకారుడు లేదా చేతివృత్తిదారు", health: "ఆరోగ్య సహాయం", housing: "గృహం", saveProfile: "ప్రొఫైల్ సేవ్ చేయండి", compareEmpty: "పోల్చడానికి రెండు లేదా అంతకంటే ఎక్కువ పథకాలను ఎంచుకోండి.", checkSaved: "ఈ పరికరంలో పురోగతి సేవ్ అయింది.", sourceUnknown: "మూల సమాచారం ఇంకా సమీక్షించబడలేదు.", stepNote: "తాజా ప్రక్రియను అధికారిక పోర్టల్‌లో నిర్ధారించండి.", status: "స్థితి", reportLink: "పని చేయని లింక్‌ను నివేదించండి", check: "తనిఖీ", category: "వర్గం", select: "ఎంచుకోండి", savingsNote: "ప్రాథమిక ప్రొఫైల్ ప్రాధాన్యతలే సేవ్ అవుతాయి. గుర్తింపు లేదా బ్యాంకు వివరాలు ఇవ్వకండి.", adminDescription: "ప్రచురించిన పథక రికార్డులు, మూల లింకులను నిర్వహించండి.", sourceLabel: "మూలం పేరు", sourceUrl: "అధికారిక మూల URL", lastVerified: "చివరి ధృవీకరణ తేదీ", create: "సృష్టించండి", cancel: "రద్దు", noQuestions: "ఈ పథకానికి ధృవీకరించిన ప్రశ్నావళి ఇంకా లేదు. అధికారిక మూలాన్ని చూడండి.", reviewWarning: "ఈ పథక మూలాన్ని ఇంకా సమీక్షించాలి.", searchResult: "పథకాలు కనుగొనబడ్డాయి", dataCoverage: "ఇక్కడ జాబితా చేసిన పథకాలే ఉన్నాయి; ఇది దేశవ్యాప్తంగా పూర్తి జాబితా కాదు.", error: "ఏదో తప్పు జరిగింది. మళ్లీ ప్రయత్నించండి.", loginNeeded: "పరికరాల మధ్య పురోగతిని సేవ్ చేయడానికి సైన్ ఇన్ చేయండి.", profileSaved: "ప్రొఫైల్ సేవ్ అయింది.", accountCreated: "ఖాతా సృష్టించబడింది.", accountDeleted: "ఖాతా తొలగించబడింది.", compareFields: "వివరం", lastUpdated: "నవీకరణ", department: "శాఖ", languageResponse: "సమాధాన భాష", footer: "అధికారిక మూలాలకు లింకులతో పథక సమాచారం. తుది నిర్ణయాలు సంబంధిత శాఖలవే.", mic: "మాట్లాడండి", stop: "రికార్డింగ్ ఆపండి", transcribing: "ఆడియోను లిప్యంతరీకరిస్తోంది…", thinking: "పథక రికార్డులను పరిశీలిస్తోంది…", chatHistory: "చాట్ చరిత్ర", eligibilityHistory: "అర్హత తనిఖీలు", adminFeedback: "వినియోగదారుల అభిప్రాయం", markReview: "సమీక్షలో పెట్టండి", resolve: "పరిష్కరించబడింది", noFeedback: "ఇంకా అభిప్రాయం లేదు.", benefitTable: "పథక ప్రయోజనం",
  },
};

COPY.Hindi.recentSearches = "हाल की खोजें";
COPY.Telugu.recentSearches = "ఇటీవలి శోధనలు";
COPY.English.translationFallback = "A translation is unavailable. Showing the source text.";
COPY.Hindi.translationFallback = "अनुवाद उपलब्ध नहीं है। मूल स्रोत का पाठ दिखाया गया है।";
COPY.Telugu.translationFallback = "అనువాదం అందుబాటులో లేదు. మూల పాఠ్యం చూపబడింది.";
COPY.English.translationPending = "Preparing a translation with the source numbers checked…";
COPY.Hindi.translationPending = "स्रोत की संख्याएँ जाँचते हुए अनुवाद तैयार हो रहा है…";
COPY.Telugu.translationPending = "మూలంలోని సంఖ్యలను తనిఖీ చేస్తూ అనువాదం సిద్ధమవుతోంది…";
COPY.English.translationNotice = "AI translation. Confirm amounts and conditions in the official source.";
COPY.Hindi.translationNotice = "AI अनुवाद। राशि और शर्तें आधिकारिक स्रोत से जाँचें।";
COPY.Telugu.translationNotice = "AI అనువాదం. మొత్తాలు, షరతులను అధికారిక మూలంలో నిర్ధారించండి.";
COPY.English.exclusions = "Exclusions";
COPY.Hindi.exclusions = "अपवर्जन";
COPY.Telugu.exclusions = "మినహాయింపులు";
COPY.English.applicationSteps = "Application steps";
COPY.Hindi.applicationSteps = "आवेदन के चरण";
COPY.Telugu.applicationSteps = "దరఖాస్తు దశలు";
COPY.English.eligibilityQuestions = "Eligibility questions";
COPY.Hindi.eligibilityQuestions = "पात्रता के प्रश्न";
COPY.Telugu.eligibilityQuestions = "అర్హత ప్రశ్నలు";
COPY.English.advancedDetails = "Scheme details and screening rules";
COPY.Hindi.advancedDetails = "योजना विवरण और जाँच नियम";
COPY.Telugu.advancedDetails = "పథక వివరాలు మరియు తనిఖీ నియమాలు";
COPY.English.rulesFormat = "One document per line as Label|required, Label|conditional, or Label|confirm. Put one application step per line. Put screening questions as id|question, one per line.";
COPY.Hindi.rulesFormat = "हर पंक्ति में एक दस्तावेज़ लिखें: नाम|required, नाम|conditional या नाम|confirm। आवेदन और पात्रता प्रश्न एक पंक्ति में एक लिखें।";
COPY.Telugu.rulesFormat = "ప్రతి పంక్తిలో ఒక పత్రం: పేరు|required, పేరు|conditional లేదా పేరు|confirm. దరఖాస్తు దశలు, అర్హత ప్రశ్నలను ఒక్కో పంక్తిలో రాయండి.";
COPY.English.required = "Required";
COPY.Hindi.required = "आवश्यक";
COPY.Telugu.required = "అవసరం";
COPY.English.conditional = "Conditional";
COPY.Hindi.conditional = "शर्त के अनुसार";
COPY.Telugu.conditional = "షరతులతో";
COPY.English.confirmAuthority = "Confirm with the authority";
COPY.Hindi.confirmAuthority = "अधिकारी से पुष्टि करें";
COPY.Telugu.confirmAuthority = "అధికారితో నిర్ధారించండి";
COPY.Hindi.appTitle = "भाषासाथी";
COPY.Telugu.appTitle = "భాషాసాథి";
COPY.Hindi.tagline = "भारत के लिए AI · भारतीय भाषाएँ · नागरिक सेवाएँ";
COPY.Telugu.tagline = "భారత్ కోసం AI · భారతీయ భాషలు · పౌర సేవలు";
COPY.Hindi.whyMatches = "यह सुझाव क्यों मिला";
COPY.Telugu.whyMatches = "ఈ సూచన ఎందుకు వచ్చింది";
COPY.Hindi.documentProgress = "दस्तावेज़ सूची की प्रगति";
COPY.Telugu.documentProgress = "పత్రాల జాబితా పురోగతి";
COPY.Hindi.clear = "हटाएँ";
COPY.Telugu.clear = "తొలగించండి";
COPY.Hindi.language = "भाषा";
COPY.Telugu.language = "భాష";
COPY.Hindi.report = "रिपोर्ट करें";
COPY.Telugu.report = "నివేదించండి";
COPY.Hindi.verifiedDate = "सत्यापन तिथि";
COPY.Telugu.verifiedDate = "ధృవీకరణ తేదీ";
COPY.Telugu.statePrompt = "భారతదేశమంతటా";
COPY.Hindi.actionRecommend = "अपनी परिस्थिति के अनुसार योजनाएँ खोजें";
COPY.Telugu.actionRecommend = "మీ పరిస్థితికి సరిపోయే పథకాలను కనుగొనండి";
COPY.Hindi.actionEligibility = "मुख्य पात्रता प्रश्नों की जाँच करें";
COPY.Telugu.actionEligibility = "ముఖ్యమైన అర్హత ప్రశ్నలను తనిఖీ చేయండి";
COPY.Hindi.actionDocuments = "अपनी दस्तावेज़ सूची तैयार करें";
COPY.Telugu.actionDocuments = "మీ పత్రాల జాబితాను సిద్ధం చేయండి";
COPY.Hindi.actionAssistant = "अंग्रेज़ी, हिंदी या तेलुगु में पूछें";
COPY.Telugu.actionAssistant = "ఇంగ్లీష్, హిందీ లేదా తెలుగులో అడగండి";
COPY.English.removed = "Removed from saved schemes.";
COPY.Hindi.removed = "सहेजी गई योजनाओं से हटाया गया।";
COPY.Telugu.removed = "సేవ్ చేసిన పథకాల నుంచి తొలగించబడింది.";
COPY.English.removeSaved = "Remove saved scheme";
COPY.Hindi.removeSaved = "सहेजी गई योजना हटाएँ";
COPY.Telugu.removeSaved = "సేవ్ చేసిన పథకాన్ని తొలగించండి";
COPY.English.localOnly = "Saved on this device. No account or sign-in is needed.";
COPY.Hindi.localOnly = "इस डिवाइस पर सहेजा गया। खाते या साइन-इन की ज़रूरत नहीं है।";
COPY.Telugu.localOnly = "ఈ పరికరంలో సేవ్ అయింది. ఖాతా లేదా సైన్-ఇన్ అవసరం లేదు.";
COPY.English.you = "You";
COPY.Hindi.you = "आप";
COPY.Telugu.you = "మీరు";
COPY.English.speechNotice = "English uses browser speech recognition when available. Hindi and Telugu use BhashaSathi’s multilingual backend transcription.";
COPY.Hindi.speechNotice = "अंग्रेज़ी के लिए उपलब्ध होने पर ब्राउज़र की वॉइस पहचान इस्तेमाल होती है। हिंदी और तेलुगु के लिए भाषासाथी का बहुभाषी बैकएंड इस्तेमाल होता है।";
COPY.Telugu.speechNotice = "ఇంగ్లీష్‌కు అందుబాటులో ఉన్నప్పుడు బ్రౌజర్ వాయిస్ గుర్తింపును ఉపయోగిస్తాం. హిందీ, తెలుగు కోసం భాషాసాథి బహుభాషా బ్యాకెండ్‌ను ఉపయోగిస్తాం.";

const CATEGORY_LABELS = {
  Hindi: { Agriculture: "कृषि", Healthcare: "स्वास्थ्य", "Women and Family Welfare": "महिला एवं परिवार कल्याण", Housing: "आवास", Education: "शिक्षा", "Financial Inclusion": "वित्तीय समावेशन", "Business and Livelihood": "व्यवसाय और आजीविका", "Skills and Livelihood": "कौशल और आजीविका", Energy: "ऊर्जा", "Agriculture and Pension": "कृषि और पेंशन" },
  Telugu: { Agriculture: "వ్యవసాయం", Healthcare: "ఆరోగ్య సంరక్షణ", "Women and Family Welfare": "మహిళలు మరియు కుటుంబ సంక్షేమం", Housing: "గృహనిర్మాణం", Education: "విద్య", "Financial Inclusion": "ఆర్థిక చేరిక", "Business and Livelihood": "వ్యాపారం మరియు జీవనోపాధి", "Skills and Livelihood": "నైపుణ్యాలు మరియు జీవనోపాధి", Energy: "శక్తి", "Agriculture and Pension": "వ్యవసాయం మరియు పెన్షన్" },
};
const SCHEME_SUMMARIES = {
  Hindi: { "pm-kisan": "भूमि वाले पात्र किसान परिवारों की आय सहायता की जानकारी।", pmjay: "पात्र परिवारों के लिए अस्पताल उपचार सहायता की जानकारी।", pmuy: "पात्र महिलाओं और परिवारों के लिए LPG कनेक्शन सहायता।", "pmay-u": "शहरी परिवारों के लिए आवास सहायता की जानकारी।", "pmay-g": "ग्रामीण परिवारों के लिए आवास सहायता की जानकारी।", nsp: "सरकारी छात्रवृत्तियों की खोज और आवेदन पोर्टल।", "pm-jdy": "बुनियादी बैंकिंग सेवाओं तक पहुँच की जानकारी।", pmfby: "सूचित फसलों और क्षेत्रों के लिए फसल बीमा जानकारी।", "pm-svanidhi": "पात्र रेहड़ी-पटरी विक्रेताओं के लिए कार्यशील पूँजी सहायता।", "pm-vishwakarma": "पारंपरिक कारीगरों के लिए कौशल और आजीविका सहायता।", "pm-surya-ghar": "घरों के लिए छत पर सौर ऊर्जा सहायता की जानकारी।", "pm-kisan-mandhan": "पात्र किसानों के लिए स्वैच्छिक पेंशन योजना की जानकारी।" },
  Telugu: { "pm-kisan": "భూమి ఉన్న అర్హ రైతు కుటుంబాలకు ఆదాయ సహాయం సమాచారం.", pmjay: "అర్హ కుటుంబాలకు ఆసుపత్రి చికిత్స సహాయం సమాచారం.", pmuy: "అర్హ మహిళలు, కుటుంబాలకు LPG కనెక్షన్ సహాయం.", "pmay-u": "పట్టణ కుటుంబాలకు గృహ సహాయం సమాచారం.", "pmay-g": "గ్రామీణ కుటుంబాలకు గృహ సహాయం సమాచారం.", nsp: "ప్రభుత్వ విద్యార్థి వేతనాల శోధన, దరఖాస్తు పోర్టల్.", "pm-jdy": "ప్రాథమిక బ్యాంకింగ్ సేవలకు చేరువ సమాచారం.", pmfby: "ప్రకటించిన పంటలు, ప్రాంతాలకు పంట బీమా సమాచారం.", "pm-svanidhi": "అర్హ వీధి వ్యాపారులకు పని మూలధన సహాయం.", "pm-vishwakarma": "సంప్రదాయ చేతివృత్తిదారులకు నైపుణ్య, జీవనోపాధి సహాయం.", "pm-surya-ghar": "ఇళ్ల పైకప్పు సౌర విద్యుత్ సహాయం సమాచారం.", "pm-kisan-mandhan": "అర్హ రైతులకు స్వచ్ఛంద పెన్షన్ పథకం సమాచారం." },
};
const categoryLabel = (category, language) => CATEGORY_LABELS[language]?.[category] || category;
const schemeSummary = (scheme, language) => SCHEME_SUMMARIES[language]?.[scheme.id] || scheme.description || scheme.benefit;

async function api(path, { token, ...options } = {}) {
  const headers = new Headers(options.headers || {});
  if (options.body && !(options.body instanceof FormData)) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
  } catch {
    throw new Error("Unable to connect to BhashaSathi. Check the backend connection.");
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.success === false) throw new Error(data.message || `Request failed (HTTP ${response.status}).`);
  return data;
}

function initialChat(language) {
  try {
    const messages = JSON.parse(localStorage.getItem(`bhashasathi-chat-${language}`) || "[]");
    return Array.isArray(messages)
      ? messages.filter((message) => message && ["user", "assistant"].includes(message.role) && typeof message.text === "string").slice(-40)
      : [];
  } catch {
    return [];
  }
}

function initialLanguage() {
  const saved = localStorage.getItem("bhashasathi-language");
  return Object.hasOwn(COPY, saved) ? saved : "English";
}

function App() {
  const [language, setLanguage] = useState(initialLanguage);
  const t = COPY[language] || COPY.English;
  const [view, setView] = useState("discover");
  const [schemes, setSchemes] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [selectedScheme, setSelectedScheme] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [largeText, setLargeText] = useState(localStorage.getItem("bhashasathi-large-text") === "true");
  const [savedSchemeIds, setSavedSchemeIds] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("bhashasathi-saved-schemes") || "[]");
      return Array.isArray(saved) ? saved.filter((id) => typeof id === "string") : [];
    } catch { return []; }
  });
  const [notice, setNotice] = useState("");
  const [chatMessages, setChatMessages] = useState(() => initialChat(initialLanguage()));
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [voiceError, setVoiceError] = useState("");
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(null);
  const recorderRef = useRef(null);
  const recognitionRef = useRef(null);
  const audioChunksRef = useRef([]);
  const streamRef = useRef(null);
  const [profile, setProfile] = useState(() => {
    try {
      return { occupation: "", state: "", age: "", incomeRange: "", ...JSON.parse(localStorage.getItem("bhashasathi-profile") || "{}") };
    } catch { return { occupation: "", state: "", age: "", incomeRange: "" }; }
  });
  const [recommendations, setRecommendations] = useState([]);
  const [eligibilityScheme, setEligibilityScheme] = useState("");
  const [eligibilityAnswers, setEligibilityAnswers] = useState({});
  const [eligibilityResult, setEligibilityResult] = useState(null);
  const [checklistScheme, setChecklistScheme] = useState("");
  const [completedDocs, setCompletedDocs] = useState([]);
  const [compareIds, setCompareIds] = useState([]);
  const [comparison, setComparison] = useState([]);
  const [comparisonFit, setComparisonFit] = useState([]);
  const [feedback, setFeedback] = useState({ type: "general", message: "" });

  const refreshCatalog = useCallback(async () => {
    setLoading(true);
    try {
      const [schemeResponse, categoryResponse] = await Promise.all([
        api("/api/schemes"),
        api("/api/categories"),
      ]);
      setSchemes(schemeResponse.schemes || []);
      setCategories(["All", ...(categoryResponse.categories || [])]);
      setError("");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    const timer = window.setTimeout(() => refreshCatalog(), 100);
    return () => window.clearTimeout(timer);
  }, [refreshCatalog]);
  useEffect(() => {
    localStorage.setItem(`bhashasathi-chat-${language}`, JSON.stringify(chatMessages.slice(-40)));
  }, [chatMessages, language]);
  useEffect(() => {
    localStorage.setItem("bhashasathi-profile", JSON.stringify(profile));
  }, [profile]);

  const switchLanguage = (nextLanguage) => {
    if (nextLanguage === language) return;
    window.speechSynthesis?.cancel();
    setSpeaking(null);
    setLanguage(nextLanguage);
    localStorage.setItem("bhashasathi-language", nextLanguage);
    setChatMessages(initialChat(nextLanguage));
  };
  const filteredSchemes = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return schemes.filter((scheme) => {
      if (category !== "All" && scheme.category !== category) return false;
      if (!query) return true;
      const text = [scheme.id, scheme.name, scheme.fullName, scheme.category, scheme.description, scheme.benefit, scheme.eligibility, ...(scheme.keywords || []), ...(scheme.matchTags || [])].join(" ").toLocaleLowerCase();
      return text.includes(query) || query.split(/\s+/).every((word) => text.includes(word));
    });
  }, [schemes, category, search]);
  const savedSchemes = useMemo(() => schemes.filter((scheme) => savedSchemeIds.includes(scheme.id)), [schemes, savedSchemeIds]);
  const currentChecklist = schemes.find((scheme) => scheme.id === checklistScheme) || schemes[0];
  const currentEligibility = schemes.find((scheme) => scheme.id === eligibilityScheme) || schemes[0];

  useEffect(() => {
    const target = currentChecklist;
    if (!target) return;
    const timer = window.setTimeout(() => {
      const stored = (() => {
        try { return JSON.parse(localStorage.getItem(`bhashasathi-checklist-${target.id}`) || "[]"); }
        catch { return []; }
      })();
      setCompletedDocs(stored);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [currentChecklist]);

  const toggleLargeText = () => {
    const next = !largeText;
    setLargeText(next);
    localStorage.setItem("bhashasathi-large-text", String(next));
  };
  const saveChecklist = () => {
    if (!currentChecklist) return;
    localStorage.setItem(`bhashasathi-checklist-${currentChecklist.id}`, JSON.stringify(completedDocs));
    setNotice(t.checkSaved);
  };

  const runRecommendation = async (event) => {
    event.preventDefault();
    setNotice("");
    try {
      const data = await api("/api/recommend", { method: "POST", body: JSON.stringify(profile) });
      setRecommendations(data.recommendations || []);
    } catch (requestError) { setNotice(requestError.message); }
  };
  const runEligibility = async (event) => {
    event.preventDefault();
    try {
      const data = await api("/api/eligibility/check", { method: "POST", body: JSON.stringify({ schemeId: eligibilityScheme || schemes[0]?.id, answers: eligibilityAnswers }) });
      setEligibilityResult(data.result);
    } catch (requestError) { setNotice(requestError.message); }
  };
  const runComparison = async () => {
    try {
      const data = await api("/api/schemes/compare", { method: "POST", body: JSON.stringify({ schemeIds: compareIds, profile }) });
      setComparison(data.schemes || []);
      setComparisonFit(data.fitNotes || []);
    } catch (requestError) { setNotice(requestError.message); }
  };

  const sendChat = async (event) => {
    event.preventDefault();
    const message = chatInput.trim();
    if (!message || chatLoading) return;
    const nextMessages = [...chatMessages, { role: "user", text: message }];
    setChatMessages(nextMessages);
    setChatInput("");
    setChatLoading(true);
    setNotice("");
    try {
      const data = await api("/api/chat", { method: "POST", body: JSON.stringify({ message, language, history: chatMessages.slice(-6) }) });
      setChatMessages([...nextMessages, { role: "assistant", text: data.answer, sources: data.sources || [], mode: data.mode }]);
    } catch (requestError) {
      setNotice(requestError.message);
      setChatMessages(nextMessages);
    } finally { setChatLoading(false); }
  };
  const startRecording = async () => {
    setVoiceError("");
    const BrowserRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (language === "English" && BrowserRecognition) {
      const recognition = new BrowserRecognition();
      recognition.lang = LANGUAGE_LOCALES[language];
      recognition.interimResults = false;
      recognition.continuous = false;
      recognition.maxAlternatives = 1;
      recognition.onresult = (event) => {
        const text = Array.from(event.results).map((result) => result[0]?.transcript || "").join(" ").trim();
        if (text) setChatInput((previous) => previous ? `${previous} ${text}` : text);
        else setVoiceError("No speech was detected. Please speak clearly and try again.");
      };
      recognition.onerror = (event) => {
        const messages = {
          "not-allowed": "Allow microphone and speech recognition access in your browser, then try again.",
          "service-not-allowed": "The browser speech service is unavailable. Try again later or use backend transcription.",
          "language-not-supported": `Speech recognition is unavailable for ${language} in this browser.`,
          network: "The browser speech service could not connect. Check your internet connection and try again.",
        };
        setVoiceError(messages[event.error] || "Speech recognition failed. Please try again.");
        setListening(false);
        recognitionRef.current = null;
      };
      recognition.onend = () => {
        setListening(false);
        recognitionRef.current = null;
      };
      try {
        recognitionRef.current = recognition;
        recognition.start();
        setListening(true);
        return;
      } catch {
        recognitionRef.current = null;
      }
    }
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setVoiceError("Speech input is not available in this browser. Try a current version of Safari, Chrome, or Edge.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      audioChunksRef.current = [];
      const supported = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"].find((type) => MediaRecorder.isTypeSupported(type));
      const recorder = supported ? new MediaRecorder(stream, { mimeType: supported }) : new MediaRecorder(stream);
      recorderRef.current = recorder;
      recorder.ondataavailable = (event) => { if (event.data.size) audioChunksRef.current.push(event.data); };
      recorder.onerror = () => {
        setVoiceError("Recording failed. Please try again.");
        setListening(false);
        stream.getTracks().forEach((track) => track.stop());
      };
      recorder.onstop = async () => {
        setListening(false);
        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType });
        if (!blob.size) { setVoiceError("No audio recorded. Please try again."); return; }
        const extension = recorder.mimeType.includes("mp4") ? "mp4" : recorder.mimeType.includes("ogg") ? "ogg" : "webm";
        const form = new FormData();
        form.append("audio", blob, `recording.${extension}`);
        form.append("language", language);
        setTranscribing(true);
        try {
          const data = await api("/api/transcribe", { method: "POST", body: form });
          setChatInput((previous) => previous ? `${previous} ${data.text}` : data.text);
        } catch (requestError) { setVoiceError(requestError.message); }
        finally {
          setTranscribing(false);
          streamRef.current?.getTracks().forEach((track) => track.stop());
          streamRef.current = null;
        }
      };
      recorder.start();
      setListening(true);
    } catch (requestError) {
      setVoiceError(requestError.name === "NotAllowedError" ? "Microphone permission denied. Allow microphone access and try again." : "Unable to access the microphone. Check your device and try again.");
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };
  const stopRecording = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      return;
    }
    recorderRef.current?.stop();
  };
  const speak = (text, index) => {
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
      setVoiceError("Voice output is not supported in this browser.");
      return;
    }
    window.speechSynthesis.cancel();
    const cleanText = text.replace(/https?:\/\/\S+/g, "").replace(/[#*_`>()]/g, " ").replace(/\[/g, " ").replace(/\]/g, " ").replace(/\s+/g, " ").trim();
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = LANGUAGE_LOCALES[language];
    utterance.rate = 0.92;
    utterance.onstart = () => setSpeaking(index);
    utterance.onend = () => setSpeaking(null);
    utterance.onerror = () => setSpeaking(null);
    window.speechSynthesis.speak(utterance);
  };
  const stopSpeaking = () => { window.speechSynthesis?.cancel(); setSpeaking(null); };

  const saveScheme = (scheme) => {
    const next = savedSchemeIds.includes(scheme.id)
      ? savedSchemeIds.filter((id) => id !== scheme.id)
      : [...savedSchemeIds, scheme.id];
    setSavedSchemeIds(next);
    localStorage.setItem("bhashasathi-saved-schemes", JSON.stringify(next));
    setNotice(next.includes(scheme.id) ? t.saved : t.removed);
  };
  const submitFeedback = async (event) => {
    event.preventDefault();
    try {
      const data = await api("/api/feedback", { method: "POST", body: JSON.stringify({ ...feedback, schemeId: selectedScheme?.id }) });
      setNotice(data.message);
      setFeedback({ type: "general", message: "" });
    } catch (requestError) { setNotice(requestError.message); }
  };
  const nav = ["discover", "recommend", "eligibility", "documents", "compare", "assistant", "saved"];
  const navLabels = { discover: t.discover, recommend: t.recommend, eligibility: t.eligibility, documents: t.documents, compare: t.compare, assistant: t.assistant, saved: t.savedSchemes };
  const statusText = (status) => status === "appears-eligible" ? t.appears : status === "does-not-appear-eligible" ? t.notEligible : t.moreInfo;

  return (
    <div className={`app ${largeText ? "large-text" : ""}`} lang={language === "Hindi" ? "hi" : language === "Telugu" ? "te" : "en"}>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="site-header">
        <a className="brand" href="#top" onClick={(event) => { event.preventDefault(); setView("discover"); }} aria-label="BhashaSathi home">
          <span className="brand-mark" aria-hidden="true">भा</span>
          <span><strong>{t.appTitle}</strong><small>{t.tagline}</small></span>
        </a>
        <nav className="primary-nav" aria-label="Main navigation">
          {nav.map((item) => <button key={item} className={view === item ? "active" : ""} onClick={() => { setView(item); setNotice(""); }}>{navLabels[item]}</button>)}
        </nav>
        <div className="header-tools">
          <label className="language-picker"><span className="sr-only">{t.language}</span><select value={language} disabled={listening || transcribing} onChange={(event) => switchLanguage(event.target.value)}><option>English</option><option>Hindi</option><option>Telugu</option></select></label>
          <button className="text-size-button" type="button" aria-pressed={largeText} onClick={toggleLargeText}>A<span aria-hidden="true">+</span><span className="sr-only">{t.largerText}</span></button>
        </div>
      </header>

      {notice && <div className="notice" role="status">{notice}<button type="button" onClick={() => setNotice("")} aria-label={t.close}>×</button></div>}
      {error && <div className="notice error" role="alert">{error}<button type="button" onClick={() => refreshCatalog()}>{t.check}</button></div>}

      <main id="main-content">
        {view === "discover" && <>
          <section className="hero" id="top">
            <div className="hero-copy"><span className="eyebrow">AI FOR BHARAT · CITIZEN SERVICES</span><h1>{t.hero}</h1><p>{t.subtitle}</p>
              <form className="search-form" onSubmit={(event) => { event.preventDefault(); document.getElementById("scheme-results")?.scrollIntoView({ behavior: "smooth" }); }}>
                <label className="sr-only" htmlFor="scheme-search">{t.search}</label><input id="scheme-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t.search} />
                <button type="submit">{t.searchButton}<span aria-hidden="true"> →</span></button>
              </form>
              <p className="privacy-line">{t.privacy}</p>
            </div>
            <div className="hero-art" aria-hidden="true"><div className="art-sun" /><div className="art-card"><span>🌾</span><strong>సేవ · सेवा · Service</strong><small>Scheme guidance for every home</small></div><div className="art-leaf leaf-one">✦</div><div className="art-leaf leaf-two">✦</div></div>
          </section>
          <section className="quick-actions" aria-label="Explore features">
            {[["recommend", "🧭", t.recommend, t.actionRecommend || "Find schemes based on your situation"], ["eligibility", "✓", t.eligibility, t.actionEligibility || "Check key scheme questions"], ["documents", "▤", t.documents, t.actionDocuments || "Keep a personal checklist"], ["assistant", "✦", t.assistant, t.actionAssistant || "Ask in English, हिंदी, or తెలుగు"]].map(([target, icon, title, desc]) => <button key={target} type="button" className="action-card" onClick={() => setView(target)}><span className="action-icon" aria-hidden="true">{icon}</span><span><strong>{title}</strong><small>{desc}</small></span><span className="action-arrow" aria-hidden="true">↗</span></button>)}
          </section>
          <section className="section-block" id="scheme-results">
            <div className="section-heading"><div><span className="eyebrow">SCHEME DIRECTORY</span><h2>{t.explore}</h2><p>{t.discoverDescription}</p></div><span className="count-chip">{filteredSchemes.length} {t.searchResult}</span></div>
            <div className="catalog-controls"><label className="sr-only" htmlFor="category-filter">{t.category}</label><select id="category-filter" value={category} onChange={(event) => setCategory(event.target.value)}>{categories.map((item) => <option key={item} value={item}>{item === "All" ? t.all : categoryLabel(item, language)}</option>)}</select><span className="coverage-note">{t.dataCoverage}</span></div>
            {loading ? <p className="loading-line">{t.loading}</p> : filteredSchemes.length ? <div className="scheme-grid">{filteredSchemes.map((scheme) => <SchemeCard key={scheme.id} scheme={scheme} t={t} language={language} onView={() => setSelectedScheme(scheme)} isSaved={savedSchemeIds.includes(scheme.id)} onSave={() => saveScheme(scheme)} />)}</div> : <div className="empty-state">{t.empty}</div>}
          </section>
        </>}

        {view === "recommend" && <section className="workspace"><SectionTitle eyebrow="PERSONALISED DISCOVERY" title={t.recommend} description={t.resultNotice} /><form className="form-card two-col" onSubmit={runRecommendation}><Field label={t.occupation}><select value={profile.occupation} onChange={(event) => setProfile({ ...profile, occupation: event.target.value })}><option value="">{t.select}</option><option value="farmer">{t.farmer}</option><option value="student">{t.student}</option><option value="woman">{t.woman}</option><option value="vendor">{t.vendor}</option><option value="artisan">{t.artisan}</option><option value="health">{t.health}</option><option value="housing">{t.housing}</option></select></Field><Field label={t.state}><input maxLength="80" value={profile.state} onChange={(event) => setProfile({ ...profile, state: event.target.value })} placeholder={t.statePrompt} /></Field><Field label={t.age}><input type="number" min="13" max="120" value={profile.age} onChange={(event) => setProfile({ ...profile, age: event.target.value })} /></Field><Field label={t.income}><select value={profile.incomeRange} onChange={(event) => setProfile({ ...profile, incomeRange: event.target.value })}><option value="">{t.select}</option><option>Below ₹1 lakh</option><option>₹1–3 lakh</option><option>₹3–5 lakh</option><option>Above ₹5 lakh</option><option>Prefer not to say</option></select></Field><div className="form-actions"><button className="button-primary" type="submit">{t.getRecommendations}</button><p>{t.savingsNote}</p></div></form>{recommendations.length > 0 && <div className="recommendation-list">{recommendations.map((item) => <article className="recommendation-card" key={item.scheme.id}><div><span className="review-badge">{categoryLabel(item.scheme.category, language)}</span><h3>{item.scheme.name}</h3><p>{schemeSummary(item.scheme, language)}</p><strong>{t.whyMatches}</strong><ul>{item.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul><a href={item.scheme.officialWebsite} target="_blank" rel="noreferrer">{t.applyOfficial} ↗</a></div><button className="button-secondary" onClick={() => setSelectedScheme(item.scheme)}>{t.view}</button></article>)}</div>}</section>}

        {view === "eligibility" && <section className="workspace"><SectionTitle eyebrow="RULE BASED SCREENING" title={t.eligibility} description={t.verify} /><div className="form-card"><Field label={t.chooseScheme}><select value={eligibilityScheme || schemes[0]?.id || ""} onChange={(event) => { setEligibilityScheme(event.target.value); setEligibilityAnswers({}); setEligibilityResult(null); }}><option value="">{t.select}</option>{schemes.map((scheme) => <option key={scheme.id} value={scheme.id}>{scheme.name}</option>)}</select></Field>{currentEligibility?.eligibilityQuestions?.length ? <form onSubmit={runEligibility}><div className="question-list">{currentEligibility.eligibilityQuestions.map((question) => <fieldset key={question.id}><legend>{question.label}</legend><div className="radio-row">{[["yes", t.yes], ["no", t.no], ["unknown", t.unknown]].map(([value, label]) => <label key={value}><input type="radio" name={question.id} value={value} checked={(eligibilityAnswers[question.id] || "unknown") === value} onChange={() => setEligibilityAnswers({ ...eligibilityAnswers, [question.id]: value })} />{label}</label>)}</div></fieldset>)}</div><button className="button-primary" type="submit">{t.runCheck}</button></form> : <p className="inline-info">{t.noQuestions}</p>}{eligibilityResult && <div className={`result-panel ${eligibilityResult.status}`} role="status"><span className="eyebrow">{t.status}</span><h3>{statusText(eligibilityResult.status)}</h3><p>{eligibilityResult.reason}</p><p>{t.verify}</p><a href={eligibilityResult.officialWebsite} target="_blank" rel="noreferrer">{t.applyOfficial} ↗</a></div>}</div></section>}

        {view === "documents" && <section className="workspace"><SectionTitle eyebrow="PERSONAL CHECKLIST" title={t.documents} description={t.privacy} /><div className="form-card"><Field label={t.chooseScheme}><select value={checklistScheme || schemes[0]?.id || ""} onChange={(event) => setChecklistScheme(event.target.value)}>{schemes.map((scheme) => <option key={scheme.id} value={scheme.id}>{scheme.name}</option>)}</select></Field>{currentChecklist && <><div className="checklist-top"><strong>{completedDocs.length}/{currentChecklist.documentChecklist.length} {t.complete}</strong><progress value={completedDocs.length} max={currentChecklist.documentChecklist.length || 1} /></div><ul className="document-list">{currentChecklist.documentChecklist.map((doc) => <li key={doc.id}><label><input type="checkbox" checked={completedDocs.includes(doc.id)} onChange={(event) => setCompletedDocs((previous) => event.target.checked ? [...previous, doc.id] : previous.filter((id) => id !== doc.id))} /><span><strong>{doc.label}</strong><small>{doc.mandatory === true ? "Required according to this record" : doc.mandatory === false ? "Conditional" : "Confirm with the authority"}{doc.note ? ` · ${doc.note}` : ""}</small></span></label></li>)}</ul><div className="form-actions"><button className="button-primary" onClick={saveChecklist}>{t.saveProgress}</button><span className="muted-copy">{t.localOnly}</span></div><div className="source-callout">{t.stepNote} <a href={currentChecklist.officialWebsite} target="_blank" rel="noreferrer">{t.applyOfficial} ↗</a></div></>}</div></section>}

        {view === "compare" && <section className="workspace"><SectionTitle eyebrow="SIDE BY SIDE" title={t.compare} description={t.compareEmpty} /><div className="form-card"><p className="field-label">{t.chooseCompare}</p><div className="compare-selects">{schemes.map((scheme) => <label key={scheme.id} className="check-choice"><input type="checkbox" checked={compareIds.includes(scheme.id)} disabled={!compareIds.includes(scheme.id) && compareIds.length >= 3} onChange={(event) => setCompareIds((previous) => event.target.checked ? [...previous, scheme.id] : previous.filter((id) => id !== scheme.id))} />{scheme.name}</label>)}</div><button className="button-primary" disabled={compareIds.length < 2} onClick={runComparison}>{t.compareNow}</button>{comparison.length > 0 && <><div className="table-wrap"><table className="comparison-table"><thead><tr><th scope="col">{t.compareFields}</th>{comparison.map((item) => <th scope="col" key={item.id}>{item.name}</th>)}</tr></thead><tbody>{[["department", t.department], ["targetBeneficiaries", t.target], ["benefit", t.benefit], ["eligibility", t.eligibilityInfo], ["documents", t.documentsInfo], ["application", t.apply], ["reviewStatus", t.reviewStatus], ["lastVerified", t.lastVerified]].map(([field, label]) => <tr key={field}><th scope="row">{label}</th>{comparison.map((item) => <td key={item.id}>{field === "documents" ? (item.documents || []).map((doc) => doc.label).join("; ") : field === "reviewStatus" ? item[field] === "verified" ? t.verified : t.reviewNeeded : item[field] || "—"}</td>)}</tr>)}</tbody></table></div><div className="fit-notes"><h3>{t.whyMatches}</h3>{comparisonFit.map((note) => <p key={note.schemeId}><strong>{comparison.find((item) => item.id === note.schemeId)?.name}:</strong> {note.explanation}</p>)}<p>{t.verify}</p></div></>}</div></section>}

        {view === "saved" && <section className="workspace"><SectionTitle eyebrow={t.savedSchemes.toLocaleUpperCase()} title={t.savedSchemes} description={t.localOnly} />{savedSchemes.length ? <div className="scheme-grid">{savedSchemes.map((scheme) => <SchemeCard key={scheme.id} scheme={scheme} t={t} language={language} isSaved onView={() => setSelectedScheme(scheme)} onSave={() => saveScheme(scheme)} />)}</div> : <div className="empty-state"><p>{t.none}</p><button className="button-primary" onClick={() => setView("discover")}>{t.discover}</button></div>}</section>}

        {view === "assistant" && <section className="workspace chat-workspace"><SectionTitle eyebrow="SCHEME GUIDANCE" title={t.assistant} description={t.verify} /><div className="chat-container"><div className="chat-heading"><span className="assistant-avatar" aria-hidden="true">✦</span><div><h2>BhashaSathi</h2><p>{t.languageResponse}: {language}</p></div></div><div className="chat-messages" aria-live="polite">{chatMessages.length === 0 && <div className="chat-welcome"><h3>Namaste! నమస్కారం!</h3><p>Ask about eligibility, benefits, documents, or how to apply.</p><div className="prompt-chips">{["What schemes may help a farmer?", "What documents does PM Ujjwala need?", "Compare PM-KISAN and PM Fasal Bima"].map((prompt) => <button key={prompt} onClick={() => setChatInput(prompt)}>{prompt}</button>)}</div></div>}{chatMessages.map((message, index) => <article className={`chat-message ${message.role}`} key={`${index}-${message.role}`}><strong>{message.role === "user" ? t.you : "BhashaSathi"}</strong><div className="chat-response"><ReactMarkdown remarkPlugins={[remarkGfm]}>{message.text}</ReactMarkdown></div>{message.role === "assistant" && <div className="message-tools"><button type="button" className="button-quiet" onClick={() => speaking === index ? stopSpeaking() : speak(message.text, index)}>{speaking === index ? `⏹ ${t.speaking}` : `🔊 ${t.listen}`}</button>{message.mode === "database-fallback" && <span className="fallback-label">{t.aiUnavailable}</span>}<button className="button-quiet" onClick={() => { setFeedback({ type: "helpful", message: "This answer was helpful." }); setNotice(t.helpful); }}>{t.helpful}</button><button className="button-quiet" onClick={() => setFeedback({ type: "incorrect-information", message: "" })}>{t.incorrect}</button></div>}</article>)}{chatLoading && <div className="chat-message assistant"><p>{t.thinking}</p></div>}</div>{voiceError && <p className="field-error" role="alert">{voiceError}</p>}<form className="chat-input-area" onSubmit={sendChat}><label className="sr-only" htmlFor="chat-input">{t.askPlaceholder}</label><input id="chat-input" value={chatInput} onChange={(event) => setChatInput(event.target.value)} placeholder={t.askPlaceholder} disabled={chatLoading || transcribing} /><button type="button" className="button-secondary" onClick={() => listening ? stopRecording() : startRecording()} disabled={chatLoading || transcribing}>{listening ? `⏹ ${t.stop}` : `🎙 ${t.mic}`}</button><button type="submit" className="button-primary" disabled={chatLoading || transcribing || !chatInput.trim()}>{transcribing ? t.transcribing : t.send}</button></form><p className="voice-privacy-note">{t.speechNotice}</p>{transcribing && <p className="loading-line">{t.transcribing}</p>}</div><FeedbackForm feedback={feedback} setFeedback={setFeedback} onSubmit={submitFeedback} t={t} /></section>}



      </main>

      {selectedScheme && <SchemeDialog scheme={selectedScheme} t={t} language={language} isSaved={savedSchemeIds.includes(selectedScheme.id)} onClose={() => setSelectedScheme(null)} onSave={() => saveScheme(selectedScheme)} />}
      <footer className="site-footer"><div><strong>{t.appTitle}</strong><p>{t.footer}</p></div><a href="https://www.myscheme.gov.in/" target="_blank" rel="noreferrer">myScheme ↗</a><a href="https://www.india.gov.in/" target="_blank" rel="noreferrer">National Portal of India ↗</a></footer>
    </div>
  );
}

function SectionTitle({ eyebrow, title, description }) {
  return <div className="section-title"><span className="eyebrow">{eyebrow}</span><h1>{title}</h1>{description && <p>{description}</p>}</div>;
}
function Field({ label, children }) {
  return <label className="form-field"><span>{label}</span>{children}</label>;
}
function SchemeCard({ scheme, t, language, onView, onSave, isSaved = false }) {
  return <article className="scheme-card"><div className="scheme-card-top"><span className="scheme-symbol" aria-hidden="true">{scheme.id.startsWith("pm-kisan") || scheme.id === "pmfby" ? "🌾" : scheme.category.toLowerCase().includes("health") ? "✚" : scheme.category.toLowerCase().includes("housing") ? "⌂" : scheme.category.toLowerCase().includes("education") ? "✎" : "✦"}</span><span className={`review-badge ${scheme.reviewStatus === "verified" ? "review-ok" : ""}`}>{scheme.reviewStatus === "verified" ? t.verified : t.reviewNeeded}</span></div><h3>{scheme.name}</h3><p className="scheme-summary">{schemeSummary(scheme, language)}</p><div className="scheme-card-foot"><span>{categoryLabel(scheme.category, language)}</span><button className="button-quiet" onClick={onView}>{t.view} →</button><button type="button" className="icon-button" onClick={onSave} aria-pressed={isSaved} aria-label={`${isSaved ? t.removeSaved : t.save}: ${scheme.name}`}>{isSaved ? "★" : "☆"}</button></div></article>;
}
function SchemeDialog({ scheme, t, language, isSaved = false, onClose, onSave }) {
  const [translationResult, setTranslationResult] = useState(null);
  const [translationFailure, setTranslationFailure] = useState("");
  const closeButtonRef = useRef(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => { onCloseRef.current = onClose; }, [onClose]);
  useEffect(() => {
    const previousFocus = document.activeElement;
    closeButtonRef.current?.focus();
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = [...document.querySelectorAll(".scheme-dialog a[href], .scheme-dialog button:not([disabled]), .scheme-dialog input:not([disabled]), .scheme-dialog select:not([disabled]), .scheme-dialog textarea:not([disabled])")];
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      if (previousFocus instanceof HTMLElement) previousFocus.focus();
    };
  }, [scheme.id]);
  useEffect(() => {
    if (language === "English") return undefined;
    let active = true;
    api(`/api/schemes/${scheme.id}/translation`, { method: "POST", body: JSON.stringify({ language }) })
      .then((data) => { if (active) setTranslationResult({ language, translation: data.translation }); })
      .catch(() => { if (active) setTranslationFailure(language); });
    return () => { active = false; };
  }, [scheme.id, language]);
  const translated = translationResult?.language === language ? translationResult.translation : null;
  const checklist = scheme.documentChecklist || [];
  const benefit = translated?.benefit || scheme.benefit;
  const target = translated?.beneficiaries || scheme.beneficiaries || scheme.eligibility;
  const eligibility = [translated?.eligibility || scheme.eligibility, translated?.exclusions || scheme.exclusions].filter(Boolean).join(" ");
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="scheme-dialog" role="dialog" aria-modal="true" aria-labelledby="scheme-dialog-title"><button ref={closeButtonRef} className="modal-close" onClick={onClose} aria-label={t.close}>×</button><span className="eyebrow">{categoryLabel(scheme.category, language)}</span><h2 id="scheme-dialog-title">{scheme.name}</h2><p className="dialog-department">{scheme.department}</p>{language !== "English" && !translated && <p className="source-callout">{translationFailure === language ? t.translationFallback : t.translationPending}</p>}{translated && <p className="source-callout">{t.translationNotice}</p>}{scheme.reviewStatus !== "verified" && <p className="source-callout warning">{t.reviewWarning}</p>}<InfoBlock title={t.benefit} text={benefit} /><InfoBlock title={t.target} text={target} /><InfoBlock title={t.eligibilityInfo} text={eligibility} /><div className="dialog-section"><h3>{t.documentsInfo}</h3><ul>{checklist.map((item, index) => <li key={item.id}>{translated?.documents?.[index] || item.label}{item.mandatory === false ? ` · ${t.conditional}` : item.mandatory === true ? ` · ${t.required}` : ` · ${t.confirmAuthority}`}</li>)}</ul></div><InfoBlock title={t.apply} text={translated?.application || scheme.application} />{(translated?.applicationSteps || scheme.applicationSteps || []).length > 0 && <div className="dialog-section"><h3>{t.applicationSteps}</h3><ol>{(translated?.applicationSteps || scheme.applicationSteps).map((step, index) => <li key={index}>{step}</li>)}</ol></div>}<div className="dialog-section"><h3>{t.official}</h3>{(scheme.officialSources || [{ label: "Official scheme portal", url: scheme.officialWebsite }]).map((source) => <p key={source.url}><a href={source.url} target="_blank" rel="noreferrer">{source.label} ↗</a>{source.checkedOn ? <small> · {t.verified}: {source.checkedOn}</small> : <small> · {t.reviewNeeded}</small>}</p>)}</div><div className="dialog-actions"><a className="button-primary link-button" href={scheme.officialWebsite} target="_blank" rel="noreferrer">{t.applyOfficial} ↗</a><button className="button-secondary" onClick={onSave} aria-pressed={isSaved}>{isSaved ? t.saved : t.save}</button><button className="button-quiet" onClick={onClose}>{t.close}</button></div><p className="fine-print">{t.sourceNotice}</p></section></div>;
}
function InfoBlock({ title, text }) {
  return <div className="dialog-section"><h3>{title}</h3><p>{text || "—"}</p></div>;
}
function FeedbackForm({ feedback, setFeedback, onSubmit, t }) {
  return <form className="feedback-form" onSubmit={onSubmit}><h3>{t.feedback}</h3><div className="feedback-controls"><label className="form-field"><span>{t.feedbackType}</span><select value={feedback.type} onChange={(event) => setFeedback({ ...feedback, type: event.target.value })}><option value="helpful">{t.helpful}</option><option value="incorrect-information">{t.incorrect}</option><option value="broken-link">{t.brokenLink}</option><option value="general">{t.general}</option></select></label><label className="form-field feedback-message"><span>{t.feedbackMessage}</span><input required minLength="3" maxLength="2000" value={feedback.message} onChange={(event) => setFeedback({ ...feedback, message: event.target.value })} /></label><button className="button-secondary">{t.sendFeedback}</button></div></form>;
}

export default App;
