window.addEventListener('unhandledrejection', (event) => {
  if (event.reason && (event.reason.message?.includes('Failed to fetch') || event.reason.toString().includes('Failed to fetch'))) {
    event.preventDefault();
  }
});
window.addEventListener('error', (event) => {
  if (event.message && event.message.includes('Failed to fetch')) {
    event.preventDefault();
  }
});
const originalError = console.error;
console.error = (...args) => {
  const msg = args.map(a => (typeof a === 'object' && a !== null ? (a.message || a.toString()) : String(a))).join(' ');
  if (msg.includes('Failed to fetch')) return;
  originalError(...args);
};

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.log('ErrorBoundary handled an error gracefully');
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <div className="text-center p-8 bg-white rounded-xl shadow-sm max-w-md">
            <div className="icon-circle-alert text-4xl text-red-500 mb-4 mx-auto w-12 h-12 flex items-center justify-center"></div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Something went wrong</h1>
            <p className="text-gray-600 mb-6">We're sorry, but something unexpected happened on the landing page.</p>
            <button onClick={() => window.location.reload()} className="btn btn-primary w-full">
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function LandingPage() {
  try {
    return (
      <div className="min-h-screen flex flex-col font-sans" data-name="landing" data-file="app.js">
        {/* Navigation */}
        <header className="fixed top-0 w-full bg-white/80 backdrop-blur-md border-b border-gray-100 z-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[var(--primary-color)] flex items-center justify-center">
                <div className="icon-network text-white text-lg"></div>
              </div>
              <span className="text-xl font-bold text-[var(--secondary-color)]">CollabHub</span>
            </div>
            <nav className="hidden md:flex gap-8">
              <a href="#features" className="text-sm font-medium text-gray-600 hover:text-[var(--primary-color)] transition-colors">Features</a>
              <a href="#roles" className="text-sm font-medium text-gray-600 hover:text-[var(--primary-color)] transition-colors">Who is it for?</a>
            </nav>
            <div className="flex gap-4">
              <button className="btn btn-secondary text-sm hidden sm:flex" onClick={() => window.location.href='login.html'}>Log in</button>
              <button className="btn btn-primary text-sm" onClick={() => window.location.href='register.html'}>Get Started</button>
            </div>
          </div>
        </header>

        {/* Hero Section */}
        <main className="flex-grow pt-24 pb-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto mt-16 mb-16">
              <h1 className="text-4xl md:text-6xl font-bold text-[var(--secondary-color)] tracking-tight mb-6 leading-tight">
                Connect, Collaborate, and Launch Your Career
              </h1>
              <p className="text-xl text-[var(--text-muted)] mb-10">
                The ultimate platform for students, professors, and alumni to build projects, find teammates, and discover top internships.
              </p>
              <div className="flex flex-col sm:flex-row justify-center gap-4">
                <button className="btn btn-primary text-lg px-8 py-3" onClick={() => window.location.href='register.html'}>
                  Join the Hub
                </button>
                <button className="btn btn-secondary text-lg px-8 py-3">
                  <span className="icon-circle-play mr-2"></span> See how it works
                </button>
              </div>
            </div>

            {/* Features Grid */}
            <div id="features" className="py-16">
              <div className="grid md:grid-cols-3 gap-8">
                <div className="glass-card p-6">
                  <div className="w-12 h-12 rounded-xl bg-indigo-50 flex items-center justify-center mb-4">
                    <div className="icon-users text-2xl text-[var(--primary-color)]"></div>
                  </div>
                  <h3 className="text-xl font-bold mb-2">Find Teammates</h3>
                  <p className="text-[var(--text-muted)]">Post your project ideas and recruit students based on their skills and interests.</p>
                </div>
                <div className="glass-card p-6">
                  <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center mb-4">
                    <div className="icon-briefcase text-2xl text-emerald-600"></div>
                  </div>
                  <h3 className="text-xl font-bold mb-2">Internship Opportunities</h3>
                  <p className="text-[var(--text-muted)]">Alumni can post exclusive internships. Filter by domain, stipend, and location.</p>
                </div>
                <div className="glass-card p-6">
                  <div className="w-12 h-12 rounded-xl bg-orange-50 flex items-center justify-center mb-4">
                    <div className="icon-graduation-cap text-2xl text-orange-600"></div>
                  </div>
                  <h3 className="text-xl font-bold mb-2">Expert Mentorship</h3>
                  <p className="text-[var(--text-muted)]">Professors and alumni can evaluate projects, provide feedback, and mentor students.</p>
                </div>
              </div>
            </div>
          </div>
        </main>

        <footer className="bg-white border-t border-gray-200 py-8 text-center text-sm text-gray-500 mt-auto">
          <p>&copy; 2026 Internship & Collaboration Hub. All rights reserved.</p>
        </footer>
      </div>
    );
  } catch (error) {
    return null;
  }
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <ErrorBoundary>
    <LandingPage />
  </ErrorBoundary>
);