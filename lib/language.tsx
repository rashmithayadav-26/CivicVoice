"use client";

import { createContext, useContext, useEffect, useState } from "react";

export type Lang = "en" | "te" | "hi";

// English text -> [Telugu, Hindi]
const WORDS: Record<string, [string, string]> = {
  "Back to Home": ["హోమ్‌కు తిరిగి వెళ్ళండి", "होम पर वापस जाएँ"],
  "Report a Civic Issue": ["పౌర సమస్యను నివేదించండి", "नागरिक समस्या दर्ज करें"],
  "Tell us about a problem in your community.": ["మీ ప్రాంతంలోని సమస్య గురించి చెప్పండి.", "अपने इलाके की समस्या के बारे में बताएँ।"],
  "Issue Title": ["సమస్య శీర్షిక", "समस्या का शीर्षक"],
  "Issue Category": ["సమస్య వర్గం", "समस्या की श्रेणी"],
  "Select a category": ["వర్గాన్ని ఎంచుకోండి", "श्रेणी चुनें"],
  "Select a sub-category": ["ఉపవర్గాన్ని ఎంచుకోండి", "उप-श्रेणी चुनें"],
  "Issue Location": ["సమస్య ఉన్న ప్రదేశం", "समस्या का स्थान"],
  "Get Current Location": ["ప్రస్తుత స్థానాన్ని పొందండి", "वर्तमान स्थान प्राप्त करें"],
  "Describe the Problem": ["సమస్యను వివరించండి", "समस्या का वर्णन करें"],
  "Upload an Issue Photo": ["సమస్య ఫోటోను అప్‌లోడ్ చేయండి", "समस्या की फोटो अपलोड करें"],
  "Take Photo": ["ఫోటో తీయండి", "फोटो लें"],
  "Submit Issue": ["సమస్యను సమర్పించండి", "समस्या जमा करें"],
  "Translate": ["అనువదించు", "अनुवाद करें"],
  "Roads and Footpaths": ["రోడ్లు మరియు ఫుట్‌పాత్‌లు", "सड़कें और फुटपाथ"],
  "Water Supply": ["నీటి సరఫరా", "जल आपूर्ति"],
  "Public Transport": ["ప్రజా రవాణా", "सार्वजनिक परिवहन"],
  "Public Toilets": ["ప్రజా మరుగుదొడ్లు", "सार्वजनिक शौचालय"],
  "Streetlights": ["వీధి దీపాలు", "स्ट्रीट लाइट"],
  "Garbage and Cleanliness": ["చెత్త మరియు పరిశుభ్రత", "कचरा और सफ़ाई"],
  "Drainage and Waterlogging": ["మురుగునీరు మరియు నీటి నిల్వ", "नाली और जलभराव"],
  "Mosquito Problems": ["దోమల సమస్యలు", "मच्छर की समस्या"],
  "Parks and Public Spaces": ["పార్కులు మరియు బహిరంగ ప్రదేశాలు", "पार्क और सार्वजनिक स्थान"],
  "Public Safety": ["ప్రజా భద్రత", "सार्वजनिक सुरक्षा"],
  "Environmental Issues": ["పర్యావరణ సమస్యలు", "पर्यावरण समस्याएँ"],
  "Public Facilities": ["ప్రజా సౌకర్యాలు", "सार्वजनिक सुविधाएँ"],
};

const LanguageContext = createContext({
  lang: "en" as Lang,
  t: (text: string) => text,
});

export const useLanguage = () => useContext(LanguageContext);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Lang>("en");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("civicvoice-lang");
      if (saved === "te" || saved === "hi") setLang(saved);
    } catch {}
  }, []);

  function choose(next: Lang) {
    setLang(next);
    try {
      localStorage.setItem("civicvoice-lang", next);
    } catch {}
  }

  const t = (text: string) =>
    lang === "en" ? text : WORDS[text]?.[lang === "te" ? 0 : 1] || text;

  return (
    <LanguageContext.Provider value={{ lang, t }}>
      {children}
      <div className="fixed bottom-4 right-4 z-50 flex gap-1 rounded-full border bg-white p-1 text-sm text-black shadow">
        {(["en", "te", "hi"] as Lang[]).map((code) => (
          <button
            key={code}
            onClick={() => choose(code)}
            className={`rounded-full px-3 py-1 ${lang === code ? "bg-blue-700 text-white" : ""}`}
          >
            {{ en: "English", te: "తెలుగు", hi: "हिन्दी" }[code]}
          </button>
        ))}
      </div>
    </LanguageContext.Provider>
  );
}
