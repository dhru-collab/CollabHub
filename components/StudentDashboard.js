function StudentDashboard({ user, setActiveTab }) {
  const [projects, setProjects] = React.useState(window.MOCK_DATA.projects);
  const { internships } = window.MOCK_DATA;
  const [requestedProjects, setRequestedProjects] = React.useState(new Set());
  const [appliedInternships, setAppliedInternships] = React.useState(new Set());
  const [recentMessages, setRecentMessages] = React.useState([]);

  React.useEffect(() => {
    const loadData = async () => {
      try {
        if (window.DB) {
          const currentUser = window.DB.getCurrentUser();
          if (window.DB.fetchMessages && window.DB.fetchUsers) {
            const [dbMessages, dbUsers] = await Promise.all([
              window.DB.fetchMessages(),
              window.DB.fetchUsers()
            ]);
            if (currentUser && dbMessages && dbUsers) {
              let dbMentorships = [];
              if (window.DB && window.DB.fetchMentorships) {
                dbMentorships = await window.DB.fetchMentorships();
              }

              let dbProjects = [];
              if (window.DB && window.DB.fetchProjects) {
                dbProjects = await window.DB.fetchProjects();
              }

              const combinedProjects = [
                ...(window.MOCK_DATA?.projects || []),
                ...(dbProjects || [])
              ];

              const allowedContactIds = new Set();
              const allowedContactNames = new Set();
              const currentUserName = currentUser.name?.trim().toLowerCase();

              const findUserIdByName = (name) => {
                if (!name) return null;
                const normalized = name.trim().toLowerCase();
                const match = dbUsers.find(u => u.name?.trim().toLowerCase() === normalized);
                return match?.id || null;
              };

              const addContact = (id, name) => {
                if (id) {
                  allowedContactIds.add(id);
                } else if (name) {
                  allowedContactNames.add(name.trim().toLowerCase());
                }
              };

              combinedProjects.forEach(project => {
                const authorName = (project.authorName || project.author || '').trim().toLowerCase();
                const requesters = project.requests || [];
                const team = project.team || [];

                const isCurrentAuthor = authorName && authorName === currentUserName;
                const isCurrentTeamMember = team.some(member => {
                  const memberName = member.name?.trim().toLowerCase();
                  return (member.id && member.id === currentUser.id) ||
                    (member.userId && member.userId === currentUser.id) ||
                    (memberName && memberName === currentUserName);
                });
                const isCurrentRequester = requesters.some(req => {
                  const reqName = req.name?.trim().toLowerCase();
                  return (req.id && req.id === currentUser.id) ||
                    (req.userId && req.userId === currentUser.id) ||
                    (reqName && reqName === currentUserName);
                });

                if (!isCurrentAuthor && !isCurrentTeamMember && !isCurrentRequester) return;

                if (!isCurrentAuthor && authorName && authorName !== currentUserName) {
                  addContact(findUserIdByName(authorName), authorName);
                }

                team.forEach(member => {
                  const memberName = member.name?.trim().toLowerCase();
                  if (memberName && memberName !== currentUserName) {
                    addContact(member.id || member.userId, member.name);
                  }
                });

                requesters.forEach(req => {
                  const reqName = req.name?.trim().toLowerCase();
                  if (reqName && reqName !== currentUserName) {
                    addContact(req.id || req.userId, req.name);
                  }
                });
              });

              dbMentorships.filter(m => ['active', 'pending'].includes(m.status)).forEach(m => {
                if (m.studentId === currentUser.id) {
                  if (m.professorId) addContact(m.professorId);
                  if (m.alumniId) addContact(m.alumniId);
                }
                if (m.professorId === currentUser.id || m.alumniId === currentUser.id) {
                  addContact(m.studentId);
                }
              });

              const myMsgs = dbMessages.filter(m => {
                const involvesCurrentUser = m.receiverId === currentUser.id || m.senderId === currentUser.id;
                if (!involvesCurrentUser) return false;
                const otherId = m.senderId === currentUser.id ? m.receiverId : m.senderId;
                const otherUser = dbUsers.find(u => u.id === otherId);
                const normalized = otherUser?.name?.trim().toLowerCase();
                return allowedContactIds.has(otherId) || (normalized && allowedContactNames.has(normalized));
              });

              const latest = myMsgs.sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()).slice(0, 4);
              const formatted = latest.map(m => {
                const otherId = m.senderId === currentUser.id ? m.receiverId : m.senderId;
                const otherUser = dbUsers.find(u => u.id === otherId);
                return {
                  id: m.id,
                  sender: otherUser ? otherUser.name : 'Unknown User',
                  preview: m.text,
                  time: new Date(m.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})
                };
              });
              if (formatted.length > 0) setRecentMessages(formatted);
            }
          }

          if (window.DB.fetchProjects) {
            const dbProjects = await window.DB.fetchProjects();
          if (dbProjects && dbProjects.length > 0) {
            const mappedProjects = dbProjects.map(p => ({
              id: p.id,
              title: p.title,
              skills: p.skills || [],
              teamSize: p.teamSize,
              author: p.authorName,
              role: 'Student',
              team: p.team || [{ name: p.authorName, role: 'Student' }],
              requests: p.requests || []
            }));
            const combined = [...mappedProjects, ...window.MOCK_DATA.projects];
            // Deduplicate by title to prevent local and DB overlaps showing duplicate entries
            const uniqueProjects = Array.from(new Map(combined.map(p => [(p.title || '').trim().toLowerCase(), p])).values());
            setProjects(uniqueProjects);

            const currentUser = window.DB?.getCurrentUser();
            if (currentUser) {
              const pendingIds = new Set(uniqueProjects
                .filter(p => p.requests?.some(req => req.userId === currentUser.id || req.id === currentUser.id || req.name === currentUser.name))
                .map(p => p.id));
              setRequestedProjects(pendingIds);
            }
          }
          }
        }
      } catch (error) {
        console.warn('Silent catch in StudentDashboard loadData:', error);
      }
    };
    loadData();
  }, []);

  const handleRequestJoin = (event, id) => {
    event.preventDefault();
    event.stopPropagation();
    if (requestedProjects.has(id)) return;
    setRequestedProjects(prev => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

  const handleApplyInternship = (id) => {
    setAppliedInternships(prev => new Set(prev).add(id));
    if (window.MOCK_DATA && window.MOCK_DATA.internships) {
      window.MOCK_DATA.internships = window.MOCK_DATA.internships.map(i => {
        if (i.id === id) {
          return { ...i, applications: [...(i.applications || []), { studentName: user?.name, status: 'Applied' }] };
        }
        return i;
      });
      if (window.saveMockData) window.saveMockData();
    }
  };

  return (
    <div className="p-6 h-full overflow-y-auto" data-name="student-dashboard" data-file="components/StudentDashboard.js">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-2xl font-bold text-[var(--secondary-color)]">Welcome {user?.name || 'Student'}!</h2>
          <p className="text-[var(--text-muted)]">Track your projects and apply for new opportunities.</p>
        </div>
        <div className="text-sm text-gray-500 mt-2">
           Explore all your features in the sidebar!
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: AI Recommended Projects */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold flex items-center gap-2">
              <span className="icon-sparkles text-[var(--primary-color)]"></span> Recommended Projects
            </h3>
            <button 
              className="text-sm text-[var(--primary-color)] hover:underline"
              onClick={() => setActiveTab && setActiveTab('projects')}
            >
              View All
            </button>
          </div>
          
          <div className="grid sm:grid-cols-2 gap-4">
            {projects.map(p => (
              <div key={p.id} className="glass-card p-5 hover:shadow-md transition-shadow">
                <div className="flex justify-between items-start mb-3">
                  <h4 className="font-bold text-lg">{p.title}</h4>
                  <span className="text-xs font-medium bg-blue-50 text-blue-600 px-2 py-1 rounded-full">{p.teamSize} spots</span>
                </div>
                <div className="flex flex-wrap gap-2 mb-4">
                  {p.skills.map(s => (
                    <span key={s} className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-md">{s}</span>
                  ))}
                </div>
                <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center text-xs">{p.author[0]}</div>
                    <span className="text-sm text-gray-600">{p.author}</span>
                  </div>
                  <button 
                    type="button"
                    className={`text-sm font-medium hover:underline flex items-center gap-1 ${requestedProjects.has(p.id) ? 'text-green-600' : 'text-[var(--primary-color)]'}`}
                    onClick={(e) => handleRequestJoin(e, p.id)}
                    disabled={requestedProjects.has(p.id)}
                  >
                    {requestedProjects.has(p.id) ? <><span className="icon-check"></span> Requested</> : 'Request to Join'}
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between mt-8">
            <h3 className="text-lg font-bold flex items-center gap-2">
              <span className="icon-briefcase text-[var(--primary-color)]"></span> Latest Internships
            </h3>
          </div>
          <div className="space-y-4">
            {internships.map(i => (
              <div key={i.id} className="glass-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h4 className="font-bold text-lg">{i.role}</h4>
                  <div className="flex items-center gap-4 text-sm text-gray-500 mt-1">
                    <span className="flex items-center gap-1"><span className="icon-building-2"></span> {i.company}</span>
                    <span className="flex items-center gap-1"><span className="icon-map-pin"></span> {i.location}</span>
                    <span className="flex items-center gap-1 text-green-600 font-medium"><span className="icon-banknote"></span> {i.stipend}</span>
                  </div>
                </div>
                {(() => {
                  const application = i.applications?.find(app => app.studentName === user?.name);
                  const isApplied = application || appliedInternships.has(i.id);
                  
                  if (application?.status === 'Accepted' || application?.status === 'On going') {
                    return <span className="px-3 py-1.5 bg-blue-50 text-blue-700 rounded-lg text-sm font-medium flex items-center gap-1"><span className="icon-play"></span> On going</span>;
                  }
                  if (application?.status === 'Rejected') {
                    return <span className="px-3 py-1.5 bg-red-50 text-red-700 rounded-lg text-sm font-medium flex items-center gap-1"><span className="icon-x"></span> Rejected</span>;
                  }
                  if (isApplied) {
                    return <button className="btn whitespace-nowrap bg-green-50 text-green-700 border border-green-200 cursor-default" disabled><span className="icon-check mr-1"></span> Applied</button>;
                  }
                  return (
                    <button className="btn btn-secondary whitespace-nowrap" onClick={() => handleApplyInternship(i.id)}>
                      Apply Now
                    </button>
                  );
                })()}
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Stats & Notifications */}
        <div className="space-y-6">
          <div className="glass-card p-5 bg-gradient-to-br from-[var(--primary-color)] to-indigo-800 text-white border-none">
            <h3 className="font-bold mb-4">Your Progress</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white/10 p-3 rounded-lg backdrop-blur-sm">
                <div className="text-2xl font-bold mb-1">2</div>
                <div className="text-xs text-indigo-100">Active Projects</div>
              </div>
              <div className="bg-white/10 p-3 rounded-lg backdrop-blur-sm">
                <div className="text-2xl font-bold mb-1">5</div>
                <div className="text-xs text-indigo-100">Applications</div>
              </div>
            </div>
          </div>

          <div className="glass-card p-5">
            <h3 className="font-bold mb-4 border-b border-gray-100 pb-2">Recent Messages</h3>
            <div className="space-y-4">
              {recentMessages.map(m => (
                <div key={m.id} className="flex gap-3 cursor-pointer group">
                  <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0 font-bold uppercase">
                    {(m.sender || '?').charAt(0)}
                  </div>
                  <div className="overflow-hidden">
                    <div className="flex justify-between items-baseline mb-0.5">
                      <h5 className="text-sm font-bold group-hover:text-[var(--primary-color)] transition-colors truncate pr-2">{m.sender}</h5>
                      <span className="text-xs text-gray-400">{m.time}</span>
                    </div>
                    <p className="text-xs text-gray-500 truncate">{m.preview}</p>
                  </div>
                </div>
              ))}
            </div>
            <button 
              className="w-full text-center text-sm text-[var(--primary-color)] mt-4 font-medium hover:underline"
              onClick={() => setActiveTab && setActiveTab('messages')}
            >
              View All Messages
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}