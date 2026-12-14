export const PROFILE = {
  email: "noisyrave@gmail.com",
  name: "Rodion Proskuriakov",
  role: "MLOps / ML Engineer",
  slogan: "Search, recommenders and the infrastructure under them.",
  location: "Tbilisi, Georgia",
  availability: "Open to part-time and project work",
  about: [
    "I'm a senior MLOps engineer with seven years of experience across NLP, search and recommender systems, LLM applications and GPU inference.",
    "I write about ranking evaluation and model serving, and build small products on the side.",
  ],
  currently: [
    "Looking for part-time and project work in MLOps and search",
    "Building search and playlist tools in Tbilisi",
    "Writing about interleaving and online evaluation",
  ],
  stack: ["Python", "Triton", "ONNX", "Kubernetes", "Qdrant", "MLflow"],
  stats: [
    { value: "7", label: "yrs in ML / MLOps", href: "/experience" },
    { value: "28×", label: "throughput, ONNX vs Python on Triton", href: "/articles/triton-sentence-transformer" },
    { value: "94%", label: "of artist and venue searches found", href: "/projects/kartuli-dzieba" },
    { value: "2.1M", label: "tracks in a playlist catalog", href: "/projects/build-your-playlist" },
  ],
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
      "Set up ML infrastructure on NVIDIA V100 GPUs with MIG partitioning, and served LLM, recsys and search models in production with vLLM, TensorRT, ONNX and Triton on Kubernetes.",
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
