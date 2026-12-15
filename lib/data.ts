export type Course = {
  id: string;
  title: string;
  klass: string;
  category: "Foundation" | "Class XI" | "Class XII" | "JEE" | "NEET" | "Board" | "Chemistry";
  tags: string[];
  description: string;
  outcomes: string[];
  syllabus: string[];
  level: string;
  accent: string;
  fee: number; // monthly fee in INR shown at checkout
};

export const courses: Course[] = [
  {
    id: "vii-viii-science",
    title: "Classes VII–VIII Science Foundation",
    klass: "Classes VII–VIII",
    category: "Foundation",
    tags: ["Foundation", "Chemistry"],
    description:
      "A strong early foundation in Physics and Chemistry through concepts, diagrams, activities and regular practice.",
    outcomes: ["Clear science concepts", "Diagram and answer skills", "Confidence for Classes IX–X"],
    syllabus: ["Motion and Force", "Light and Sound", "Matter and Materials", "Chemical Changes", "Electricity Basics"],
    level: "Foundation · Classes VII–VIII",
    accent: "#1D4ED8",
    fee: 1000,
  },
  {
    id: "ix-physics-chemistry",
    title: "Class IX Physics & Chemistry",
    klass: "Class IX",
    category: "Foundation",
    tags: ["Foundation", "Chemistry", "Board"],
    description:
      "Concept-first Physics and Chemistry for ICSE and CBSE students, with numericals, reactions and structured revision.",
    outcomes: ["Strong fundamentals", "Numericals without fear", "School exam readiness"],
    syllabus: ["Motion and Force", "Gravitation", "Work and Energy", "Atomic Structure", "Chemical Bonding"],
    level: "Foundation · Class IX",
    accent: "#F59E0B",
    fee: 1200,
  },
  {
    id: "x-physics-chemistry",
    title: "Class X Physics & Chemistry",
    klass: "Class X",
    category: "Foundation",
    tags: ["Foundation", "Chemistry", "Board"],
    description:
      "Board-focused preparation with derivations, diagrams, chemical equations, numerical practice and revision tests.",
    outcomes: ["Board answer writing", "Diagram and equation mastery", "Revision system"],
    syllabus: ["Light", "Electricity and Magnetism", "Periodic Table", "Chemical Reactions", "Organic Chemistry Basics"],
    level: "Board foundation · Class X",
    accent: "#0D9488",
    fee: 1200,
  },
  {
    id: "xi-physics",
    title: "Class XI Physics",
    klass: "Class XI",
    category: "Class XI",
    tags: ["Class XI", "Board"],
    description:
      "The flagship Physics programme: mechanics to thermodynamics, taught through derivations, numericals and doubt-solving.",
    outcomes: ["Concept clarity", "Derivation practice", "Weekly problem sets"],
    syllabus: ["Units and Measurement", "Kinematics", "Laws of Motion", "Work, Energy and Power", "Rotational Motion", "Gravitation", "Thermodynamics", "Waves and Oscillations"],
    level: "Intermediate · Class XI",
    accent: "#1D4ED8",
    fee: 1500,
  },
  {
    id: "xii-physics",
    title: "Class XII Physics",
    klass: "Class XII",
    category: "Class XII",
    tags: ["Class XII", "Board"],
    description:
      "Electrostatics to modern Physics with ISC/CBSE board-pattern answers, previous-year questions and full revision cycles.",
    outcomes: ["Board and entrance balance", "Previous-year practice", "Revision and mock tests"],
    syllabus: ["Electrostatics", "Current Electricity", "Magnetism and EMI", "Alternating Current", "Optics", "Dual Nature and Atoms", "Semiconductors"],
    level: "Advanced · Class XII",
    accent: "#F59E0B",
    fee: 1500,
  },
  {
    id: "xi-chemistry",
    title: "Class XI Chemistry & Science",
    klass: "Class XI",
    category: "Chemistry",
    tags: ["Class XI", "Chemistry", "Board"],
    description:
      "Physical, inorganic and organic Chemistry foundations with equations, mechanisms, numericals and regular tests.",
    outcomes: ["Reaction clarity", "Numerical practice", "Board readiness"],
    syllabus: ["Atomic Structure", "Chemical Bonding", "Thermodynamics", "Equilibrium", "Organic Chemistry Basics"],
    level: "Intermediate · Class XI",
    accent: "#0D9488",
    fee: 1200,
  },
  {
    id: "xii-chemistry",
    title: "Class XII Chemistry & Science",
    klass: "Class XII",
    category: "Chemistry",
    tags: ["Class XII", "Chemistry", "Board"],
    description:
      "Complete Class XII Chemistry support for boards and competitive goals, with named reactions and structured revision.",
    outcomes: ["Board-pattern answers", "Reaction revision system", "Test practice"],
    syllabus: ["Solutions", "Electrochemistry", "Chemical Kinetics", "Coordination Compounds", "Organic Chemistry"],
    level: "Advanced · Class XII",
    accent: "#1D4ED8",
    fee: 1200,
  },
  {
    id: "jee-main-physics",
    title: "JEE Main Physics",
    klass: "Classes XI–XII",
    category: "JEE",
    tags: ["Class XI", "Class XII", "JEE"],
    description:
      "JEE Main Physics with concept depth, shortcut-aware numerical practice, MCQ speed training and revision sprints.",
    outcomes: ["Advanced problem-solving", "MCQ speed and accuracy", "Mock-test discipline"],
    syllabus: ["Mechanics", "Thermodynamics", "Electrostatics and Current Electricity", "Magnetism and EMI", "Optics", "Modern Physics"],
    level: "JEE Main aspirants · Classes XI–XII",
    accent: "#F59E0B",
    fee: 2000,
  },
  {
    id: "neet-physics",
    title: "NEET Physics",
    klass: "Classes XI–XII",
    category: "NEET",
    tags: ["Class XI", "Class XII", "NEET"],
    description:
      "NCERT-first NEET Physics with formula fluency, diagram questions, previous-year practice and daily MCQ training.",
    outcomes: ["NCERT clarity", "Formula recall system", "NEET-pattern MCQs"],
    syllabus: ["Mechanics", "Thermodynamics", "Electrostatics and Current Electricity", "Magnetism and EMI", "Optics", "Modern Physics"],
    level: "NEET aspirants · Classes XI–XII",
    accent: "#0D9488",
    fee: 2000,
  },
  {
    id: "board-preparation",
    title: "ICSE · ISC · CBSE Board Preparation",
    klass: "Classes VII–XII",
    category: "Board",
    tags: ["Board", "Foundation", "Class XI", "Class XII", "Chemistry"],
    description:
      "Focused board preparation in Physics and Chemistry with derivations, diagrams, equations, previous-year questions and revision.",
    outcomes: ["Board-pattern answer writing", "Previous-year question practice", "Revision and test cycles"],
    syllabus: ["Derivations and Diagrams", "Chemical Equations", "Numerical Practice", "Previous-Year Questions", "Revision Tests"],
    level: "Board students · Classes VII–XII",
    accent: "#1D4ED8",
    fee: 1500,
  },
];

export const filters = ["All Courses", "Foundation", "Class XI", "Class XII", "Chemistry", "JEE", "NEET", "Board Preparation"] as const;

export const faqs = [
  {
    q: "Which classes do you teach?",
    a: "The Eminence Institute teaches Classes VII–XII, with Physics as the flagship subject and Chemistry/science support for ICSE, ISC and CBSE students. JEE Main and NEET Physics preparation are also available.",
  },
  {
    q: "Do you provide Physics coaching for JEE Main?",
    a: "Yes. JEE Main Physics preparation covers conceptual foundation, numerical problem-solving, MCQ practice, mock tests and revision for Classes XI–XII.",
  },
  {
    q: "Do you provide Physics coaching for NEET?",
    a: "Yes. NEET Physics preparation is NCERT-oriented, with formula practice, NEET-style MCQs, previous-year questions and revision tests.",
  },
  {
    q: "Do you offer foundation courses?",
    a: "Yes. Classes VII–X foundation programmes build Physics and Chemistry concepts, mathematical application and examination readiness early.",
  },
  {
    q: "What are the batch timings?",
    a: "Exact batch timings are confirmed on enquiry. Institute hours: Mon 3:00–10:30 PM, Tue 2:30–9:00 PM, Wed 3:00–10:00 PM, Thu 2:30–10:30 PM, Fri 3:00–10:30 PM, Sat 3:00–10:00 PM, Sun closed. WhatsApp +91 82402 15962 for your batch.",
  },
  {
    q: "What is the course fee?",
    a: "Indicative fees shown on this website start at ₹1,000/month (Classes VII–VIII) and go up to ₹2,000/month for JEE Main and NEET Physics, plus a one-time ₹500 admission fee. These are preview figures for the demo checkout — the final fee is confirmed personally by Abir Sir before admission.",
  },
  {
    q: "How can I enrol?",
    a: "Tap Enroll Now on your course to read the course details and preview the demo checkout (PhonePe, Google Pay, UPI or card — no real charge and nothing is stored). Final admission and fee are confirmed by Abir Sir; you can also enquire on WhatsApp at +91 82402 15962.",
  },
  {
    q: "How can I contact Abir Sir?",
    a: "Call or WhatsApp +91 82402 15962. The Eminence Institute is at APOLLO PHARMACY, 128 NALTA MAHAJATI ROAD, Kumarpara Bazar Rd, Kolkata 700028, near Auxilium Convent School.",
  },
  {
    q: "Do you provide Board preparation?",
    a: "Yes. Board preparation covers Physics and Chemistry for ICSE, ISC and CBSE, including derivations, diagrams, equations, numericals, previous-year questions and revision.",
  },
  {
    q: "Are online classes available?",
    a: "Please enquire on WhatsApp at +91 82402 15962 for current online or hybrid batch availability.",
  },
  {
    q: "How can parents contact Abir Sir?",
    a: "Parents can call or WhatsApp +91 82402 15962, or use the admission enquiry form on this page.",
  },
];

export const gallery = [
  { src: "/images/physics-lab-optics.jpg?v=20261215-2", label: "Optics laboratory — prism and spectrum", category: "Laboratory" },
  { src: "/images/teacher-whiteboard.jpg?v=20261215-2", label: "Physics teaching at the whiteboard", category: "Teacher" },
  { src: "/images/eminence-students.jpg?v=20261215-2", label: "Students learning together", category: "Students" },
  { src: "/images/eminence-classroom.jpg?v=20261215-2", label: "Inside the classroom", category: "Classroom" },
  { src: "/images/topic-mechanics.svg?v=20261215-2", label: "Mechanics", category: "Physics Concepts" },
  { src: "/images/topic-optics.svg?v=20261215-2", label: "Optics", category: "Physics Concepts" },
];

export const googleReviews = [
  {
    name: "Tithi Mondal",
    when: "Google review",
    text: "He is very kind and approachable and i had a lot of fun while learning.",
  },
  {
    name: "Sneha Roy",
    when: "Google review",
    text: "A great teacher and a wonderful learning experience!!!!",
  },
  {
    name: "Sampoerna",
    when: "Google review",
    text: "Overall a pretty decent experience .",
  },
] as const;
