
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useState, useRef } from "react";
import "./App.css";

const schemes = [
  {
    name: "PM-KISAN",
    category: "Agriculture",
    description:
      "Explore financial support information for eligible farmer families.",
    icon: "🌾",
  },
  {
    name: "Ayushman Bharat PM-JAY",
    category: "Healthcare",
    description: "Explore government-supported health coverage information.",
    icon: "🏥",
  },
  {
    name: "PM Ujjwala Yojana",
    category: "Women",
    description: "Explore the scheme supporting access to LPG connections.",
    icon: "🔥",
  },
  {
    name: "National Scholarship Portal",
    category: "Education",
    description:
      "Explore scholarship opportunities offered through government schemes.",
    icon: "🎓",
  },
  {
    name: "PM Awas Yojana",
    category: "Housing",
    description: "Explore government housing assistance information.",
    icon: "🏠",
  },
  {
    name: "Sukanya Samriddhi Yojana",
    category: "Women",
    description: "Explore the savings scheme for the girl child.",
    icon: "👧",
  },
];

function App() {
  const [language, setLanguage] = useState("English");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [selectedScheme, setSelectedScheme] = useState(null);

  // Chatbot states
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [chatError, setChatError] = useState("");

  // Voice states
  const [isListening, setIsListening] = useState(false);
  const [voiceError, setVoiceError] = useState("");
  const recognitionRef = useRef(null);

  const speechLanguages = {
    English: "en-IN",
    Hindi: "hi-IN",
    Telugu: "te-IN",
  };

  const content = {
    English: {
      title: "Government schemes, made simple.",
      subtitle:
        "Discover government schemes and find out what benefits you are eligible for.",
      search: "Search government schemes...",
      button: "Explore Schemes",
      eligibility: "Check Your Eligibility",
      assistant: "Ask BhashaSathi",
      explore: "Explore Government Schemes",
      all: "All",
      details: "View Details",
    },
    Hindi: {
      title: "सरकारी योजनाएं, अब आसान।",
      subtitle:
        "सरकारी योजनाएं खोजें और जानें कि आप किन लाभों के पात्र हैं।",
      search: "सरकारी योजनाएं खोजें...",
      button: "योजनाएं खोजें",
      eligibility: "अपनी पात्रता जांचें",
      assistant: "भाषासाथी से पूछें",
      explore: "सरकारी योजनाएं देखें",
      all: "सभी",
      details: "विवरण देखें",
    },
    Telugu: {
      title: "ప్రభుత్వ పథకాలు, ఇప్పుడు సులభం.",
      subtitle:
        "ప్రభుత్వ పథకాలను కనుగొని, మీకు అర్హత ఉన్న ప్రయోజనాలను తెలుసుకోండి.",
      search: "ప్రభుత్వ పథకాలను వెతకండి...",
      button: "పథకాలను అన్వేషించండి",
      eligibility: "మీ అర్హతను తనిఖీ చేయండి",
      assistant: "భాషాసాథితో మాట్లాడండి",
      explore: "ప్రభుత్వ పథకాలను అన్వేషించండి",
      all: "అన్నీ",
      details: "వివరాలు చూడండి",
    },
  };

  const t = content[language];

  const categories = [
    "All",
    "Agriculture",
    "Healthcare",
    "Education",
    "Women",
    "Housing",
  ];

  const filteredSchemes = schemes.filter((scheme) => {
    const matchesSearch = scheme.name
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesCategory =
      category === "All" || scheme.category === category;

    return matchesSearch && matchesCategory;
  });

  // Start voice input
  const startListening = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setVoiceError(
        "Voice input is not supported in this browser. Please try Google Chrome."
      );
      return;
    }

    setVoiceError("");

    try {
      const recognition = new SpeechRecognition();

      recognition.lang = speechLanguages[language];
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;

        setChatInput((previous) =>
          previous ? `${previous} ${transcript}` : transcript
        );
      };

      recognition.onerror = (event) => {
  console.log("Voice recognition error:", event.error);

  const errors = {
    "not-allowed": "Microphone permission denied. Allow microphone access.",
    "service-not-allowed": "Speech recognition service is unavailable.",
    "language-not-supported": "This browser does not support Telugu recognition.",
    "network": "Network error. Check your internet connection.",
    "no-speech": "No speech detected. Please speak again.",
    "audio-capture": "Microphone not detected. Check your microphone."
  };

  setVoiceError(
    errors[event.error] || `Voice recognition error: ${event.error}`
  );
};

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (error) {
      setIsListening(false);
      setVoiceError("Unable to start microphone. Please try again.");
    }
  };

  // Stop voice input
  const stopListening = () => {
    recognitionRef.current?.stop();
    setIsListening(false);
  };

  // Speak chatbot response
  const speakAnswer = (text) => {
    if (!("speechSynthesis" in window)) {
      setVoiceError("Voice output is not supported in this browser.");
      return;
    }

    window.speechSynthesis.cancel();

    const cleanText = text
      .replace(/https?:\/\/\S+/g, "")
      .replace(/[#*_`>\[\]()]/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    const speech = new SpeechSynthesisUtterance(cleanText);

    speech.lang = speechLanguages[language];
    speech.rate = 0.9;

    window.speechSynthesis.speak(speech);
  };

  // Send message to BhashaSathi backend
  const sendMessage = async (e) => {
    e.preventDefault();

    const message = chatInput.trim();

    if (!message || isLoading) return;

    setChatMessages((previous) => [
      ...previous,
      { role: "user", text: message },
    ]);

    setChatInput("");
    setIsLoading(true);
    setChatError("");
    setVoiceError("");

    try {
      const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5001";

const response = await fetch(`${API_BASE_URL}/api/chat`, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    message,
    language,
  }),
});

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to get an AI response."
        );
      }

      setChatMessages((previous) => [
        ...previous,
        { role: "assistant", text: data.answer },
      ]);
    } catch (error) {
      setChatError(
        error.message ||
          "Unable to connect to BhashaSathi. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="app">
      {/* Navigation */}
      <nav className="navbar">
        <h2>🇮🇳 BhashaSathi</h2>

        <select
          value={language}
          onChange={(e) => {
            setLanguage(e.target.value);
            setVoiceError("");
            window.speechSynthesis?.cancel();
            if (isListening) stopListening();
          }}
        >
          <option>English</option>
          <option>Hindi</option>
          <option>Telugu</option>
        </select>
      </nav>

      {/* Hero section */}
      <main className="hero">
        <span className="tag">
          YOUR GOVERNMENT SCHEME ASSISTANT
        </span>

        <h1>{t.title}</h1>
        <p>{t.subtitle}</p>

        <div className="search-box">
          <input
            placeholder={t.search}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <button
            onClick={() =>
              document.getElementById("schemes").scrollIntoView({
                behavior: "smooth",
              })
            }
          >
            {t.button}
          </button>
        </div>

        <div className="features">
          <div className="feature">
            <span>🔍</span>
            <h3>{t.button}</h3>
            <p>Find central government schemes.</p>
          </div>

          <div className="feature">
            <span>✅</span>
            <h3>{t.eligibility}</h3>
            <p>Understand eligibility requirements.</p>
          </div>

          <div className="feature">
            <span>🤖</span>
            <h3>{t.assistant}</h3>
            <p>Get help in your preferred language.</p>
          </div>
        </div>
      </main>

      {/* AI Chatbot section */}
      <section className="chat-section" id="assistant">
        <h2>{t.assistant}</h2>
        <p>Ask questions about Indian Central Government schemes.</p>

        <div className="chat-container">
          <div className="chat-header">
            <span>🤖</span>

            <div>
              <h3>BhashaSathi AI</h3>
              <p>Ask in {language}</p>
            </div>
          </div>

          <div className="chat-messages">
            {chatMessages.length === 0 && (
              <div className="chat-welcome">
                <span>👋</span>

                <p>
                  Hello! I am BhashaSathi. Ask me about government
                  schemes, eligibility and application procedures.
                </p>

                <p>Example: What is PM-KISAN?</p>
              </div>
            )}

            {chatMessages.map((msg, index) => (
              <div
                key={index}
                className={`chat-message ${msg.role}`}
              >
                <strong>
                  {msg.role === "user" ? "You" : "BhashaSathi"}
                </strong>

                <div className="chat-response">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {msg.text}
                  </ReactMarkdown>

                  {msg.role === "assistant" && language === "English" && (
  <button
    type="button"
    className="speak-button"
    onClick={() => speakAnswer(msg.text)}
  >
    🔊 Listen
  </button>
)}
               
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="chat-message assistant">
                <strong>BhashaSathi</strong>
                <p>Thinking... Please wait.</p>
              </div>
            )}
          </div>

          {chatError && (
            <p className="chat-error">{chatError}</p>
          )}

          {voiceError && (
            <p className="chat-error">{voiceError}</p>
          )}

          {isListening && (
            <p className="voice-status">
              🎤 Listening... Speak now.
            </p>
          )}

          <form className="chat-input-area" onSubmit={sendMessage}>
            <input
              type="text"
              placeholder="Ask your question..."
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              disabled={isLoading}
            />

            {language === "English" && (
  <button
    type="button"
    className="voice-button"
    onClick={isListening ? stopListening : startListening}
    disabled={isLoading}
  >
    {isListening ? "⏹ Stop" : "🎤 Speak"}
  </button>
)}

            <button
              type="submit"
              disabled={isLoading || !chatInput.trim()}
            >
              {isLoading ? "Sending..." : "Send"}
            </button>
          </form>
        </div>
      </section>

      {/* Government schemes */}
      <section className="schemes-section" id="schemes">
        <h2>{t.explore}</h2>

        <div className="category-filters">
          {categories.map((item) => (
            <button
              key={item}
              className={category === item ? "active" : ""}
              onClick={() => setCategory(item)}
            >
              {item === "All" ? t.all : item}
            </button>
          ))}
        </div>

        <div className="scheme-grid">
          {filteredSchemes.map((scheme) => (
            <div className="scheme-card" key={scheme.name}>
              <span className="scheme-icon">{scheme.icon}</span>

              <h3>{scheme.name}</h3>

              <span className="scheme-category">
                {scheme.category}
              </span>

              <p>{scheme.description}</p>

              <button onClick={() => setSelectedScheme(scheme)}>
                {t.details} →
              </button>
            </div>
          ))}
        </div>

        {filteredSchemes.length === 0 && (
          <p className="no-results">No matching schemes found.</p>
        )}
      </section>

      {/* Scheme details modal */}
      {selectedScheme && (
        <div
          className="modal-overlay"
          onClick={() => setSelectedScheme(null)}
        >
          <div
            className="scheme-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="close-button"
              onClick={() => setSelectedScheme(null)}
            >
              ✕
            </button>

            <span className="scheme-icon">
              {selectedScheme.icon}
            </span>

            <h2>{selectedScheme.name}</h2>

            <span className="scheme-category">
              {selectedScheme.category}
            </span>

            <p>{selectedScheme.description}</p>

            <p>
              Detailed eligibility, benefits and application
              information will be connected to verified government
              sources in a later step.
            </p>
          </div>
        </div>
      )}

      <footer>
        BhashaSathi — Making government information accessible to everyone.
      </footer>
    </div>
  );
}

export default App;
