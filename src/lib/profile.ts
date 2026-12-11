export const PROFILE = {
  name: "Rodion Proskuriakov",
  initials: "RP",
  role: "MLOps / ML Engineer",
  slogan: "Search, recommenders and the infrastructure under them.",
  location: "Tbilisi, Georgia",
  availability: "Open to part-time and project work",
  terminal: ["whoami", "rodion --role mlops", "ls projects/"],
  about: [
    "I'm an MLOps engineer with over five years of experience in NLP, machine learning engineering and consulting. I currently work on search and recommender systems at X5, the largest retailer in Russia.",
    "I write about ranking evaluation and model serving, and build small products on the side.",
  ],
  currently: [
    "MLOps Engineer at X5, grocery e-commerce",
    "Building search and playlist tools in Tbilisi",
    "Writing about interleaving and online evaluation",
  ],
  stats: [
    { value: "5+", label: "yrs in ML / MLOps" },
    { value: "4×", label: "BERT inference speed-up with ONNX" },
    { value: "~100B", label: "embeddings in a vector-search study" },
    { value: "1 mo → days", label: "customer time to market" },
  ],
  links: [
    { label: "GitHub", href: "https://github.com/rproskuryakov" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/r-proskuriakov" },
    { label: "Experience", href: "/experience" },
  ],
};

export const EXPERIENCE = [
  {
    company: "X5",
    detail: "Grocery e-commerce",
    role: "MLOps Engineer",
    period: "2025 – present",
    points: [],
  },
  {
    company: "Wildberries",
    detail: "E-commerce",
    role: "MLOps Engineer",
    period: "2024",
    points: [
      "Documented all business processes of the MLOps team with BPMN diagrams.",
    ],
  },
  {
    company: "Zvuk",
    detail: "Audio streaming service",
    role: "ML Engineer, RecSys team",
    period: "2022 – 2023",
    points: [
      "Crawled external metadata on artists, songs and releases and enriched the internal database.",
      "Optimized several backend recommender services and drastically reduced latency.",
      "Applied best practices to ETL pipelines in Airflow.",
    ],
  },
  {
    company: "GlowByte Consulting",
    detail: "BI and big data consulting",
    role: "Senior MLOps Engineer",
    period: "2020 – 2022",
    points: [
      "Researched moving vector search from a GPU cluster to Spark for about 100 billion embeddings.",
      "Built a Python package for configuring and running text-classification experiments with neural networks.",
      "Improved results on the Dialog 2015 aspect-based sentiment analysis task as part of a research project.",
      "Wrote a Kubernetes operator in Go for an AutoML project.",
      "Sped up BERT inference 4× with ONNX and heuristics.",
      "Cut a customer's time to market from one month to a few days by deploying an MLOps system for the full ML lifecycle.",
    ],
  },
  {
    company: "LC Group",
    detail: "FinTech",
    role: "Data Scientist, R&D",
    period: "2019 – 2020",
    points: [
      "Improved an intent classification model's score by 8% by fine-tuning BERT.",
      "Applied semi-supervised intent mining to unstructured text.",
      "Cut deployment time from 1 hour to 3 minutes with GitLab CI/CD.",
      "Deployed MinIO for model storage and MLflow for experiment tracking, and automated the experiment pipeline for reproducibility.",
      "Ran Label Studio and doccano for data assessment and set tasks for assessors.",
    ],
  },
];

export const SKILLS = [
  "Python",
  "SQL",
  "FastAPI",
  "Triton Inference Server",
  "ONNX",
  "Airflow",
  "CI/CD",
  "Docker",
  "Kubernetes",
  "RecSys",
  "Business process analysis",
];

export const EDUCATION = {
  school: "Novosibirsk State University",
  degree: "BSc, Fundamental Physics",
  period: "2017 – 2019",
  note: "GPA 4.5 / 5. Term paper: effect of calcination temperature on the electrochemical properties of reduced graphite oxide (rGO).",
};
