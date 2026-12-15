export type Course = {
  id: string;
  title: string;
  klass: string;
  category: "Foundation" | "Class XI" | "Class XII" | "JEE" | "NEET" | "Board";
  tags: string[];
  description: string;
  outcomes: string[];
  syllabus: string[];
  level: string;
  accent: string;
};

export const courses: Course[] = [
  {
    id: "ix-foundation",
    title: "Class IX Foundation Physics",
    klass: "Class IX",
    category: "Foundation",
    tags: ["Foundation", "Board"],
    description:
      "Build the base right — motion, force, energy and sound explained concept-first, so Class X and beyond feel easy.",
    outcomes: ["Strong fundamentals", "Numericals without fear", "School exam readiness"],
    syllabus: ["Motion & Kinematics", "Force & Laws of Motion", "Gravitation", "Work, Energy & Power", "Sound"],
    level: "Beginner · Classes IX",
    accent: "#1D4ED8",
  },
  {
    id: "x-foundation",
    title: "Class X Foundation Physics",
    klass: "Class X",
    category: "Foundation",
    tags: ["Foundation", "Board"],
    description:
      "Board-focused Physics with derivations, diagrams and numerical practice for light, electricity and magnetism.",
    outcomes: ["Board answer writing", "Diagram + derivation mastery", "Revision system"],
    syllabus: ["Light — Reflection & Refraction", "Electricity", "Magnetic Effects", "Sources of Energy"],
    level: "Foundation · Class X",
    accent: "#F59E0B",
  },
  {
    id: "xi-physics",
    title: "Class XI Physics",
    klass: "Class XI",
    category: "Class XI",
    tags: ["Class XI", "Board"],
    description:
      "Mechanics to thermodynamics — the year that decides JEE/NEET strength, taught with derivations and problem drills.",
    outcomes: ["Concept clarity", "Derivation practice", "Weekly problem sets"],
    syllabus: ["Units & Measurement", "Kinematics", "Laws of Motion", "Work, Energy & Power", "Rotational Motion", "Gravitation", "Thermodynamics", "Waves & Oscillations"],
    level: "Intermediate · Class XI",
    accent: "#0D9488",
  },
  {
    id: "xii-physics",
    title: "Class XII Physics",
    klass: "Class XII",
    category: "Class XII",
    tags: ["Class XII", "Board"],
    description:
      "Electrostatics to modern physics with board-pattern answers, previous-year questions and full revision cycles.",
    outcomes: ["Board + entrance balance", "PYQ practice", "Revision & mock tests"],
    syllabus: ["Electrostatics", "Current Electricity", "Magnetism & EMI", "Alternating Current", "Optics", "Dual Nature & Atoms", "Semiconductors"],
    level: "Advanced · Class XII",
    accent: "#1D4ED8",
  },
  {
    id: "xi-jee",
    title: "Class XI JEE Physics",
    klass: "Class XI",
    category: "JEE",
    tags: ["Class XI", "JEE"],
    description:
      "JEE Main + Advanced level mechanics and thermodynamics with MCQ speed training from day one.",
    outcomes: ["Advanced problem-solving", "MCQ speed & accuracy", "Rank-focused practice"],
    syllabus: ["Kinematics (Advanced)", "NLM & Friction", "WEP & COM", "Rotation", "SHM & Waves", "Thermodynamics & KTG"],
    level: "JEE aspirants · Class XI",
    accent: "#F59E0B",
  },
  {
    id: "xii-jee",
    title: "Class XII JEE Physics",
    klass: "Class XII",
    category: "JEE",
    tags: ["Class XII", "JEE"],
    description:
      "Complete Class XII JEE Physics — electrostatics, optics, modern physics — with test series and revision sprints.",
    outcomes: ["Full syllabus coverage", "Mock-test discipline", "Error-log system"],
    syllabus: ["Electrostatics & Capacitors", "Current Electricity", "Magnetism, EMI & AC", "Optics", "Modern Physics", "Semiconductors"],
    level: "JEE aspirants · Class XII",
    accent: "#0D9488",
  },
  {
    id: "xi-neet",
    title: "Class XI NEET Physics",
    klass: "Class XI",
    category: "NEET",
    tags: ["Class XI", "NEET"],
    description:
      "NCERT-first NEET Physics with formula fluency, diagram questions and daily MCQ practice.",
    outcomes: ["NCERT line-by-line clarity", "Formula recall system", "NEET-pattern MCQs"],
    syllabus: ["Units & Motion", "Laws of Motion", "WEP", "System of Particles", "Gravitation", "Properties of Matter", "Thermodynamics", "Oscillations & Waves"],
    level: "NEET aspirants · Class XI",
    accent: "#1D4ED8",
  },
  {
    id: "xii-neet",
    title: "Class XII NEET Physics",
    klass: "Class XII",
    category: "NEET",
    tags: ["Class XII", "NEET"],
    description:
      "High-weightage Class XII NEET chapters with previous-year questions, assertion-reason practice and revision tests.",
    outcomes: ["PYQ mastery", "High-yield chapter focus", "Revision test cycle"],
    syllabus: ["Electrostatics", "Current Electricity", "Magnetism & EMI/AC", "Ray & Wave Optics", "Dual Nature, Atoms & Nuclei", "Semiconductors"],
    level: "NEET aspirants · Class XII",
    accent: "#F59E0B",
  },
  {
    id: "board-preparation",
    title: "Board Examination Preparation",
    klass: "Classes IX–XII",
    category: "Board",
    tags: ["Board", "Foundation", "Class XI", "Class XII"],
    description:
      "Focused board preparation with derivations, diagrams, previous-year questions and structured revision for CBSE, ISC and WB students.",
    outcomes: ["Board-pattern answer writing", "Previous-year question practice", "Revision and test cycles"],
    syllabus: ["Derivations & Diagrams", "Numerical Practice", "Previous-Year Questions", "Revision Tests"],
    level: "Board students · Classes IX–XII",
    accent: "#0D9488",
  },
];

export const filters = ["All Courses", "Foundation", "Class XI", "Class XII", "JEE", "NEET", "Board Preparation"] as const;

export const faqs = [
  {
    q: "Which classes do you teach?",
    a: "TD Physics Classes teaches Physics for Classes IX–XII (CBSE, ISC and WB boards), covering Foundation/IIT Foundation, Board preparation, JEE Main + Advanced, NEET and KVPY, with 10+ years of teaching experience. Online classes are available.",
  },
  {
    q: "Do you provide Physics coaching for JEE?",
    a: "Yes. Dedicated Class XI and Class XII JEE Physics tracks cover conceptual foundation, JEE-level numericals, MCQ practice and revision. Mock-test schedule is confirmed with the batch.",
  },
  {
    q: "Do you provide Physics coaching for NEET?",
    a: "Yes. NEET Physics tracks for Classes XI and XII are NCERT-oriented, with NEET-style MCQs, previous-year question practice and revision tests.",
  },
  {
    q: "Do you offer foundation courses?",
    a: "Yes, Class IX and Class X Foundation Physics build concepts, mathematical application and examination readiness early.",
  },
  {
    q: "What are the batch timings?",
    a: "Exact batch timings are confirmed on enquiry. Institute hours: Mon 3:00–9:00 PM, Tue 3:30–9:30 PM, Wed 11:00 AM–9:30 PM, Thu 5:00–9:00 PM, Fri 5:00–8:30 PM, Sat 4:30–9:30 PM, Sun 4:00–9:30 PM. Your exact batch timing is confirmed on enquiry — WhatsApp +91 76868 23387.",
  },
  {
    q: "What is the course fee?",
    a: "Contact for details. Fees are shared directly by Tanmoy Sir on enquiry so you always get the current, correct figure.",
  },
  {
    q: "How can I enrol?",
    a: "Use the Enquire Now form on this page or the WhatsApp button. Share student name, class and target exam, and you will receive course and batch details.",
  },
  {
    q: "How can I contact Tanmoy Sir?",
    a: "Call or WhatsApp +91 76868 23387. Main centre: 136, 1A, J N Tewari Rd, Gora Bazar, Rajbari, Dum Dum, Kolkata 700028. Other centres: Barasat Pioneer Park, Barasat Champadali More and Belghoria. Online classes are also available.",
  },
  {
    q: "Do you provide Board preparation?",
    a: "Yes. Board Examination Preparation covers derivations, diagrams, numericals, previous-year questions and revision for CBSE, ISC and WB boards. Contact for batch details.",
  },
  {
    q: "Are online classes available?",
    a: "Yes, online classes are available. Please enquire on WhatsApp at +91 76868 23387 for current online batch details.",
  },
  {
    q: "How can parents contact Tanmoy Sir?",
    a: "Parents can call or WhatsApp +91 76868 23387, or use the admission enquiry form on this page.",
  },
];

export const gallery = [
  { src: "/images/physics-lab-optics.jpg", label: "Optics laboratory — prism and spectrum (illustrative image)", category: "Laboratory" },
  { src: "/images/teacher-whiteboard.jpg", label: "Teacher explaining mechanics (illustrative image)", category: "Teacher" },
  { src: "/images/students-group.jpg", label: "Students with Tanmoy Sir (real institute photograph)", category: "Students" },
  { src: "/images/classroom-moment.jpg", label: "Classroom moment (real institute photograph)", category: "Classroom" },
  { src: "/images/topic-mechanics.svg", label: "Mechanics", category: "Physics Concepts" },
  { src: "/images/topic-optics.svg", label: "Optics", category: "Physics Concepts" },
  { src: "/images/topic-electricity.svg", label: "Electricity", category: "Physics Concepts" },
  { src: "/images/topic-waves.svg", label: "Waves & Sound", category: "Physics Concepts" },
  { src: "/images/topic-thermodynamics.svg", label: "Thermodynamics", category: "Physics Concepts" },
  { src: "/images/topic-modern-physics.svg", label: "Modern Physics", category: "Physics Concepts" },
  { src: "/images/topic-gravitation.svg", label: "Gravitation", category: "Physics Concepts" },
  { src: "/images/topic-magnetism.svg", label: "Magnetism", category: "Physics Concepts" },
];

export const googleReviews = [
  {
    name: "Ishaan Nandi",
    when: "3 months ago",
    text: "JEE Physics basics became clear here. Tanmoy Sir’s short notes and masterclass-style teaching made tough topics feel manageable.",
  },
  {
    name: "Sumit Sarkar",
    when: "9 months ago",
    text: "Best Physics teaching experience. Concepts are explained clearly and learning feels easy.",
  },
  {
    name: "Subham Das",
    when: "9 months ago",
    text: "A gem of a teacher. Sir supports students not only academically, but mentally and emotionally too.",
  },
  {
    name: "Sustam Maity",
    when: "2 years ago",
    text: "I scored 662 marks with AIR 17326 and got into Burdwan Medical College. Thank you, Sir, for guiding my Physics preparation.",
  },
  {
    name: "Neha Halder",
    when: "3 years ago",
    text: "My Physics grades improved a lot after joining. Sir’s notes are very effective for revision.",
  },
  {
    name: "Sangita Roy",
    when: "8 months ago",
    text: "Excellent Physics coaching at the Madhyamgram batch for NEET, JEE and Boards.",
  },
] as const;
