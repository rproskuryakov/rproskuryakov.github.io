export const PROFILE = {
  email: "noisyrave@gmail.com",
  name: "Rodion Proskuriakov",
  role: "ML Engineer, Search and Recommendations",
  location: "Tbilisi, Georgia",
  availability: "Open to part-time and project work",
  intro:
    "I build music and e-commerce recommendation and search systems. Seven years in ML, the last four on discovery products at Zvuk, X5 and Constructor.io, and I'm now building my own music discovery product, Untitled Tape. Shipped results include a 1% lift in average order value from personalized search and a recommender's p90 latency cut from 100 ms to 50 ms.",
  personal:
    "Outside of engineering, music takes up a big part of my life. I play piano and guitar, have spent a year singing in a choir and am learning more about composition. Untitled Tape brings together my professional experience and my personal interest in music.",
  highlights: [
    {
      company: "Zvuk",
      detail: "Audio streaming",
      text: "Recommender radio: artist-based and audio-embedding-based recommendations, p90 latency cut from 100 ms to 50 ms.",
    },
    {
      company: "X5 Tech",
      detail: "E-commerce",
      text: "Personalized search with a GBDT model served on Triton: +1% average order value in an A/B test.",
    },
    {
      company: "Constructor.io",
      detail: "E-commerce search and discovery",
      text: "Deployment infrastructure for a search platform: deploy time cut from 2 hours to 30 minutes.",
    },
  ],
  stack: ["Python", "Triton", "ONNX", "Kubernetes", "Qdrant", "MLflow"],
  links: [
    { label: "GitHub", href: "https://github.com/rproskuryakov" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/r-proskuriakov" },
    { label: "Upwork", href: "https://www.upwork.com/freelancers/~010ef7ca980bcbe427" },
    { label: "Experience", href: "/experience" },
  ],
};

export const EXPERIENCE = [
  {
    company: "Constructor.io",
    detail: "E-commerce search and discovery platform",
    role: "Senior MLOps Engineer",
    period: "Jun 2026 – Aug 2026",
    points: [
      "Migrated AWS service infrastructure from custom AMIs to Amazon-provided base AMIs, aligning it with the rest of the company's services.",
      "Cut deployment time from 2 hours to 30 minutes.",
      "Improved the reliability of service deployments.",
    ],
  },
  {
    company: "X5 Tech",
    detail: "E-commerce",
    role: "Senior MLOps Engineer",
    period: "Jan 2025 – Apr 2026",
    points: [
      "Trained a GBDT model for personalized search and deployed it with Triton Inference Server. A one-month A/B test (users with at least 5 purchases in the prior two weeks) showed a 1% increase in average order value.",
      "Gathered requirements with stakeholders, built the data model and the training and test data pipeline (Airflow, Spark), and fixed many mobile app event-tracking inconsistencies. Also worked on category item ranking.",
      "Set up ML infrastructure on NVIDIA GPUs (V100 and H100), using MIG partitioning on the H100s, and served LLM, recsys and search models in production with vLLM, TensorRT, ONNX and Triton on Kubernetes.",
      "Built GPU observability with DCGM exporter and Grafana.",
      "Built and ran RAG systems with Haystack and LlamaIndex, using Langfuse for LLM tracing to evaluate and iterate on quality.",
    ],
  },
  {
    company: "GlowByte Consulting",
    detail: "BI and big data consulting",
    role: "Senior MLOps Engineer",
    period: "Sep 2023 – Dec 2024",
    points: [
      "Researched moving vector search from a GPU cluster to distributed computation on Spark using LSH, targeting roughly 100 billion embeddings.",
      "Cut dependence on GPU hardware with the distributed Spark-based design.",
      "Built LLM-based applications.",
      "Carried out market research on feature stores.",
    ],
  },
  {
    company: "Zvuk",
    detail: "Audio streaming service",
    role: "ML Engineer, RecSys team",
    period: "Sep 2022 – Sep 2023",
    points: [
      "Optimized the high-load recommender radio service and cut p90 response time from 100 ms to 50 ms.",
      "Worked on the recommendation algorithms behind the radio: artist-based recommendations and recommendations based on audio embeddings.",
      "Built a crawler that collects Spotify metadata (artists, songs, releases) from everynoise.com to enrich the internal database.",
      "Introduced best practices for ETL pipelines in Airflow.",
    ],
  },
  {
    company: "GlowByte Consulting",
    detail: "BI and big data consulting",
    role: "Senior MLOps Engineer",
    period: "Dec 2020 – Jul 2022",
    points: [
      "Developed a Kubernetes operator in Go for an NLP AutoML system, orchestrating model training and validation.",
      "Cut customer time to market from 1 month to a few days by deploying an MLOps system covering the full ML lifecycle.",
      "Sped up BERT inference 4× with ONNX and heuristics.",
      "Built a Python package for configurable, reproducible text-classification experiments with neural networks.",
      "Significantly improved results on the Dialog 2015 aspect-based sentiment analysis competition as part of a research task.",
    ],
  },
  {
    company: "LC Group",
    detail: "FinTech",
    role: "Data Scientist, R&D",
    period: "Jul 2019 – Sep 2020",
    points: [
      "Improved the intent classification score by 8% by fine-tuning BERT, and applied semi-supervised intent mining to unstructured text.",
      "Cut deployment time from 1 hour (manual) to 3 minutes with GitLab CI/CD.",
      "Deployed MinIO as model storage and MLflow as experiment tracker, and automated the experiment pipeline for reproducibility.",
      "Deployed and maintained data-labeling platforms (Label Studio, doccano) and defined tasks for annotators.",
    ],
  },
];

export const SKILL_GROUPS = [
  { label: "Languages", items: ["Python", "Go", "SQL", "Bash"] },
  { label: "LLM & NLP", items: ["LLM apps", "RAG", "Haystack", "LlamaIndex", "Langfuse", "NLP", "Feature stores"] },
  { label: "ML & inference", items: ["PyTorch", "scikit-learn", "ONNX", "Triton", "vLLM", "TensorRT", "NVIDIA MIG", "RecSys", "Qdrant", "Vector search", "A/B testing"] },
  { label: "MLOps & data", items: ["MLflow", "DVC", "Airflow", "Spark", "DCGM", "Grafana", "MinIO", "Label Studio"] },
  { label: "Backend", items: ["FastAPI", "REST APIs", "Event-driven", "High-load", "DB design"] },
  { label: "DevOps & cloud", items: ["Kubernetes", "K8s operators", "Helm", "Docker", "CI/CD", "GitLab CI", "AWS", "Linux"] },
  { label: "Databases", items: ["PostgreSQL", "MongoDB", "Redis"] },
];

export const SKILLS = SKILL_GROUPS.flatMap((g) => g.items);

export const LANGUAGES = ["English (C1)", "Russian (native)"];

export const EDUCATION = {
  school: "Novosibirsk State University",
  degree: "BSc, Fundamental Physics",
  period: "2017 – 2019",
  note: "GPA 4.5 / 5. Term paper: effect of calcination temperature on the electrochemical properties of reduced graphite oxide (rGO).",
};
