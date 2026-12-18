/* ═══════════════════════════════════════════════════════════════
   Site content — edit here, the UI reads everything from this file.
═══════════════════════════════════════════════════════════════ */

export const PROFILE = {
  name: 'Saksham Asopa',
  role: 'Machine Learning Engineer',
  location: 'Kolkata, India',
  timezone: 'Asia/Kolkata',
  email: 'asopasaksham518@gmail.com',
  phone: '+91-8910261906',
  github: 'https://github.com/SakshamAsopa',
  githubHandle: 'SakshamAsopa',
  linkedin: 'https://linkedin.com/in/saksham-asopa',
  linkedinHandle: 'saksham-asopa',
  credly: 'https://www.credly.com/badges/e5d146c6-eb02-46b2-906a-d97bc8098603/public_url',
  status: 'Open to ML engineering roles & collaborations',
  cv: '/Saksham-Asopa-CV.pdf',
  execTagline:
    'I help businesses make better decisions with data: forecasting prices, predicting which customers may leave, and turning model results into dashboards leaders can act on.',
  tagline:
    'AWS-certified ML engineer building forecasting and predictive models in Python, TensorFlow and SageMaker, from raw data through evaluation to dashboards the business can use.',
};

export const ROLES = [
  'Machine Learning Engineer',
  'Time-series forecasting',
  'ML workflows on AWS SageMaker',
  'Neural networks & predictive analytics',
];

export const STATS = [
  { value: '8.67', unit: '/10', label: 'B.Tech CGPA' },
  { value: 'MLA-C01', unit: '', label: 'AWS certified' },
  { value: '92', unit: '%', label: 'F1 · churn model' },
  { value: '0.10', unit: '', label: 'RMSE · crop yield' },
];

export const NAV = [
  { id: 'about', label: 'about' },
  { id: 'experience', label: 'experience' },
  { id: 'projects', label: 'projects' },
  { id: 'demo', label: 'demo' },
  { id: 'skills', label: 'stack' },
  { id: 'contact', label: 'contact' },
] as const;

export const PRINCIPLES = [
  {
    title: 'Measure honestly',
    body: 'Every model is judged on the right metric (RMSE, MAPE, R², F1) and has to beat a simple baseline.',
  },
  {
    title: 'Data before models',
    body: 'Most accuracy gains come from cleaning, exploration and feature engineering, so that is where I start.',
  },
  {
    title: 'Make it usable',
    body: 'A forecast only helps if people can read it, so I ship models with an API, an app or a dashboard.',
  },
];

export const EXPERIENCE = [
  {
    role: 'Machine Learning Engineer',
    company: 'Moresco Software Services Pvt Ltd',
    period: 'Apr 2026 — Present',
    type: 'Full-time',
    branch: 'main',
    current: true,
    bullets: [
      'Build end-to-end ML pipelines and forecasting models that predict industrial commodity prices from historical commodity and economic data.',
      'Develop, run experiments with and deploy models on AWS SageMaker, keeping workflows scalable and repeatable.',
      'Evaluate forecasts with RMSE and MAPE and use the results to improve prediction reliability.',
      'Design Amazon QuickSight dashboards that show forecast trends and market insights to business stakeholders.',
      'Work with cross-functional teams to turn business requirements into AI-driven forecasting solutions.',
    ],
    tags: ['AWS SageMaker', 'Python', 'Prophet', 'QuickSight', 'RMSE / MAPE'],
    execBullets: [
      'Forecast industrial commodity prices to give the business an earlier, data-based view of where the market is heading.',
      'Run model development and deployment on AWS SageMaker, so forecasting moves from experiment to production in one managed workflow.',
      'Measure forecast error (RMSE, MAPE) so stakeholders know how far to trust each forecast.',
      'Deliver results as Amazon QuickSight dashboards that business stakeholders read directly, with no code involved.',
      'Work with cross-functional teams to keep forecasting aligned with business requirements.',
    ],
  },
  {
    role: 'Research Intern',
    company: 'Indian Statistical Institute (ISI), Kolkata',
    period: 'May 2025 — Jul 2025',
    type: 'Research',
    branch: 'research/isi',
    current: false,
    bullets: [
      'Built an Artificial Neural Network that predicts crop yields from multi-year, multi-crop datasets.',
      'Automated data preprocessing and feature engineering, improving model accuracy and robustness.',
      'Analysed how rainfall, temperature and seasonality affect agricultural yield.',
      'Reached an RMSE of 0.10 and an R² of about 0.70 on held-out data.',
    ],
    tags: ['ANN', 'TensorFlow', 'Scikit-learn', 'Pandas', 'Feature Engineering'],
    execBullets: [
      'Predicted crop yields from several years of data across multiple crops using a neural network.',
      'Showed how rainfall, temperature and season drive agricultural yield.',
      'The model explains about 70% of the variation in yield (R² ≈ 0.70), beating simpler baselines.',
      'Automated data preparation so results are repeatable and the model is more robust.',
    ],
  },
];

export type Viz = 'forecast' | 'classifier' | 'scatter';

export const PROJECTS: {
  slug: string;
  title: string;
  summary: string;
  description: string;
  tags: string[];
  metrics: { label: string; value: string }[];
  viz: Viz;
  github: string | null;
  context: string;
  caseStudy: { problem: string; built: string; result: string; value: string };
  headline: { value: string; label: string };
}[] = [
  {
    slug: 'commodity-forecast',
    title: 'Commodity Price Forecasting System',
    context: 'Industry · Moresco',
    summary: 'Prophet-based price forecasts with QuickSight dashboards for stakeholders.',
    description:
      'A time-series forecasting system that predicts commodity prices from historical market trends using Prophet. I ran the exploratory analysis and feature engineering, evaluated models with RMSE and MAPE, and built Amazon QuickSight dashboards comparing historical and forecast prices.',
    tags: ['Python', 'Prophet', 'Pandas', 'NumPy', 'QuickSight'],
    metrics: [
      { label: 'model', value: 'Prophet' },
      { label: 'eval', value: 'RMSE · MAPE' },
      { label: 'output', value: 'dashboards' },
    ],
    viz: 'forecast',
    github: null,
    headline: { value: 'Prophet', label: 'forecasts on SageMaker' },
    caseStudy: {
      problem: 'Commodity prices move with market trends, which makes purchasing and pricing hard to plan.',
      built: 'A time-series forecasting model (Prophet) trained on historical market data, after exploratory analysis and feature engineering.',
      result: 'Forecast error measured with RMSE and MAPE; forecasts published in Amazon QuickSight next to historical prices.',
      value: 'Stakeholders see where prices are heading, and how reliable that view is, without reading any code.',
    },
  },
  {
    slug: 'churn-prediction',
    title: 'Customer Churn Prediction',
    context: 'Personal project',
    summary: 'ANN classifier on 10k+ customer records, served via Flask API and Streamlit.',
    description:
      'An ANN classifier trained on more than 10,000 customer records to predict churn. Feature engineering, label encoding and hyperparameter tuning took it to a 92% F1-score, and it ships with a Flask REST API and a Streamlit dashboard.',
    tags: ['TensorFlow', 'Keras', 'Scikit-learn', 'Flask', 'Streamlit'],
    metrics: [
      { label: 'F1', value: '92%' },
      { label: 'records', value: '10,000+' },
    ],
    viz: 'classifier',
    github: 'https://github.com/SakshamAsopa',
    headline: { value: '92%', label: 'F1-score' },
    caseStudy: {
      problem: 'Losing customers is expensive, and it is hard to know in advance who is about to leave.',
      built: 'A neural-network classifier trained on 10,000+ customer records, with feature engineering and hyperparameter tuning.',
      result: '92% F1-score: the model catches most customers who are about to leave while raising few false alarms.',
      value: 'Retention teams can focus offers on at-risk customers, through a REST API or a simple Streamlit dashboard.',
    },
  },
  {
    slug: 'crop-yield',
    title: 'Crop Yield Prediction ANN',
    context: 'Research · ISI Kolkata',
    summary: 'Neural-network regression on multi-year crop and climate data.',
    description:
      'Research work at the Indian Statistical Institute: a neural-network regression model that predicts crop yield from rainfall, temperature and seasonal features across several years and crops.',
    tags: ['ANN', 'Deep Learning', 'Scikit-learn', 'NumPy'],
    metrics: [
      { label: 'RMSE', value: '0.10' },
      { label: 'R²', value: '≈ 0.70' },
    ],
    viz: 'scatter',
    github: 'https://github.com/SakshamAsopa',
    headline: { value: '≈70%', label: 'of yield variation explained' },
    caseStudy: {
      problem: 'Crop yields depend on weather in ways that are hard to estimate by hand.',
      built: 'A neural-network regression model using rainfall, temperature and seasonal features across several years and crops.',
      result: 'Explains about 70% of the variation in yield (R² ≈ 0.70) with an RMSE of 0.10.',
      value: 'Puts numbers on how weather affects yield, which supports planning and research decisions.',
    },
  },
];

export type SkillIcon = 'code' | 'brain' | 'chart' | 'server' | 'cloud' | 'database';

export const SKILLS: { category: string; icon: SkillIcon; items: string[] }[] = [
  { category: 'Languages', icon: 'code', items: ['Python', 'SQL', 'Java'] },
  {
    category: 'Machine Learning',
    icon: 'brain',
    items: ['TensorFlow', 'Keras', 'Scikit-learn', 'Prophet', 'ANN', 'Time-series forecasting', 'Regression', 'Feature engineering', 'Model evaluation'],
  },
  { category: 'Data', icon: 'chart', items: ['PySpark', 'Pandas', 'NumPy', 'Matplotlib', 'Seaborn'] },
  { category: 'Backend & APIs', icon: 'server', items: ['FastAPI', 'Flask', 'REST APIs', 'Streamlit'] },
  { category: 'AWS', icon: 'cloud', items: ['SageMaker', 'Bedrock', 'S3', 'EC2', 'IAM', 'Boto3', 'QuickSight'] },
  { category: 'Databases & Tools', icon: 'database', items: ['PostgreSQL', 'MySQL', 'Docker', 'Git', 'GitHub', 'Jupyter', 'Google Colab', 'VS Code'] },
];

export const EDUCATION = {
  degree: 'B.Tech, Information Technology',
  school: 'Government College of Engineering and Ceramic Technology, Kolkata',
  short: 'GCECT Kolkata',
  years: '2022 – 2026',
  cgpa: '8.67',
};

export const GLANCE = [
  { k: 'What I do', v: 'Build machine learning models that forecast prices and predict customer behaviour.' },
  { k: 'Current role', v: 'ML Engineer at Moresco Software Services (since Apr 2026).' },
  { k: 'Proof', v: 'AWS Certified ML Engineer · 92% F1 churn model · research at ISI Kolkata.' },
  { k: 'How I deliver', v: 'Models plus dashboards, APIs and apps your team can actually use.' },
];

export type CapIcon = 'trend' | 'users' | 'dashboard' | 'rocket';

export const CAPABILITIES: { icon: CapIcon; title: string; body: string; proof: string; tools: string[] }[] = [
  {
    icon: 'trend',
    title: 'Forecasting',
    body: 'See where prices and other trends are heading, with a realistic range instead of a single guess.',
    proof: 'Commodity price forecasting at Moresco',
    tools: ['Prophet', 'Time series', 'SageMaker'],
  },
  {
    icon: 'users',
    title: 'Customer churn & risk',
    body: 'Identify which customers are likely to leave, so retention budgets go where they matter.',
    proof: '92% F1 churn model on 10,000+ records',
    tools: ['TensorFlow', 'Keras', 'Scikit-learn'],
  },
  {
    icon: 'dashboard',
    title: 'Dashboards & reporting',
    body: 'Turn model output into dashboards leaders can read at a glance and act on.',
    proof: 'QuickSight dashboards for business stakeholders',
    tools: ['QuickSight', 'Pandas', 'Matplotlib'],
  },
  {
    icon: 'rocket',
    title: 'Deployment on AWS',
    body: 'Ship models as APIs and apps in the cloud, so they get used instead of sitting in a notebook.',
    proof: 'AWS Certified ML Engineer – Associate',
    tools: ['SageMaker', 'EC2', 'S3', 'FastAPI', 'Flask'],
  },
];
