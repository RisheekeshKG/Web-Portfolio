// Relative, not '@/': the build's SEO plugin reads this file outside Vite.
import type { PlateId } from '../lib/plateIds.ts'

export const site = {
  name: 'Risheekesh KG',
  role: 'AI & Software Engineer',
  location: 'Coimbatore, India',
  tagline:
    'Hey! I build AI systems people actually use — from the model to the thing you click on. Always up for a problem I have not solved before.',
  email: 'risheekeshkg@gmail.com',
  phone: '+91 93847 62478',
  availability: 'Open to new opportunities',
  /**
   * Profiles elsewhere. One entry is all a new platform needs: the label and
   * link appear under Elsewhere in Contact, and the URL becomes a `sameAs` in
   * the structured data, which is where a search engine looks for the
   * accounts belonging to a person.
   */
  links: {
    github: { label: 'GitHub', href: 'https://github.com/RisheekeshKG' },
    linkedin: {
      label: 'LinkedIn',
      href: 'https://www.linkedin.com/in/risheekeshkg/',
    },
    leetcode: { label: 'LeetCode', href: 'https://leetcode.com/u/RisheekeshKG/' },
  },
}

/**
 * Every section, in page order. `primary` marks the few the navbar carries
 * after Home; keep it to two or three, or the bar crowds. The rest are still
 * tracked, still listed in the index menu, and still arrived at by scrolling.
 *
 * `whisper` is the section's aside. It is shown enciphered (see
 * src/lib/cipher.ts) and decodes when hovered, focused or tapped, or all at
 * once when a visitor types `decrypt`. Keep it short enough for one line and
 * true — it is a joke about the work, never a claim the work does not back.
 */
export const sections = [
  {
    id: 'about',
    label: 'About',
    whisper: 'two degrees at once. sleep is a hyperparameter.',
  },
  {
    id: 'experience',
    label: 'Experience',
    whisper: 'the backlog wrote itself.',
  },
  {
    id: 'system',
    label: 'Rover',
    whisper: 'left arrow. right arrow. ninety-six percent sure.',
  },
  {
    id: 'projects',
    label: 'Projects',
    whisper: 'each one started as an annoyance.',
  },
  {
    id: 'research',
    label: 'Research',
    whisper: 'the air, sixteen hours early.',
  },
  {
    id: 'activity',
    label: 'Activity',
    whisper: 'green squares, minus the green.',
  },
  {
    id: 'achievements',
    label: 'Awards',
    whisper: 'second place teaches more.',
  },
  {
    id: 'hobbies',
    label: 'Hobbies',
    primary: true,
    whisper: 'sixty-four squares, one shuttle, one pencil, five red lights, one long night.',
  },
  {
    id: 'contact',
    label: 'Contact',
    primary: true,
    whisper: 'this part is not encrypted.',
  },
] as const

export type SectionId = (typeof sections)[number]['id']

export function sectionById(id: SectionId) {
  return sections.find((section) => section.id === id)!
}

export const sectionIds = sections.map((section) => section.id)

export const navSections = sections.filter((section) => 'primary' in section)

/**
 * What I do away from the keyboard: each one a plate and a plain line in my
 * own words, nothing more. A `wide` one gets a full row of its own, for a
 * plate that needs the width.
 */
export const hobbies: { name: string; line: string; plate: PlateId; wide?: boolean }[] = [
  {
    name: 'Chess',
    line: 'I like playing chess.',
    plate: 'chess',
  },
  {
    name: 'Badminton',
    line: 'I like playing badminton.',
    plate: 'badminton',
  },
  {
    name: 'Drawing',
    line: 'I like to draw.',
    plate: 'drawing',
  },
  {
    name: 'Formula 1',
    line: 'I love watching F1, and playing F1 games.',
    plate: 'f1',
    wide: true,
  },
]

/**
 * The song on repeat, for the Music row: Apple's official 30-second preview,
 * fetched only once play is pressed. `apple` is the track's iTunes id; if the
 * preview's address has moved, the player looks the current one up by it.
 */
export const song = {
  title: 'Dusk Till Dawn',
  artist: 'ZAYN, Sia',
  apple: 1531015403,
  preview:
    'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/4a/fe/c2/4afec231-9a2b-869e-4ab0-81efb1d9963a/mzaf_14289147852449368018.plus.aac.p.m4a',
  link: 'https://music.apple.com/us/album/dusk-till-dawn-feat-sia-radio-edit/1531015237?i=1531015403',
}

/**
 * The About section's opening statement. It decodes a word at a time as it is
 * scrolled past, so keep it to a couple of sentences.
 */
export const manifesto =
  'I build AI systems people actually use, from the model to the thing you click on. Always up for a problem I have not solved before.'

export const about = [
  'I am an AI and Data Science undergraduate at PSG iTech, concurrently pursuing a BS in Data Science at IIT Madras. Most of my work sits where machine learning meets a real interface — agent workflows, vision systems, and the applications that make them usable.',
  'Recently I have built an enterprise requirements-management platform driven by LLM agents, a DeepFace recognition pipeline for large event photo sets, and the perception stack for a competition Mars rover.',
]

export type Education = {
  degree: string
  institution: string
  /** Shorter form for tight spaces. */
  short?: string
  period: string
  detail?: string
}

export const education: Education[] = [
  {
    degree: 'B.Tech, Artificial Intelligence and Data Science',
    institution: 'PSG Institute of Technology and Applied Research',
    short: 'PSG iTech',
    period: 'Aug 2023 — Present',
    detail: 'CGPA 8.21',
  },
  {
    degree: 'B.S., Data Science and Applications',
    institution: 'Indian Institute of Technology Madras',
    short: 'IIT Madras',
    period: 'Jan 2024 — Present',
  },
]

export const skills: { group: string; items: string[] }[] = [
  { group: 'Programming', items: ['Python', 'C', 'JavaScript'] },
  { group: 'AI Core', items: ['ML & DL', 'Computer Vision', 'GenAI'] },
  {
    group: 'Web Development',
    items: ['React.js', 'Node.js', 'FastAPI', 'Flask'],
  },
  { group: 'Databases', items: ['MongoDB', 'PostgreSQL', 'Supabase'] },
  { group: 'Tools', items: ['Git', 'GitHub', 'Azure', 'Vite'] },
]

/**
 * The headline number a piece of work produced. It hangs in the values gutter
 * beside the prose, so only include one where a real measurement exists —
 * an empty gutter is honest, an invented figure is not.
 */
export type Result = {
  value: string
  label: string
}

export type Role = {
  org: string
  /** Shorter form for the timeline pill, where the full legal name will not fit. */
  short?: string
  title: string
  /**
   * First and last month of the role, `YYYY-MM`. These drive the timeline's
   * proportions and the displayed period, so a role is placed by its real
   * dates rather than by the order it is listed in. Omit `end` while ongoing;
   * omit both for team work with no fixed term.
   */
  start?: string
  end?: string
  /** Fallback label for a role with no dates. */
  period?: string
  /** Official page for the organisation, when there is one to link to. */
  href?: string
  points: string[]
  result?: Result
  /** Stack, for a role shown as a panel rather than a list row. */
  tags?: string[]
  /** The animated sketch shown beside it; see src/lib/plates.ts. */
  plate?: PlateId
  /** A second sketch, of what the work sees, set beside the first. */
  view?: PlateId
}

export const experience: Role[] = [
  {
    org: 'Payoda Technology Inc.',
    short: 'Payoda',
    title: 'Requirement Gathering Agent Workflow',
    start: '2026-06',
    end: '2026-07',
    result: { value: '60%', label: 'less manual documentation' },
    plate: 'backlog',
    points: [
      'Built an enterprise requirements-management platform using AI to generate backlog specifications, epics, and user stories automatically, reducing manual documentation effort by 60%.',
      'Created an executive dashboard with 4-level tracking across projects, backlogs, epics, and stories, monitoring budgets, completion rates, and team workload while integrating Jira, Slack, and GitHub for unified visibility.',
    ],
  },
  {
    org: 'Rhodnet AI Private Limited',
    short: 'Rhodnet AI',
    title: 'Face Recognition & Clustering',
    start: '2025-08',
    end: '2025-11',
    result: { value: '37%', label: 'faster over 2,000+ images' },
    plate: 'gallery',
    points: [
      'Built a DeepFace recognition system for 2000+ event images, optimizing preprocessing to reduce processing time by 37%.',
      'Enabled CPU and GPU (CUDA) execution and secured client data through input validation and access controls.',
    ],
  },
]

/** Team/competition work. Its own section — not employment. */
export const systemProjects: Role[] = [
  {
    org: 'PSG Team Aurora',
    title: 'Mars Rover Project',
    href: 'https://psgteamaurora.in/',
    result: { value: '96%', label: 'arrow-detection accuracy' },
    tags: ['YOLOv8', 'BLIP', 'ArUco', 'ROS'],
    plate: 'rover',
    view: 'detect',
    points: [
      'Trained a custom arrow-detection model on a self-collected, annotated dataset using YOLOv8, achieving 96% accuracy.',
      'Integrated YOLOv8, BLIP, and ArUco markers for scene understanding and robotic decision-making, and enhanced a ROS-based dashboard with live camera, depth visualization, and terminal logs.',
    ],
  },
]


export type Project = {
  title: string
  subtitle: string
  points: string[]
  tags: string[]
  /** The resume links these but omits the URLs — fill in to show a Source link. */
  repo?: string
  href?: string
  /** The animated sketch of what it does; see src/lib/plates.ts. */
  plate: PlateId
}

export const projects: Project[] = [
  {
    title: 'VigilAI',
    subtitle: 'Agentic RTL verification platform for Verilog design validation',
    points: [
      'Built a React and FastAPI studio that syntax-checks Verilog, picks its own simulator — Icarus for digital, Ngspice for Verilog-AMS — and returns a waveform image, generating a minimal testbench when a design file ships without one.',
      'Drove verification with a LangGraph agent on Gemini that reads the component datasheet alongside the code, then loops analyse, fix and recompile for up to five iterations before writing a final report.',
    ],
    tags: ['React', 'TypeScript', 'FastAPI', 'LangGraph', 'Gemini'],
    repo: 'https://github.com/RisheekeshKG/Vigil-AI',
    plate: 'waveform',
  },
  {
    title: 'Lyf-O',
    subtitle: 'Productivity application with agent support',
    points: [
      'Built a cross-platform Electron and FastAPI desktop app — Gmail inbox, Kanban work tasks, habits and journals — where the React UI reads and writes its own JSON files over Electron IPC.',
      'Backed it with a LangChain agent on Gemini that creates and updates those files from chat, and a K-Prototypes model that recommends templates from user clusters. It ships as one installer with the backend compiled in, so nothing else needs installing.',
    ],
    tags: ['Electron', 'React', 'FastAPI', 'LangChain', 'Gemini'],
    repo: 'https://github.com/RisheekeshKG/Lyf-O',
    plate: 'kanban',
  },
  {
    title: 'The Atlas Protocol',
    subtitle: 'Educational AI robotics game',
    points: [
      'Built a guided, non-addictive educational game that teaches young students the purpose and functionality of robot components through interactive gameplay.',
      'Developed component-based progression using Pygame, LangChain, and OpenAI, where collected robot parts unlock AI-generated explanations of their roles.',
    ],
    tags: ['Pygame', 'LangChain', 'OpenAI'],
    repo: 'https://github.com/RisheekeshKG/The-Atlas-Protocol',
    plate: 'atlas',
  },
  {
    title: 'DeFi Credit Scoring',
    subtitle: 'Wallet credit scores from raw Aave V2 transaction history',
    points: [
      'Turned 100K+ nested Aave V2 transaction records into wallet-level features — repayment, liquidations, deposit-to-borrow ratio, and activity span — scoring 3,497 wallets from 0 to 1000.',
      'Labelled the training set with an interpretable rule-based heuristic, then fit an XGBoost regressor on it that beat RandomForest on RMSE and score stability. One command takes raw JSON to scored CSV.',
    ],
    tags: ['Python', 'XGBoost', 'pandas', 'scikit-learn'],
    repo: 'https://github.com/RisheekeshKG/DeFi-Credit-Scoring-Aave-V2-Transactions-Data',
    plate: 'credit',
  },
  {
    title: 'Ei-Gen',
    subtitle: 'AI Discord bot for image, text, and speech generation',
    points: [
      'Built a Discord bot in Python whose generator commands cover image generation from a prompt, Gemini-backed question answering, and text-to-speech returned to the channel as an audio file.',
      'Wrapped the generators in the things a live server needs: VADER sentiment moderation loaded as an extension, a rock-paper-scissors game, Minecraft server status, and role assignment on member join.',
    ],
    tags: ['Python', 'discord.py', 'Gemini', 'NLTK'],
    repo: 'https://github.com/RisheekeshKG/Ei-Gen',
    plate: 'speech',
  },
  {
    title: 'Viz-ED',
    subtitle: 'Air-writing letter practice for dyslexic students',
    points: [
      'Built a Flask app that turns a webcam into a tracing surface: MediaPipe follows the index fingertip, and the stroke runs green inside the target letter and red outside it, so the correction arrives while the child is still drawing.',
      'Scored each attempt as the contour area actually covered minus the spill outside it, and gated the next level in MongoDB behind a pass, so a section unlocks in order rather than all at once.',
    ],
    tags: ['Python', 'Flask', 'OpenCV', 'MediaPipe', 'MongoDB'],
    repo: 'https://github.com/RisheekeshKG/Viz-ED',
    plate: 'trace',
  },
  {
    title: 'FaceClustering',
    subtitle: 'Find every photo of one person in an event photo set',
    points: [
      'Indexed every face in a set of event photos with ArcFace on GPU — InsightFace, falling back to CPU when CUDA is absent — writing L2-normalized embeddings into a FAISS inner-product index, so a search is one cosine lookup.',
      'Grouped those faces into people with HDBSCAN, its parameters scaled to the size of the set, and tuned the same-person threshold from the intra-cluster similarity each event actually shows rather than shipping one fixed cut-off. Progress streams to the React client over a WebSocket.',
    ],
    tags: ['Python', 'FastAPI', 'InsightFace', 'FAISS', 'HDBSCAN'],
    repo: 'https://github.com/RisheekeshKG/Face_Clustering_RhodnetAI_GPU_Enabled',
    plate: 'clusters',
  },
]

export type Book = {
  title: string
  /** Shorter form for the spine, where the full title will not fit. */
  spine?: string
  author: string
}

/**
 * Reading, the fourth hobby, shown as a shelf under the other three. Spines
 * rather than covers: no cover art is being borrowed, and a shelf is how
 * these were actually read — a few at a time, side by side. Spine order is
 * shelf order.
 */
export const bookshelf: Book[] = [
  {
    title: 'Atomic Habits',
    author: 'James Clear',
  },
  {
    title: 'The 80/20 Principle',
    author: 'Richard Koch',
  },
  {
    title: 'The Art of Laziness',
    author: 'Library Mindset',
  },
  {
    title: 'Hands-On Machine Learning with Scikit-Learn, Keras, and TensorFlow',
    spine: 'Hands-On Machine Learning',
    author: 'Aurélien Géron',
  },
  {
    title: 'Winning in the Digital Age',
    author: 'Nitin Seth',
  },
]

export const research = {
  title: 'Deep Learning Framework for Spatiotemporal Air Quality Forecasting',
  venue: 'IEEE Conference',
  status: 'Under review',
  plate: 'forecast' as PlateId,
  points: [
    'Developed a lightweight ConvLSTM2D encoder–decoder with episode-aware optimization and skip connections to forecast 16-hour PM2.5 maps from WRF-Chem atmospheric data.',
    'Achieved a 0.946 Pearson correlation, 18.24 µg/m³ RMSE, and 88% AQI classification accuracy with approximately 402K trainable parameters.',
  ],
  metrics: [
    { label: 'Pearson r', value: '0.946' },
    { label: 'RMSE', value: '18.24 µg/m³' },
    { label: 'AQI accuracy', value: '88%' },
    { label: 'Parameters', value: '~402K' },
  ],
}

export const competitions: { title: string; event: string; year: string }[] = [
  { title: 'First Runner-up', event: 'GreatLakesXSAP Hackfest', year: '2026' },
  { title: 'Second place', event: 'Market Minds, Yugam', year: '2024' },
  { title: 'Finalist', event: 'Hack the Future Hackathon', year: '2025' },
  { title: 'Finalist', event: 'SanDisk Hackathon', year: '2026' },
  { title: 'Finalist', event: 'AISE-Hack 1.0', year: '2026' },
  { title: '11th place', event: 'ERC Remote Challenge', year: '2025' },
  {
    title: '24th globally',
    event: 'International Rover Challenge (IRC)',
    year: '2025',
  },
]

export const certifications: { name: string; issuer: string }[] = [
  {
    name: 'Fundamentals of Accelerated Computing with CUDA Python',
    issuer: 'NVIDIA',
  },
  { name: 'Web Development Course', issuer: 'Udemy' },
  { name: 'Responsive Web Design', issuer: 'freeCodeCamp' },
]
