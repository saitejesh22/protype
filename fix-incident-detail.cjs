const fs = require("fs");
const file = "src/components/IncidentDetailModal.tsx";
let s = fs.readFileSync(file, "utf8");

// Restore the English fallback inside the dictionary
s = s.replace(
  'englishUnavailable: t.englishUnavailable,',
  'englishUnavailable: "English translation unavailable.",'
);

// Insert the language hook inside the component
const marker = '}) => {\n  const [selectedStatus';
const replacement = '}) => {\n  const { language } = useLanguage();\n  const t = translations[language];\n  const [selectedStatus';

if (s.includes(marker)) {
  s = s.replace(marker, replacement);
  console.log("Language hook inserted.");
} else if (s.includes('const { language } = useLanguage();')) {
  console.log("Language hook already exists.");
} else {
  throw new Error("Could not find component insertion point.");
}

fs.writeFileSync(file, s, "utf8");
console.log("Repair complete.");
