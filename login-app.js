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

function LoginApp() {
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [showPassword, setShowPassword] = React.useState(false);
  const [error, setError] = React.useState('');
  const [loading, setLoading] = React.useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await window.DB.loginUser(email, password);
      window.location.href = 'dashboard.html';
    } catch (err) {
      setError(err.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-xl shadow-sm border border-gray-100 p-8">
        <div className="text-center mb-8">
          <div className="w-12 h-12 rounded-xl bg-[var(--primary-color)] flex items-center justify-center mx-auto mb-4 cursor-pointer" onClick={() => window.location.href='index.html'}>
            <div className="icon-network text-white text-2xl"></div>
          </div>
          <h2 className="text-2xl font-bold text-gray-900">Welcome back</h2>
          <p className="text-gray-500 mt-2">Please enter your details to sign in.</p>
        </div>

        {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-6 text-sm">{error}</div>}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input 
              type="email" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--primary-color)] outline-none"
              required 
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
            <div className="relative">
              <input 
                type={showPassword ? "text" : "password"} 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--primary-color)] outline-none pr-10"
                required 
              />
              <button 
                type="button" 
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
                onClick={() => setShowPassword(!showPassword)}
              >
                <span className={showPassword ? "icon-eye-off text-lg" : "icon-eye text-lg"}></span>
              </button>
            </div>
          </div>
          <button type="submit" className="btn btn-primary w-full mt-6" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
          
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-200"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-white text-gray-500">Or</span>
            </div>
          </div>
          
          <button 
            type="button" 
            className="btn btn-secondary w-full border-gray-300" 
            onClick={() => {
              window.localStorage.setItem('currentUser', JSON.stringify({ 
                id: 'demo-1', name: 'Demo Student', email: 'demo@student.com', role: 'student', university: 'Demo University', major: 'Computer Science' 
              }));
              window.location.href = 'dashboard.html';
            }}
          >
            <span className="icon-user mr-2"></span> Login
          </button>
        </form>

        <p className="text-center text-sm text-gray-500 mt-8">
          Don't have an account? <a href="register.html" className="text-[var(--primary-color)] font-medium hover:underline">Sign up</a>
        </p>
      </div>
    </div>
  );
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<LoginApp />);