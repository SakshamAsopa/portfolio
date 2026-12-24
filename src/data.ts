/* ═══════════════════════════════════════════════════════════════
   Site content — edit here, the UI reads everything from this file.
   Figures come from the CV. Please keep it that way: charts elsewhere on
   the site are labelled as illustrations because their data is synthetic.
═══════════════════════════════════════════════════════════════ */

export const PROFILE = {
  name: 'Saksham Asopa',
  role: 'Machine Learning Engineer',
  company: 'Moresco Software Services',
  location: 'Kolkata, India',
  timezone: 'Asia/Kolkata',
  email: 'asopasaksham518@gmail.com',
  phone: '+91-8910261906',
  github: 'https://github.com/SakshamAsopa',
  githubHandle: 'SakshamAsopa',
  linkedin: 'https://linkedin.com/in/saksham-asopa',
  linkedinHandle: 'saksham-asopa',
  credly: 'https://www.credly.com/badges/e5d146c6-eb02-46b2-906a-d97bc8098603/public_url',
  status: 'Open to ML engineering roles and collaborations',
  cv: '/Saksham-Asopa-CV.pdf',
  headline: 'I build machine learning models that predict prices, customer churn and crop yields.',
  /** one line under the headline, per view */
  support: {
    business: 'Forecasts your team can read, and a straight answer on how far to trust them.',
    tech: 'Python, TensorFlow and SageMaker, from raw data to dashboards and APIs.',
  },
  statement:
    'I take messy data, work out what drives it, train and test models on it, and put the results where people make decisions: a dashboard, an API or an app.',
  /** printed by the terminal's `about` command */
  tagline:
    'AWS-certified ML engineer building forecasting and predictive models in Python, TensorFlow and SageMaker, from raw data through evaluation to dashboards the business can use.',
};

export const THESIS = {
  line: 'The future is\na range,\nnot a line.',
  body: 'My job is to work out how wide that range is, narrow it with data, and make the answer useful.',
};

/** Points on the hero's history line. `at` is a decimal year. */
export const MILESTONES = [
  { at: 2022.6, when: '2022', what: 'B.Tech IT, GCECT' },
  { at: 2025.37, when: 'May 2025', what: 'ISI Kolkata' },
  { at: 2026.27, when: 'Apr 2026', what: 'Moresco' },
];

export const NAV = [
  { id: 'about', label: 'About' },
  { id: 'experience', label: 'Experience' },
  { id: 'projects', label: 'Projects' },
  { id: 'demo', label: 'Demo' },
  { id: 'skills', label: 'Stack' },
  { id: 'contact', label: 'Contact' },
] as const;

export const GLANCE = [
  { k: 'What I do', v: 'Build machine learning models that forecast prices and predict customer behaviour.' },
  { k: 'Current role', v: 'ML Engineer at Moresco Software Services, since April 2026.' },
  { k: 'Before that', v: 'Research intern at the Indian Statistical Institute, Kolkata.' },
  { k: 'What you get', v: 'A model plus the dashboard, API or app your team uses it through.' },
  { k: 'Availability', v: 'Open to ML engineering roles, research and freelance projects.' },
];

export const FACTS = [
  { value: '92', unit: '%', label: 'F1-score', note: 'customer churn model' },
  { value: '0.70', unit: '', label: 'R², approximate', note: 'crop yield model' },
  { value: '8.67', unit: '/10', label: 'CGPA', note: 'B.Tech in Information Technology' },
];

export const PRINCIPLES = [
  {
    title: 'Measure honestly',
    body: 'Each model is judged on a metric that fits the problem: RMSE and MAPE for prices, F1 for churn, R² for yields.',
  },
  {
    title: 'Data before models',
    body: 'Most accuracy comes from cleaning, exploration and feature engineering, so that is where I start.',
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
    period: 'Apr 2026 to now',
    type: 'Full-time',
    branch: 'main',
    current: true,
    bullets: [
      'Build end-to-end ML pipelines and forecasting models that predict industrial commodity prices from historical commodity and economic data.',
      'Develop, run experiments with and deploy models in scalable AWS SageMaker workflows.',
      'Evaluate forecasts with RMSE and MAPE and use the results to improve prediction reliability.',
      'Design Amazon QuickSight dashboards that show forecast trends and market insights to business stakeholders.',
      'Work with cross-functional teams to turn business requirements into AI\u2011driven forecasting solutions.',
    ],
    execBullets: [
      'Forecast industrial commodity prices to give the business an earlier, data\u2011based view of where the market is heading.',
      'Measure how far off each forecast is, so stakeholders know how much weight to give it.',
      'Deliver results as Amazon QuickSight dashboards that stakeholders read directly, with no code involved.',
      'Run model development and deployment on AWS SageMaker, from experiment to production in one managed workflow.',
    ],
    tags: ['AWS SageMaker', 'Python', 'Prophet', 'QuickSight', 'RMSE / MAPE'],
  },
  {
    role: 'Research Intern',
    company: 'Indian Statistical Institute (ISI), Kolkata',
    period: 'May to Jul 2025',
    type: 'Research',
    branch: 'research/isi',
    current: false,
    bullets: [
      'Built an artificial neural network that predicts crop yields from multi-year, multi-crop datasets.',
      'Automated data preprocessing and feature engineering, improving model accuracy and robustness.',
      'Analysed how rainfall, temperature and seasonality affect agricultural yield.',
      'Reached an RMSE of 0.10 and an R² of about 0.70.',
    ],
    execBullets: [
      'Predicted crop yields from several years of data across multiple crops, using a neural network.',
      'Analysed how rainfall, temperature and season affect agricultural yield.',
      'The model explains about 70% of the variation in yield (R²\u00a0≈\u00a00.70).',
    ],
    tags: ['ANN', 'Scikit-learn', 'Pandas', 'NumPy', 'Feature engineering'],
  },
];

export const EDUCATION = {
  degree: 'B.Tech, Information Technology',
  school: 'Government College of Engineering and Ceramic Technology, Kolkata',
  short: 'GCECT Kolkata',
  years: '2022 to 2026',
  cgpa: '8.67',
};

export const CERTIFICATION = {
  title: 'AWS Certified Machine Learning Engineer – Associate',
  code: 'MLA-C01',
};

export type Scene = 'prices' | 'customers' | 'harvests';

export const PROJECTS: {
  slug: string;
  scene: Scene;
  /** the one-word subject shown large */
  subject: string;
  title: string;
  context: string;
  summary: string;
  description: string;
  tags: string[];
  metrics: { label: string; value: string }[];
  headline: { value: string; label: string };
  caseStudy: { problem: string; built: string; result: string; value: string };
  /** what the picture shows, per view */
  picture: { business: string; tech: string };
  link: { label: string; href: string } | null;
}[] = [
  {
    slug: 'commodity-forecast',
    scene: 'prices',
    subject: 'Prices',
    title: 'Commodity price forecasting system',
    context: 'Industry project',
    summary: 'Prophet-based price forecasts with QuickSight dashboards for stakeholders.',
    description:
      'A time-series forecasting system that predicts commodity prices from historical market trends using Prophet. I ran the exploratory analysis and feature engineering, evaluated models with RMSE and MAPE, and built Amazon QuickSight dashboards comparing historical and forecast prices.',
    tags: ['Python', 'Prophet', 'Pandas', 'NumPy', 'SageMaker', 'QuickSight'],
    metrics: [
      { label: 'Model', value: 'Prophet' },
      { label: 'Evaluated with', value: 'RMSE, MAPE' },
      { label: 'Delivered as', value: 'QuickSight dashboards' },
    ],
    headline: { value: 'Dashboards', label: 'that stakeholders read directly' },
    caseStudy: {
      problem: 'Commodity prices move with market trends, which makes purchasing and pricing hard to plan.',
      built: 'A time-series forecasting model trained on historical market data, after exploratory analysis and feature engineering.',
      result: 'Forecasts published in Amazon QuickSight next to historical prices, with the error measured (RMSE and MAPE).',
      value: 'Stakeholders see where prices are heading, and how reliable that view is, without reading any code.',
    },
    picture: {
      business: 'The line is the past. The cloud is where the price could go next: the stronger the colour, the more likely.',
      tech: '10,000 draws: a random-walk history and its predictive distribution, coloured by relative likelihood.',
    },
    link: null,
  },
  {
    slug: 'churn-prediction',
    scene: 'customers',
    subject: 'Customers',
    title: 'Customer churn prediction',
    context: 'Personal project',
    summary: 'ANN classifier on 10,000+ customer records, served via Flask API and Streamlit.',
    description:
      'An ANN classifier trained on more than 10,000 customer records to predict churn. Feature engineering, label encoding and hyperparameter tuning took it to a 92% F1-score, and it ships with a Flask REST API and a Streamlit dashboard.',
    tags: ['TensorFlow', 'Keras', 'Scikit-learn', 'Pandas', 'Flask', 'Streamlit'],
    metrics: [
      { label: 'F1-score', value: '92%' },
      { label: 'Trained on', value: '10,000+ records' },
      { label: 'Delivered as', value: 'Flask API, Streamlit' },
    ],
    headline: { value: '92%', label: 'F1-score' },
    caseStudy: {
      problem: 'Losing customers is expensive, and it is hard to know in advance who is about to leave.',
      built: 'A neural network trained on more than 10,000 customer records, with feature engineering and tuning.',
      result: 'A 92% F1-score: it catches most customers who are about to leave while raising few false alarms.',
      value: 'Retention teams can spend their budget on the customers at risk, through an API or a simple dashboard.',
    },
    picture: {
      business: '10,000 dots, one per customer. The ones lifting away are the ones a model would flag.',
      tech: '10,000 points, one per record, lifted and coloured by predicted probability of churn.',
    },
    link: { label: 'View the code', href: 'https://github.com/SakshamAsopa/Churn_Prediction_ANN' },
  },
  {
    slug: 'crop-yield',
    scene: 'harvests',
    subject: 'Harvests',
    title: 'Crop yield prediction',
    context: 'Indian Statistical Institute, 2025',
    summary: 'Neural-network regression on multi-year crop and climate data.',
    description:
      'Research work at the Indian Statistical Institute: a neural-network regression model that predicts crop yield from rainfall, temperature and seasonal features across several years and crops.',
    tags: ['ANN', 'Deep learning', 'Scikit-learn', 'Pandas', 'NumPy'],
    metrics: [
      { label: 'RMSE', value: '0.10' },
      { label: 'R²', value: '≈ 0.70' },
      { label: 'Features', value: 'rainfall, temperature, season' },
    ],
    headline: { value: '≈ 70%', label: 'of yield variation explained' },
    caseStudy: {
      problem: 'Crop yields depend on the weather in ways that are hard to estimate by hand.',
      built: 'A neural-network model using rainfall, temperature and season, across several years and crops.',
      result: 'Explains about 70% of the variation in yield (R²\u00a0≈\u00a00.70), with an RMSE of\u00a00.10.',
      value: 'Puts numbers on how weather affects yield, which supports planning and research decisions.',
    },
    picture: {
      business: 'A field seen from the side. Height is the predicted yield. Move across it to make it rain.',
      tech: 'A 100 × 100 grid of predictions; height and colour are yield. The pointer adds rainfall.',
    },
    link: null,
  },
];

export type SkillIcon = 'code' | 'brain' | 'chart' | 'server' | 'cloud' | 'database';

export const SKILLS: { category: string; icon: SkillIcon; items: string[] }[] = [
  { category: 'Languages', icon: 'code', items: ['Python', 'SQL', 'Java'] },
  {
    category: 'Machine learning',
    icon: 'brain',
    items: ['TensorFlow', 'Keras', 'Scikit-learn', 'Prophet', 'ANN', 'Time-series forecasting', 'Regression', 'Feature engineering', 'Model evaluation'],
  },
  { category: 'Data', icon: 'chart', items: ['PySpark', 'Pandas', 'NumPy', 'Matplotlib', 'Seaborn'] },
  { category: 'Backend and APIs', icon: 'server', items: ['FastAPI', 'Flask', 'REST APIs', 'Streamlit'] },
  { category: 'AWS', icon: 'cloud', items: ['SageMaker', 'Bedrock', 'S3', 'EC2', 'IAM', 'Boto3', 'QuickSight'] },
  { category: 'Databases and tools', icon: 'database', items: ['PostgreSQL', 'MySQL', 'Docker', 'Git', 'GitHub', 'Jupyter', 'Google Colab', 'VS Code'] },
];

/** Which of the skills above each piece of work used, for the filter in the Stack section */
export const USED_IN: { id: string; label: string; items: string[] }[] = [
  {
    id: 'prices',
    label: 'Commodity prices',
    items: ['Python', 'Prophet', 'Time-series forecasting', 'Feature engineering', 'Model evaluation', 'Pandas', 'NumPy', 'SageMaker', 'S3', 'EC2', 'QuickSight'],
  },
  {
    id: 'customers',
    label: 'Customer churn',
    items: ['Python', 'TensorFlow', 'Keras', 'Scikit-learn', 'ANN', 'Feature engineering', 'Model evaluation', 'Pandas', 'Flask', 'REST APIs', 'Streamlit'],
  },
  {
    id: 'harvests',
    label: 'Crop yields',
    items: ['Python', 'Scikit-learn', 'ANN', 'Regression', 'Feature engineering', 'Model evaluation', 'Pandas', 'NumPy'],
  },
];

export type CapIcon = 'trend' | 'users' | 'dashboard' | 'rocket';

export const CAPABILITIES: { icon: CapIcon; title: string; body: string; proof: string }[] = [
  {
    icon: 'trend',
    title: 'Forecasting',
    body: 'See where prices and other trends are heading, and how far to trust the forecast.',
    proof: 'Commodity price forecasting at Moresco',
  },
  {
    icon: 'users',
    title: 'Customer churn and risk',
    body: 'Identify which customers are likely to leave, so retention budgets go where they matter.',
    proof: '92% F1 churn model on 10,000+ records',
  },
  {
    icon: 'dashboard',
    title: 'Dashboards and reporting',
    body: 'Turn model output into dashboards leaders can read at a glance and act on.',
    proof: 'QuickSight dashboards for business stakeholders',
  },
  {
    icon: 'rocket',
    title: 'Deployment on AWS',
    body: 'Ship models as APIs and apps in the cloud, so they get used instead of sitting in a notebook.',
    proof: 'AWS Certified ML Engineer – Associate',
  },
];
