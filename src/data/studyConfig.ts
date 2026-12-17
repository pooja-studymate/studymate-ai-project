import type { LearningMode, NoteDeck, QuizData, StudyTask } from "../types/study";

export const MODE_CONFIG: Record<
  LearningMode,
  {
    label: string;
    shortLabel: string;
    audience: string;
    explanationStyle: string;
    defaultGrade: string;
    subjects: string[];
    suggestedQuestions: Record<string, string[]>;
  }
> = {
  school: {
    label: "School Mode",
    shortLabel: "School",
    audience: "Grades 6–12 · Foundational clarity",
    explanationStyle: "Simple everyday language with clear step-by-step examples",
    defaultGrade: "Grade 10",
    subjects: [
      "Mathematics",
      "Science",
      "English",
      "Computer Science",
      "Social Studies",
      "General Knowledge",
    ],
    suggestedQuestions: {
      Mathematics: [
        "Explain the Pythagorean theorem with a real-life example.",
        "How do I solve quadratic equations using factoring step by step?",
        "What is the difference between mean, median, and mode?",
      ],
      Science: [
        "How does photosynthesis convert sunlight into chemical energy?",
        "Explain Newton's three laws of motion with everyday examples.",
        "What is the difference between plant and animal cells?",
      ],
      English: [
        "How do I structure a strong persuasive essay introduction?",
        "Explain active voice vs. passive voice with examples.",
        "What are the main literary devices used in poetry?",
      ],
      "Computer Science": [
        "How do loops and conditional statements work in Python?",
        "Explain how binary numbers represent text and images.",
        "What is the difference between RAM and storage?",
      ],
      "Social Studies": [
        "What were the main causes of the Industrial Revolution?",
        "Explain how democratic branches of government check and balance power.",
        "Why do river valleys play a major role in early civilizations?",
      ],
      "General Knowledge": [
        "How does the water cycle sustain Earth's ecosystems?",
        "What is the difference between renewable and non-renewable energy?",
        "How do satellites stay in orbit around Earth?",
      ],
    },
  },
  college: {
    label: "College Mode",
    shortLabel: "College",
    audience: "Undergraduate & Technical · Deep mastery",
    explanationStyle: "Rigorous technical depth, formal definitions, and applied examples",
    defaultGrade: "B.Sc. Computer Science · Year 2",
    subjects: [
      "Programming",
      "Engineering",
      "Business Studies",
      "Mathematics",
      "Physics",
      "Chemistry",
      "Research and Academic Writing",
    ],
    suggestedQuestions: {
      Programming: [
        "Compare time and space complexity of QuickSort vs. MergeSort.",
        "Explain how async/await and the JavaScript event loop coordinate I/O.",
        "How do RESTful APIs differ from GraphQL in schema and caching?",
      ],
      Engineering: [
        "Explain stress-strain curves and Young's modulus in structural materials.",
        "How does PID control stabilize dynamic feedback systems?",
        "Compare synchronous vs. asynchronous digital logic circuits.",
      ],
      "Business Studies": [
        "Walk through Porter's Five Forces for analyzing market competition.",
        "How do NPV and IRR guide capital budgeting decisions?",
        "Explain unit economics: CAC, LTV, and contribution margin.",
      ],
      Mathematics: [
        "Explain eigenvalues and eigenvectors geometrically and algebraically.",
        "How does Bayes' theorem update posterior probability with evidence?",
        "Walk through integration by parts with a worked example.",
      ],
      Physics: [
        "Derive and interpret Maxwell's equations in differential form.",
        "Explain wave-particle duality and the de Broglie wavelength.",
        "How do entropy and the Second Law of Thermodynamics constrain heat engines?",
      ],
      Chemistry: [
        "Explain molecular orbital theory and bond order for diatomic molecules.",
        "How do SN1 and SN2 reaction mechanisms differ in kinetics and stereochemistry?",
        "Derive the Henderson-Hasselbalch equation for buffer solutions.",
      ],
      "Research and Academic Writing": [
        "How do I formulate a falsifiable research hypothesis and methodology?",
        "Explain the structure of an IEEE or APA literature review.",
        "What distinguishes correlation, confounding, and causal inference?",
      ],
    },
  },
};

export const SAMPLE_NOTES: Record<LearningMode, { title: string; subject: string; content: string }> = {
  school: {
    title: "Cellular Respiration & ATP",
    subject: "Science",
    content: `Cellular respiration is the process by which cells break down glucose in the presence of oxygen to release usable energy in the form of ATP (adenosine triphosphate). The overall chemical equation is: C6H12O6 + 6O2 -> 6CO2 + 6H2O + ATP.

It happens in three main stages:
1. Glycolysis occurs in the cytoplasm and splits one 6-carbon glucose molecule into two 3-carbon pyruvate molecules, producing a net gain of 2 ATP and 2 NADH without needing oxygen.
2. The Krebs Cycle (Citric Acid Cycle) occurs inside the mitochondrial matrix. Pyruvate is converted into Acetyl-CoA, releasing carbon dioxide and generating high-energy electron carriers (NADH and FADH2) plus 2 ATP.
3. The Electron Transport Chain (ETC) occurs across the inner mitochondrial membrane. Electrons from NADH and FADH2 power proton pumps that drive ATP synthase, producing roughly 32–34 ATP while oxygen acts as the final electron acceptor to form water.

When oxygen is unavailable, cells switch to anaerobic fermentation (lactic acid fermentation in muscles or alcoholic fermentation in yeast), producing much less ATP.`,
  },
  college: {
    title: "OSI Model & TCP/IP Packet Flow",
    subject: "Programming",
    content: `Computer networks organize communication protocols into layered abstractions. The 7-layer OSI reference model separates Physical, Data Link, Network, Transport, Session, Presentation, and Application responsibilities, while the practical TCP/IP suite groups them into Link, Internet, Transport, and Application layers.

At Layer 4 (Transport), TCP provides reliable, ordered, connection-oriented byte streams using a three-way handshake (SYN, SYN-ACK, ACK), sequence numbers, sliding window flow control, and AIMD congestion control. UDP omits handshakes and retransmission, offering low-latency datagrams suited for DNS queries, VoIP, and real-time streaming.

At Layer 3 (Network), IP handles logical addressing (IPv4/IPv6) and packet forwarding across autonomous systems via routing protocols such as OSPF and BGP. At Layer 2 (Data Link), Ethernet switches forward frames using MAC address tables within a local broadcast domain, while ARP resolves IPv4 addresses to hardware MAC addresses.`,
  },
};

export function getDemoTutorResponse(
  question: string,
  subject: string,
  mode: LearningMode
): string {
  if (mode === "college") {
    return `### ${subject} — Technical Breakdown (Demo Mode)

Here is a structured college-level approach to **"${question.slice(0, 90)}"**:

1. **Core Principle & Formal Framing**
   - Identify the governing model, invariants, or assumptions behind the problem in **${subject}**.
   - Separate independent variables/inputs from system constraints before evaluating edge cases.

2. **Step-by-Step Analysis**
   - **Step 1 (Definitions):** Clarify exact notation and boundary conditions.
   - **Step 2 (Mechanism):** Trace how state transitions or equations propagate from initial conditions to the target output.
   - **Step 3 (Complexity / Trade-offs):** Evaluate performance, error bounds, or theoretical limits.

3. **Worked Example**
   - Apply the framework to a concrete test case, verify units/types, and check limiting behavior.

> *Note: This preview is generated by StudyMate AI Demo Mode because the live Gemini API is currently unavailable or offline.*`;
  }

  return `### ${subject} — Step-by-Step Guide (Demo Mode)

Great question! Let's break down **"${question.slice(0, 90)}"** clearly:

1. **The Big Idea**
   - Think of the concept in simple terms first: every big idea in **${subject}** connects a cause to a clear result.

2. **Easy Steps to Follow**
   - **Step 1:** Spot what information you already know from the question.
   - **Step 2:** Apply the main rule one piece at a time instead of rushing to the final answer.
   - **Step 3:** Double-check your result to see if it makes sense in real life.

3. **Quick Example**
   - Try testing the idea with small numbers or an everyday object around you—that helps your memory lock it in fast.

> *Note: This preview is generated by StudyMate AI Demo Mode because the live Gemini API is currently unavailable or offline.*`;
}

export function getDemoQuiz(subject: string, mode: LearningMode): QuizData {
  if (mode === "college") {
    return {
      title: `${subject} — Sample Assessment (Demo Mode)`,
      isDemo: true,
      questions: [
        {
          question: "Which asymptotic notation characterizes a tight upper and lower bound on an algorithm's growth rate?",
          options: ["Big-O (O)", "Big-Theta (Θ)", "Big-Omega (Ω)", "Little-o (o)"],
          correctIndex: 1,
          explanation: "Big-Theta (Θ) bounds a function both from above and below up to constant factors.",
        },
        {
          question: "In HTTP/REST architectures, which method is defined as both safe and idempotent?",
          options: ["POST", "PATCH", "GET", "CONNECT"],
          correctIndex: 2,
          explanation: "GET requests only retrieve representations without modifying server state, making them safe and idempotent.",
        },
        {
          question: "Why is normalizing relational tables to Third Normal Form (3NF) useful?",
          options: [
            "It removes all primary keys",
            "It eliminates transitive dependencies and update anomalies",
            "It converts SQL into JSON automatically",
            "It guarantees O(1) disk seeks without indexes",
          ],
          correctIndex: 1,
          explanation: "3NF ensures non-key attributes depend only on the candidate key, preventing redundant data anomalies.",
        },
        {
          question: "Which data structure best supports FIFO (First-In, First-Out) task scheduling?",
          options: ["Stack", "Queue", "Binary Search Tree", "Adjacency Matrix"],
          correctIndex: 1,
          explanation: "A queue enqueues at the rear and dequeues from the front, preserving FIFO order.",
        },
        {
          question: "What does Amdahl's Law fundamentally limit?",
          options: [
            "Maximum clock frequency of silicon transistors",
            "Parallel speedup based on the sequential fraction of a workload",
            "Network packet size over Ethernet",
            "Maximum virtual memory page count",
          ],
          correctIndex: 1,
          explanation: "Even with infinite processors, the serial portion of a program caps overall speedup.",
        },
      ],
    };
  }

  return {
    title: `${subject} — Sample Practice Quiz (Demo Mode)`,
    isDemo: true,
    questions: [
      {
        question: "Which organelle is primarily responsible for producing ATP energy in eukaryotic cells?",
        options: ["Ribosome", "Mitochondrion", "Golgi apparatus", "Lysosome"],
        correctIndex: 1,
        explanation: "Mitochondria carry out aerobic cellular respiration to generate ATP for the cell.",
      },
      {
        question: "If a right triangle has legs of length 3 cm and 4 cm, what is the length of its hypotenuse?",
        options: ["5 cm", "6 cm", "7 cm", "12 cm"],
        correctIndex: 0,
        explanation: "By the Pythagorean theorem, c = √(3² + 4²) = √(9 + 16) = √25 = 5 cm.",
      },
      {
        question: "What part of a computer temporarily holds active programs and data while powered on?",
        options: ["Hard Drive / SSD", "RAM", "Power Supply", "Monitor"],
        correctIndex: 1,
        explanation: "RAM (Random Access Memory) provides fast volatile working memory for running programs.",
      },
      {
        question: "Which gas do plants primarily absorb from the atmosphere during photosynthesis?",
        options: ["Oxygen", "Nitrogen", "Carbon Dioxide", "Argon"],
        correctIndex: 2,
        explanation: "Plants take in carbon dioxide (CO2) and water to synthesize glucose and release oxygen.",
      },
      {
        question: "In writing, what is the main purpose of a topic sentence in a paragraph?",
        options: [
          "To list bibliography sources",
          "To introduce the central idea of that paragraph",
          "To replace the conclusion entirely",
          "To define every word in the essay",
        ],
        correctIndex: 1,
        explanation: "A topic sentence signals the paragraph's main point and connects it to the thesis.",
      },
    ],
  };
}

export function getDemoNoteDeck(subject: string, mode: LearningMode): NoteDeck {
  return {
    id: `demo-note-${Date.now()}`,
    title: mode === "college" ? "Layered Network Protocols & Reliability" : "How Cells Produce Energy (ATP)",
    subject,
    mode,
    createdAt: new Date().toISOString(),
    isDemo: true,
    summary:
      mode === "college"
        ? "Layered networking isolates physical transmission from end-to-end reliability. TCP enforces ordered delivery with handshakes and congestion control, while UDP favors minimal latency for time-sensitive traffic."
        : "Cells extract energy from glucose through cellular respiration across three stages—glycolysis, the Krebs cycle, and the electron transport chain—to produce ATP.",
    importantPoints:
      mode === "college"
        ? [
            "OSI uses 7 conceptual layers; TCP/IP groups them into 4 practical layers.",
            "TCP guarantees reliability using 3-way handshakes, acknowledgments, and sliding windows.",
            "UDP skips connection setup, trading reliability for lower latency.",
            "IP routes packets across networks (Layer 3), while MAC addresses operate inside local links (Layer 2).",
          ]
        : [
            "Glycolysis splits glucose into pyruvate in the cytoplasm without oxygen.",
            "The Krebs cycle occurs inside mitochondria and releases carbon dioxide.",
            "The Electron Transport Chain produces the largest share of ATP using oxygen.",
            "Without oxygen, cells fall back to fermentation, which yields much less ATP.",
          ],
    revisionQuestions:
      mode === "college"
        ? [
            {
              question: "When should an engineer choose UDP over TCP?",
              answer: "For latency-sensitive streams like VoIP, DNS lookups, or live video where occasional packet loss is preferable to retransmission delays.",
            },
            {
              question: "What role does ARP play between Layer 3 and Layer 2?",
              answer: "ARP resolves a logical IPv4 address on a local subnet into its corresponding hardware MAC address.",
            },
          ]
        : [
            {
              question: "Where does glycolysis take place, and does it need oxygen?",
              answer: "Glycolysis takes place in the cytoplasm and does not require oxygen.",
            },
            {
              question: "Why is oxygen needed at the end of the Electron Transport Chain?",
              answer: "Oxygen acts as the final electron acceptor, combining with protons to form water so ATP production can continue.",
            },
          ],
    flashcards:
      mode === "college"
        ? [
            { front: "TCP 3-Way Handshake", back: "SYN -> SYN-ACK -> ACK sequence establishing a reliable connection." },
            { front: "AIMD", back: "Additive Increase, Multiplicative Decrease used in TCP congestion control." },
            { front: "ARP", back: "Address Resolution Protocol mapping IPv4 addresses to MAC addresses." },
            { front: "Layer 3 vs Layer 2", back: "Network layer routes globally via IP; Data Link forwards locally via MAC." },
          ]
        : [
            { front: "ATP", back: "Adenosine triphosphate—the primary usable energy molecule in living cells." },
            { front: "Glycolysis", back: "First stage of respiration in the cytoplasm splitting glucose into pyruvate (2 net ATP)." },
            { front: "Mitochondrial Matrix", back: "Inner compartment where the Krebs cycle takes place." },
            { front: "Fermentation", back: "Anaerobic pathway allowing limited ATP production when oxygen is absent." },
          ],
  };
}

export function getInitialTasks(mode: LearningMode): StudyTask[] {
  const today = new Date().toISOString().slice(0, 10);
  if (mode === "college") {
    return [
      {
        id: "task-1",
        title: "Review Graph Traversal (BFS & DFS) complexity",
        subject: "Programming",
        priority: "high",
        minutes: 45,
        deadline: today,
        completed: true,
        createdAt: new Date().toISOString(),
      },
      {
        id: "task-2",
        title: "Summarize Lecture 4 notes on Thermodynamics",
        subject: "Physics",
        priority: "medium",
        minutes: 30,
        deadline: today,
        completed: false,
        createdAt: new Date().toISOString(),
      },
      {
        id: "task-3",
        title: "Complete 5-question Linear Algebra practice quiz",
        subject: "Mathematics",
        priority: "medium",
        minutes: 25,
        deadline: today,
        completed: false,
        createdAt: new Date().toISOString(),
      },
    ];
  }

  return [
    {
      id: "task-1",
      title: "Practice 10 quadratic equation word problems",
      subject: "Mathematics",
      priority: "high",
      minutes: 35,
      deadline: today,
      completed: true,
      createdAt: new Date().toISOString(),
    },
    {
      id: "task-2",
      title: "Read and summarize Photosynthesis chapter notes",
      subject: "Science",
      priority: "medium",
      minutes: 25,
      deadline: today,
      completed: false,
      createdAt: new Date().toISOString(),
    },
    {
      id: "task-3",
      title: "Write outline for persuasive English essay",
      subject: "English",
      priority: "low",
      minutes: 30,
      deadline: today,
      completed: false,
      createdAt: new Date().toISOString(),
    },
  ];
}
