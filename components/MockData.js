// MockData.js
const INITIAL_DATA = {
  projects: [
    { id: 1, title: 'AI Study Assistant', skills: ['React', 'Node.js', 'OpenAI API'], teamSize: '2/4', author: 'Demo Student', role: 'Student', team: [{ name: 'Demo Student', role: 'Student' }], requests: [{ id: 201, name: 'Alex Johnson', role: 'Student' }, { id: 202, name: 'Emily Davis', role: 'Student' }] },
    { id: 2, title: 'Campus Navigation App', skills: ['Flutter', 'Firebase', 'Maps API'], teamSize: '1/3', author: 'Sarah Lee', role: 'Student', team: [{ name: 'Sarah Lee', role: 'Student' }], requests: [] },
  ],
  internships: [
    { id: 1, role: 'Frontend Developer Intern', company: 'TechCorp', domain: 'web', stipend: '$1000/mo', location: 'remote', poster: 'David Chen (Alumni)', description: 'Build responsive web pages and reusable UI components for a high-traffic marketing platform.', skills: ['React', 'HTML', 'CSS', 'JavaScript'], applications: [] },
    { id: 2, role: 'Data Science Intern', company: 'DataSys', domain: 'data', stipend: '$1500/mo', location: 'onsite', poster: 'Emma Watson (Alumni)', description: 'Analyze customer behavior data and build predictive models to improve conversion rates.', skills: ['Python', 'Pandas', 'Machine Learning', 'SQL'], applications: [] },
    { id: 3, role: 'Software Engineer Intern', company: 'Google', domain: 'web', stipend: '$3000/mo', location: 'onsite', poster: 'Michael Chang (Alumni)', description: 'Work on scalable backend services and APIs for internal productivity tools.', skills: ['Node.js', 'Java', 'APIs', 'Cloud'], applications: [] },
    { id: 4, role: 'UI/UX Design Intern', company: 'CreativeStudio', domain: 'design', stipend: '$800/mo', location: 'remote', poster: 'Sarah Jenkins (Alumni)', description: 'Design intuitive web and mobile experiences from research through prototyping.', skills: ['Figma', 'UI Design', 'User Research', 'Prototyping'], applications: [] },
    { id: 5, role: 'Machine Learning Intern', company: 'OpenAI', domain: 'data', stipend: '$4000/mo', location: 'remote', poster: 'Dr. Smith (Professor)', description: 'Prototype model experiments and help deploy ML workflows for natural language tasks.', skills: ['Python', 'TensorFlow', 'NLP', 'Data Engineering'], applications: [] },
    { id: 6, role: 'Backend Developer Intern', company: 'StartupX', domain: 'web', stipend: 'Unpaid/Equity', location: 'remote', poster: 'James Wilson (Alumni)', description: 'Develop and optimize microservices powering a new B2B SaaS product.', skills: ['Node.js', 'Express', 'MongoDB', 'Docker'], applications: [] },
    { id: 7, role: 'Product Management Intern', company: 'NovaLabs', domain: 'other', stipend: '$1200/mo', location: 'onsite', poster: 'Aisha Khan (Alumni)', description: 'Collaborate with engineering and design to define priorities and launch new product features.', skills: ['Product Strategy', 'User Research', 'Roadmapping', 'Agile'], applications: [] },
    { id: 8, role: 'QA Automation Intern', company: 'QualityFirst', domain: 'web', stipend: '$1100/mo', location: 'remote', poster: 'Leo Park (Professor)', description: 'Build automated test suites and validate application quality across platforms.', skills: ['Selenium', 'JavaScript', 'Test Automation', 'CI/CD'], applications: [] }
  ],
  messages: []
};

const storedData = localStorage.getItem('MOCK_DATA');
let parsedData = storedData ? JSON.parse(storedData) : INITIAL_DATA;

if (parsedData && Array.isArray(parsedData.internships)) {
  parsedData.internships = parsedData.internships.map(item => {
    const base = INITIAL_DATA.internships.find(i => i.id === item.id) || {};
    return {
      ...base,
      ...item,
      poster: item.poster || item.posterName || base.poster || base.posterName || '',
      location: (item.location || base.location || '').toLowerCase(),
      domain: (item.domain || base.domain || '').toLowerCase(),
      description: item.description || base.description || '',
      skills: item.skills || base.skills || []
    };
  });
}

// Ensure no duplicate IDs in stored projects
if (parsedData && parsedData.projects) {
  parsedData.projects = Array.from(new Map(parsedData.projects.map(p => [p.id, p])).values());
}

window.MOCK_DATA = parsedData;

window.saveMockData = () => {
  localStorage.setItem('MOCK_DATA', JSON.stringify(window.MOCK_DATA));
};
