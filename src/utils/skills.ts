// Skill dictionary used to pull requirements out of job posts.
// Each line: "Canonical name|alias|alias". Matching is case-insensitive and whole-word.
// Ambiguous short words (Go, R, C, Swift as a verb...) are only matched through unambiguous aliases.

const RAW: Record<string, string[]> = {
  engineering: [
    'JavaScript|js|ecmascript', 'TypeScript|ts', 'Python', 'Java', 'C#|c sharp|csharp', 'C++|cpp', 'Golang|go lang|go language',
    'Ruby|ruby on rails|rails', 'PHP', 'Kotlin', '~Swift|swiftui|swift language|swift programming', 'Rust|rustlang', 'Scala', 'Dart', 'Elixir', 'Perl', 'Bash|shell scripting',
    'PowerShell', 'Objective-C', 'R programming|rstudio', 'MATLAB', 'Solidity',
    'React|react.js|reactjs', 'React Native', 'Next.js|nextjs', 'Vue|vue.js|vuejs', 'Nuxt', 'Angular|angularjs', 'Svelte', 'Redux',
    'Node.js|nodejs|node', '~Express|express.js|expressjs', 'NestJS', 'Django', 'Flask', 'FastAPI', '~Spring|spring boot|spring framework', '.NET|dotnet|asp.net',
    'Laravel', 'Symfony', 'Flutter', 'Android', 'iOS', 'Electron', 'jQuery',
    'HTML|html5', 'CSS|css3', 'Sass|scss', 'Tailwind|tailwind css', 'Bootstrap', 'Webpack', 'Vite',
    'GraphQL', 'REST|rest api|restful|rest apis', 'gRPC', 'WebSockets', 'Microservices|microservice', 'Serverless',
    'SQL', 'PostgreSQL|postgres', 'MySQL', 'SQL Server|mssql|t-sql', 'Oracle', 'SQLite', 'MongoDB|mongo', 'Redis', 'Elasticsearch',
    'Cassandra', 'DynamoDB', 'Firebase', 'Supabase', 'Prisma', 'Kafka', 'RabbitMQ',
    'AWS|amazon web services', 'Azure|microsoft azure', 'GCP|google cloud|google cloud platform', 'Docker', 'Kubernetes|k8s',
    'Terraform', 'Ansible', 'Jenkins', 'GitHub Actions', 'GitLab CI', 'CI/CD|ci cd|continuous integration|continuous delivery',
    'Linux', 'Unix', 'Nginx', 'Git', 'GitHub', 'GitLab', 'Bitbucket',
    'Unit testing|unit tests', 'Test automation|automated testing', 'Jest', 'Cypress', 'Playwright', 'Selenium', 'TDD|test driven development',
    'System design', 'Distributed systems', 'Data structures', 'Algorithms', 'Object-oriented programming|oop', 'Design patterns',
    'Cybersecurity|information security|application security', 'OAuth', 'Penetration testing', 'SIEM', 'Networking|tcp/ip',
    'Observability', 'Monitoring', 'Datadog', 'Grafana', 'Prometheus', 'Sentry', 'Performance optimization',
    'Accessibility|a11y|wcag', 'Responsive design', 'SEO|search engine optimization',
  ],
  data: [
    'Machine learning|ml', 'Deep learning', 'NLP|natural language processing', 'Computer vision', 'LLM|llms|large language models',
    'Generative AI|genai', 'Prompt engineering', 'RAG|retrieval augmented generation', 'MLOps',
    'TensorFlow', 'PyTorch', 'scikit-learn|sklearn', 'Keras', 'Pandas', 'NumPy', 'Spark|apache spark|pyspark', 'Hadoop', 'Airflow',
    'dbt', 'Snowflake', 'BigQuery', 'Redshift', 'Databricks', 'ETL|elt|data pipelines|data pipeline', 'Data modeling|data modelling',
    'Data warehousing|data warehouse', 'Data analysis|data analytics', 'Data visualization|data visualisation', 'Statistics|statistical analysis',
    'A/B testing|ab testing|split testing|experimentation', 'Tableau', 'Power BI|powerbi', 'Looker', 'Metabase', 'Google Analytics|ga4',
    'Mixpanel', 'Amplitude', 'Jupyter', 'Forecasting', 'Excel|microsoft excel|ms excel', 'Google Sheets', 'VBA',
  ],
  design: [
    'Figma', 'Sketch', 'Adobe XD', 'Photoshop', 'Illustrator', 'InDesign', 'After Effects', 'Premiere Pro', 'Adobe Creative Suite|creative cloud',
    'Canva', 'Blender', 'Framer', 'Webflow', 'UX design|user experience', 'UI design|user interface design', 'Product design',
    'Interaction design', 'Visual design', 'Graphic design', 'Motion design', 'Design systems|design system', 'Prototyping|prototypes|prototype',
    'Wireframing|wireframes', 'User research|ux research', 'Usability testing', 'Information architecture', 'Typography', 'Branding|brand identity',
    'Design thinking', 'Journey mapping|customer journey', 'Personas',
  ],
  product: [
    'Product management', 'Product strategy', 'Roadmapping|product roadmap|roadmaps', 'Agile', 'Scrum', 'Kanban', 'Jira', 'Confluence',
    'Asana', 'Trello', 'Monday.com', 'Project management', 'Program management', 'PMP', 'Prince2',
    'Stakeholder management|stakeholders|stakeholder', 'Requirements gathering', 'User stories', 'OKRs|okr', 'KPIs|kpi',
    'Go-to-market|gtm', 'Market research', 'Competitive analysis', 'Product analytics', 'Lean', 'Six Sigma', 'Process improvement',
    'Change management', 'Risk management', 'Budgeting|budget management', 'Vendor management', 'Operations management',
    'Supply chain', 'Logistics', 'Procurement', 'Inventory management',
  ],
  marketing: [
    'Digital marketing', 'Content marketing', 'Content strategy', 'Copywriting', 'Social media|social media marketing', 'Email marketing',
    'Marketing automation', 'Performance marketing', 'Paid media|paid social|paid search', 'PPC', 'Google Ads|adwords', 'Meta Ads|facebook ads',
    'LinkedIn Ads', 'SEM', 'Growth marketing|growth hacking', 'Brand marketing', 'Product marketing', 'Lifecycle marketing',
    'Demand generation|demand gen', 'Lead generation|lead gen', 'Conversion rate optimization|cro', 'Marketing analytics',
    'HubSpot', 'Marketo', 'Mailchimp', 'Salesforce Marketing Cloud', 'Semrush', 'Ahrefs', 'WordPress', 'Shopify', 'Public relations',
    'Community management', 'Influencer marketing', 'Event marketing', 'Campaign management', 'Video production',
  ],
  sales: [
    'Salesforce', 'CRM', 'B2B', 'B2C', 'SaaS', 'Account management', 'Key account management', 'Business development', 'Lead qualification',
    'Prospecting', 'Cold calling', 'Pipeline management', 'Negotiation', 'Quota attainment|quota', 'Enterprise sales',
    'Inside sales', 'Customer success', 'Customer service|customer support', 'Client relationship|client relationships|relationship management',
    'Upselling|cross-selling', 'Zendesk', 'Intercom', 'Gong', 'Pipedrive', 'Solution selling', 'MEDDIC',
  ],
  finance: [
    'Financial analysis', 'Financial modeling|financial modelling', 'FP&A', 'Accounting', 'Bookkeeping', 'Accounts payable', 'Accounts receivable',
    'Payroll', 'Auditing|audit', 'Tax|taxation', 'GAAP', 'IFRS', 'Forecasting and budgeting', 'Valuation', 'Corporate finance',
    'Investment analysis', 'Risk analysis', 'Compliance', 'AML|anti-money laundering', 'KYC', 'QuickBooks', 'Xero', 'SAP', 'NetSuite',
    'Oracle Financials', 'CPA', 'CFA', 'ACCA', 'Reconciliation|reconciliations',
  ],
  people: [
    'Recruiting|recruitment', 'Talent acquisition', 'Sourcing', 'Onboarding', 'Employee relations', 'Performance management',
    'Compensation and benefits|compensation|benefits administration', 'HRIS', 'Workday', 'BambooHR', 'Greenhouse',
    'Learning and development|l&d', 'Coaching', 'Mentoring|mentorship|mentor', 'Diversity and inclusion|dei',
    'Employer branding', 'Labor law|employment law', 'Organizational development', 'Succession planning',
  ],
  health: [
    'Patient care', 'Clinical research', 'Clinical trials', 'EHR|electronic health records|emr', 'Cerner', 'HIPAA', 
    'Medical coding', 'Pharmacology', 'Nursing', 'Phlebotomy', 'CPR', 'BLS', 'ACLS', 'Regulatory affairs', 'FDA', 'Quality assurance|qa',
    'Quality control|qc', 'GMP', 'ISO 9001', 'Laboratory|lab experience',
  ],
  legal: [
    'Contract law', 'Contract drafting|contracts', 'Legal research', 'Litigation', 'Corporate law', 'Intellectual property', 'GDPR',
    'Data privacy', 'Due diligence', 'Regulatory compliance',
  ],
  soft: [
    'Leadership', 'Team leadership|people management|managing teams|team management', 'Communication|communication skills',
    'Written communication', 'Presentation|presentations|public speaking', 'Collaboration|cross-functional|cross functional',
    'Problem solving|problem-solving', 'Critical thinking', 'Attention to detail', 'Time management', 'Analytical skills|analytical',
    'Decision making', 'Adaptability', 'Ownership', 'Strategic thinking', 'Prioritization', 'Conflict resolution', 'Customer focus',
    'Fluent English|english', 'French', 'Spanish', 'German', 'Arabic', 'Portuguese', 'Italian', 'Mandarin',
  ],
};

export interface SkillDef {
  name: string;
  aliases: string[];
  category: string;
}

export const SKILLS: SkillDef[] = Object.entries(RAW).flatMap(([category, lines]) =>
  lines.map((line) => {
    // A leading ~ means the name itself is too ambiguous to match on, only the aliases count.
    const hidden = line.startsWith('~');
    const [name, ...rest] = (hidden ? line.slice(1) : line).split('|');
    const aliases = rest.map((a) => a.toLowerCase());
    return { name, aliases: hidden ? aliases : [name.toLowerCase(), ...aliases], category };
  })
);

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');

// Whole-word match that tolerates symbols like C++, C#, .NET and node.js, plus a simple plural.
export const termRegex = (term: string, flags = 'i') => {
  const t = escape(term.toLowerCase()).replace(/\\?\s+/g, '[\\s-]+');
  // Simple word-form tolerance: design/designer/designs, test/testing
  const plural = /[a-z]$/.test(term) ? '(?:s|es|er|ers|ing|ed)?' : '';
  return new RegExp(`(?<![a-z0-9])${t}${plural}(?![a-z0-9+#])`, flags);
};

const compiled = SKILLS.map((s) => ({ ...s, regexes: s.aliases.map((a) => termRegex(a)) }));

export const findSkills = (text: string) =>
  compiled.filter((s) => s.regexes.some((r) => r.test(text)));

export const matchSkill = (skill: SkillDef, text: string): string | null => {
  for (const alias of skill.aliases) {
    const m = text.match(termRegex(alias));
    if (m) return m[0];
  }
  return null;
};
