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

function RegisterApp() {
  const [formData, setFormData] = React.useState({
    name: '', email: '', password: '', role: 'student', university: '', major: ''
  });
  const [showPassword, setShowPassword] = React.useState(false);
  const [error, setError] = React.useState('');
  const [loading, setLoading] = React.useState(false);

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await window.DB.registerUser(formData);
      window.location.href = 'dashboard.html';
    } catch (err) {
      setError(err.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => setFormData({...formData, [e.target.name]: e.target.value});

  return (
    <div className="min-h-screen flex items-center justify-center p-4 py-12">
      <div className="max-w-md w-full bg-white rounded-xl shadow-sm border border-gray-100 p-8">
        <div className="text-center mb-8">
          <div className="w-12 h-12 rounded-xl bg-[var(--primary-color)] flex items-center justify-center mx-auto mb-4 cursor-pointer" onClick={() => window.location.href='index.html'}>
            <div className="icon-network text-white text-2xl"></div>
          </div>
          <h2 className="text-2xl font-bold text-gray-900">Create an account</h2>
          <p className="text-gray-500 mt-2">Join CollabHub to start connecting.</p>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 p-4 rounded-lg mb-6 text-sm flex flex-col gap-2">
            <div className="flex items-center gap-2 font-medium">
              <span className="icon-circle-alert text-lg"></span>
              {error}
            </div>
            {error.includes('Email already exists') && (
              <p className="ml-6 text-red-500">
                It looks like you already have an account. <a href="login.html" className="font-bold hover:underline">Click here to log in</a> instead.
              </p>
            )}
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
            <input type="text" name="name" value={formData.name} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--primary-color)] outline-none" required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input type="email" name="email" value={formData.email} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--primary-color)] outline-none" required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
            <div className="relative">
              <input type={showPassword ? "text" : "password"} name="password" value={formData.password} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--primary-color)] outline-none pr-10" required />
              <button 
                type="button" 
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
                onClick={() => setShowPassword(!showPassword)}
              >
                <span className={showPassword ? "icon-eye-off text-lg" : "icon-eye text-lg"}></span>
              </button>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
            <select name="role" value={formData.role} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--primary-color)] outline-none">
              <option value="student">Student</option>
              <option value="professor">Professor</option>
              <option value="alumni">Alumni</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">University</label>
              <input type="text" name="university" value={formData.university} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--primary-color)] outline-none" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Major / Dept</label>
              <input type="text" name="major" value={formData.major} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--primary-color)] outline-none" required />
            </div>
          </div>
          <button type="submit" className="btn btn-primary w-full mt-6" disabled={loading}>
            {loading ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <p className="text-center text-sm text-gray-500 mt-8">
          Already have an account? <a href="login.html" className="text-[var(--primary-color)] font-medium hover:underline">Log in</a>
        </p>
      </div>
    </div>
  );
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<RegisterApp />);