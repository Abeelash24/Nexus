import { CareerDomain } from '../models/career-domain.model';

export const DEFAULT_CAREER_DOMAINS: CareerDomain[] = [
  {
    id: 'full-stack-web',
    slug: 'full-stack-web',
    title: 'Full-Stack Web Development',
    category: 'Software & Engineering',
    tagline: 'Design, build, and deploy scalable end-to-end web applications with modern frontend frameworks and distributed APIs.',
    avgCtcRange: '₹7 – 18 LPA',
    targetRoles: ['Full-Stack Engineer', 'Frontend Developer', 'Backend Web Engineer', 'SDE-1 (Web)'],
    isActive: true,
    sortOrder: 1,
    roadmapPhases: [
      {
        id: 'fsw-p1',
        title: 'Phase 1: Web Foundations & TypeScript Mastery',
        duration: 'Weeks 1–3',
        topics: ['Semantic HTML5 & Accessibility', 'Modern CSS Grid & Flexbox', 'ES2023+ JavaScript & Async/Await', 'TypeScript Generics & Utility Types'],
        deliverable: 'Responsive interactive portfolio & TypeScript utility library'
      },
      {
        id: 'fsw-p2',
        title: 'Phase 2: Frontend Architecture (Angular / React)',
        duration: 'Weeks 4–7',
        topics: ['Component Lifecycle & Signals/Hooks', 'Routing, Guards & Lazy Loading', 'State Management & RxJS', 'Form Validation & Optimistic UI'],
        deliverable: 'Multi-role SaaS dashboard with real-time state & filters'
      },
      {
        id: 'fsw-p3',
        title: 'Phase 3: Backend APIs, Auth & Databases',
        duration: 'Weeks 8–11',
        topics: ['Node.js / Express or NestJS REST APIs', 'PostgreSQL Schema Design & Indexing', 'JWT, OAuth2 & Row-Level Security', 'Redis Caching & Rate Limiting'],
        deliverable: 'Production REST API with auth, pagination & automated integration tests'
      },
      {
        id: 'fsw-p4',
        title: 'Phase 4: Deployment, System Design & Interview Prep',
        duration: 'Weeks 12–14',
        topics: ['Docker & CI/CD Pipelines', 'Web Performance (Core Web Vitals)', 'System Design for Web Scale', 'DSA & Mock Coding Rounds'],
        deliverable: 'Deployed full-stack capstone with CI/CD & Lighthouse > 90'
      }
    ],
    skills: [
      { name: 'TypeScript & Modern JavaScript', category: 'Core', priority: 'Must-Have' },
      { name: 'HTML5, CSS3 & Responsive Design', category: 'Core', priority: 'Must-Have' },
      { name: 'SQL & Relational Modeling (PostgreSQL)', category: 'Core', priority: 'Must-Have' },
      { name: 'RESTful API Design & Auth (JWT/OAuth)', category: 'Core', priority: 'Must-Have' },
      { name: 'Data Structures & Algorithms', category: 'Core', priority: 'Must-Have' },
      { name: 'Angular / React', category: 'Tools & Frameworks', priority: 'Must-Have' },
      { name: 'Node.js & Express / NestJS', category: 'Tools & Frameworks', priority: 'Must-Have' },
      { name: 'Tailwind CSS', category: 'Tools & Frameworks', priority: 'Good-to-Have' },
      { name: 'Docker & GitHub Actions', category: 'Tools & Frameworks', priority: 'Good-to-Have' },
      { name: 'Redis & Caching Strategies', category: 'Tools & Frameworks', priority: 'Good-to-Have' },
      { name: 'System Design Communication', category: 'Aptitude & Soft Skills', priority: 'Must-Have' },
      { name: 'Debugging & Root-Cause Analysis', category: 'Aptitude & Soft Skills', priority: 'Good-to-Have' }
    ],
    mockPrep: {
      codingFocus: 'Arrays/Strings, HashMaps, Sliding Window, Async JS event-loop tracing, and live React/Angular component debugging.',
      quizTopics: ['Browser Event Loop & Promises', 'REST vs GraphQL & HTTP Caching', 'SQL Joins & Query Indexing', 'XSS / CSRF / CORS Security', 'Frontend State & Change Detection'],
      interviewQuestions: [
        {
          id: 'fsw-q1',
          question: 'Explain the JavaScript event loop, call stack, microtask queue, and macrotask queue with an example.',
          difficulty: 'Medium',
          keyPoints: ['Call stack executes synchronous code first', 'Microtasks (Promise.then, queueMicrotask) drain completely before the next macrotask', 'Macrotasks include setTimeout, I/O, and UI rendering']
        },
        {
          id: 'fsw-q2',
          question: 'How do you prevent XSS and CSRF attacks in a modern SPA + API architecture?',
          difficulty: 'Medium',
          keyPoints: ['Sanitize/escape untrusted HTML and use Content Security Policy (CSP)', 'Use HttpOnly, Secure, SameSite cookies or CSRF tokens', 'Validate inputs on the server regardless of client validation']
        },
        {
          id: 'fsw-q3',
          question: 'How would you optimize an N+1 query problem in a PostgreSQL-backed REST API?',
          difficulty: 'Medium',
          keyPoints: ['Detect with query logging or EXPLAIN ANALYZE', 'Replace per-row queries with JOINs or batched IN (...) queries', 'Add composite indexes on foreign keys and filter columns']
        },
        {
          id: 'fsw-q4',
          question: 'Compare client-side rendering (CSR), server-side rendering (SSR), and static site generation (SSG).',
          difficulty: 'Easy',
          keyPoints: ['CSR loads minimal HTML and renders in browser; great for authenticated apps', 'SSR renders HTML per request on server; improves FCP and SEO', 'SSG pre-builds HTML at build time for CDN edge delivery']
        },
        {
          id: 'fsw-q5',
          question: 'Design a scalable URL shortener with analytics and rate limiting.',
          difficulty: 'Hard',
          keyPoints: ['Base62 encoding or distributed ID generator for short codes', 'Read-heavy workload cached in Redis with TTL', 'Async analytics ingestion via message queue and token-bucket rate limiter']
        },
        {
          id: 'fsw-q6',
          question: 'How do HTTP cache headers (Cache-Control, ETag, Last-Modified) improve web app performance?',
          difficulty: 'Easy',
          keyPoints: ['Cache-Control max-age avoids network roundtrips for static assets', 'ETag enables conditional GET returning 304 Not Modified', 'Immutable hashed bundles allow long-lived browser caching']
        }
      ],
      quizQuestions: [
        {
          id: 'fsw-qz1',
          topic: 'Browser Event Loop & Promises',
          question: 'Which queue is drained immediately after the current synchronous call stack finishes and before setTimeout callbacks?',
          options: ['Macrotask Queue', 'Microtask Queue', 'Animation Frame Queue', 'Render Queue'],
          correctIndex: 1,
          explanation: 'Promise callbacks (.then/.catch) sit in the Microtask Queue, which is completely drained before the next macrotask (like setTimeout).'
        },
        {
          id: 'fsw-qz2',
          topic: 'XSS / CSRF / CORS Security',
          question: 'Which cookie attribute prevents client-side JavaScript (document.cookie) from reading a session cookie?',
          options: ['SameSite=Strict', 'Secure', 'HttpOnly', 'Path=/'],
          correctIndex: 2,
          explanation: 'HttpOnly blocks JavaScript access to cookies, mitigating session theft via XSS.'
        },
        {
          id: 'fsw-qz3',
          topic: 'SQL Joins & Query Indexing',
          question: 'Which HTTP status code indicates a resource has not changed since the client’s cached ETag?',
          options: ['204 No Content', '304 Not Modified', '412 Precondition Failed', '301 Moved Permanently'],
          correctIndex: 1,
          explanation: '304 Not Modified tells the browser to reuse its cached response body.'
        }
      ]
    },
    projects: [
      {
        title: 'Multi-Tenant SaaS Task & Sprint Tracker',
        difficulty: 'Intermediate',
        techStack: ['Angular / React', 'TypeScript', 'PostgreSQL', 'Supabase / Node.js'],
        description: 'Build a role-based Kanban board with real-time updates, optimistic UI, and audit logs.'
      },
      {
        title: 'Real-Time Collaborative Code & Interview Pad',
        difficulty: 'Advanced',
        techStack: ['TypeScript', 'WebSockets', 'Redis', 'Docker'],
        description: 'Create a shared live editor with room presence, rate-limited execution, and session replay.'
      },
      {
        title: 'E-Commerce Storefront with Idempotent Checkout',
        difficulty: 'Beginner',
        techStack: ['Tailwind CSS', 'REST API', 'PostgreSQL', 'Stripe Sandbox'],
        description: 'Implement product search, cart persistence, and retry-safe order creation.'
      }
    ],
    certifications: [
      'Meta Front-End / Full-Stack Developer Professional Certificate',
      'AWS Certified Cloud Practitioner',
      'freeCodeCamp Full Stack Web Development'
    ]
  },
  {
    id: 'java-enterprise-backend',
    slug: 'java-enterprise-backend',
    title: 'Java & Enterprise Backend Engineering',
    category: 'Software & Engineering',
    tagline: 'Architect high-throughput microservices, concurrent systems, and enterprise-grade backend platforms using Java and Spring Boot.',
    avgCtcRange: '₹8 – 20 LPA',
    targetRoles: ['Java Backend Developer', 'Spring Boot Engineer', 'SDE-1 (Backend)', 'Platform Engineer'],
    isActive: true,
    sortOrder: 2,
    roadmapPhases: [
      {
        id: 'jeb-p1',
        title: 'Phase 1: Core Java, JVM Internals & Collections',
        duration: 'Weeks 1–3',
        topics: ['OOP & SOLID Principles', 'Java Collections & Streams API', 'JVM Memory Model & Garbage Collection', 'Exception Handling & Generics'],
        deliverable: 'High-efficiency CLI task engine using Streams & custom comparators'
      },
      {
        id: 'jeb-p2',
        title: 'Phase 2: Concurrency, SQL & Data Structures',
        duration: 'Weeks 4–6',
        topics: ['Multithreading, ExecutorService & CompletableFuture', 'Synchronization & ConcurrentHashMap', 'PostgreSQL Transactions & ACID Isolation', 'Graphs, Trees & Dynamic Programming'],
        deliverable: 'Thread-safe in-memory rate limiter & connection pool demo'
      },
      {
        id: 'jeb-p3',
        title: 'Phase 3: Spring Boot, JPA & Microservices',
        duration: 'Weeks 7–10',
        topics: ['Spring IoC, Dependency Injection & AOP', 'Spring Boot REST Controllers & Validation', 'Spring Data JPA, Hibernate & N+1 Prevention', 'Spring Security, JWT & Role Authorization'],
        deliverable: 'Secured multi-module Spring Boot order & inventory service'
      },
      {
        id: 'jeb-p4',
        title: 'Phase 4: Messaging, Observability & System Design',
        duration: 'Weeks 11–14',
        topics: ['Apache Kafka / RabbitMQ Event-Driven Design', 'Redis Caching & Circuit Breakers (Resilience4j)', 'Docker, Actuator & Prometheus Metrics', 'High-Level Design (HLD) & LLD Patterns'],
        deliverable: 'Event-driven microservice pair with Kafka, Docker Compose & JUnit 5'
      }
    ],
    skills: [
      { name: 'Core Java (17/21) & OOP/SOLID', category: 'Core', priority: 'Must-Have' },
      { name: 'Collections Framework & Streams API', category: 'Core', priority: 'Must-Have' },
      { name: 'Multithreading & Concurrency', category: 'Core', priority: 'Must-Have' },
      { name: 'Relational Databases & ACID Transactions', category: 'Core', priority: 'Must-Have' },
      { name: 'Low-Level & High-Level System Design', category: 'Core', priority: 'Must-Have' },
      { name: 'Spring Boot & Spring Security', category: 'Tools & Frameworks', priority: 'Must-Have' },
      { name: 'Hibernate / Spring Data JPA', category: 'Tools & Frameworks', priority: 'Must-Have' },
      { name: 'Apache Kafka / RabbitMQ', category: 'Tools & Frameworks', priority: 'Good-to-Have' },
      { name: 'JUnit 5 & Mockito', category: 'Tools & Frameworks', priority: 'Must-Have' },
      { name: 'Docker & Maven / Gradle', category: 'Tools & Frameworks', priority: 'Good-to-Have' },
      { name: 'Structured Technical Explanations', category: 'Aptitude & Soft Skills', priority: 'Must-Have' },
      { name: 'Production Incident Debugging', category: 'Aptitude & Soft Skills', priority: 'Good-to-Have' }
    ],
    mockPrep: {
      codingFocus: 'DSA in Java (Trees, Graphs, Heaps, DP), thread-safe producer-consumer problems, and LLD machine coding (Parking Lot, Splitwise).',
      quizTopics: ['JVM Heap vs Stack & GC Tuning', 'HashMap Internal Working & Equals/HashCode', 'Spring Bean Lifecycle & Scopes', 'SQL Isolation Levels & Deadlocks', 'Kafka Partitions & Consumer Groups'],
      interviewQuestions: [
        {
          id: 'jeb-q1',
          question: 'How does HashMap work internally in Java 8+, and why must equals() and hashCode() be overridden together?',
          difficulty: 'Medium',
          keyPoints: ['Array of buckets with linked lists converting to balanced Red-Black trees at threshold 8', 'hashCode() locates the bucket; equals() resolves collisions', 'Violating the contract breaks key lookup and Set uniqueness']
        },
        {
          id: 'jeb-q2',
          question: 'Explain the difference between @Transactional propagation types REQUIRED vs REQUIRES_NEW.',
          difficulty: 'Medium',
          keyPoints: ['REQUIRED joins an existing transaction or creates a new one', 'REQUIRES_NEW suspends the outer transaction and starts an independent transaction', 'Useful for audit logs that must persist even if the outer business transaction rolls back']
        },
        {
          id: 'jeb-q3',
          question: 'How does ConcurrentHashMap achieve thread safety without locking the entire map?',
          difficulty: 'Hard',
          keyPoints: ['Uses CAS (Compare-And-Swap) operations for empty bucket insertion', 'Synchronizes only on the head node of the individual bucket during updates', 'Allows lock-free concurrent reads via volatile fields']
        },
        {
          id: 'jeb-q4',
          question: 'What is the difference between optimistic locking and pessimistic locking in JPA/Hibernate?',
          difficulty: 'Medium',
          keyPoints: ['Optimistic locking uses a @Version column and checks for conflicts at commit time', 'Pessimistic locking acquires a DB row lock (SELECT ... FOR UPDATE)', 'Optimistic scales better for low-contention reads; pessimistic prevents lost updates under high contention']
        },
        {
          id: 'jeb-q5',
          question: 'Explain the Circuit Breaker pattern and how you would implement it in Spring Boot.',
          difficulty: 'Medium',
          keyPoints: ['Prevents cascading failures when a downstream service is slow or down', 'States: Closed, Open, Half-Open', 'Implemented with Resilience4j using failure-rate thresholds and fallback methods']
        },
        {
          id: 'jeb-q6',
          question: 'How do you ensure idempotency in a Kafka consumer processing payment events?',
          difficulty: 'Hard',
          keyPoints: ['Track unique eventId/idempotency key in a deduplication table with a unique constraint', 'Process business update and dedup insert in the same local DB transaction', 'Configure manual offset commits after successful persistence']
        }
      ],
      quizQuestions: [
        {
          id: 'jeb-qz1',
          topic: 'HashMap Internal Working & Equals/HashCode',
          question: 'In Java 8+, when a HashMap bucket exceeds the treeify threshold (8) and capacity >= 64, what structure replaces the linked list?',
          options: ['Skip List', 'Red-Black Tree', 'B+ Tree', 'AVL Heap'],
          correctIndex: 1,
          explanation: 'Java 8 converts overloaded HashMap buckets into a balanced Red-Black Tree to bound worst-case lookup to O(log n).'
        },
        {
          id: 'jeb-qz2',
          topic: 'Spring Bean Lifecycle & Scopes',
          question: 'What is the default scope of a Spring-managed bean?',
          options: ['prototype', 'request', 'singleton', 'session'],
          correctIndex: 2,
          explanation: 'By default, Spring creates one shared singleton instance per IoC container.'
        },
        {
          id: 'jeb-qz3',
          topic: 'SQL Isolation Levels & Deadlocks',
          question: 'Which SQL isolation level prevents dirty reads, non-repeatable reads, and phantom reads?',
          options: ['READ COMMITTED', 'REPEATABLE READ', 'READ UNCOMMITTED', 'SERIALIZABLE'],
          correctIndex: 3,
          explanation: 'SERIALIZABLE is the strictest isolation level, preventing phantom reads as well.'
        }
      ]
    },
    projects: [
      {
        title: 'Distributed Wallet & Ledger Microservice',
        difficulty: 'Advanced',
        techStack: ['Java 21', 'Spring Boot', 'PostgreSQL', 'Kafka', 'Redis'],
        description: 'Implement double-entry ledger transfers with idempotency keys, optimistic locking, and async notifications.'
      },
      {
        title: 'API Gateway & Rate Limiter Service',
        difficulty: 'Intermediate',
        techStack: ['Spring Cloud Gateway', 'Redis', 'Docker', 'JUnit 5'],
        description: 'Build token-bucket rate limiting, JWT validation filter, and Prometheus request metrics.'
      },
      {
        title: 'Campus Library & Seat Reservation Backend',
        difficulty: 'Beginner',
        techStack: ['Java', 'Spring Data JPA', 'PostgreSQL', 'Swagger/OpenAPI'],
        description: 'RESTful CRUD backend with role-based access, pagination, and integration tests.'
      }
    ],
    certifications: [
      'Oracle Certified Professional: Java SE 17 Developer',
      'VMware Spring Certified Professional',
      'Confluent Fundamentals Accreditation (Kafka)'
    ]
  },
  {
    id: 'ai-ml-genai',
    slug: 'ai-ml-genai',
    title: 'AI, Machine Learning & Generative AI',
    category: 'Data & AI',
    tagline: 'Build predictive ML pipelines, deep neural networks, and production RAG/LLM applications.',
    avgCtcRange: '₹9 – 24 LPA',
    targetRoles: ['ML Engineer', 'Generative AI Engineer', 'Data Scientist', 'Applied AI Engineer'],
    isActive: true,
    sortOrder: 3,
    roadmapPhases: [
      {
        id: 'ai-p1',
        title: 'Phase 1: Python, Linear Algebra & Probability',
        duration: 'Weeks 1–3',
        topics: ['Python Vectorization with NumPy', 'Pandas Data Wrangling', 'Probability, Bayes Theorem & Distributions', 'Matrix Calculus & Gradient Descent'],
        deliverable: 'Exploratory Data Analysis & from-scratch Linear Regression in NumPy'
      },
      {
        id: 'ai-p2',
        title: 'Phase 2: Classical ML & Feature Engineering',
        duration: 'Weeks 4–6',
        topics: ['Regression, Logistic Regression & SVMs', 'Decision Trees, Random Forests & XGBoost', 'Cross-Validation, Bias-Variance & Hyperparameter Tuning', 'Evaluation Metrics (ROC-AUC, F1, Precision-Recall)'],
        deliverable: 'End-to-end churn/credit scoring pipeline with scikit-learn & SHAP'
      },
      {
        id: 'ai-p3',
        title: 'Phase 3: Deep Learning & Transformers',
        duration: 'Weeks 7–10',
        topics: ['PyTorch Tensors, Autograd & Training Loops', 'CNNs & Transfer Learning', 'Attention Mechanism & Transformer Architecture', 'Embeddings & Fine-Tuning (LoRA/PEFT)'],
        deliverable: 'Fine-tuned classifier or sequence model in PyTorch with experiment tracking'
      },
      {
        id: 'ai-p4',
        title: 'Phase 4: Generative AI, RAG & MLOps Deployment',
        duration: 'Weeks 11–14',
        topics: ['Prompt Engineering & Structured Outputs', 'Vector Databases (pgvector, FAISS) & Chunking', 'RAG Evaluation (Faithfulness, Recall)', 'FastAPI Inference Serving & Guardrails'],
        deliverable: 'Production RAG assistant with citation grounding & FastAPI backend'
      }
    ],
    skills: [
      { name: 'Python & NumPy/Pandas', category: 'Core', priority: 'Must-Have' },
      { name: 'Statistics, Probability & Linear Algebra', category: 'Core', priority: 'Must-Have' },
      { name: 'Supervised & Unsupervised ML Algorithms', category: 'Core', priority: 'Must-Have' },
      { name: 'Deep Learning & Transformer Fundamentals', category: 'Core', priority: 'Must-Have' },
      { name: 'RAG Architecture & Prompt Engineering', category: 'Core', priority: 'Must-Have' },
      { name: 'scikit-learn & XGBoost', category: 'Tools & Frameworks', priority: 'Must-Have' },
      { name: 'PyTorch', category: 'Tools & Frameworks', priority: 'Must-Have' },
      { name: 'pgvector / FAISS / LangChain', category: 'Tools & Frameworks', priority: 'Good-to-Have' },
      { name: 'FastAPI & Docker', category: 'Tools & Frameworks', priority: 'Good-to-Have' },
      { name: 'MLflow / Weights & Biases', category: 'Tools & Frameworks', priority: 'Good-to-Have' },
      { name: 'Translating Business Metrics to ML Loss', category: 'Aptitude & Soft Skills', priority: 'Must-Have' },
      { name: 'AI Safety & Hallucination Mitigation', category: 'Aptitude & Soft Skills', priority: 'Good-to-Have' }
    ],
    mockPrep: {
      codingFocus: 'Python data manipulation, implementing k-means/gradient descent without sklearn, SQL window functions, and medium DSA.',
      quizTopics: ['Bias-Variance Tradeoff & Regularization', 'Precision vs Recall & Imbalanced Data', 'Self-Attention & Positional Encoding', 'RAG Chunking & Hybrid Search', 'Gradient Vanishing & Normalization'],
      interviewQuestions: [
        {
          id: 'ai-q1',
          question: 'Explain the bias-variance tradeoff and how L1 vs L2 regularization affects model weights.',
          difficulty: 'Easy',
          keyPoints: ['High bias = underfitting; high variance = overfitting', 'L1 (Lasso) adds absolute weight penalty and produces sparse features', 'L2 (Ridge) shrinks weights smoothly toward zero and handles multicollinearity']
        },
        {
          id: 'ai-q2',
          question: 'Why is accuracy a poor metric for imbalanced classification (e.g., 1% fraud), and what should you use instead?',
          difficulty: 'Easy',
          keyPoints: ['A dummy majority-class model achieves 99% accuracy', 'Use Precision-Recall AUC, F1-score, or cost-weighted confusion matrix', 'Also consider threshold tuning and class weights / focal loss']
        },
        {
          id: 'ai-q3',
          question: 'Walk through how scaled dot-product self-attention works in a Transformer.',
          difficulty: 'Medium',
          keyPoints: ['Inputs are projected into Query (Q), Key (K), and Value (V) matrices', 'Scores = softmax(QK^T / sqrt(d_k)) * V', 'Scaling by sqrt(d_k) prevents large dot products from pushing softmax into tiny-gradient regions']
        },
        {
          id: 'ai-q4',
          question: 'How do you design a RAG system to minimize hallucinations and measure its quality?',
          difficulty: 'Medium',
          keyPoints: ['Use hybrid retrieval (semantic vector + BM25 keyword) and reranking', 'Enforce strict system prompt grounding with inline source citations', 'Evaluate retrieval recall@k and answer faithfulness/groundedness']
        },
        {
          id: 'ai-q5',
          question: 'Compare Random Forest (Bagging) vs Gradient Boosted Trees (XGBoost/LightGBM).',
          difficulty: 'Medium',
          keyPoints: ['Random Forest trains independent trees on bootstrapped samples to reduce variance', 'Boosting trains trees sequentially to correct residual errors and reduce bias', 'Boosting often achieves higher accuracy on tabular data but needs careful regularization']
        },
        {
          id: 'ai-q6',
          question: 'How does LoRA (Low-Rank Adaptation) enable efficient fine-tuning of large language models?',
          difficulty: 'Hard',
          keyPoints: ['Freezes pretrained weights W and injects trainable low-rank matrices A and B (W + BA)', 'Drastically reduces trainable parameters and GPU memory footprint', 'Zero inference latency overhead if adapters are merged back into W']
        }
      ],
      quizQuestions: [
        {
          id: 'ai-qz1',
          topic: 'Bias-Variance Tradeoff & Regularization',
          question: 'Which regularization technique tends to drive irrelevant feature weights to exact zero?',
          options: ['L2 (Ridge)', 'L1 (Lasso)', 'Dropout', 'Batch Normalization'],
          correctIndex: 1,
          explanation: 'L1 regularization uses the absolute value of weights, creating diamond-shaped constraint corners that produce exact zeros.'
        },
        {
          id: 'ai-qz2',
          topic: 'Self-Attention & Positional Encoding',
          question: 'Why does scaled dot-product attention divide QK^T by sqrt(d_k)?',
          options: ['To speed up matrix multiplication', 'To prevent softmax saturation and vanishing gradients', 'To reduce vocabulary size', 'To enforce causal masking'],
          correctIndex: 1,
          explanation: 'Large d_k increases dot-product variance, pushing softmax into flat regions with tiny gradients.'
        },
        {
          id: 'ai-qz3',
          topic: 'Precision vs Recall & Imbalanced Data',
          question: 'If missing a positive case (False Negative) is very costly, which metric should you prioritize?',
          options: ['Specificity', 'Precision', 'Recall', 'Accuracy'],
          correctIndex: 2,
          explanation: 'Recall = TP / (TP + FN) directly measures how many actual positives were caught.'
        }
      ]
    },
    projects: [
      {
        title: 'Enterprise Document Q&A with Hybrid RAG & Citations',
        difficulty: 'Intermediate',
        techStack: ['Python', 'FastAPI', 'pgvector', 'Gemini / OpenAI API'],
        description: 'Ingest PDFs with semantic chunking, hybrid BM25+vector search, and verified source citations.'
      },
      {
        title: 'Real-Time Fraud Detection Engine with Explainability',
        difficulty: 'Intermediate',
        techStack: ['XGBoost', 'scikit-learn', 'SHAP', 'FastAPI'],
        description: 'Train an imbalanced classifier with PR-AUC optimization and per-prediction SHAP explanations.'
      },
      {
        title: 'LoRA Fine-Tuned Domain Support Copilot',
        difficulty: 'Advanced',
        techStack: ['PyTorch', 'HuggingFace PEFT', 'Weights & Biases'],
        description: 'Fine-tune an open-weights LLM on synthetic instruction pairs and benchmark against base zero-shot.'
      }
    ],
    certifications: [
      'DeepLearning.AI Machine Learning Specialization',
      'AWS Certified Machine Learning – Specialty',
      'Google Cloud Professional Machine Learning Engineer'
    ]
  },
  {
    id: 'cloud-devops',
    slug: 'cloud-devops',
    title: 'Cloud Computing & DevOps Engineering',
    category: 'Cloud & Security',
    tagline: 'Automate infrastructure, orchestrate containers with Kubernetes, and build resilient CI/CD pipelines at scale.',
    avgCtcRange: '₹8 – 19 LPA',
    targetRoles: ['DevOps Engineer', 'Cloud Engineer', 'Site Reliability Engineer (SRE)', 'Platform Engineer'],
    isActive: true,
    sortOrder: 4,
    roadmapPhases: [
      {
        id: 'cd-p1',
        title: 'Phase 1: Linux Internals, Networking & Bash/Python',
        duration: 'Weeks 1–3',
        topics: ['Linux Processes, systemd & Permissions', 'TCP/IP, DNS, HTTP/TLS & Subnets (CIDR)', 'Shell Scripting & Python Automation', 'Git Branching & SSH Key Management'],
        deliverable: 'Automated server health & log-rotation toolkit in Bash/Python'
      },
      {
        id: 'cd-p2',
        title: 'Phase 2: Containers & CI/CD Automation',
        duration: 'Weeks 4–6',
        topics: ['Docker Multi-Stage Builds & Layer Caching', 'Docker Compose & Networking', 'GitHub Actions / Jenkins Pipelines', 'Artifact Registries & Secret Scanning'],
        deliverable: 'Zero-downtime CI/CD pipeline building & scanning multi-stage containers'
      },
      {
        id: 'cd-p3',
        title: 'Phase 3: Cloud Architecture (AWS / GCP) & Terraform',
        duration: 'Weeks 7–10',
        topics: ['IAM Least Privilege, VPCs, Subnets & Load Balancers', 'Compute (EC2/ECS/Cloud Run) & Managed DBs', 'Terraform State, Modules & Drift Detection', 'S3 / GCS Lifecycle & CDN'],
        deliverable: 'Reproducible 3-tier VPC + ECS/Cloud Run stack provisioned via Terraform'
      },
      {
        id: 'cd-p4',
        title: 'Phase 4: Kubernetes, Observability & SRE Practices',
        duration: 'Weeks 11–14',
        topics: ['Kubernetes Pods, Deployments, Services & Ingress', 'Helm Charts & HPA Autoscaling', 'Prometheus, Grafana & OpenTelemetry', 'SLIs, SLOs, Error Budgets & Incident Postmortems'],
        deliverable: 'Autoscaling K8s cluster with Prometheus/Grafana alerting dashboards'
      }
    ],
    skills: [
      { name: 'Linux Administration & Shell Scripting', category: 'Core', priority: 'Must-Have' },
      { name: 'Networking (DNS, TCP/IP, TLS, VPC)', category: 'Core', priority: 'Must-Have' },
      { name: 'CI/CD Pipeline Design', category: 'Core', priority: 'Must-Have' },
      { name: 'Infrastructure as Code (IaC)', category: 'Core', priority: 'Must-Have' },
      { name: 'SRE & Observability Fundamentals', category: 'Core', priority: 'Good-to-Have' },
      { name: 'Docker & Containerization', category: 'Tools & Frameworks', priority: 'Must-Have' },
      { name: 'Kubernetes & Helm', category: 'Tools & Frameworks', priority: 'Must-Have' },
      { name: 'AWS / GCP Core Services', category: 'Tools & Frameworks', priority: 'Must-Have' },
      { name: 'Terraform', category: 'Tools & Frameworks', priority: 'Must-Have' },
      { name: 'Prometheus & Grafana', category: 'Tools & Frameworks', priority: 'Good-to-Have' },
      { name: 'Incident Triage & Blameless Postmortems', category: 'Aptitude & Soft Skills', priority: 'Must-Have' },
      { name: 'Cross-Team Release Coordination', category: 'Aptitude & Soft Skills', priority: 'Good-to-Have' }
    ],
    mockPrep: {
      codingFocus: 'Bash/Python log parsing, Terraform HCL debugging, Kubernetes YAML troubleshooting (CrashLoopBackOff, ImagePullBackOff), and Linux diagnostics.',
      quizTopics: ['Docker Layers & Multi-Stage Builds', 'Kubernetes Pod Lifecycle & Services', 'VPC Subnets, NAT & Security Groups', 'Terraform Remote State & Locking', 'Blue-Green vs Canary Deployments'],
      interviewQuestions: [
        {
          id: 'cd-q1',
          question: 'A Kubernetes Pod is stuck in CrashLoopBackOff. Walk through your step-by-step debugging workflow.',
          difficulty: 'Medium',
          keyPoints: ['Run kubectl describe pod to inspect events and exit codes (e.g., 137 OOMKilled)', 'Check logs with kubectl logs --previous', 'Verify liveness/readiness probes, env vars/secrets, and resource limits']
        },
        {
          id: 'cd-q2',
          question: 'How do multi-stage Docker builds reduce image size and improve security?',
          difficulty: 'Easy',
          keyPoints: ['Separate build dependencies (compilers, SDKs) from the minimal runtime stage', 'Copy only compiled artifacts into distroless/alpine final image', 'Smaller attack surface and faster container pulls']
        },
        {
          id: 'cd-q3',
          question: 'How do you manage Terraform state safely in a team environment?',
          difficulty: 'Medium',
          keyPoints: ['Store state in encrypted remote backend (S3 + DynamoDB or GCS)', 'Enable state locking to prevent concurrent corruption', 'Use workspaces/separate state files per environment and avoid committing tfstate to Git']
        },
        {
          id: 'cd-q4',
          question: 'Compare Blue-Green deployment vs Canary deployment.',
          difficulty: 'Easy',
          keyPoints: ['Blue-Green maintains two identical environments and switches 100% traffic at the load balancer', 'Canary shifts a small percentage (e.g., 5%) of traffic first to monitor metrics', 'Canary reduces blast radius while Blue-Green offers instant full rollback']
        },
        {
          id: 'cd-q5',
          question: 'Explain the difference between a Kubernetes ClusterIP, NodePort, and LoadBalancer Service.',
          difficulty: 'Easy',
          keyPoints: ['ClusterIP exposes service only inside the cluster', 'NodePort opens a static port on every worker node', 'LoadBalancer provisions an external cloud LB forwarding to NodePorts/Pods']
        },
        {
          id: 'cd-q6',
          question: 'What are SLIs, SLOs, and Error Budgets, and how do they guide release velocity?',
          difficulty: 'Medium',
          keyPoints: ['SLI is the measured metric (e.g., 99.95% requests < 300ms); SLO is the target threshold', 'Error budget = 100% - SLO allowed unreliability', 'If error budget is exhausted, freeze risky feature deploys and prioritize reliability']
        }
      ],
      quizQuestions: [
        {
          id: 'cd-qz1',
          topic: 'Kubernetes Pod Lifecycle & Services',
          question: 'Which container exit code in Kubernetes typically indicates the container was killed due to exceeding its memory limit (OOMKilled)?',
          options: ['Exit Code 1', 'Exit Code 127', 'Exit Code 137', 'Exit Code 255'],
          correctIndex: 2,
          explanation: 'Exit code 137 corresponds to SIGKILL (128 + 9), commonly triggered by the Linux OOM killer.'
        },
        {
          id: 'cd-qz2',
          topic: 'Terraform Remote State & Locking',
          question: 'Which AWS service is paired with an S3 backend to provide Terraform state locking?',
          options: ['RDS', 'DynamoDB', 'SQS', 'Secrets Manager'],
          correctIndex: 1,
          explanation: 'DynamoDB provides atomic conditional writes used by Terraform for state locking.'
        },
        {
          id: 'cd-qz3',
          topic: 'Blue-Green vs Canary Deployments',
          question: 'Which deployment strategy gradually shifts 5% → 25% → 100% of production traffic to a new version?',
          options: ['Recreate', 'Blue-Green', 'Canary', 'Shadow'],
          correctIndex: 2,
          explanation: 'Canary releases incrementally route a small slice of live traffic before full rollout.'
        }
      ]
    },
    projects: [
      {
        title: 'Multi-Environment AWS/GCP Infra with Terraform & GitHub Actions',
        difficulty: 'Intermediate',
        techStack: ['Terraform', 'AWS/GCP', 'GitHub Actions', 'Docker'],
        description: 'Provision VPC, private subnets, container runtime, and automated PR plan/apply workflows.'
      },
      {
        title: 'Kubernetes Microservices with Canary Rollout & Grafana',
        difficulty: 'Advanced',
        techStack: ['Kubernetes', 'Helm', 'Prometheus', 'Grafana'],
        description: 'Deploy containerized APIs with HPA autoscaling, readiness probes, and SLO alert rules.'
      },
      {
        title: 'Automated Log Analyzer & Incident Alert Bot',
        difficulty: 'Beginner',
        techStack: ['Linux', 'Python', 'Docker', 'Webhook Alerts'],
        description: 'Parse Nginx/API logs for 5xx spikes and dispatch structured incident summaries.'
      }
    ],
    certifications: [
      'AWS Certified Solutions Architect – Associate',
      'Certified Kubernetes Administrator (CKA)',
      'HashiCorp Certified: Terraform Associate'
    ]
  },
  {
    id: 'cybersecurity',
    slug: 'cybersecurity',
    title: 'Cybersecurity & Ethical Hacking',
    category: 'Cloud & Security',
    tagline: 'Defend applications and networks through offensive penetration testing, OWASP security engineering, and SOC monitoring.',
    avgCtcRange: '₹7 – 18 LPA',
    targetRoles: ['Security Analyst (SOC)', 'Application Security Engineer', 'Penetration Tester', 'Cloud Security Engineer'],
    isActive: true,
    sortOrder: 5,
    roadmapPhases: [
      {
        id: 'cs-p1',
        title: 'Phase 1: Networking, OS Security & Cryptography',
        duration: 'Weeks 1–3',
        topics: ['TCP/IP, OSI Model & Packet Analysis', 'Linux Hardening & Windows Active Directory Basics', 'Symmetric/Asymmetric Encryption, Hashing & PKI', 'TLS Handshake & Certificates'],
        deliverable: 'Wireshark packet capture analysis report & hardened Linux VM'
      },
      {
        id: 'cs-p2',
        title: 'Phase 2: Web Application Security (OWASP Top 10)',
        duration: 'Weeks 4–7',
        topics: ['SQL Injection, XSS & SSRF', 'Broken Access Control (IDOR) & Auth Bypass', 'JWT Vulnerabilities & Session Management', 'Burp Suite Interception & Fuzzing'],
        deliverable: 'Complete OWASP Juice Shop / DVWA pentest report with remediations'
      },
      {
        id: 'cs-p3',
        title: 'Phase 3: Network Pentesting & Vulnerability Assessment',
        duration: 'Weeks 8–11',
        topics: ['Reconnaissance & Enumeration (Nmap, Gobuster)', 'Privilege Escalation (Linux/Windows)', 'Metasploit & Exploit Analysis (Controlled Labs)', 'CVSS Scoring & Patch Prioritization'],
        deliverable: 'Documented walkthrough of 5+ TryHackMe/HackTheBox machines'
      },
      {
        id: 'cs-p4',
        title: 'Phase 4: Blue Team, SIEM & DevSecOps',
        duration: 'Weeks 12–14',
        topics: ['SIEM Log Correlation & Threat Hunting', 'Incident Response Lifecycle (NIST)', 'SAST/DAST & Dependency Scanning in CI/CD', 'Cloud IAM Security Auditing'],
        deliverable: 'CI/CD DevSecOps pipeline + SIEM detection ruleset'
      }
    ],
    skills: [
      { name: 'Network Protocols & Packet Inspection', category: 'Core', priority: 'Must-Have' },
      { name: 'OWASP Top 10 & Secure Coding', category: 'Core', priority: 'Must-Have' },
      { name: 'Authentication, IAM & Cryptography', category: 'Core', priority: 'Must-Have' },
      { name: 'Threat Modeling & Risk Assessment', category: 'Core', priority: 'Good-to-Have' },
      { name: 'Incident Response & Forensics', category: 'Core', priority: 'Good-to-Have' },
      { name: 'Burp Suite & OWASP ZAP', category: 'Tools & Frameworks', priority: 'Must-Have' },
      { name: 'Nmap & Wireshark', category: 'Tools & Frameworks', priority: 'Must-Have' },
      { name: 'Python / Bash Scripting for Security', category: 'Tools & Frameworks', priority: 'Must-Have' },
      { name: 'Splunk / Wazuh SIEM', category: 'Tools & Frameworks', priority: 'Good-to-Have' },
      { name: 'Trivy / Semgrep (DevSecOps)', category: 'Tools & Frameworks', priority: 'Good-to-Have' },
      { name: 'Executive Vulnerability Reporting', category: 'Aptitude & Soft Skills', priority: 'Must-Have' },
      { name: 'Ethical Compliance & Responsible Disclosure', category: 'Aptitude & Soft Skills', priority: 'Must-Have' }
    ],
    mockPrep: {
      codingFocus: 'Python log/IOC parsers, identifying SQLi/IDOR/XSS flaws in code snippets, and analyzing HTTP/PCAP traces.',
      quizTopics: ['OWASP Top 10 Mitigations', 'Symmetric vs Asymmetric Crypto & TLS', 'RBAC vs ABAC & IDOR Prevention', 'TCP 3-Way Handshake & Firewall Rules', 'Incident Response Phases'],
      interviewQuestions: [
        {
          id: 'cs-q1',
          question: 'What is an IDOR (Insecure Direct Object Reference) vulnerability, and how do you fix it?',
          difficulty: 'Easy',
          keyPoints: ['Occurs when an API trusts a user-supplied ID without checking ownership/authorization', 'Fix by enforcing server-side authorization checks against the authenticated user/session', 'Use indirect references or RLS policies in addition to app-layer checks']
        },
        {
          id: 'cs-q2',
          question: 'Explain how parameterized queries prevent SQL Injection.',
          difficulty: 'Easy',
          keyPoints: ['Separates SQL command structure from user-supplied data parameters', 'Database engine treats parameter values strictly as literals, never executable SQL', 'Unlike string concatenation or weak blacklisting']
        },
        {
          id: 'cs-q3',
          question: 'Walk through the TLS 1.3 handshake and why asymmetric + symmetric encryption are both used.',
          difficulty: 'Medium',
          keyPoints: ['Asymmetric crypto (ECDHE/RSA) authenticates the server and safely exchanges/derives session keys', 'Symmetric crypto (AES-GCM/ChaCha20) encrypts bulk traffic efficiently', 'TLS 1.3 reduces handshake to 1-RTT with forward secrecy mandatory']
        },
        {
          id: 'cs-q4',
          question: 'How would you respond to a suspected credential compromise alert in a SOC?',
          difficulty: 'Medium',
          keyPoints: ['Contain: revoke active sessions/tokens and force password/MFA reset', 'Investigate: audit auth logs, IP geo-anomalies, and lateral access', 'Eradicate/Recover & document lessons learned']
        },
        {
          id: 'cs-q5',
          question: 'What is SSRF (Server-Side Request Forgery) and how do you defend against it in cloud environments?',
          difficulty: 'Hard',
          keyPoints: ['Attacker tricks server into making requests to internal metadata endpoints (169.254.169.254)', 'Mitigate with strict URL allowlists, disabling redirects, and blocking private IP ranges', 'Enforce IMDSv2 on AWS to require session tokens']
        },
        {
          id: 'cs-q6',
          question: 'What is the difference between encoding, encryption, and hashing?',
          difficulty: 'Easy',
          keyPoints: ['Encoding transforms format for transport (Base64) with no secrecy', 'Encryption provides confidentiality and is reversible with a key', 'Hashing is one-way deterministic digest used for integrity and password storage (with salt/Argon2)']
        }
      ],
      quizQuestions: [
        {
          id: 'cs-qz1',
          topic: 'OWASP Top 10 Mitigations',
          question: 'Which vulnerability allows an attacker to access another user’s record simply by changing ?invoiceId=101 to 102?',
          options: ['XSS', 'CSRF', 'IDOR (Broken Access Control)', 'Clickjacking'],
          correctIndex: 2,
          explanation: 'Insecure Direct Object Reference (IDOR) is a Broken Access Control flaw when ownership is not verified server-side.'
        },
        {
          id: 'cs-qz2',
          topic: 'Symmetric vs Asymmetric Crypto & TLS',
          question: 'Which algorithm family is best suited for storing user passwords in a database?',
          options: ['AES-256', 'MD5', 'Argon2id / bcrypt', 'RSA-2048'],
          correctIndex: 2,
          explanation: 'Slow, salted password hashing functions like Argon2id or bcrypt resist brute-force and rainbow table attacks.'
        },
        {
          id: 'cs-qz3',
          topic: 'Incident Response Phases',
          question: 'In NIST incident response, what immediately follows Detection & Analysis?',
          options: ['Preparation', 'Containment, Eradication & Recovery', 'Penetration Testing', 'Risk Acceptance'],
          correctIndex: 1,
          explanation: 'After detecting and analyzing an incident, teams contain, eradicate, and recover systems before post-incident review.'
        }
      ]
    },
    projects: [
      {
        title: 'Automated DevSecOps Scanner Pipeline',
        difficulty: 'Intermediate',
        techStack: ['GitHub Actions', 'Semgrep', 'Trivy', 'OWASP ZAP'],
        description: 'Integrate SAST, container vulnerability scanning, and DAST checks into PR gates.'
      },
      {
        title: 'Python Network Port & SSL/TLS Audit Tool',
        difficulty: 'Beginner',
        techStack: ['Python', 'Sockets', 'OpenSSL', 'JSON Reports'],
        description: 'Scan authorized targets for open ports, weak TLS ciphers, and expiring certificates.'
      },
      {
        title: 'Home Lab SIEM & Brute-Force Detection Rules',
        difficulty: 'Advanced',
        techStack: ['Wazuh / ELK', 'Linux Auditd', 'Python'],
        description: 'Ingest SSH/web logs and trigger automated correlation alerts for anomalous login bursts.'
      }
    ],
    certifications: [
      'CompTIA Security+ (SY0-701)',
      'eJPT (Junior Penetration Tester)',
      'ISC2 Certified in Cybersecurity (CC)'
    ]
  },
  {
    id: 'mobile-app-dev',
    slug: 'mobile-app-dev',
    title: 'Mobile App Development (Cross-Platform & Native)',
    category: 'Software & Engineering',
    tagline: 'Craft fluid 60fps mobile experiences for iOS and Android using React Native, Flutter, or native toolchains.',
    avgCtcRange: '₹7 – 18 LPA',
    targetRoles: ['React Native Developer', 'Flutter Developer', 'Android Engineer (Kotlin)', 'iOS Engineer (Swift)'],
    isActive: true,
    sortOrder: 6,
    roadmapPhases: [
      {
        id: 'mad-p1',
        title: 'Phase 1: Mobile UI Paradigms & Language Core',
        duration: 'Weeks 1–3',
        topics: ['TypeScript / Dart / Kotlin Fundamentals', 'Flexbox & Declarative Mobile Layouts', 'Responsive Safe Areas & Screen Densities', 'Component/Widget Lifecycle'],
        deliverable: 'Multi-screen responsive UI kit with dark/light theme support'
      },
      {
        id: 'mad-p2',
        title: 'Phase 2: Navigation, State & Local Persistence',
        duration: 'Weeks 4–7',
        topics: ['Stack, Tab & Deep-Link Navigation', 'State Management (Zustand / Riverpod / Bloc)', 'AsyncStorage / SQLite / Offline Caching', 'Form Handling & Optimistic Updates'],
        deliverable: 'Offline-first notes or habit tracker with local SQLite sync'
      },
      {
        id: 'mad-p3',
        title: 'Phase 3: Device APIs, Real-Time & Auth',
        duration: 'Weeks 8–11',
        topics: ['REST / Supabase Integration & Token Refresh', 'Push Notifications (FCM / APNs)', 'Camera, Biometrics & Location Permissions', 'Animations & Gesture Handling'],
        deliverable: 'Real-time chat & notification mobile app with biometric lock'
      },
      {
        id: 'mad-p4',
        title: 'Phase 4: Performance Profiling & Store Release',
        duration: 'Weeks 12–14',
        topics: ['FlatList/ListView Virtualization & Memory Leaks', 'Hermes / Skia Rendering Optimization', 'EAS Build / Play Store & App Store Signing', 'E2E Testing & Crashlytics'],
        deliverable: 'Signed release build (APK/AAB) with < 16ms frame times'
      }
    ],
    skills: [
      { name: 'Mobile Layout & Responsive Design', category: 'Core', priority: 'Must-Have' },
      { name: 'Navigation & Deep Linking', category: 'Core', priority: 'Must-Have' },
      { name: 'Offline Storage & Sync Patterns', category: 'Core', priority: 'Must-Have' },
      { name: 'REST API & Real-Time Subscriptions', category: 'Core', priority: 'Must-Have' },
      { name: 'Mobile Performance & Memory Profiling', category: 'Core', priority: 'Good-to-Have' },
      { name: 'React Native / Expo or Flutter', category: 'Tools & Frameworks', priority: 'Must-Have' },
      { name: 'TypeScript / Dart / Kotlin', category: 'Tools & Frameworks', priority: 'Must-Have' },
      { name: 'Firebase / Supabase Mobile SDK', category: 'Tools & Frameworks', priority: 'Good-to-Have' },
      { name: 'Native Modules & Push Notifications', category: 'Tools & Frameworks', priority: 'Good-to-Have' },
      { name: 'Detox / Maestro / Flutter Test', category: 'Tools & Frameworks', priority: 'Good-to-Have' },
      { name: 'UX Polish & Micro-Interaction Sense', category: 'Aptitude & Soft Skills', priority: 'Must-Have' },
      { name: 'App Store Compliance & Privacy Awareness', category: 'Aptitude & Soft Skills', priority: 'Good-to-Have' }
    ],
    mockPrep: {
      codingFocus: 'Building paginated infinite-scroll lists, debounced search inputs, offline queue synchronization, and JS/Dart async debugging.',
      quizTopics: ['List Virtualization & Key Props', 'React Native Bridge vs JSI / Flutter Skia', 'Secure Token Storage (Keychain/Keystore)', 'Push Notification Architecture', 'App Lifecycle (Foreground/Background)'],
      interviewQuestions: [
        {
          id: 'mad-q1',
          question: 'Why should you use FlatList/ListView.builder instead of a plain ScrollView for long lists?',
          difficulty: 'Easy',
          keyPoints: ['ScrollView renders all children eagerly, causing high memory usage and dropped frames', 'FlatList/ListView.builder virtualizes off-screen items and recycles views', 'Supports windowing, initialNumToRender, and smooth 60fps scrolling']
        },
        {
          id: 'mad-q2',
          question: 'Where should JWT refresh tokens be stored on mobile devices, and why not plain AsyncStorage?',
          difficulty: 'Medium',
          keyPoints: ['AsyncStorage / SharedPreferences is unencrypted plain storage', 'Use iOS Keychain or Android Keystore (via expo-secure-store / flutter_secure_storage)', 'Protects credentials against rooted device extraction and backups']
        },
        {
          id: 'mad-q3',
          question: 'Explain the architectural difference between React Native’s legacy Bridge and the New Architecture (JSI/Fabric).',
          difficulty: 'Hard',
          keyPoints: ['Legacy Bridge serialized JSON asynchronously across threads, creating bottlenecks', 'JSI allows synchronous direct C++ host-object calls between JS and native', 'Fabric & TurboModules enable lazy native loading and concurrent rendering']
        },
        {
          id: 'mad-q4',
          question: 'How do you design an offline-first mobile feature that syncs reliably when connectivity returns?',
          difficulty: 'Medium',
          keyPoints: ['Persist mutations in a local SQLite/MMKV outbox queue with timestamps/UUIDs', 'Listen to NetInfo connectivity changes and replay queued operations in order', 'Handle conflict resolution (last-write-wins or server version check) with idempotency keys']
        },
        {
          id: 'mad-q5',
          question: 'How do deep links and universal links work in iOS and Android?',
          difficulty: 'Medium',
          keyPoints: ['Custom URI schemes (myapp://) can collide and fail if app is uninstalled', 'Universal Links (iOS) and App Links (Android) use verified HTTPS domains (.well-known/apple-app-site-association & assetlinks.json)', 'Routes directly into specific app screens or falls back to web']
        },
        {
          id: 'mad-q6',
          question: 'What causes unnecessary re-renders or jank in mobile animations, and how do you fix them?',
          difficulty: 'Medium',
          keyPoints: ['Running animations on the JS thread causes dropped frames during heavy state updates', 'Offload animations to UI/native thread (Reanimated / useNativeDriver)', 'Memoize heavy list rows and stabilize callback references']
        }
      ],
      quizQuestions: [
        {
          id: 'mad-qz1',
          topic: 'Secure Token Storage (Keychain/Keystore)',
          question: 'Which storage mechanism should hold sensitive auth tokens on Android and iOS?',
          options: ['AsyncStorage', 'LocalStorage', 'Keystore / Keychain (SecureStore)', 'Plain JSON file'],
          correctIndex: 2,
          explanation: 'Android Keystore and iOS Keychain provide hardware-backed encrypted storage for tokens.'
        },
        {
          id: 'mad-qz2',
          topic: 'List Virtualization & Key Props',
          question: 'What happens when you render 2,000 complex cards inside a standard ScrollView?',
          options: ['Items are automatically virtualized', 'All 2,000 views mount at once, risking OOM/jank', 'It switches to native RecyclerView', 'Only 10 items render'],
          correctIndex: 1,
          explanation: 'ScrollView mounts every child immediately; virtualized lists only mount visible window items.'
        },
        {
          id: 'mad-qz3',
          topic: 'Push Notification Architecture',
          question: 'Which services deliver remote push notifications to Android and iOS devices?',
          options: ['WebSockets & SSE', 'FCM (Firebase Cloud Messaging) & APNs', 'SMTP & IMAP', 'GraphQL Subscriptions'],
          correctIndex: 1,
          explanation: 'Android relies on FCM and iOS relies on Apple Push Notification service (APNs) for background delivery.'
        }
      ]
    },
    projects: [
      {
        title: 'Campus Placement Companion Mobile App',
        difficulty: 'Intermediate',
        techStack: ['React Native / Expo', 'TypeScript', 'Supabase', 'Push Notifications'],
        description: 'Build drive alerts, application status tracker, and real-time mentor chat.'
      },
      {
        title: 'Offline-First Expense & Split Tracker',
        difficulty: 'Intermediate',
        techStack: ['Flutter / React Native', 'SQLite', 'Zustand / Riverpod'],
        description: 'Support offline receipt logging with automatic background sync and charts.'
      },
      {
        title: 'Biometric Vault & QR Attendance Scanner',
        difficulty: 'Beginner',
        techStack: ['Expo Camera', 'LocalAuthentication', 'SecureStore'],
        description: 'Authenticate via FaceID/Fingerprint and scan time-bound QR tokens.'
      }
    ],
    certifications: [
      'Meta React Native Specialization',
      'Google Associate Android Developer',
      'Flutter & Dart Complete Developer Certification'
    ]
  },
  {
    id: 'data-analytics-bi',
    slug: 'data-analytics-bi',
    title: 'Data Analytics & Business Intelligence',
    category: 'Data & AI',
    tagline: 'Transform raw operational data into executive insights using SQL, Python, Power BI, and statistical storytelling.',
    avgCtcRange: '₹6 – 14 LPA',
    targetRoles: ['Data Analyst', 'Business Intelligence Analyst', 'Product Analyst', 'Analytics Engineer'],
    isActive: true,
    sortOrder: 7,
    roadmapPhases: [
      {
        id: 'da-p1',
        title: 'Phase 1: Spreadsheet Modeling & Business Metrics',
        duration: 'Weeks 1–3',
        topics: ['Excel XLOOKUP, Pivot Tables & Power Query', 'KPI Frameworks (CAC, LTV, Retention, Churn)', 'Data Cleaning & Outlier Handling', 'Descriptive Statistics'],
        deliverable: 'Executive sales & cohort retention workbook in Excel'
      },
      {
        id: 'da-p2',
        title: 'Phase 2: Advanced SQL & Data Warehousing',
        duration: 'Weeks 4–7',
        topics: ['Joins, CTEs & Subqueries', 'Window Functions (ROW_NUMBER, RANK, LAG/LEAD)', 'Star Schema & Fact/Dimension Modeling', 'Query Optimization & Aggregations'],
        deliverable: 'Solved 50+ analytical SQL business case queries on PostgreSQL/BigQuery'
      },
      {
        id: 'da-p3',
        title: 'Phase 3: BI Dashboards (Power BI / Tableau)',
        duration: 'Weeks 8–10',
        topics: ['DAX Measures & Calculated Columns', 'Data Modeling & Cardinality', 'Interactive Drill-Throughs & Row-Level Security', 'Visual Storytelling Best Practices'],
        deliverable: 'Published multi-page Power BI / Tableau Executive Operations Dashboard'
      },
      {
        id: 'da-p4',
        title: 'Phase 4: Python Analytics, A/B Testing & Case Studies',
        duration: 'Weeks 11–14',
        topics: ['Pandas & Matplotlib/Seaborn Automation', 'Hypothesis Testing (t-test, chi-square, p-value)', 'A/B Test Sample Size & Guardrail Metrics', 'Product & Guesstimate Case Interviews'],
        deliverable: 'End-to-end A/B test evaluation notebook + business recommendation deck'
      }
    ],
    skills: [
      { name: 'Advanced SQL (CTEs & Window Functions)', category: 'Core', priority: 'Must-Have' },
      { name: 'Dimensional Data Modeling (Star Schema)', category: 'Core', priority: 'Must-Have' },
      { name: 'Hypothesis & A/B Testing Statistics', category: 'Core', priority: 'Must-Have' },
      { name: 'KPI Definition & Funnel Analysis', category: 'Core', priority: 'Must-Have' },
      { name: 'Power BI (DAX) / Tableau', category: 'Tools & Frameworks', priority: 'Must-Have' },
      { name: 'Excel & Power Query', category: 'Tools & Frameworks', priority: 'Must-Have' },
      { name: 'Python (Pandas & Seaborn)', category: 'Tools & Frameworks', priority: 'Good-to-Have' },
      { name: 'BigQuery / Snowflake', category: 'Tools & Frameworks', priority: 'Good-to-Have' },
      { name: 'Executive Data Storytelling', category: 'Aptitude & Soft Skills', priority: 'Must-Have' },
      { name: 'Structured Business Case Framing', category: 'Aptitude & Soft Skills', priority: 'Must-Have' }
    ],
    mockPrep: {
      codingFocus: 'SQL window functions (running totals, 7-day rolling averages, top-N per group, retention cohorts) and Pandas groupby/merge.',
      quizTopics: ['RANK vs DENSE_RANK vs ROW_NUMBER', 'Star Schema Fact vs Dimension Tables', 'p-Value & Type I/II Errors in A/B Tests', 'DAX Filter Context vs Row Context', 'LEFT JOIN vs INNER JOIN Edge Cases'],
      interviewQuestions: [
        {
          id: 'da-q1',
          question: 'Explain the difference between ROW_NUMBER(), RANK(), and DENSE_RANK() in SQL.',
          difficulty: 'Easy',
          keyPoints: ['ROW_NUMBER assigns unique sequential integers even for ties', 'RANK assigns the same rank to ties and skips subsequent numbers (1, 1, 3)', 'DENSE_RANK assigns the same rank to ties without gaps (1, 1, 2)']
        },
        {
          id: 'da-q2',
          question: 'How do you design an A/B test for a new checkout button, and what pitfalls do you watch for?',
          difficulty: 'Medium',
          keyPoints: ['Define primary metric (conversion rate) and guardrail metrics (latency, error rate)', 'Compute required sample size using baseline rate, MDE, power (80%), and alpha (0.05)', 'Watch for peeking, novelty effect, and sample ratio mismatch (SRM)']
        },
        {
          id: 'da-q3',
          question: 'In a Star Schema, what is the difference between a Fact table and a Dimension table?',
          difficulty: 'Easy',
          keyPoints: ['Fact tables store quantitative measurable events (orders, clicks) and foreign keys', 'Dimension tables store descriptive attributes (user, product, date) for slicing/filtering', 'Enables fast analytical aggregations and clean BI joins']
        },
        {
          id: 'da-q4',
          question: 'If a product’s daily active users dropped by 15% yesterday, how would you diagnose the root cause?',
          difficulty: 'Medium',
          keyPoints: ['Verify tracking/ETL pipeline health first to rule out instrumentation bugs', 'Segment drop by platform (iOS/Android/Web), geography, and user cohort', 'Correlate with recent app releases, outages, or marketing/seasonal shifts']
        },
        {
          id: 'da-q5',
          question: 'What is the difference between WHERE and HAVING in SQL?',
          difficulty: 'Easy',
          keyPoints: ['WHERE filters individual rows before GROUP BY aggregation', 'HAVING filters grouped results after GROUP BY aggregation', 'Using WHERE early reduces data scanned before grouping']
        },
        {
          id: 'da-q6',
          question: 'Explain Cohort Retention Analysis and how you compute Month-1 retention in SQL.',
          difficulty: 'Medium',
          keyPoints: ['Group users by their signup/first-purchase month (cohort)', 'Join subsequent activity dates and compute month difference', 'Divide active users in month N by total cohort size in month 0']
        }
      ],
      quizQuestions: [
        {
          id: 'da-qz1',
          topic: 'RANK vs DENSE_RANK vs ROW_NUMBER',
          question: 'For scores [100, 100, 90], what does DENSE_RANK() return?',
          options: ['1, 2, 3', '1, 1, 3', '1, 1, 2', '1, 2, 2'],
          correctIndex: 2,
          explanation: 'DENSE_RANK gives tied rows the same rank and does not skip the next rank number.'
        },
        {
          id: 'da-qz2',
          topic: 'p-Value & Type I/II Errors in A/B Tests',
          question: 'A Type I error (false positive) in an A/B test means:',
          options: ['Concluding there is an effect when none exists', 'Missing a real effect', 'Having too large a sample size', 'Using a 1-tailed test'],
          correctIndex: 0,
          explanation: 'Type I error (alpha) is rejecting the null hypothesis when it is actually true.'
        },
        {
          id: 'da-qz3',
          topic: 'LEFT JOIN vs INNER JOIN Edge Cases',
          question: 'What happens if you put a filter on the right-side table in the WHERE clause of a LEFT JOIN?',
          options: ['It preserves unmatched left rows', 'It effectively turns the LEFT JOIN into an INNER JOIN', 'It throws a syntax error', 'It duplicates rows'],
          correctIndex: 1,
          explanation: 'Filtering non-null right-table columns in WHERE discards NULL-padded unmatched left rows.'
        }
      ]
    },
    projects: [
      {
        title: 'SaaS Subscription Revenue & Churn BI Suite',
        difficulty: 'Intermediate',
        techStack: ['PostgreSQL', 'Power BI', 'DAX', 'Excel'],
        description: 'Compute MRR, net dollar retention, and cohort churn heatmaps with drill-down filters.'
      },
      {
        title: 'E-Commerce Funnel & A/B Experimentation Report',
        difficulty: 'Intermediate',
        techStack: ['Python', 'Pandas', 'SciPy', 'Seaborn'],
        description: 'Analyze checkout drop-offs and run statistical significance tests on UI variant experiments.'
      },
      {
        title: 'Supply Chain Delivery SLA Tracker',
        difficulty: 'Beginner',
        techStack: ['SQL', 'Tableau / Power BI'],
        description: 'Identify carrier bottlenecks, regional SLA breaches, and seasonal demand spikes.'
      }
    ],
    certifications: [
      'Microsoft Certified: Power BI Data Analyst Associate (PL-300)',
      'Google Data Analytics Professional Certificate',
      'Tableau Desktop Specialist'
    ]
  },
  {
    id: 'qa-sdet',
    slug: 'qa-sdet',
    title: 'Software Testing & QA Automation (SDET)',
    category: 'Software & Engineering',
    tagline: 'Engineer bulletproof quality gates through automated UI/API testing, CI integration, and performance benchmarking.',
    avgCtcRange: '₹6 – 15 LPA',
    targetRoles: ['SDET', 'QA Automation Engineer', 'Quality Engineer', 'Performance Test Engineer'],
    isActive: true,
    sortOrder: 8,
    roadmapPhases: [
      {
        id: 'qa-p1',
        title: 'Phase 1: Testing Fundamentals & Bug Lifecycle',
        duration: 'Weeks 1–2',
        topics: ['STLC & Test Pyramid', 'Boundary Value Analysis & Equivalence Partitioning', 'Test Plans, Traceability Matrix & Defect Triage', 'SQL Verification Queries'],
        deliverable: 'Comprehensive test plan & 40+ test cases for a web checkout flow'
      },
      {
        id: 'qa-p2',
        title: 'Phase 2: API Testing & Contract Validation',
        duration: 'Weeks 3–5',
        topics: ['HTTP Methods, Status Codes & Auth Flows', 'Postman Collections & Newman CLI', 'REST Assured / Playwright API Request Context', 'JSON Schema & Negative Testing'],
        deliverable: 'Automated API regression suite running in CI with schema assertions'
      },
      {
        id: 'qa-p3',
        title: 'Phase 3: UI Test Automation (Playwright / Selenium)',
        duration: 'Weeks 6–10',
        topics: ['Page Object Model (POM) Design Pattern', 'Auto-Waiting, Locators & Flakiness Elimination', 'Cross-Browser & Parallel Execution', 'Mocking Network Calls & Auth State Reuse'],
        deliverable: 'Modular Playwright/Selenium framework with HTML reports & screenshots'
      },
      {
        id: 'qa-p4',
        title: 'Phase 4: Performance Testing & CI/CD Quality Gates',
        duration: 'Weeks 11–14',
        topics: ['JMeter / k6 Load & Stress Testing', 'GitHub Actions Matrix Execution', 'Dockerized Test Grids', 'DSA Coding for SDET Rounds'],
        deliverable: 'k6 load test report + CI-integrated E2E & API test suite'
      }
    ],
    skills: [
      { name: 'Test Design (BVA, Equivalence, Risk-Based)', category: 'Core', priority: 'Must-Have' },
      { name: 'API & Contract Testing', category: 'Core', priority: 'Must-Have' },
      { name: 'Page Object Model & Test Architecture', category: 'Core', priority: 'Must-Have' },
      { name: 'SQL & Backend Data Verification', category: 'Core', priority: 'Must-Have' },
      { name: 'Playwright / Cypress / Selenium', category: 'Tools & Frameworks', priority: 'Must-Have' },
      { name: 'Java / TypeScript / Python', category: 'Tools & Frameworks', priority: 'Must-Have' },
      { name: 'Postman & REST Assured', category: 'Tools & Frameworks', priority: 'Must-Have' },
      { name: 'k6 / Apache JMeter', category: 'Tools & Frameworks', priority: 'Good-to-Have' },
      { name: 'GitHub Actions / Jenkins', category: 'Tools & Frameworks', priority: 'Good-to-Have' },
      { name: 'Clear Defect Reproduction & Communication', category: 'Aptitude & Soft Skills', priority: 'Must-Have' },
      { name: 'Edge-Case Thinking & Adversarial Mindset', category: 'Aptitude & Soft Skills', priority: 'Must-Have' }
    ],
    mockPrep: {
      codingFocus: 'String/array manipulation, parsing test logs/JSON payloads, writing clean POM selectors, and debugging flaky async tests.',
      quizTopics: ['Test Pyramid Ratios', 'Explicit vs Implicit Waits', 'Idempotency & HTTP Status Codes', 'Smoke vs Sanity vs Regression', 'Load vs Stress vs Spike Testing'],
      interviewQuestions: [
        {
          id: 'qa-q1',
          question: 'Why should you avoid hard sleeps (Thread.sleep / waitForTimeout) in UI automation?',
          difficulty: 'Easy',
          keyPoints: ['Slows down the entire test suite unnecessarily when elements load faster', 'Still flakes on slower CI machines if the fixed timeout is exceeded', 'Use explicit condition-based waits or Playwright auto-waiting locators']
        },
        {
          id: 'qa-q2',
          question: 'Explain the Test Pyramid and how you balance Unit, Integration/API, and E2E tests.',
          difficulty: 'Easy',
          keyPoints: ['Wide base of fast, isolated unit tests', 'Middle layer of API/integration tests verifying contracts and DB behavior', 'Thin top layer of critical-path E2E UI tests to minimize maintenance cost']
        },
        {
          id: 'qa-q3',
          question: 'How do you eliminate flakiness in an E2E test suite running in CI?',
          difficulty: 'Medium',
          keyPoints: ['Use stable data-testid attributes instead of brittle XPath/CSS chains', 'Isolate test data per worker/run so parallel tests do not collide', 'Wait on deterministic network responses/DOM states and capture trace/video on failure']
        },
        {
          id: 'qa-q4',
          question: 'What is the difference between Smoke Testing, Sanity Testing, and Regression Testing?',
          difficulty: 'Easy',
          keyPoints: ['Smoke: broad, shallow check that a new build’s critical paths work', 'Sanity: narrow check verifying a specific bug fix or feature change', 'Regression: comprehensive suite ensuring existing functionality remains intact']
        },
        {
          id: 'qa-q5',
          question: 'How do you design a Page Object Model (POM) framework?',
          difficulty: 'Medium',
          keyPoints: ['Encapsulate page locators and user actions inside dedicated page classes', 'Keep assertions inside test specs, not inside page objects', 'Improves readability and centralizes locator updates when UI changes']
        },
        {
          id: 'qa-q6',
          question: 'Contrast Load Testing, Stress Testing, and Soak (Endurance) Testing.',
          difficulty: 'Medium',
          keyPoints: ['Load testing measures behavior under expected peak traffic', 'Stress testing pushes beyond limits to find breaking points and recovery behavior', 'Soak testing runs sustained load over hours to uncover memory leaks or connection exhaustion']
        }
      ],
      quizQuestions: [
        {
          id: 'qa-qz1',
          topic: 'Test Pyramid Ratios',
          question: 'In the classic Test Pyramid, which layer should have the largest number of tests?',
          options: ['Manual Exploratory Tests', 'End-to-End UI Tests', 'Unit Tests', 'Stress Tests'],
          correctIndex: 2,
          explanation: 'Unit tests are fastest, cheapest, and most isolated, forming the broad base of the Test Pyramid.'
        },
        {
          id: 'qa-qz2',
          topic: 'Explicit vs Implicit Waits',
          question: 'Which locator strategy is most resilient to CSS styling refactors?',
          options: ['Deep XPath (/div[2]/span[1])', 'Tailwind utility class selector', 'data-testid / ARIA role locator', 'Absolute coordinates'],
          correctIndex: 2,
          explanation: 'Semantic ARIA roles and dedicated data-testid attributes decouple tests from layout/styling changes.'
        },
        {
          id: 'qa-qz3',
          topic: 'Load vs Stress vs Spike Testing',
          question: 'Which performance test specifically targets finding memory leaks over an extended duration?',
          options: ['Spike Test', 'Smoke Test', 'Soak / Endurance Test', 'Unit Test'],
          correctIndex: 2,
          explanation: 'Soak testing sustains normal/high load over hours to reveal gradual resource leaks.'
        }
      ]
    },
    projects: [
      {
        title: 'Playwright POM E2E & API Hybrid Framework',
        difficulty: 'Intermediate',
        techStack: ['Playwright', 'TypeScript', 'GitHub Actions', 'Allure Reports'],
        description: 'Automate login, role-based permissions, and API seeding with parallel CI execution.'
      },
      {
        title: 'REST Assured API Contract & Security Regression Suite',
        difficulty: 'Intermediate',
        techStack: ['Java', 'REST Assured', 'TestNG', 'JSON Schema'],
        description: 'Validate status codes, negative payloads, and schema contracts for a banking API.'
      },
      {
        title: 'k6 Load & Latency Benchmark Suite',
        difficulty: 'Beginner',
        techStack: ['k6', 'JavaScript', 'Thresholds'],
        description: 'Simulate 500 virtual users and enforce p95 < 300ms SLA thresholds in CI.'
      }
    ],
    certifications: [
      'ISTQB Certified Tester Foundation Level (CTFL)',
      'Microsoft Playwright / Automation Specialist',
      'Postman API Fundamentals Student Expert'
    ]
  },
  {
    id: 'ui-ux-product-design',
    slug: 'ui-ux-product-design',
    title: 'UI/UX & Product Design',
    category: 'Design & Product',
    tagline: 'Shape intuitive digital products through user research, design systems, Figma prototyping, and accessibility.',
    avgCtcRange: '₹6 – 16 LPA',
    targetRoles: ['UI/UX Designer', 'Product Designer', 'Interaction Designer', 'Design Systems Designer'],
    isActive: true,
    sortOrder: 9,
    roadmapPhases: [
      {
        id: 'ux-p1',
        title: 'Phase 1: Design Principles, Typography & Visual Hierarchy',
        duration: 'Weeks 1–3',
        topics: ['Grid Systems & 8pt Spacing', 'Color Theory & WCAG Contrast', 'Typography Pairing & Readability', 'Heuristics (Nielsen’s 10 Usability Heuristics)'],
        deliverable: '3-screen mobile UI redesign applying 8pt grid & WCAG AA contrast'
      },
      {
        id: 'ux-p2',
        title: 'Phase 2: UX Research, Flows & Information Architecture',
        duration: 'Weeks 4–6',
        topics: ['User Interviews & Survey Synthesis', 'Personas, Empathy Maps & Journey Maps', 'Information Architecture & User Flows', 'Low-Fidelity Wireframing'],
        deliverable: 'Complete UX research deck & clickable low-fi wireframe flow'
      },
      {
        id: 'ux-p3',
        title: 'Phase 3: Figma Mastery & Scalable Design Systems',
        duration: 'Weeks 7–10',
        topics: ['Auto Layout, Constraints & Responsive Frames', 'Components, Variants & Design Tokens', 'Interactive Prototyping & Micro-Interactions', 'Developer Handoff Specs'],
        deliverable: 'Reusable Figma Design System with variables, variants & interactive prototype'
      },
      {
        id: 'ux-p4',
        title: 'Phase 4: Usability Testing & Portfolio Case Studies',
        duration: 'Weeks 11–14',
        topics: ['Moderated & Unmoderated Usability Testing', 'Iterative Refinement from Metrics', 'Writing Impact-Driven Case Studies', 'Whiteboard Design Challenges'],
        deliverable: '2 end-to-end portfolio case studies with before/after usability metrics'
      }
    ],
    skills: [
      { name: 'User Research & Usability Testing', category: 'Core', priority: 'Must-Have' },
      { name: 'Wireframing & Information Architecture', category: 'Core', priority: 'Must-Have' },
      { name: 'Visual Hierarchy & Design Systems', category: 'Core', priority: 'Must-Have' },
      { name: 'Accessibility (WCAG 2.1 AA)', category: 'Core', priority: 'Must-Have' },
      { name: 'Interaction & Micro-Animation Design', category: 'Core', priority: 'Good-to-Have' },
      { name: 'Figma (Auto Layout, Variants, Variables)', category: 'Tools & Frameworks', priority: 'Must-Have' },
      { name: 'HTML/CSS & Tailwind Awareness', category: 'Tools & Frameworks', priority: 'Good-to-Have' },
      { name: 'Maze / Hotjar / FigJam', category: 'Tools & Frameworks', priority: 'Good-to-Have' },
      { name: 'Case Study Storytelling', category: 'Aptitude & Soft Skills', priority: 'Must-Have' },
      { name: 'Stakeholder Critique & Collaboration', category: 'Aptitude & Soft Skills', priority: 'Must-Have' }
    ],
    mockPrep: {
      codingFocus: 'Live whiteboard product design challenges (e.g., redesigning a campus shuttle app or accessible checkout), Figma component critique, and heuristic audits.',
      quizTopics: ['Nielsen’s 10 Usability Heuristics', 'WCAG Contrast & Touch Target Sizes', 'Design Tokens vs Hardcoded Styles', 'Quantitative vs Qualitative UX Research', 'Fitts’s Law & Hick’s Law'],
      interviewQuestions: [
        {
          id: 'ux-q1',
          question: 'Walk me through your end-to-end design process for a recent case study. What trade-offs did you make?',
          difficulty: 'Easy',
          keyPoints: ['Problem framing and user research insights', 'Exploration of multiple concepts and why the chosen solution won', 'Usability testing findings and measurable outcome']
        },
        {
          id: 'ux-q2',
          question: 'How do you ensure a complex dashboard remains accessible under WCAG 2.1 AA standards?',
          difficulty: 'Medium',
          keyPoints: ['Minimum 4.5:1 contrast for normal text and 3:1 for large text/UI icons', 'Never rely on color alone to convey status (pair with icons/labels)', 'Clear keyboard focus states, logical heading hierarchy, and >= 44x44px touch targets']
        },
        {
          id: 'ux-q3',
          question: 'Explain Fitts’s Law and Hick’s Law with practical mobile UI examples.',
          difficulty: 'Easy',
          keyPoints: ['Fitts’s Law: larger and closer targets are faster to tap (e.g., thumb-zone primary CTAs)', 'Hick’s Law: more choices increase decision time (e.g., progressive disclosure in onboarding)']
        },
        {
          id: 'ux-q4',
          question: 'How do you structure a Design System in Figma for smooth engineering handoff?',
          difficulty: 'Medium',
          keyPoints: ['Semantic design tokens/variables for colors, spacing, and typography', 'Consistent component variants (default, hover, disabled, error)', 'Document edge cases (long text truncation, empty states, loading skeletons)']
        },
        {
          id: 'ux-q5',
          question: 'When should you run qualitative usability testing vs quantitative A/B testing?',
          difficulty: 'Medium',
          keyPoints: ['Qualitative (5–8 users) reveals *why* users struggle and uncovers mental models early', 'Quantitative A/B testing measures *how much* impact a change has at statistical scale']
        },
        {
          id: 'ux-q6',
          question: 'How do you handle a stakeholder who insists on adding a cluttered feature that hurts UX?',
          difficulty: 'Medium',
          keyPoints: ['Understand the underlying business goal behind their request', 'Present user research evidence or quick prototypes showing friction', 'Propose a lighter alternative or staged experiment with clear success metrics']
        }
      ],
      quizQuestions: [
        {
          id: 'ux-qz1',
          topic: 'WCAG Contrast & Touch Target Sizes',
          question: 'What is the minimum WCAG 2.1 AA color contrast ratio for normal-sized body text?',
          options: ['2.5:1', '3.0:1', '4.5:1', '7.0:1'],
          correctIndex: 2,
          explanation: 'WCAG AA requires at least 4.5:1 for normal text and 3:1 for large text (18pt+ or 14pt+ bold).'
        },
        {
          id: 'ux-qz2',
          topic: 'Fitts’s Law & Hick’s Law',
          question: 'Reducing the number of top-level navigation options to speed up user decision-making applies which UX law?',
          options: ['Jakob’s Law', 'Hick’s Law', 'Miller’s Law', 'Parkinson’s Law'],
          correctIndex: 1,
          explanation: 'Hick’s Law states that decision time increases logarithmically with the number of choices.'
        },
        {
          id: 'ux-qz3',
          topic: 'Design Tokens vs Hardcoded Styles',
          question: 'Which Figma feature allows components to automatically resize and stack cleanly across screen widths?',
          options: ['Smart Animate', 'Auto Layout', 'Boolean Union', 'Slice Tool'],
          correctIndex: 1,
          explanation: 'Auto Layout defines dynamic padding, gap, and alignment rules similar to CSS Flexbox.'
        }
      ]
    },
    projects: [
      {
        title: 'Accessible Telehealth Booking & Triage App',
        difficulty: 'Intermediate',
        techStack: ['Figma', 'Design Tokens', 'Usability Testing'],
        description: 'Research patient pain points, design high-contrast flows, and validate with 6 usability tests.'
      },
      {
        title: 'Multi-Brand SaaS Design System in Figma',
        difficulty: 'Advanced',
        techStack: ['Figma Variables', 'Auto Layout', 'Component Variants'],
        description: 'Build semantic light/dark tokens and 30+ documented interactive components.'
      },
      {
        title: 'Campus Transit & Live Shuttle Redesign',
        difficulty: 'Beginner',
        techStack: ['FigJam', 'Figma Prototyping'],
        description: 'Streamline route lookup and live arrival alerts with thumb-friendly mobile navigation.'
      }
    ],
    certifications: [
      'Google UX Design Professional Certificate',
      'Interaction Design Foundation (IxDF) UI/UX Certification',
      'Deque Web Accessibility Fundamentals'
    ]
  },
  {
    id: 'embedded-iot',
    slug: 'embedded-iot',
    title: 'Embedded Systems & IoT',
    category: 'Core Hardware & Systems',
    tagline: 'Program microcontrollers, real-time operating systems, and connected edge-to-cloud IoT telemetry hardware.',
    avgCtcRange: '₹6 – 16 LPA',
    targetRoles: ['Embedded Firmware Engineer', 'IoT Systems Engineer', 'RTOS Developer', 'Hardware-Software Engineer'],
    isActive: true,
    sortOrder: 10,
    roadmapPhases: [
      {
        id: 'iot-p1',
        title: 'Phase 1: Embedded C, Memory & Bitwise Mastery',
        duration: 'Weeks 1–3',
        topics: ['Pointers, Struct Padding & Bitwise Operators', 'volatile, static, const & Memory-Mapped I/O', 'Linker Scripts & Startup Code Basics', 'GPIO, Timers & Interrupts (ISR)'],
        deliverable: 'Bare-metal register-level LED & button state machine in Embedded C'
      },
      {
        id: 'iot-p2',
        title: 'Phase 2: Communication Protocols & Sensors',
        duration: 'Weeks 4–7',
        topics: ['UART, SPI & I2C Timing & Pull-ups', 'ADC/DAC, PWM & DMA Transfers', 'Logic Analyzer & Oscilloscope Debugging', 'ESP32 / STM32 Peripheral Drivers'],
        deliverable: 'DMA-backed multi-sensor logger over I2C and SPI'
      },
      {
        id: 'iot-p3',
        title: 'Phase 3: RTOS & Low-Power Firmware',
        duration: 'Weeks 8–11',
        topics: ['FreeRTOS Tasks, Queues, Semaphores & Mutexes', 'Priority Inversion & Deadlock Avoidance', 'Sleep Modes & Battery Power Budgeting', 'Watchdog Timers & Bootloaders'],
        deliverable: 'Multi-task FreeRTOS node with deterministic sensor sampling & sleep cycles'
      },
      {
        id: 'iot-p4',
        title: 'Phase 4: IoT Connectivity, MQTT & Edge Security',
        duration: 'Weeks 12–14',
        topics: ['MQTT Brokers, QoS Levels & CoAP', 'BLE / Wi-Fi Provisioning & OTA Updates', 'TLS on Microcontrollers & Secure Boot', 'Cloud Telemetry Dashboard Integration'],
        deliverable: 'End-to-end ESP32/STM32 IoT node streaming TLS-secured MQTT to cloud'
      }
    ],
    skills: [
      { name: 'Embedded C & C++', category: 'Core', priority: 'Must-Have' },
      { name: 'Microcontroller Architecture (ARM Cortex-M / ESP32)', category: 'Core', priority: 'Must-Have' },
      { name: 'Communication Protocols (UART, SPI, I2C, CAN)', category: 'Core', priority: 'Must-Have' },
      { name: 'Interrupts, Timers & DMA', category: 'Core', priority: 'Must-Have' },
      { name: 'FreeRTOS & Concurrency', category: 'Core', priority: 'Must-Have' },
      { name: 'STM32CubeIDE / ESP-IDF', category: 'Tools & Frameworks', priority: 'Must-Have' },
      { name: 'MQTT & BLE Networking', category: 'Tools & Frameworks', priority: 'Good-to-Have' },
      { name: 'Logic Analyzer / Oscilloscope / JTAG', category: 'Tools & Frameworks', priority: 'Good-to-Have' },
      { name: 'Git & CMake', category: 'Tools & Frameworks', priority: 'Good-to-Have' },
      { name: 'Hardware-Firmware Co-Debugging', category: 'Aptitude & Soft Skills', priority: 'Must-Have' },
      { name: 'Technical Datasheet Interpretation', category: 'Aptitude & Soft Skills', priority: 'Must-Have' }
    ],
    mockPrep: {
      codingFocus: 'Bitwise manipulation (set/clear/toggle/count bits), circular ring buffers in C, ISR-safe queues, and pointer arithmetic.',
      quizTopics: ['volatile Keyword & Compiler Optimization', 'SPI vs I2C vs UART Trade-offs', 'FreeRTOS Mutex vs Binary Semaphore', 'Priority Inversion & Inheritance', 'MQTT QoS 0, 1, 2'],
      interviewQuestions: [
        {
          id: 'iot-q1',
          question: 'Why is the volatile keyword critical in Embedded C, and give two scenarios where it is required.',
          difficulty: 'Easy',
          keyPoints: ['Prevents the compiler from caching a variable in a CPU register across reads', 'Required for memory-mapped hardware peripheral registers', 'Required for global flags shared between an ISR and main loop']
        },
        {
          id: 'iot-q2',
          question: 'Compare UART, SPI, and I2C in terms of wires, speed, addressing, and duplex mode.',
          difficulty: 'Easy',
          keyPoints: ['UART: 2 wires (TX/RX), async, point-to-point, full-duplex', 'SPI: 4+ wires (MOSI/MISO/SCLK/CS), fastest, full-duplex, chip-select per slave', 'I2C: 2 wires (SDA/SCL) with pull-ups, half-duplex, 7/10-bit addressing']
        },
        {
          id: 'iot-q3',
          question: 'What is priority inversion in an RTOS, and how does a mutex solve it?',
          difficulty: 'Medium',
          keyPoints: ['Occurs when a low-priority task holds a resource needed by a high-priority task while a medium-priority task preempts it', 'Mutexes support priority inheritance, temporarily boosting the holder to the waiter’s priority', 'Binary semaphores do not have ownership or priority inheritance']
        },
        {
          id: 'iot-q4',
          question: 'Why should Interrupt Service Routines (ISRs) be kept short and never call blocking functions?',
          difficulty: 'Easy',
          keyPoints: ['Long ISRs starve lower-priority interrupts and break real-time deadlines', 'Blocking calls inside an ISR can deadlock the scheduler', 'Defer heavy processing to a task via an ISR-safe queue or semaphore']
        },
        {
          id: 'iot-q5',
          question: 'Explain MQTT QoS levels 0, 1, and 2 and when to use each on battery-powered IoT nodes.',
          difficulty: 'Medium',
          keyPoints: ['QoS 0: At most once (fire-and-forget, lowest power/overhead)', 'QoS 1: At least once (PUBACK, good for telemetry with idempotent backend)', 'QoS 2: Exactly once (4-step handshake, highest overhead for critical commands)']
        },
        {
          id: 'iot-q6',
          question: 'How does DMA (Direct Memory Access) improve microcontroller efficiency?',
          difficulty: 'Medium',
          keyPoints: ['Transfers data directly between peripherals (ADC/SPI/UART) and RAM without CPU intervention', 'Frees CPU cycles for signal processing or entering low-power sleep', 'Triggers a single interrupt when a buffer transfer completes']
        }
      ],
      quizQuestions: [
        {
          id: 'iot-qz1',
          topic: 'SPI vs I2C vs UART Trade-offs',
          question: 'Which protocol requires external pull-up resistors on its open-drain lines?',
          options: ['SPI', 'I2C', 'RS-485', 'LVDS'],
          correctIndex: 1,
          explanation: 'I2C uses open-drain SDA and SCL lines that require pull-up resistors to return high.'
        },
        {
          id: 'iot-qz2',
          topic: 'FreeRTOS Mutex vs Binary Semaphore',
          question: 'Which RTOS synchronization primitive supports priority inheritance?',
          options: ['Counting Semaphore', 'Mutex', 'Event Group', 'Spinlock'],
          correctIndex: 1,
          explanation: 'Mutexes track task ownership and elevate the holder’s priority to prevent priority inversion.'
        },
        {
          id: 'iot-qz3',
          topic: 'volatile Keyword & Compiler Optimization',
          question: 'What bug occurs if an ISR updates a flag read inside a while(!flag) loop without volatile?',
          options: ['Stack overflow', 'Compiler may hoist/cache the read and loop forever', 'Bus fault', 'Watchdog reset'],
          correctIndex: 1,
          explanation: 'Without volatile, the compiler assumes the loop does not modify flag and caches its initial register value.'
        }
      ]
    },
    projects: [
      {
        title: 'Smart Energy & Predictive Maintenance IoT Node',
        difficulty: 'Intermediate',
        techStack: ['ESP32 / STM32', 'FreeRTOS', 'MQTT (TLS)', 'InfluxDB'],
        description: 'Sample current/vibration sensors via DMA, run FFT/thresholding on-device, and publish MQTT alerts.'
      },
      {
        title: 'Custom Ring-Buffer UART & Bootloader Firmware',
        difficulty: 'Advanced',
        techStack: ['Embedded C', 'STM32', 'CRC32', 'Flash IAP'],
        description: 'Implement interrupt-driven UART bootloader with CRC-verified firmware updates.'
      },
      {
        title: 'BLE Environmental Beacon with Deep-Sleep Profiling',
        difficulty: 'Beginner',
        techStack: ['ESP-IDF', 'BLE GATT', 'I2C BME280'],
        description: 'Optimize wake/sleep duty cycles to achieve multi-month coin-cell battery estimates.'
      }
    ],
    certifications: [
      'Arm Accredited MCU Engineer (AAME)',
      'AWS IoT Core Specialty / Foundational Training',
      'Coursera Embedded Systems & FreeRTOS Specialization'
    ]
  },
  {
    id: 'vlsi-core-electronics',
    slug: 'vlsi-core-electronics',
    title: 'VLSI & Core Electronics',
    category: 'Core Hardware & Systems',
    tagline: 'Design digital ASICs, RTL architectures, and verified SoCs using Verilog, SystemVerilog, and timing analysis.',
    avgCtcRange: '₹9 – 24 LPA',
    targetRoles: ['RTL Design Engineer', 'Design Verification (DV) Engineer', 'Physical Design Engineer', 'STA Engineer'],
    isActive: true,
    sortOrder: 11,
    roadmapPhases: [
      {
        id: 'vlsi-p1',
        title: 'Phase 1: Digital Logic, CMOS & Computer Architecture',
        duration: 'Weeks 1–3',
        topics: ['Combinational & Sequential Logic (FSMs)', 'CMOS Inverter, Setup/Hold & Propagation Delay', 'Pipelining, Hazards & Cache Architecture', 'Clocking & Reset Strategies'],
        deliverable: 'Designed synchronous/asynchronous FSMs & timing diagrams'
      },
      {
        id: 'vlsi-p2',
        title: 'Phase 2: RTL Design with Verilog & SystemVerilog',
        duration: 'Weeks 4–7',
        topics: ['Synthesizable Verilog (Blocking vs Non-Blocking)', 'Latch Inference Prevention', 'Parameterized Modules, FIFOs & Arbiters', 'AXI4-Lite / APB Bus Protocols'],
        deliverable: 'Synthesizable parameterized Synchronous & Async FIFO + Round-Robin Arbiter'
      },
      {
        id: 'vlsi-p3',
        title: 'Phase 3: Verification, UVM & Static Timing Analysis',
        duration: 'Weeks 8–11',
        topics: ['SystemVerilog OOP, Randomization & Assertions (SVA)', 'UVM Architecture (Driver, Monitor, Scoreboard)', 'STA: Setup/Hold Equations, Clock Skew & Jitter', 'Clock Domain Crossing (CDC) & 2-FF Synchronizers'],
        deliverable: 'SystemVerilog/UVM testbench achieving >95% functional coverage on FIFO/UART'
      },
      {
        id: 'vlsi-p4',
        title: 'Phase 4: Synthesis, Physical Design & Scripting',
        duration: 'Weeks 12–14',
        topics: ['RTL-to-GDSII Flow (Floorplan, Placement, CTS, Routing)', 'Power Optimization (Clock Gating, Multi-Vt)', 'Tcl & Python Automation for EDA Logs', 'FPGA Prototyping (Vivado / OpenLane)'],
        deliverable: 'Synthesized & timing-closed RISC-V / UART IP block on OpenLane or Vivado'
      }
    ],
    skills: [
      { name: 'Digital Design & FSM Architecture', category: 'Core', priority: 'Must-Have' },
      { name: 'CMOS & Static Timing Analysis (Setup/Hold)', category: 'Core', priority: 'Must-Have' },
      { name: 'Clock Domain Crossing (CDC) & Metastability', category: 'Core', priority: 'Must-Have' },
      { name: 'AMBA Protocols (APB / AHB / AXI)', category: 'Core', priority: 'Good-to-Have' },
      { name: 'Verilog & SystemVerilog', category: 'Tools & Frameworks', priority: 'Must-Have' },
      { name: 'UVM Verification & SVA', category: 'Tools & Frameworks', priority: 'Good-to-Have' },
      { name: 'Xilinx Vivado / OpenLane / Questa', category: 'Tools & Frameworks', priority: 'Good-to-Have' },
      { name: 'Tcl / Python Scripting', category: 'Tools & Frameworks', priority: 'Good-to-Have' },
      { name: 'Waveform Debugging & Analytical Rigor', category: 'Aptitude & Soft Skills', priority: 'Must-Have' },
      { name: 'Clean Documentation of Timing Constraints', category: 'Aptitude & Soft Skills', priority: 'Good-to-Have' }
    ],
    mockPrep: {
      codingFocus: 'Synthesizable Verilog (sequence detectors, async FIFO, clock dividers), STA setup/hold slack math, and SystemVerilog constraint problems.',
      quizTopics: ['Blocking (=) vs Non-Blocking (<=)', 'Setup vs Hold Time Equations', 'Metastability & CDC Synchronizers', 'Mealy vs Moore FSMs', 'Clock Gating & Power'],
      interviewQuestions: [
        {
          id: 'vlsi-q1',
          question: 'Explain setup time and hold time. How does clock frequency affect setup vs hold violations?',
          difficulty: 'Medium',
          keyPoints: ['Setup: data must be stable before clock edge; Hold: data must remain stable after clock edge', 'Setup depends on clock period (T_clk >= T_cq + T_comb + T_setup - T_skew)', 'Hold is independent of clock frequency and cannot be fixed by slowing the clock']
        },
        {
          id: 'vlsi-q2',
          question: 'What is the difference between blocking (=) and non-blocking (<=) assignments in Verilog?',
          difficulty: 'Easy',
          keyPoints: ['Blocking executes sequentially in order; use in combinational always @(*) blocks', 'Non-blocking schedules RHS evaluation and updates LHS at end of time step; use in sequential always @(posedge clk)', 'Mixing them incorrectly causes simulation-synthesis mismatches and race conditions']
        },
        {
          id: 'vlsi-q3',
          question: 'How do you safely transfer multi-bit data across two asynchronous clock domains (CDC)?',
          difficulty: 'Hard',
          keyPoints: ['Single-bit signals use a 2-flop synchronizer to reduce metastability', 'Multi-bit buses cannot use independent 2-FF synchronizers due to skew', 'Use Gray-coded pointers in an Async FIFO or handshake/mux-synchronizer']
        },
        {
          id: 'vlsi-q4',
          question: 'How does unintentional latch inference happen in Verilog, and how do you prevent it?',
          difficulty: 'Easy',
          keyPoints: ['Occurs in combinational blocks when a signal is not assigned in all branches (missing else/default)', 'Prevent by assigning default values at the top of always @(*) and covering all case branches']
        },
        {
          id: 'vlsi-q5',
          question: 'Compare Mealy and Moore state machines in terms of output timing and state count.',
          difficulty: 'Easy',
          keyPoints: ['Moore outputs depend only on current state (glitch-free, 1-cycle latency)', 'Mealy outputs depend on current state and inputs (faster response, fewer states, can pass input glitches)']
        },
        {
          id: 'vlsi-q6',
          question: 'Why does an Asynchronous FIFO convert binary pointers to Gray code before synchronizing?',
          difficulty: 'Hard',
          keyPoints: ['In binary, multiple bits can change simultaneously (e.g., 0111 -> 1000), risking invalid intermediate states across clock domains', 'Gray code changes only 1 bit between consecutive values', 'Guarantees synchronized pointer is either old or new, never corrupted']
        }
      ],
      quizQuestions: [
        {
          id: 'vlsi-qz1',
          topic: 'Setup vs Hold Time Equations',
          question: 'Which timing violation CANNOT be fixed by reducing the clock frequency?',
          options: ['Setup Violation', 'Hold Violation', 'Max Transition Violation', 'Latency Violation'],
          correctIndex: 1,
          explanation: 'Hold time is checked on the same active clock edge and is independent of clock period.'
        },
        {
          id: 'vlsi-qz2',
          topic: 'Blocking (=) vs Non-Blocking (<=)',
          question: 'Which assignment operator should be used for sequential flip-flop logic in always @(posedge clk)?',
          options: ['Blocking (=)', 'Non-blocking (<=)', 'Continuous assign', 'Force/release'],
          correctIndex: 1,
          explanation: 'Non-blocking (<=) models parallel register updates cleanly without simulation race conditions.'
        },
        {
          id: 'vlsi-qz3',
          topic: 'Metastability & CDC Synchronizers',
          question: 'Why are pointers Gray-coded in an Asynchronous FIFO?',
          options: ['To save flip-flop area', 'So only 1 bit changes per increment across clock domains', 'To double clock speed', 'To eliminate reset logic'],
          correctIndex: 1,
          explanation: 'Single-bit transitions prevent multi-bit skew corruption when crossing asynchronous clock domains.'
        }
      ]
    },
    projects: [
      {
        title: 'Parameterized Asynchronous FIFO with Gray-Code CDC',
        difficulty: 'Intermediate',
        techStack: ['Verilog', 'SystemVerilog', 'SVA', 'GTKWave'],
        description: 'Design full/empty flag generation across independent read/write clocks with assertion checks.'
      },
      {
        title: '5-Stage Pipelined RISC-V (RV32I) Core',
        difficulty: 'Advanced',
        techStack: ['SystemVerilog', 'Hazard Forwarding', 'Vivado / Verilator'],
        description: 'Implement ALU, forwarding unit, stall logic, and verify with assembly test programs.'
      },
      {
        title: 'AXI4-Lite UART Controller with UVM Testbench',
        difficulty: 'Intermediate',
        techStack: ['SystemVerilog', 'UVM', 'Functional Coverage'],
        description: 'Build TX/RX UART IP with baud generator and randomized UVM scoreboard verification.'
      }
    ],
    certifications: [
      'NPTEL VLSI Design / Digital System Design Certification',
      'Arm Education SoC Design Fundamentals',
      'Maven Silicon / Accellera SystemVerilog & UVM Fundamentals'
    ]
  },
  {
    id: 'core-mechanical-cad-robotics',
    slug: 'core-mechanical-cad-robotics',
    title: 'Core Mechanical, CAD & Robotics',
    category: 'Core Hardware & Systems',
    tagline: 'Bridge classical mechanical engineering, 3D CAD/FEA simulation, and autonomous ROS2 robotics systems.',
    avgCtcRange: '₹5 – 14 LPA',
    targetRoles: ['Mechanical Design Engineer', 'CAD/CAE Engineer', 'Robotics Engineer', 'Mechatronics Engineer'],
    isActive: true,
    sortOrder: 12,
    roadmapPhases: [
      {
        id: 'mech-p1',
        title: 'Phase 1: Engineering Mechanics, GD&T & Materials',
        duration: 'Weeks 1–3',
        topics: ['Statics, Strength of Materials & Stress-Strain', 'GD&T Symbols, Datums & Tolerance Stack-ups', 'Design for Manufacturing (DFM/DFA)', 'Material Selection (Al 6061, Steel, Polymers)'],
        deliverable: 'GD&T annotated manufacturing drawing package for a bracket assembly'
      },
      {
        id: 'mech-p2',
        title: 'Phase 2: 3D Parametric CAD & Assembly Modeling',
        duration: 'Weeks 4–7',
        topics: ['Sketch Constraints, Lofts, Sweeps & Sheet Metal', 'Top-Down Assembly & Motion Studies', 'Gear Trains, Bearings & Fastener Selection', 'Bill of Materials (BOM) Generation'],
        deliverable: 'Full parametric 3D robotic gripper or gearbox assembly in SolidWorks/Fusion 360'
      },
      {
        id: 'mech-p3',
        title: 'Phase 3: FEA / CFD Simulation & Optimization',
        duration: 'Weeks 8–10',
        topics: ['Meshing Convergence & Boundary Conditions', 'Static Structural, Modal & Thermal FEA', 'Factor of Safety & Topology Optimization', 'Validating Hand Calculations vs FEA'],
        deliverable: 'ANSYS structural optimization report reducing mass by 20% while keeping FoS > 2'
      },
      {
        id: 'mech-p4',
        title: 'Phase 4: Robotics Kinematics, Controls & ROS2',
        duration: 'Weeks 11–14',
        topics: ['Forward & Inverse Kinematics (DH Parameters)', 'PID Control Loops & Actuator Sizing', 'ROS2 Nodes, URDF & Gazebo Simulation', 'SLAM & Path Planning Basics'],
        deliverable: 'Simulated 6-DOF arm or mobile AMR in ROS2 + Gazebo with PID control'
      }
    ],
    skills: [
      { name: 'Strength of Materials & Machine Design', category: 'Core', priority: 'Must-Have' },
      { name: 'GD&T & Engineering Drawings', category: 'Core', priority: 'Must-Have' },
      { name: 'Finite Element Analysis (FEA) Fundamentals', category: 'Core', priority: 'Must-Have' },
      { name: 'Robotics Kinematics & PID Control', category: 'Core', priority: 'Good-to-Have' },
      { name: 'SolidWorks / Fusion 360 / CATIA', category: 'Tools & Frameworks', priority: 'Must-Have' },
      { name: 'ANSYS Mechanical / SimScale', category: 'Tools & Frameworks', priority: 'Must-Have' },
      { name: 'ROS2 & Gazebo', category: 'Tools & Frameworks', priority: 'Good-to-Have' },
      { name: 'MATLAB / Python (Control & Kinematics)', category: 'Tools & Frameworks', priority: 'Good-to-Have' },
      { name: 'Design Review & Trade-off Justification', category: 'Aptitude & Soft Skills', priority: 'Must-Have' },
      { name: 'Shop-Floor DFM Collaboration', category: 'Aptitude & Soft Skills', priority: 'Good-to-Have' }
    ],
    mockPrep: {
      codingFocus: 'Cantilever/beam bending & Factor of Safety hand calculations, GD&T tolerance stack-up problems, and Python/MATLAB PID or kinematics scripts.',
      quizTopics: ['Von Mises Stress & Yield Criteria', 'GD&T Positional vs Profile Tolerance', 'Mesh Convergence in FEA', 'PID Proportional/Integral/Derivative Terms', 'DFM for CNC vs Injection Molding'],
      interviewQuestions: [
        {
          id: 'mech-q1',
          question: 'What is Von Mises stress, and why is it used for ductile materials?',
          difficulty: 'Easy',
          keyPoints: ['Distortion energy failure theory combining principal stresses into an equivalent uniaxial stress', 'Predicts yielding when Von Mises stress >= material yield strength', 'Accurate for ductile metals like steel and aluminum']
        },
        {
          id: 'mech-q2',
          question: 'How do you verify that your FEA simulation results are accurate and not mesh-dependent?',
          difficulty: 'Medium',
          keyPoints: ['Perform a mesh convergence study by refining mesh until stress/deflection stabilizes (<2% change)', 'Check boundary conditions, constraints, and avoid artificial stress singularities at sharp corners', 'Sanity-check total reaction forces and simplified hand calculations']
        },
        {
          id: 'mech-q3',
          question: 'Explain GD&T Maximum Material Condition (MMC) and why it is useful on manufacturing drawings.',
          difficulty: 'Medium',
          keyPoints: ['MMC is the condition where a feature contains the maximum amount of material (smallest hole, largest shaft)', 'Allows bonus tolerance as the feature departs from MMC toward LMC', 'Reduces scrap rate while guaranteeing assembly fit with mating parts']
        },
        {
          id: 'mech-q4',
          question: 'Describe the role of P, I, and D terms in a PID controller for a robotic joint.',
          difficulty: 'Easy',
          keyPoints: ['Proportional (P) reacts to current error; high Kp speeds response but causes overshoot', 'Integral (I) eliminates steady-state error over time', 'Derivative (D) damps oscillations by reacting to rate of error change']
        },
        {
          id: 'mech-q5',
          question: 'What DFM guidelines do you follow when designing a part for 3-axis CNC machining?',
          difficulty: 'Medium',
          keyPoints: ['Add internal corner fillets matching standard end-mill radii', 'Avoid overly deep, narrow pockets (>4x tool diameter)', 'Minimize setups by keeping features accessible from minimal orthogonal faces']
        },
        {
          id: 'mech-q6',
          question: 'Compare Forward Kinematics vs Inverse Kinematics for a 6-DOF robotic manipulator.',
          difficulty: 'Medium',
          keyPoints: ['Forward Kinematics computes end-effector pose from given joint angles (unique solution)', 'Inverse Kinematics computes required joint angles for a target pose (may have multiple or no solutions)', 'IK often solved analytically or numerically via Jacobian']
        }
      ],
      quizQuestions: [
        {
          id: 'mech-qz1',
          topic: 'Von Mises Stress & Yield Criteria',
          question: 'Which failure theory is standard for predicting yielding in ductile metals under multiaxial loading?',
          options: ['Maximum Principal Stress (Rankine)', 'Von Mises (Distortion Energy)', 'Mohr-Coulomb', 'Euler Buckling'],
          correctIndex: 1,
          explanation: 'Von Mises (Distortion Energy Theory) best predicts yielding of ductile materials.'
        },
        {
          id: 'mech-qz2',
          topic: 'PID Proportional/Integral/Derivative Terms',
          question: 'Which PID term specifically eliminates persistent steady-state offset?',
          options: ['Proportional', 'Integral', 'Derivative', 'Feedforward'],
          correctIndex: 1,
          explanation: 'The Integral term accumulates residual error over time to drive steady-state error to zero.'
        },
        {
          id: 'mech-qz3',
          topic: 'DFM for CNC vs Injection Molding',
          question: 'Why must internal vertical corners in a CNC-milled pocket have a radius?',
          options: ['For aesthetics only', 'Because rotating cylindrical end mills cannot cut sharp 90-degree internal corners', 'To reduce material weight', 'To aid anodizing'],
          correctIndex: 1,
          explanation: 'Rotating cutting tools leave a fillet equal to or larger than the tool radius.'
        }
      ]
    },
    projects: [
      {
        title: 'Topology-Optimized EV Suspension Upright (CAD + FEA)',
        difficulty: 'Intermediate',
        techStack: ['SolidWorks', 'ANSYS Mechanical', 'GD&T'],
        description: 'Model load cases, run topology optimization, and deliver CNC-ready drawings with FoS > 2.2.'
      },
      {
        title: 'Autonomous Differential-Drive AMR in ROS2 & Gazebo',
        difficulty: 'Advanced',
        techStack: ['ROS2', 'URDF', 'Gazebo', 'Python PID'],
        description: 'Export CAD to URDF, configure LiDAR SLAM, and tune waypoint velocity PID controllers.'
      },
      {
        title: 'Planetary Gearbox Design & Tooth Stress Validation',
        difficulty: 'Beginner',
        techStack: ['Fusion 360', 'Lewis Bending Equation', 'ANSYS'],
        description: 'Size spur/helical gear stages for target torque ratio and validate contact stress.'
      }
    ],
    certifications: [
      'Certified SOLIDWORKS Associate (CSWA) / Professional (CSWP)',
      'ANSYS Innovation Courses – Structures & Fluids',
      'The Construct ROS2 Robotics Developer Certification'
    ]
  }
];
