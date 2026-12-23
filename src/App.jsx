import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import "./App.css";

const API_BASE_URL = (import.meta.env.VITE_API_URL || "http://localhost:5001").replace(/\/+$/, "");
const LANGUAGE_LOCALES = { English: "en-IN", Hindi: "hi-IN", Telugu: "te-IN" };
const COPY = {
  English: {
    discover: "Find schemes", recommend: "Recommendations", eligibility: "Eligibility", documents: "Documents", compare: "Compare", assistant: "Ask AI", hero: "Government schemes, made simple.", subtitle: "Find official scheme information and understand the next steps.", search: "Search schemes by name or need", all: "All categories", explore: "Explore government schemes", benefit: "Benefit", target: "Who it is for", eligibilityInfo: "Eligibility", documentsInfo: "Documents", apply: "How to apply", official: "Official source", verified: "Source reviewed", reviewNeeded: "Needs source review", view: "View details", save: "Save scheme", saved: "Saved", close: "Close", searchButton: "Search", occupation: "Occupation or situation", state: "State or UT", age: "Age (optional)", income: "Income range (optional)", getRecommendations: "Find relevant schemes", resultNotice: "Suggestions show possible relevance, not official eligibility.", chooseScheme: "Choose a scheme", runCheck: "Check my answers", submit: "Submit", complete: "Completed", saveProgress: "Save checklist", chooseCompare: "Select up to three schemes", compareNow: "Compare schemes", askPlaceholder: "Ask about a government scheme", send: "Send", speaking: "Stop speaking", listen: "Listen", savedSchemes: "Saved schemes", history: "Recent activity", feedback: "Report an issue", feedbackType: "Issue type", feedbackMessage: "Describe the issue", sendFeedback: "Send feedback", helpful: "This answer helped", incorrect: "Incorrect information", brokenLink: "Broken official link", general: "Other feedback", largerText: "Larger text", sourceNotice: "Check current rules and confirm with the government department before applying.", aiUnavailable: "AI is unavailable. This answer uses the local scheme records.", loading: "Loading…", empty: "No results found.", applyOfficial: "Open official portal", notEligible: "Does not appear eligible", moreInfo: "More information needed", appears: "Appears eligible based on answers", verify: "Final eligibility is decided by the department.", reviewStatus: "Source status", answer: "Answer", yes: "Yes", no: "No", unknown: "Not sure", none: "No saved activity yet.", discoverDescription: "Search the current catalogue. Scheme records show whether their source has been reviewed.", privacy: "We do not ask for Aadhaar or bank account numbers.", job: "Job or livelihood (optional)", farmer: "Farmer", student: "Student", woman: "Woman", vendor: "Street vendor", artisan: "Artisan or craftsperson", health: "Health support", housing: "Housing", saveProfile: "Save profile", compareEmpty: "Select two or more schemes to compare.", checkSaved: "Progress saved on this device.", sourceUnknown: "Information not yet source-reviewed.", stepNote: "Use the official portal to confirm the latest process.", status: "Status", reportLink: "Report a broken link", check: "Check", category: "Category", select: "Select", savingsNote: "Only basic profile preferences are saved. Do not enter sensitive identity or bank details.", lastVerified: "Last verified date", create: "Create", cancel: "Cancel", noQuestions: "A verified rule questionnaire is not available for this scheme yet. Use the official source.", reviewWarning: "This scheme record still needs source review.", searchResult: "schemes found", appTitle: "BhashaSathi", tagline: "AI for Bharat · Vernacular technology · Citizen services", whyMatches: "Why this may match", documentProgress: "Document checklist", clear: "Clear", language: "Language", footer: "Government scheme information with links to official sources. Final decisions are made by the relevant departments.", mic: "Speak", stop: "Stop recording", transcribing: "Transcribing audio…", thinking: "Checking scheme records…", chatHistory: "Chat history", eligibilityHistory: "Eligibility checks", adminFeedback: "User feedback", markReview: "Mark reviewing", resolve: "Mark resolved", noFeedback: "No feedback has been submitted.", dataCoverage: "Coverage is limited to the schemes listed here; this is not a complete national catalogue.", error: "Something went wrong. Please try again.", profileSaved: "Profile saved.", compareFields: "Feature", lastUpdated: "Updated", report: "Report", verifiedDate: "Verified date", statePrompt: "All India", benefitTable: "Scheme benefit", department: "Department", languageResponse: "Response language",
  },
  Hindi: {
    discover: "योजनाएँ खोजें", recommend: "सुझाव", eligibility: "पात्रता", documents: "दस्तावेज़", compare: "तुलना", assistant: "AI से पूछें", hero: "सरकारी योजनाएँ, अब आसान।", subtitle: "आधिकारिक योजना जानकारी खोजें और अगले कदम समझें।", search: "नाम या ज़रूरत से योजनाएँ खोजें", all: "सभी श्रेणियाँ", explore: "सरकारी योजनाएँ देखें", benefit: "लाभ", target: "किसके लिए", eligibilityInfo: "पात्रता", documentsInfo: "दस्तावेज़", apply: "आवेदन कैसे करें", official: "आधिकारिक स्रोत", verified: "स्रोत की समीक्षा हुई", reviewNeeded: "स्रोत की समीक्षा आवश्यक", view: "विवरण देखें", save: "योजना सहेजें", saved: "सहेजी गई", close: "बंद करें", searchButton: "खोजें", occupation: "पेशा या परिस्थिति", state: "राज्य या केंद्रशासित प्रदेश", age: "आयु (वैकल्पिक)", income: "आय सीमा (वैकल्पिक)", getRecommendations: "संबंधित योजनाएँ खोजें", resultNotice: "ये सुझाव संभावित प्रासंगिकता दिखाते हैं, आधिकारिक पात्रता नहीं।", chooseScheme: "योजना चुनें", runCheck: "मेरे उत्तर जाँचें", submit: "जमा करें", complete: "पूरा हुआ", saveProgress: "सूची सहेजें", chooseCompare: "तीन तक योजनाएँ चुनें", compareNow: "योजनाओं की तुलना करें", askPlaceholder: "सरकारी योजना के बारे में पूछें", send: "भेजें", speaking: "बोलना रोकें", listen: "सुनें", savedSchemes: "सहेजी गई योजनाएँ", history: "हाल की गतिविधि", feedback: "समस्या बताएँ", feedbackType: "समस्या का प्रकार", feedbackMessage: "समस्या का विवरण", sendFeedback: "प्रतिक्रिया भेजें", helpful: "यह उत्तर उपयोगी था", incorrect: "गलत जानकारी", brokenLink: "टूटा हुआ आधिकारिक लिंक", general: "अन्य प्रतिक्रिया", largerText: "बड़ा अक्षर", sourceNotice: "आवेदन से पहले वर्तमान नियम जाँचें और सरकारी विभाग से पुष्टि करें।", aiUnavailable: "AI उपलब्ध नहीं है। यह उत्तर स्थानीय योजना रिकॉर्ड पर आधारित है।", loading: "लोड हो रहा है…", empty: "कोई परिणाम नहीं मिला।", applyOfficial: "आधिकारिक पोर्टल खोलें", notEligible: "उत्तर के आधार पर पात्र नहीं लगते", moreInfo: "और जानकारी चाहिए", appears: "उत्तर के आधार पर पात्र लगते हैं", verify: "अंतिम पात्रता विभाग तय करता है।", reviewStatus: "स्रोत की स्थिति", answer: "उत्तर", yes: "हाँ", no: "नहीं", unknown: "पता नहीं", none: "अभी कोई सहेजी गई गतिविधि नहीं।", discoverDescription: "मौजूदा सूची खोजें। हर योजना बताती है कि स्रोत की समीक्षा हुई है या नहीं।", privacy: "हम आधार या बैंक खाता संख्या नहीं माँगते।", job: "पेशा या आजीविका (वैकल्पिक)", farmer: "किसान", student: "विद्यार्थी", woman: "महिला", vendor: "रेहड़ी-पटरी विक्रेता", artisan: "कारीगर", health: "स्वास्थ्य सहायता", housing: "आवास", saveProfile: "प्रोफ़ाइल सहेजें", compareEmpty: "तुलना के लिए दो या अधिक योजनाएँ चुनें।", checkSaved: "प्रगति इस डिवाइस पर सहेजी गई।", sourceUnknown: "जानकारी के स्रोत की समीक्षा बाकी है।", stepNote: "नवीनतम प्रक्रिया की पुष्टि आधिकारिक पोर्टल से करें।", status: "स्थिति", reportLink: "टूटा लिंक बताएँ", check: "जाँचें", category: "श्रेणी", select: "चुनें", savingsNote: "केवल बुनियादी प्रोफ़ाइल प्राथमिकताएँ सहेजी जाती हैं। पहचान या बैंक विवरण न भरें।", lastVerified: "अंतिम सत्यापन तिथि", create: "बनाएँ", cancel: "रद्द करें", noQuestions: "इस योजना के लिए सत्यापित प्रश्नावली उपलब्ध नहीं है। आधिकारिक स्रोत देखें।", reviewWarning: "इस योजना के स्रोत की समीक्षा बाकी है।", searchResult: "योजनाएँ मिलीं", dataCoverage: "यहाँ केवल सूचीबद्ध योजनाएँ हैं; यह पूरे देश की पूरी सूची नहीं है।", error: "कुछ गड़बड़ हुई। फिर प्रयास करें।", profileSaved: "प्रोफ़ाइल सहेजी गई।", compareFields: "विशेषता", lastUpdated: "अपडेट", statePrompt: "अखिल भारत", department: "विभाग", languageResponse: "उत्तर की भाषा", footer: "आधिकारिक स्रोतों से जुड़ी योजना जानकारी। अंतिम निर्णय संबंधित विभाग लेते हैं।", mic: "बोलें", stop: "रिकॉर्डिंग रोकें", transcribing: "ऑडियो का लिखित रूप बन रहा है…", thinking: "योजना रिकॉर्ड देख रहे हैं…", chatHistory: "चैट इतिहास", eligibilityHistory: "पात्रता जाँच", adminFeedback: "उपयोगकर्ता प्रतिक्रिया", markReview: "समीक्षा में रखें", resolve: "समाधान हुआ", noFeedback: "कोई प्रतिक्रिया नहीं मिली।",  benefitTable: "योजना का लाभ",
  },
  Telugu: {
    discover: "పథకాలను వెతకండి", recommend: "సిఫార్సులు", eligibility: "అర్హత", documents: "పత్రాలు", compare: "పోల్చండి", assistant: "AIని అడగండి", hero: "ప్రభుత్వ పథకాలు, ఇప్పుడు సులభం.", subtitle: "అధికారిక పథక సమాచారం తెలుసుకుని తదుపరి దశలను చూడండి.", search: "పేరు లేదా అవసరంతో పథకాలను వెతకండి", all: "అన్ని వర్గాలు", explore: "ప్రభుత్వ పథకాలు", benefit: "ప్రయోజనం", target: "ఎవరి కోసం", eligibilityInfo: "అర్హత", documentsInfo: "పత్రాలు", apply: "ఎలా దరఖాస్తు చేయాలి", official: "అధికారిక మూలం", verified: "మూలం సమీక్షించబడింది", reviewNeeded: "మూల సమీక్ష అవసరం", view: "వివరాలు చూడండి", save: "పథకాన్ని సేవ్ చేయండి", saved: "సేవ్ అయింది", close: "మూసివేయి", searchButton: "వెతకండి", occupation: "వృత్తి లేదా పరిస్థితి", state: "రాష్ట్రం లేదా కేంద్రపాలిత ప్రాంతం", age: "వయస్సు (ఐచ్ఛికం)", income: "ఆదాయ పరిధి (ఐచ్ఛికం)", getRecommendations: "సంబంధిత పథకాలను కనుగొనండి", resultNotice: "ఇవి సాధ్యమైన సంబంధాన్ని మాత్రమే చూపిస్తాయి; అధికారిక అర్హత కాదు.", chooseScheme: "పథకాన్ని ఎంచుకోండి", runCheck: "నా సమాధానాలను తనిఖీ చేయండి", submit: "సమర్పించండి", complete: "పూర్తయింది", saveProgress: "జాబితాను సేవ్ చేయండి", chooseCompare: "మూడు వరకు పథకాలను ఎంచుకోండి", compareNow: "పథకాలను పోల్చండి", askPlaceholder: "ప్రభుత్వ పథకం గురించి అడగండి", send: "పంపండి", speaking: "మాట్లాడటం ఆపండి", listen: "వినండి", savedSchemes: "సేవ్ చేసిన పథకాలు", history: "ఇటీవలి కార్యకలాపం", feedback: "సమస్యను నివేదించండి", feedbackType: "సమస్య రకం", feedbackMessage: "సమస్య వివరాలు", sendFeedback: "అభిప్రాయాన్ని పంపండి", helpful: "ఈ సమాధానం ఉపయోగపడింది", incorrect: "తప్పు సమాచారం", brokenLink: "పని చేయని అధికారిక లింక్", general: "ఇతర అభిప్రాయం", largerText: "పెద్ద అక్షరాలు", sourceNotice: "దరఖాస్తు ముందు ప్రస్తుత నియమాలను తనిఖీ చేసి శాఖతో నిర్ధారించండి.", aiUnavailable: "AI అందుబాటులో లేదు. ఈ సమాధానం స్థానిక పథక రికార్డులపై ఆధారపడింది.", loading: "లోడ్ అవుతోంది…", empty: "ఫలితాలు లేవు.", applyOfficial: "అధికారిక పోర్టల్ తెరవండి", notEligible: "సమాధానాల ప్రకారం అర్హత ఉండకపోవచ్చు", moreInfo: "మరింత సమాచారం అవసరం", appears: "సమాధానాల ప్రకారం అర్హత ఉండవచ్చు", verify: "తుది అర్హతను శాఖ నిర్ణయిస్తుంది.", reviewStatus: "మూల స్థితి", answer: "సమాధానం", yes: "అవును", no: "కాదు", unknown: "తెలియదు", none: "ఇంకా సేవ్ చేసిన కార్యకలాపం లేదు.", discoverDescription: "ప్రస్తుత జాబితాను వెతకండి. మూలాన్ని సమీక్షించామో ప్రతి పథకం చూపిస్తుంది.", privacy: "ఆధార్ లేదా బ్యాంకు ఖాతా నంబర్లను మేము అడగము.", job: "వృత్తి లేదా జీవనోపాధి (ఐచ్ఛికం)", farmer: "రైతు", student: "విద్యార్థి", woman: "మహిళ", vendor: "వీధి వ్యాపారి", artisan: "కళాకారుడు లేదా చేతివృత్తిదారు", health: "ఆరోగ్య సహాయం", housing: "గృహం", saveProfile: "ప్రొఫైల్ సేవ్ చేయండి", compareEmpty: "పోల్చడానికి రెండు లేదా అంతకంటే ఎక్కువ పథకాలను ఎంచుకోండి.", checkSaved: "ఈ పరికరంలో పురోగతి సేవ్ అయింది.", sourceUnknown: "మూల సమాచారం ఇంకా సమీక్షించబడలేదు.", stepNote: "తాజా ప్రక్రియను అధికారిక పోర్టల్‌లో నిర్ధారించండి.", status: "స్థితి", reportLink: "పని చేయని లింక్‌ను నివేదించండి", check: "తనిఖీ", category: "వర్గం", select: "ఎంచుకోండి", savingsNote: "ప్రాథమిక ప్రొఫైల్ ప్రాధాన్యతలే సేవ్ అవుతాయి. గుర్తింపు లేదా బ్యాంకు వివరాలు ఇవ్వకండి.", lastVerified: "చివరి ధృవీకరణ తేదీ", create: "సృష్టించండి", cancel: "రద్దు", noQuestions: "ఈ పథకానికి ధృవీకరించిన ప్రశ్నావళి ఇంకా లేదు. అధికారిక మూలాన్ని చూడండి.", reviewWarning: "ఈ పథక మూలాన్ని ఇంకా సమీక్షించాలి.", searchResult: "పథకాలు కనుగొనబడ్డాయి", dataCoverage: "ఇక్కడ జాబితా చేసిన పథకాలే ఉన్నాయి; ఇది దేశవ్యాప్తంగా పూర్తి జాబితా కాదు.", error: "ఏదో తప్పు జరిగింది. మళ్లీ ప్రయత్నించండి.", profileSaved: "ప్రొఫైల్ సేవ్ అయింది.", compareFields: "వివరం", lastUpdated: "నవీకరణ", department: "శాఖ", languageResponse: "సమాధాన భాష", footer: "అధికారిక మూలాలకు లింకులతో పథక సమాచారం. తుది నిర్ణయాలు సంబంధిత శాఖలవే.", mic: "మాట్లాడండి", stop: "రికార్డింగ్ ఆపండి", transcribing: "ఆడియోను లిప్యంతరీకరిస్తోంది…", thinking: "పథక రికార్డులను పరిశీలిస్తోంది…", chatHistory: "చాట్ చరిత్ర", eligibilityHistory: "అర్హత తనిఖీలు", adminFeedback: "వినియోగదారుల అభిప్రాయం", markReview: "సమీక్షలో పెట్టండి", resolve: "పరిష్కరించబడింది", noFeedback: "ఇంకా అభిప్రాయం లేదు.", benefitTable: "పథక ప్రయోజనం",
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
COPY.English.hero = "Start with your voice. Find your next step.";
COPY.English.subtitle = "Describe what you need. BhashaSathi helps you follow a source-backed service path.";
COPY.English.tagline = "Voice-first citizen service navigator · English · हिंदी · తెలుగు";
COPY.English.assistant = "Guided journey";
COPY.English.askPlaceholder = "Speak or ask about a government service";
COPY.English.actionAssistant = "Describe a need and prepare the next step";
COPY.Hindi.hero = "अपनी बात कहें, अगला कदम जानें।";
COPY.Hindi.subtitle = "अपनी ज़रूरत बताएँ। भाषासाथी आधिकारिक स्रोतों के आधार पर अगले कदम समझाएगा।";
COPY.Hindi.tagline = "आवाज़ से नागरिक सेवा मार्गदर्शन · English · हिंदी · తెలుగు";
COPY.Hindi.assistant = "सेवा यात्रा";
COPY.Hindi.askPlaceholder = "बोलें या सरकारी सेवा के बारे में पूछें";
COPY.Hindi.actionAssistant = "ज़रूरत बताएँ और अगला कदम तैयार करें";
COPY.Telugu.hero = "మీ మాటతో మొదలుపెట్టి, తదుపరి అడుగు తెలుసుకోండి.";
COPY.Telugu.subtitle = "మీ అవసరాన్ని చెప్పండి. అధికారిక ఆధారాలతో తదుపరి దశను భాషాసాథి వివరిస్తుంది.";
COPY.Telugu.tagline = "వాయిస్ ద్వారా పౌర సేవల మార్గదర్శి · English · हिंदी · తెలుగు";
COPY.Telugu.assistant = "సేవా ప్రయాణం";
COPY.Telugu.askPlaceholder = "ప్రభుత్వ సేవ గురించి మాట్లాడండి లేదా అడగండి";
COPY.Telugu.actionAssistant = "మీ అవసరాన్ని చెప్పి తదుపరి దశను సిద్ధం చేయండి";

const JOURNEY_COPY = {
  English: {
    eyebrow: "VOICE-FIRST SERVICE JOURNEY", start: "Prepare for this service", title: "Guided service preparation",
    welcome: "Speak your need or type it. When a scheme record matches, you can answer its recorded follow-up questions.",
    referralTitle: "Need help beyond BhashaSathi?", referralText: "This request is outside our reviewed catalogue. Search myScheme for other government schemes. Its support team can help with the myScheme platform or a missing listing; it does not decide scheme eligibility.",
    searchMyScheme: "Search schemes on myScheme", emailMyScheme: "Email myScheme support", callMyScheme: "Call myScheme support · +91 11 2430 3714", contactSource: "Official myScheme contact page", departmentHelp: "For application or eligibility questions, contact the department through its official scheme page.", nationalPortal: "National Portal of India",
    intro: "Answer only the recorded screening questions. Do not enter identity or bank numbers.", questions: "Follow-up questions",
    documents: "Personal document checklist", required: "Required in this scheme record", conditional: "Conditional in this scheme record",
    confirm: "Confirm with the authority", selfReported: "Checklist marks are self-reported. No documents are uploaded or verified.",
    createReport: "Create mock summary and readiness report", generating: "Preparing report…", report: "Service readiness report",
    summary: "Mock application summary", nextAction: "Recommended next action", missingAnswers: "Information still needed",
    missingDocuments: "Documents still to prepare", allRecorded: "All recorded questions answered", noDocuments: "No document items are recorded.",
    sourceReview: "Source review required", moreInfo: "More information needed", mismatch: "Review official criteria",
    ready: "Ready for official review", reportNotice: "This is preparation guidance, not an eligibility decision or government application.",
    copy: "Copy summary", copied: "Summary copied", close: "Close journey", noQuestions: "This scheme has no verified screening questions in this catalogue. Use the official source.",
    translationNote: "Translated question or document labels could not be loaded; the source wording is shown.", notAnswered: "Not answered", yes: "Yes", no: "No", unsure: "Not sure",
    questionsAnswered: "questions answered", prepared: "Marked prepared", toPrepare: "To prepare", mismatchExplanation: "One or more answers may not match the recorded screening criteria. Confirm the rule with the department.",
    speakQuestion: "Listen to question", speakAnswer: "Speak answer", stopAnswer: "Stop recording", transcribing: "Transcribing…", heard: "Heard", reviewTranscript: "Review the transcript, then choose an answer.",
    noMissingDocuments: "No unchecked required documents", recordReviewed: "Source reviewed", verifiedOn: "Last verified",
  },
  Hindi: {
    eyebrow: "आवाज़ से सेवा यात्रा", start: "इस सेवा की तैयारी करें", title: "मार्गदर्शित सेवा तैयारी",
    welcome: "अपनी ज़रूरत बोलें या लिखें। योजना रिकॉर्ड मिलने पर उसके जाँच प्रश्नों के उत्तर दें।",
    referralTitle: "भाषासाथी से आगे मदद चाहिए?", referralText: "यह अनुरोध हमारी समीक्षा की गई सूची में नहीं है। दूसरी सरकारी योजनाएँ myScheme पर खोजें। उसकी सहायता टीम myScheme मंच या छूटी हुई योजना की जानकारी में मदद कर सकती है; पात्रता का निर्णय नहीं देती।",
    searchMyScheme: "myScheme पर योजनाएँ खोजें", emailMyScheme: "myScheme सहायता को ईमेल करें", callMyScheme: "myScheme सहायता को कॉल करें · +91 11 2430 3714", contactSource: "myScheme का आधिकारिक संपर्क पेज", departmentHelp: "आवेदन या पात्रता के लिए योजना के आधिकारिक पेज पर दिए विभाग से संपर्क करें।", nationalPortal: "भारत का राष्ट्रीय पोर्टल",
    intro: "केवल रिकॉर्ड किए गए जाँच प्रश्नों के उत्तर दें। पहचान या बैंक नंबर न लिखें।", questions: "आगे के प्रश्न",
    documents: "व्यक्तिगत दस्तावेज़ सूची", required: "इस योजना रिकॉर्ड में आवश्यक", conditional: "इस रिकॉर्ड में शर्तों के अनुसार",
    confirm: "विभाग से पुष्टि करें", selfReported: "सूची पर निशान आपकी जानकारी पर आधारित हैं। दस्तावेज़ अपलोड या सत्यापित नहीं होते।",
    createReport: "मॉक सारांश और तैयारी रिपोर्ट बनाएँ", generating: "रिपोर्ट तैयार हो रही है…", report: "सेवा तैयारी रिपोर्ट",
    summary: "मॉक आवेदन सारांश", nextAction: "सुझाया गया अगला कदम", missingAnswers: "अभी आवश्यक जानकारी",
    missingDocuments: "तैयार किए जाने वाले दस्तावेज़", allRecorded: "सभी रिकॉर्ड किए गए प्रश्नों के उत्तर मिले", noDocuments: "रिकॉर्ड में दस्तावेज़ सूची नहीं है।",
    sourceReview: "स्रोत की समीक्षा आवश्यक", moreInfo: "और जानकारी चाहिए", mismatch: "आधिकारिक मानदंड जाँचें",
    ready: "आधिकारिक जाँच के लिए तैयार", reportNotice: "यह तैयारी में मदद है, पात्रता का निर्णय या सरकारी आवेदन नहीं।",
    copy: "सारांश कॉपी करें", copied: "सारांश कॉपी हुआ", close: "यात्रा बंद करें", noQuestions: "इस सूची में इस योजना के सत्यापित जाँच प्रश्न नहीं हैं। आधिकारिक स्रोत देखें।",
    translationNote: "अनुवादित प्रश्न या दस्तावेज़ नाम लोड नहीं हुए; मूल भाषा दिखाई गई है।", notAnswered: "उत्तर नहीं दिया", yes: "हाँ", no: "नहीं", unsure: "पता नहीं",
    questionsAnswered: "प्रश्नों के उत्तर मिले", prepared: "तैयार के रूप में चिह्नित", toPrepare: "तैयार करना है", mismatchExplanation: "एक या अधिक उत्तर रिकॉर्ड किए गए मानदंडों से मेल नहीं खा सकते। विभाग से नियम की पुष्टि करें।",
    speakQuestion: "प्रश्न सुनें", speakAnswer: "बोलकर उत्तर दें", stopAnswer: "रिकॉर्डिंग रोकें", transcribing: "आवाज़ लिखी जा रही है…", heard: "सुना गया", reviewTranscript: "लिखे गए उत्तर को देखें, फिर अपना विकल्प चुनें।",
    noMissingDocuments: "कोई आवश्यक दस्तावेज़ बाकी नहीं", recordReviewed: "स्रोत की समीक्षा हुई", verifiedOn: "अंतिम समीक्षा",
  },
  Telugu: {
    eyebrow: "వాయిస్ ద్వారా సేవా ప్రయాణం", start: "ఈ సేవకు సిద్ధం కావాలి", title: "మార్గదర్శిత సేవా సిద్ధత",
    welcome: "మీ అవసరాన్ని మాట్లాడండి లేదా టైప్ చేయండి. పథక రికార్డు దొరికితే దాని తనిఖీ ప్రశ్నలకు సమాధానం ఇవ్వండి.",
    referralTitle: "భాషాసాథికి మించిన సహాయం కావాలా?", referralText: "ఈ అభ్యర్థన మా సమీక్షించిన జాబితాలో లేదు. ఇతర ప్రభుత్వ పథకాలను mySchemeలో వెతకండి. myScheme వేదిక సహాయం లేదా జాబితాలో లేని పథకాన్ని తెలియజేయడంలో దాని సహాయ బృందం తోడ్పడుతుంది; అర్హతను నిర్ణయించదు.",
    searchMyScheme: "mySchemeలో పథకాలను వెతకండి", emailMyScheme: "myScheme సహాయానికి ఇమెయిల్ చేయండి", callMyScheme: "myScheme సహాయానికి కాల్ చేయండి · +91 11 2430 3714", contactSource: "myScheme అధికారిక సంప్రదింపు పేజీ", departmentHelp: "దరఖాస్తు లేదా అర్హత ప్రశ్నలకు సంబంధిత పథకం అధికారిక పేజీలోని శాఖను సంప్రదించండి.", nationalPortal: "భారత జాతీయ పోర్టల్",
    intro: "రికార్డులో ఉన్న తనిఖీ ప్రశ్నలకు మాత్రమే సమాధానం ఇవ్వండి. గుర్తింపు లేదా బ్యాంకు నంబర్లు ఇవ్వకండి.", questions: "తదుపరి ప్రశ్నలు",
    documents: "వ్యక్తిగత పత్రాల జాబితా", required: "ఈ పథక రికార్డులో అవసరం", conditional: "ఈ రికార్డులో షరతులతో",
    confirm: "సంబంధిత అధికారితో నిర్ధారించండి", selfReported: "ఈ గుర్తులు మీ స్వీయ ప్రకటన మాత్రమే. పత్రాలు అప్‌లోడ్ లేదా ధృవీకరణ కావు.",
    createReport: "మాక్ సారాంశం, సిద్ధత నివేదిక తయారు చేయండి", generating: "నివేదిక తయారవుతోంది…", report: "సేవా సిద్ధత నివేదిక",
    summary: "మాక్ దరఖాస్తు సారాంశం", nextAction: "తదుపరి సూచించిన చర్య", missingAnswers: "ఇంకా అవసరమైన సమాచారం",
    missingDocuments: "సిద్ధం చేయాల్సిన పత్రాలు", allRecorded: "రికార్డులోని అన్ని ప్రశ్నలకు సమాధానం ఇచ్చారు", noDocuments: "రికార్డులో పత్రాల జాబితా లేదు.",
    sourceReview: "మూలాన్ని సమీక్షించాలి", moreInfo: "మరింత సమాచారం అవసరం", mismatch: "అధికారిక ప్రమాణాలను పరిశీలించండి",
    ready: "అధికారిక పరిశీలనకు సిద్ధం", reportNotice: "ఇది సిద్ధతకు మార్గదర్శకం మాత్రమే; అర్హత నిర్ణయం లేదా ప్రభుత్వ దరఖాస్తు కాదు.",
    copy: "సారాంశాన్ని కాపీ చేయండి", copied: "సారాంశం కాపీ అయింది", close: "ప్రయాణాన్ని మూసివేయండి", noQuestions: "ఈ జాబితాలో ఈ పథకానికి ధృవీకరించిన తనిఖీ ప్రశ్నలు లేవు. అధికారిక మూలాన్ని చూడండి.",
    translationNote: "అనువదించిన ప్రశ్నలు లేదా పత్రాల పేర్లు లోడ్ కాలేదు; మూల పదాలు చూపిస్తున్నాం.", notAnswered: "సమాధానం ఇవ్వలేదు", yes: "అవును", no: "కాదు", unsure: "తెలియదు",
    questionsAnswered: "ప్రశ్నలకు సమాధానం ఇచ్చారు", prepared: "సిద్ధంగా గుర్తించారు", toPrepare: "సిద్ధం చేయాలి", mismatchExplanation: "ఒకటి లేదా అంతకంటే ఎక్కువ సమాధానాలు నమోదు చేసిన తనిఖీ ప్రమాణాలకు సరిపోకపోవచ్చు. శాఖతో నిర్ధారించండి.",
    speakQuestion: "ప్రశ్న వినండి", speakAnswer: "మాట్లాడి సమాధానం ఇవ్వండి", stopAnswer: "రికార్డింగ్ ఆపండి", transcribing: "మాటలను లిప్యంతరీకరిస్తోంది…", heard: "విన్నది", reviewTranscript: "లిప్యంతరీకరణను చూసి, తర్వాత మీ సమాధానాన్ని ఎంచుకోండి.",
    noMissingDocuments: "తనిఖీ చేయని అవసరమైన పత్రాలు లేవు", recordReviewed: "మూలం సమీక్షించబడింది", verifiedOn: "చివరి సమీక్ష",
  },
};
const JOURNEY_QUESTION_FALLBACKS = {
  Hindi: {
    "pm-kisan": {
      cultivableLand: "क्या खेती योग्य भूमि किसान परिवार के किसी सदस्य के नाम दर्ज है?",
      exclusionCategory: "क्या परिवार का कोई सदस्य PM-KISAN की आधिकारिक अपवर्जन श्रेणी में आता है?",
    },
    pmuy: {
      adultWoman: "क्या आवेदक महिला हैं?", age18: "क्या आवेदक की आयु 18 वर्ष या अधिक है?",
      existingLpg: "क्या परिवार में पहले से LPG कनेक्शन है?", poorHousehold: "क्या परिवार आधिकारिक पात्र गरीब परिवार की शर्त पूरी करता है?",
    },
  },
  Telugu: {
    "pm-kisan": {
      cultivableLand: "సాగు భూమి రైతు కుటుంబ సభ్యుడి పేరుతో నమోదు అయిందా?",
      exclusionCategory: "కుటుంబ సభ్యుల్లో ఎవరైనా PM-KISAN అధికారిక మినహాయింపు వర్గంలో ఉన్నారా?",
    },
    pmuy: {
      adultWoman: "దరఖాస్తుదారు మహిళా?", age18: "దరఖాస్తుదారుకు 18 సంవత్సరాలు లేదా అంతకంటే ఎక్కువ వయస్సు ఉందా?",
      existingLpg: "కుటుంబంలో ఇప్పటికే LPG కనెక్షన్ ఉందా?", poorHousehold: "కుటుంబం అధికారిక అర్హ పేద కుటుంబ ప్రమాణాన్ని తీరుస్తుందా?",
    },
  },
};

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

async function api(path, options = {}) {
  const headers = new Headers(options.headers || {});
  if (options.body && !(options.body instanceof FormData)) headers.set("Content-Type", "application/json");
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
  const [journeySchemeId, setJourneySchemeId] = useState("");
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
  const journeyScheme = schemes.find((scheme) => scheme.id === journeySchemeId);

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
      setChatMessages([...nextMessages, { role: "assistant", text: data.answer, sources: data.sources || [], schemeIds: data.schemeIds || [], unsupported: data.unsupported === true, mode: data.mode }]);
    } catch (requestError) {
      setNotice(requestError.message);
      setChatMessages(nextMessages);
    } finally { setChatLoading(false); }
  };
  const startBackendRecording = async () => {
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
        streamRef.current = null;
        recorderRef.current = null;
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
          stream.getTracks().forEach((track) => track.stop());
          if (streamRef.current === stream) streamRef.current = null;
          if (recorderRef.current === recorder) recorderRef.current = null;
        }
      };
      recorder.start();
      setListening(true);
    } catch (requestError) {
      setVoiceError(requestError.name === "NotAllowedError" ? "Microphone permission denied. Allow microphone access and try again." : "Unable to access the microphone. Check your device and try again.");
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      recorderRef.current = null;
    }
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
        const fallbackErrors = ["service-not-allowed", "language-not-supported", "network"];
        if (fallbackErrors.includes(event.error)) {
          recognition.onend = null;
          recognitionRef.current = null;
          setListening(false);
          startBackendRecording();
          return;
        }
        const messages = {
          "not-allowed": "Allow microphone and speech recognition access in your browser, then try again.",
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
    await startBackendRecording();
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

        {view === "assistant" && <section className="workspace chat-workspace"><SectionTitle eyebrow={JOURNEY_COPY[language].eyebrow} title={t.assistant} description={t.actionAssistant} /><div className="chat-container"><div className="chat-heading"><span className="assistant-avatar" aria-hidden="true">✦</span><div><h2>BhashaSathi</h2><p>{t.languageResponse}: {language}</p></div></div><div className="chat-messages" aria-live="polite">{chatMessages.length === 0 && <div className="chat-welcome"><h3>Namaste! నమస్కారం!</h3><p>{JOURNEY_COPY[language].welcome}</p><div className="prompt-chips">{["I am a farmer in Telangana. Help me understand the PM-KISAN service.", "What do I need to prepare before applying for PM Ujjwala?", "I need help with a government scheme. Ask only what you need."].map((prompt) => <button key={prompt} onClick={() => setChatInput(prompt)}>{prompt}</button>)}</div></div>}{chatMessages.map((message, index) => <article className={`chat-message ${message.role}`} key={`${index}-${message.role}`}><strong>{message.role === "user" ? t.you : "BhashaSathi"}</strong><div className="chat-response"><ReactMarkdown remarkPlugins={[remarkGfm]}>{message.text}</ReactMarkdown></div>{message.role === "assistant" && <>{Array.isArray(message.schemeIds) && message.schemeIds.length > 0 && <div className="message-journey-actions"><span>{JOURNEY_COPY[language].nextAction}</span>{message.schemeIds.slice(0, 3).map((schemeId) => { const match = schemes.find((scheme) => scheme.id === schemeId); return match ? <button type="button" className="button-secondary" key={schemeId} onClick={() => setJourneySchemeId(schemeId)}>{JOURNEY_COPY[language].start}: {match.name}</button> : null; })}</div>}<div className="message-tools"><button type="button" className="button-quiet" onClick={() => speaking === index ? stopSpeaking() : speak(message.text, index)}>{speaking === index ? `⏹ ${t.speaking}` : `🔊 ${t.listen}`}</button>{message.mode === "database-fallback" && <span className="fallback-label">{t.aiUnavailable}</span>}<button className="button-quiet" onClick={() => { setFeedback({ type: "helpful", message: "This answer was helpful." }); setNotice(t.helpful); }}>{t.helpful}</button><button className="button-quiet" onClick={() => setFeedback({ type: "incorrect-information", message: "" })}>{t.incorrect}</button></div>{message.unsupported && <UnsupportedReferral language={language} />}</>}</article>)}{chatLoading && <div className="chat-message assistant"><p>{t.thinking}</p></div>}</div>{voiceError && <p className="field-error" role="alert">{voiceError}</p>}<form className="chat-input-area" onSubmit={sendChat}><label className="sr-only" htmlFor="chat-input">{t.askPlaceholder}</label><input id="chat-input" value={chatInput} onChange={(event) => setChatInput(event.target.value)} placeholder={t.askPlaceholder} disabled={chatLoading || transcribing} /><button type="button" className="button-primary voice-first-button" onClick={() => listening ? stopRecording() : startRecording()} disabled={chatLoading || transcribing}>{listening ? `⏹ ${t.stop}` : `🎙 ${t.mic}`}</button><button type="submit" className="button-secondary" disabled={chatLoading || transcribing || !chatInput.trim()}>{transcribing ? t.transcribing : t.send}</button></form><p className="voice-privacy-note">{t.speechNotice}</p>{transcribing && <p className="loading-line">{t.transcribing}</p>}</div>{journeyScheme && <ServiceJourney key={journeyScheme.id} scheme={journeyScheme} language={language} onClose={() => setJourneySchemeId("")} />}<FeedbackForm feedback={feedback} setFeedback={setFeedback} onSubmit={submitFeedback} t={t} /></section>}



      </main>

      {selectedScheme && <SchemeDialog scheme={selectedScheme} t={t} language={language} isSaved={savedSchemeIds.includes(selectedScheme.id)} onClose={() => setSelectedScheme(null)} onSave={() => saveScheme(selectedScheme)} />}
      <footer className="site-footer"><div><strong>{t.appTitle}</strong><p>{t.footer}</p></div><a href="https://www.myscheme.gov.in/" target="_blank" rel="noreferrer">myScheme ↗</a><a href="https://www.india.gov.in/" target="_blank" rel="noreferrer">National Portal of India ↗</a></footer>
    </div>
  );
}

function ServiceJourney({ scheme, language, onClose }) {
  const copy = JOURNEY_COPY[language] || JOURNEY_COPY.English;
  const [answers, setAnswers] = useState(() => {
    try { return JSON.parse(localStorage.getItem(`bhashasathi-journey-answers-${scheme.id}`) || "{}"); }
    catch { return {}; }
  });
  const [checkedDocs, setCheckedDocs] = useState(() => {
    try { return JSON.parse(localStorage.getItem(`bhashasathi-journey-docs-${scheme.id}`) || "[]"); }
    catch { return []; }
  });
  const [translationState, setTranslationState] = useState(null);
  const [failedTranslationLanguage, setFailedTranslationLanguage] = useState("");
  const [assessment, setAssessment] = useState(null);
  const [assessmentLoading, setAssessmentLoading] = useState(false);
  const [assessmentError, setAssessmentError] = useState("");
  const [copied, setCopied] = useState(false);
  const [recordingQuestionId, setRecordingQuestionId] = useState("");
  const [transcribingQuestionId, setTranscribingQuestionId] = useState("");
  const [questionTranscripts, setQuestionTranscripts] = useState({});
  const [voiceError, setVoiceError] = useState("");
  const panelRef = useRef(null);
  const voiceRecorderRef = useRef(null);
  const voiceStreamRef = useRef(null);
  const voiceChunksRef = useRef([]);
  const questions = scheme.eligibilityQuestions || [];
  const documents = scheme.documentChecklist || [];
  const translation = translationState?.language === language ? translationState.data : null;
  const translationFailed = failedTranslationLanguage === language;

  useEffect(() => {
    panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  useEffect(() => () => {
    window.speechSynthesis?.cancel();
    if (voiceRecorderRef.current && voiceRecorderRef.current.state !== "inactive") {
      voiceRecorderRef.current.ondataavailable = null;
      voiceRecorderRef.current.onstop = null;
      voiceRecorderRef.current.onerror = null;
      voiceRecorderRef.current.stop();
    }
    voiceStreamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

  useEffect(() => {
    if (language === "English") return undefined;
    let cancelled = false;
    api(`/api/schemes/${encodeURIComponent(scheme.id)}/translation`, {
      method: "POST",
      body: JSON.stringify({ language }),
    }).then((data) => {
      if (!cancelled) {
        setTranslationState({ language, data: data.translation });
        setFailedTranslationLanguage("");
      }
    }).catch(() => {
      if (!cancelled) setFailedTranslationLanguage(language);
    });
    return () => { cancelled = true; };
  }, [scheme.id, language]);

  const questionLabel = (question) => translation?.eligibilityQuestions?.find((item) => item.id === question.id)?.label
    || JOURNEY_QUESTION_FALLBACKS[language]?.[scheme.id]?.[question.id]
    || question.label;
  const documentLabel = (document, index) => translation?.documents?.[index] || document.label;
  const missingAnswers = questions.filter((question) => !["yes", "no"].includes(answers[question.id]));
  const missingDocuments = documents.filter((document) => document.mandatory === true && !checkedDocs.includes(document.id));
  const answeredCount = questions.length - missingAnswers.length;
  const readiness = !assessment
    ? null
    : scheme.reviewStatus !== "verified" || questions.length === 0
      ? "sourceReview"
      : assessment.status === "does-not-appear-eligible"
        ? "mismatch"
        : missingAnswers.length || missingDocuments.length
          ? "moreInfo"
          : "ready";
  const readinessText = readiness ? copy[readiness] : "";
  const answerLabel = (answer) => answer === "yes" ? copy.yes : answer === "no" ? copy.no : answer === "unknown" ? copy.unsure : copy.notAnswered;

  const updateAnswer = (questionId, value) => {
    const next = { ...answers, [questionId]: value };
    setAnswers(next);
    localStorage.setItem(`bhashasathi-journey-answers-${scheme.id}`, JSON.stringify(next));
    setAssessment(null);
    setAssessmentError("");
  };
  const toggleDocument = (documentId, checked) => {
    const next = checked ? [...new Set([...checkedDocs, documentId])] : checkedDocs.filter((id) => id !== documentId);
    setCheckedDocs(next);
    localStorage.setItem(`bhashasathi-journey-docs-${scheme.id}`, JSON.stringify(next));
    setAssessment(null);
  };
  const createReport = async () => {
    setAssessmentLoading(true);
    setAssessmentError("");
    try {
      const data = await api("/api/eligibility/check", {
        method: "POST",
        body: JSON.stringify({ schemeId: scheme.id, answers }),
      });
      setAssessment(data.result);
    } catch (requestError) {
      setAssessmentError(requestError.message);
    } finally {
      setAssessmentLoading(false);
    }
  };

  const summaryText = [
    `${copy.summary}: ${scheme.name}`,
    `${copy.report}: ${readinessText || copy.moreInfo}`,
    ...questions.map((question) => `${questionLabel(question)} — ${answerLabel(answers[question.id])}`),
    `${copy.missingAnswers}: ${missingAnswers.length ? missingAnswers.map(questionLabel).join("; ") : copy.allRecorded}`,
    ...documents.map((document, index) => `${documentLabel(document, index)} — ${checkedDocs.includes(document.id) ? copy.prepared : copy.toPrepare}`),
    `${copy.missingDocuments}: ${missingDocuments.length ? missingDocuments.map((document) => documentLabel(document, documents.indexOf(document))).join("; ") : copy.noMissingDocuments}`,
    `${scheme.reviewStatus === "verified" ? copy.recordReviewed : copy.sourceReview}${scheme.lastVerified ? ` · ${copy.verifiedOn}: ${scheme.lastVerified}` : ""}`,
    `${copy.nextAction}: ${translation?.application || scheme.application}`,
    `${copy.reportNotice}`,
    ...(scheme.officialSources?.length ? scheme.officialSources.map((source) => `${source.label}: ${source.url}`) : [scheme.officialWebsite]),
  ].join("\n");

  const copySummary = async () => {
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setAssessmentError(language === "Hindi" ? "कॉपी नहीं हुआ। रिपोर्ट से पाठ चुनकर कॉपी करें।" : language === "Telugu" ? "కాపీ కాలేదు. నివేదికలోని వచనాన్ని ఎంచుకుని కాపీ చేయండి." : "Copy failed. Select and copy the report text instead.");
    }
  };
  const speakQuestion = (text) => {
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
      setVoiceError(language === "Hindi" ? "इस ब्राउज़र में आवाज़ से प्रश्न सुनना उपलब्ध नहीं है।" : language === "Telugu" ? "ఈ బ్రౌజర్‌లో ప్రశ్నను శబ్దంగా వినిపించడం అందుబాటులో లేదు." : "Question playback is unavailable in this browser.");
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new window.SpeechSynthesisUtterance(text);
    utterance.lang = LANGUAGE_LOCALES[language];
    window.speechSynthesis.speak(utterance);
  };
  const recordQuestionAnswer = async (questionId) => {
    setVoiceError("");
    if (recordingQuestionId === questionId) {
      voiceRecorderRef.current?.stop();
      return;
    }
    if (recordingQuestionId || transcribingQuestionId) return;
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setVoiceError(language === "Hindi" ? "इस ब्राउज़र में माइक्रोफ़ोन रिकॉर्डिंग उपलब्ध नहीं है।" : language === "Telugu" ? "ఈ బ్రౌజర్‌లో మైక్రోఫోన్ రికార్డింగ్ అందుబాటులో లేదు." : "Microphone recording is unavailable in this browser.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      voiceStreamRef.current = stream;
      voiceChunksRef.current = [];
      const mimeType = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"].find((type) => MediaRecorder.isTypeSupported(type));
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      voiceRecorderRef.current = recorder;
      recorder.ondataavailable = (event) => { if (event.data.size) voiceChunksRef.current.push(event.data); };
      recorder.onerror = () => {
        setVoiceError(language === "Hindi" ? "रिकॉर्डिंग पूरी नहीं हुई। फिर कोशिश करें।" : language === "Telugu" ? "రికార్డింగ్ పూర్తి కాలేదు. మళ్లీ ప్రయత్నించండి." : "Recording failed. Please try again.");
        setRecordingQuestionId("");
      };
      recorder.onstop = async () => {
        setRecordingQuestionId("");
        const blob = new Blob(voiceChunksRef.current, { type: recorder.mimeType || "audio/webm" });
        if (!blob.size) {
          setVoiceError(language === "Hindi" ? "आवाज़ नहीं मिली। साफ़ बोलकर फिर कोशिश करें।" : language === "Telugu" ? "మాటలు వినిపించలేదు. స్పష్టంగా మాట్లాడి మళ్లీ ప్రయత్నించండి." : "No speech was detected. Please try again.");
          voiceStreamRef.current?.getTracks().forEach((track) => track.stop());
          voiceStreamRef.current = null;
          return;
        }
        const extension = recorder.mimeType.includes("mp4") ? "mp4" : recorder.mimeType.includes("ogg") ? "ogg" : "webm";
        const form = new FormData();
        form.append("audio", blob, `journey-answer.${extension}`);
        form.append("language", language);
        setTranscribingQuestionId(questionId);
        try {
          const result = await api("/api/transcribe", { method: "POST", body: form });
          setQuestionTranscripts((previous) => ({ ...previous, [questionId]: result.text }));
        } catch (requestError) {
          setVoiceError(requestError.message);
        } finally {
          setTranscribingQuestionId("");
          voiceStreamRef.current?.getTracks().forEach((track) => track.stop());
          voiceStreamRef.current = null;
        }
      };
      recorder.start();
      setRecordingQuestionId(questionId);
    } catch (requestError) {
      setVoiceError(requestError.name === "NotAllowedError"
        ? language === "Hindi" ? "माइक्रोफ़ोन की अनुमति दें, फिर कोशिश करें।" : language === "Telugu" ? "మైక్రోఫోన్ అనుమతి ఇవ్వండి, తర్వాత మళ్లీ ప్రయత్నించండి." : "Allow microphone access, then try again."
        : language === "Hindi" ? "माइक्रोफ़ोन नहीं खुला। डिवाइस सेटिंग जाँचें।" : language === "Telugu" ? "మైక్రోఫోన్ తెరవలేదు. పరికర సెట్టింగ్‌లను చూడండి." : "Could not open the microphone. Check your device settings.");
      voiceStreamRef.current?.getTracks().forEach((track) => track.stop());
      voiceStreamRef.current = null;
    }
  };

  return <section className="journey-panel" id="service-journey" ref={panelRef} aria-labelledby="journey-title">
    <div className="journey-panel-header">
      <div><span className="eyebrow">{copy.eyebrow}</span><h2 id="journey-title">{copy.title}</h2><p>{scheme.name} · {copy.intro}</p></div>
      <button type="button" className="button-quiet" onClick={onClose}>{copy.close} ×</button>
    </div>
    <ol className="journey-progress" aria-label={copy.title}>
      <li className="journey-current">{copy.questions}</li><li>{copy.documents}</li><li>{copy.summary}</li><li>{copy.report}</li>
    </ol>
    {translationFailed && <p className="source-callout warning">{copy.translationNote}</p>}
    <section className="journey-section" aria-labelledby="journey-questions-title">
      <h3 id="journey-questions-title">{copy.questions}</h3>
      {questions.length ? <>
        <p className="journey-progress-copy">{answeredCount}/{questions.length} {copy.questionsAnswered}</p>
        <div className="journey-question-list">{questions.map((question) => <fieldset className="journey-question" key={question.id}>
          <legend>{questionLabel(question)}</legend>
          <div className="journey-question-tools">
            <button type="button" className="button-quiet" onClick={() => speakQuestion(questionLabel(question))}>🔊 {copy.speakQuestion}</button>
            <button type="button" className="button-secondary" onClick={() => recordQuestionAnswer(question.id)} disabled={Boolean(transcribingQuestionId) || Boolean(recordingQuestionId && recordingQuestionId !== question.id)}>
              {recordingQuestionId === question.id ? `⏹ ${copy.stopAnswer}` : transcribingQuestionId === question.id ? copy.transcribing : `🎙 ${copy.speakAnswer}`}
            </button>
          </div>
          {questionTranscripts[question.id] && <p className="journey-transcript" aria-live="polite"><strong>{copy.heard}:</strong> {questionTranscripts[question.id]} <small>{copy.reviewTranscript}</small></p>}
          <div className="radio-row">{[["yes", copy.yes], ["no", copy.no], ["unknown", copy.unsure]].map(([value, label]) => <label key={value}>
            <input type="radio" name={`journey-${scheme.id}-${question.id}`} value={value} checked={answers[question.id] === value} onChange={() => updateAnswer(question.id, value)} />{label}
          </label>)}</div>
        </fieldset>)}</div>
      </> : <p className="inline-info">{copy.noQuestions}</p>}
      {voiceError && <p className="field-error" role="alert">{voiceError}</p>}
    </section>
    <section className="journey-section" aria-labelledby="journey-documents-title">
      <h3 id="journey-documents-title">{copy.documents}</h3>
      {documents.length ? <ul className="journey-document-list">{documents.map((document, index) => <li key={document.id}>
        <label><input type="checkbox" checked={checkedDocs.includes(document.id)} onChange={(event) => toggleDocument(document.id, event.target.checked)} />
          <span><strong>{documentLabel(document, index)}</strong><small>{document.mandatory === true ? copy.required : document.mandatory === false ? copy.conditional : copy.confirm}</small></span>
        </label>
      </li>)}</ul> : <p className="inline-info">{copy.noDocuments}</p>}
      <p className="journey-disclaimer">{copy.selfReported}</p>
    </section>
    <button type="button" className="button-primary" onClick={createReport} disabled={assessmentLoading}>
      {assessmentLoading ? copy.generating : copy.createReport}
    </button>
    {assessmentError && <p className="field-error" role="alert">{assessmentError}</p>}
    {assessment && <div className="journey-report" aria-live="polite">
      <section className={`journey-result ${readiness || "moreInfo"}`}>
        <span className="eyebrow">{copy.report}</span><h3>{readinessText}</h3>
        <p>{language === "English" ? assessment.reason : assessment.status === "does-not-appear-eligible" ? copy.mismatchExplanation : copy.reportNotice}</p>
        <p>{copy.reportNotice}</p>
        <p>{scheme.reviewStatus === "verified" ? `${copy.recordReviewed}${scheme.lastVerified ? ` · ${copy.verifiedOn}: ${scheme.lastVerified}` : ""}` : copy.sourceReview}</p>
      </section>
      <div className="journey-summary">
        <div className="journey-summary-heading"><h3>{copy.summary}</h3><button type="button" className="button-secondary" onClick={copySummary}>{copied ? copy.copied : copy.copy}</button></div>
        <p><strong>{scheme.name}</strong></p>
        <h4>{copy.missingAnswers}</h4>
        {missingAnswers.length ? <ul>{missingAnswers.map((question) => <li key={question.id}>{questionLabel(question)}</li>)}</ul> : <p>{copy.allRecorded}</p>}
        <h4>{copy.missingDocuments}</h4>
        {missingDocuments.length ? <ul>{missingDocuments.map((document) => <li key={document.id}>{documentLabel(document, documents.indexOf(document))}</li>)}</ul> : <p>{copy.noMissingDocuments}</p>}
        <h4>{copy.nextAction}</h4><p>{translation?.application || scheme.application}</p>
        <h4>{tText(language, "official")}</h4>
        {(scheme.officialSources || []).map((source) => <p key={source.url}><a href={source.url} target="_blank" rel="noreferrer">{source.label} ↗</a>{source.checkedOn ? <small> · {copy.verifiedOn}: {source.checkedOn}</small> : null}</p>)}
        {!scheme.officialSources?.length && <p><a href={scheme.officialWebsite} target="_blank" rel="noreferrer">{scheme.officialWebsite} ↗</a></p>}
        <p className="journey-disclaimer">{copy.reportNotice}</p>
      </div>
    </div>}
  </section>;
}

function UnsupportedReferral({ language }) {
  const copy = JOURNEY_COPY[language] || JOURNEY_COPY.English;
  return <aside className="referral-panel" aria-label={copy.referralTitle}>
    <h3>{copy.referralTitle}</h3>
    <p>{copy.referralText}</p>
    <p>{copy.departmentHelp}</p>
    <div className="referral-actions">
      <a className="button-secondary" href="https://www.myscheme.gov.in/search" target="_blank" rel="noreferrer">{copy.searchMyScheme} ↗</a>
      <a className="button-secondary" href="mailto:support-myscheme@digitalindia.gov.in">{copy.emailMyScheme}</a>
      <a className="button-secondary" href="tel:+911124303714">{copy.callMyScheme}</a>
      <a className="button-quiet" href="https://www.myscheme.gov.in/social-connect" target="_blank" rel="noreferrer">{copy.contactSource} ↗</a>
      <a className="button-quiet" href="https://www.india.gov.in/" target="_blank" rel="noreferrer">{copy.nationalPortal} ↗</a>
    </div>
  </aside>;
}

function tText(language, key) {
  return COPY[language]?.[key] || COPY.English[key];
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
