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
          <div className="text-center p-8">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Dashboard Error</h1>
            <button onClick={() => window.location.reload()} className="btn btn-primary">Reload Page</button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function DashboardApp() {
  const [user, setUser] = React.useState(null);
  const [role, setRole] = React.useState('student');
  const [activeTab, setActiveTab] = React.useState('home');
  const [showNotifications, setShowNotifications] = React.useState(false);
  const [viewingUser, setViewingUser] = React.useState(null);
  const [messageCount, setMessageCount] = React.useState(0);
  const [notificationCount, setNotificationCount] = React.useState(0);
  const [notifications, setNotifications] = React.useState([]);

  const checkMessages = async () => {
    try {
      const currentUser = window.DB?.getCurrentUser();
      if (!currentUser) {
        setMessageCount(0);
        return;
      }

      let msgs = [];
      if (window.DB && window.DB.fetchMessages) {
        msgs = await window.DB.fetchMessages();
      }

      if (activeTab === 'messages') {
        setMessageCount(0);
        localStorage.setItem(`msgs_viewed_${currentUser.id}`, Date.now().toString());
      } else {
        const lastViewed = parseInt(localStorage.getItem(`msgs_viewed_${currentUser.id}`) || '0', 10);
        if (msgs && msgs.length > 0) {
          const myNewMsgs = msgs.filter(m => m.receiverId === currentUser.id && (!m.timestamp || new Date(m.timestamp).getTime() > lastViewed));
          setMessageCount(myNewMsgs.length);
        } else {
          const mockMessages = window.MOCK_DATA?.messages || [];
          setMessageCount(lastViewed === 0 ? mockMessages.length : 0);
        }
      }

      // Check Mentorship Requests for Mentors (Professors and Alumni)
      if ((currentUser.role === 'professor' || currentUser.role === 'alumni') && window.DB && window.DB.fetchMentorships) {
        const allMentorships = await window.DB.fetchMentorships();
        const pending = allMentorships.filter(m => m.professorId === currentUser.id && m.status === 'pending');
        setNotificationCount(pending.length);
        setNotifications(pending.map(p => ({
          id: p.id,
          text: `${p.studentName} requested you as a mentor.`,
          type: 'mentorship'
        })));
      }

    } catch (e) {
      setMessageCount(0);
    }
  };

  React.useEffect(() => {
    checkMessages();
    const interval = setInterval(checkMessages, 5000);
    return () => clearInterval(interval);
  }, [activeTab, user]);

  React.useEffect(() => {
    if (activeTab === 'messages' && user) {
      setMessageCount(0);
      localStorage.setItem(`msgs_viewed_${user.id}`, Date.now().toString());
    }
  }, [activeTab, user]);

  const handleViewProfile = async (userName) => {
    if (!userName) return;
    try {
      const users = window.DB ? await window.DB.fetchUsers() : [];
      const u = users.find(user => user.name === userName);
      if (u) {
        setViewingUser(u);
      } else {
        setViewingUser({ name: userName, role: 'student', email: 'hidden@example.com', university: 'Unknown', major: 'Unknown' });
      }
      setActiveTab('profile');
    } catch (e) {
      // Silently handle error and fallback to mock view
      setViewingUser({ name: userName, role: 'student', email: 'hidden@example.com', university: 'Unknown', major: 'Unknown' });
      setActiveTab('profile');
    }
  };

  const handleSidebarProfileClick = () => {
    setViewingUser(null);
    setActiveTab('profile');
  };

  React.useEffect(() => {
    const currentUser = window.DB?.getCurrentUser();
    if (!currentUser) {
      window.location.href = 'login.html';
    } else {
      setUser(currentUser);
      setRole(currentUser.role);
    }
  }, []);

  if (!user) return <div className="h-screen flex items-center justify-center"><div className="icon-loader animate-spin text-4xl text-[var(--primary-color)]"></div></div>;

  const handleLogout = () => {
    if (window.DB) window.DB.logoutUser();
  };

  try {
    return (
      <div className="flex h-screen bg-[var(--bg-color)]" data-name="dashboard-layout" data-file="dashboard-app.js">
        {/* Sidebar */}
        <aside className="w-[var(--sidebar-width)] bg-white border-r border-gray-200 flex flex-col hidden md:flex shrink-0">
          <div className="h-16 flex items-center px-6 border-b border-gray-100 cursor-pointer" onClick={() => window.location.href='index.html'}>
            <div className="w-8 h-8 rounded-lg bg-[var(--primary-color)] flex items-center justify-center mr-3">
              <div className="icon-network text-white"></div>
            </div>
            <span className="text-lg font-bold text-[var(--secondary-color)]">CollabHub</span>
          </div>

          <div className="p-4 flex-grow space-y-1">
            <div className={`sidebar-item ${activeTab === 'home' ? 'active' : ''}`} onClick={() => setActiveTab('home')}>
              <span className="icon-house text-lg"></span> Dashboard
            </div>
            <div className={`sidebar-item ${activeTab === 'profile' && !viewingUser ? 'active' : ''}`} onClick={handleSidebarProfileClick}>
              <span className="icon-user text-lg"></span> My Profile
            </div>
            <div className={`sidebar-item ${activeTab === 'projects' ? 'active' : ''}`} onClick={() => setActiveTab('projects')}>
              <span className="icon-folder-kanban text-lg"></span> Projects
            </div>
            <div className={`sidebar-item ${activeTab === 'internships' ? 'active' : ''}`} onClick={() => setActiveTab('internships')}>
              <span className="icon-briefcase text-lg"></span> Internships
            </div>
            {role === 'student' && (
              <div className={`sidebar-item ${activeTab === 'mentors' ? 'active' : ''}`} onClick={() => setActiveTab('mentors')}>
                <span className="icon-graduation-cap text-lg"></span> Find Mentors
              </div>
            )}
            <div className={`sidebar-item ${activeTab === 'messages' ? 'active' : ''}`} onClick={() => setActiveTab('messages')}>
              <span className="icon-message-square text-lg"></span> Messages
              {messageCount > 0 && (
                <span className="ml-auto bg-[var(--primary-color)] text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                  {messageCount}
                </span>
              )}
            </div>
            {(role === 'professor' || role === 'alumni') && (
              <div className={`sidebar-item ${activeTab === 'mentorship' ? 'active' : ''}`} onClick={() => setActiveTab('mentorship')}>
                <span className="icon-graduation-cap text-lg"></span> Mentorship
              </div>
            )}
          </div>

        </aside>

        {/* Main Content Area */}
        <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
          {/* Topbar */}
          <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6 shrink-0">
            <div className="flex items-center md:hidden">
              <button className="text-gray-500 hover:text-gray-700">
                <span className="icon-menu text-2xl"></span>
              </button>
              <span className="ml-4 font-bold text-lg">CollabHub</span>
            </div>
            
            <div className="hidden md:flex flex-1 max-w-md relative">
              <span className="icon-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"></span>
              <input 
                type="text" 
                placeholder="Search projects, people, or internships..." 
                className="w-full bg-gray-50 border border-gray-200 text-sm rounded-full pl-10 pr-4 py-2 focus:outline-none focus:border-[var(--primary-color)] transition-colors"
              />
            </div>

            <div className="flex items-center gap-4 ml-auto">
              <div className="relative">
                <button 
                  className="relative text-gray-500 hover:text-[var(--secondary-color)] transition-colors mt-1"
                  onClick={() => setShowNotifications(!showNotifications)}
                >
                  <span className="icon-bell text-xl"></span>
                  {notificationCount > 0 && (
                    <span className="absolute top-0 right-0 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white"></span>
                  )}
                </button>
                {showNotifications && (
                  <div className="absolute right-0 mt-2 w-72 bg-white rounded-xl shadow-lg border border-gray-100 py-2 z-50">
                    <div className="px-4 py-2 border-b border-gray-50 font-bold text-sm flex justify-between">
                      Notifications
                      {notificationCount > 0 && <span className="bg-red-100 text-red-600 text-xs px-2 py-0.5 rounded-full">{notificationCount}</span>}
                    </div>
                    <div className="max-h-64 overflow-y-auto">
                      {notifications.length > 0 ? notifications.map(n => (
                        <div key={n.id} className="px-4 py-3 text-sm text-gray-700 border-b border-gray-50 hover:bg-gray-50 cursor-pointer" onClick={() => { setShowNotifications(false); setActiveTab('home'); }}>
                          <span className="icon-graduation-cap text-[var(--primary-color)] mr-2"></span>
                          {n.text}
                        </div>
                      )) : (
                        <div className="px-4 py-3 text-sm text-gray-500 text-center">No new notifications</div>
                      )}
                    </div>
                  </div>
                )}
              </div>
              
              <div className="relative group cursor-pointer" onClick={handleLogout} title="Click to logout">
                <div className="h-8 w-8 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-sm border border-indigo-200 uppercase overflow-hidden">
                  {user.avatar ? (
                    <img src={user.avatar} alt="User Avatar" className="w-full h-full object-cover" />
                  ) : (
                    user.name ? user.name.charAt(0) : 'U'
                  )}
                </div>
                <div className="absolute right-0 mt-2 w-32 bg-white rounded-lg shadow-lg border border-gray-100 py-1 hidden group-hover:block z-50">
                  <div className="px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2">
                    <span className="icon-log-out"></span> Logout
                  </div>
                </div>
              </div>
            </div>
          </header>

          {/* Dynamic Content */}
          <div className="flex-1 overflow-hidden bg-[var(--bg-color)]">
            {role === 'student' && activeTab === 'home' && <StudentDashboard user={user} setActiveTab={setActiveTab} />}
            
            {/* Profile Views */}
            {activeTab === 'profile' && (viewingUser?.role === 'student' || (!viewingUser && role === 'student')) && <StudentProfile viewingUser={viewingUser} setActiveTab={setActiveTab} />}
            {activeTab === 'profile' && (viewingUser?.role === 'professor' || (!viewingUser && role === 'professor')) && <ProfessorProfile viewingUser={viewingUser} setActiveTab={setActiveTab} />}
            {activeTab === 'profile' && (viewingUser?.role === 'alumni' || (!viewingUser && role === 'alumni')) && <AlumniProfile viewingUser={viewingUser} setActiveTab={setActiveTab} />}
            
            {activeTab === 'projects' && <ProjectsView onViewProfile={handleViewProfile} />}
            {activeTab === 'internships' && <InternshipsView onViewProfile={handleViewProfile} />}
            {role === 'student' && activeTab === 'mentors' && <MentorsView onViewProfile={handleViewProfile} />}
            {activeTab === 'messages' && <MessagesView />}

            {role === 'professor' && activeTab === 'home' && <ProfessorDashboard user={user} setActiveTab={setActiveTab} />}
            {role === 'alumni' && activeTab === 'home' && <AlumniDashboard user={user} setActiveTab={setActiveTab} />}
            {(role === 'professor' || role === 'alumni') && activeTab === 'mentorship' && <MentorshipView user={user} setActiveTab={setActiveTab} />}

            {((!['student', 'professor', 'alumni'].includes(role)) || ((role === 'professor' || role === 'alumni') && !['home', 'projects', 'internships', 'messages', 'mentorship'].includes(activeTab))) && (
              <div className="h-full flex items-center justify-center text-gray-400 flex-col gap-4">
                <span className="icon-wrench text-4xl"></span>
                <p>This view ({role} - {activeTab}) is under construction for the prototype.</p>
              </div>
            )}
          </div>
        </main>
      </div>
    );
  } catch (error) {
    return null;
  }
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <ErrorBoundary>
    <DashboardApp />
  </ErrorBoundary>
);