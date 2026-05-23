function AlumniDashboard({ user, setActiveTab }) {
  const [internships, setInternships] = React.useState([]);
  const [mentees, setMentees] = React.useState([]);
  const [projects, setProjects] = React.useState([]);
  const [reviewModalOpen, setReviewModalOpen] = React.useState(false);
  const [selectedProject, setSelectedProject] = React.useState(null);
  
  // Review Form State
  const [rating, setRating] = React.useState(0);
  const [feedback, setFeedback] = React.useState('');
  const [isFeatured, setIsFeatured] = React.useState(false);

  React.useEffect(() => {
    const loadData = async () => {
      try {
        // Load Internships
        if (window.MOCK_DATA?.internships) {
          const myInternships = window.MOCK_DATA.internships.filter(i => i.poster.includes(user.name));
          setInternships(myInternships);
        }

        // Load Mentorships
        if (window.DB && window.DB.fetchMentorships) {
          let allMentorships = await window.DB.fetchMentorships();
          const myMentorships = allMentorships.filter(m => m.professorId === user?.id);
          
          const formattedMentees = myMentorships.map(m => ({
            id: m.id,
            studentId: m.studentId,
            name: m.studentName,
            status: m.status,
            message: m.message,
            nextMeeting: m.status === 'active' ? 'Unscheduled' : '-'
          }));
          setMentees(formattedMentees);
        }

        // Load Projects
        let dbProjects = [];
        if (window.DB && window.DB.fetchProjects) {
          dbProjects = await window.DB.fetchProjects();
        }
        const mappedProjects = dbProjects.map(p => ({
          ...p,
          feedbacks: p.feedbacks || [],
          featured: p.featured || false
        }));
        
        const mockProjects = window.MOCK_DATA?.projects || [];
        const combined = [...mappedProjects, ...mockProjects];
        const uniqueProjects = Array.from(new Map(combined.map(p => [(p.title || '').trim().toLowerCase(), p])).values());
        setProjects(uniqueProjects);

      } catch (error) {
        console.warn('Silent catch in AlumniDashboard loadData:', error);
      }
    };
    if (user?.id) {
      loadData();
    }
  }, [user?.id]);

  const handleUpdateMentorship = async (id, newStatus) => {
    try {
      if (window.DB && window.DB.updateMentorship) {
        await window.DB.updateMentorship(id, { status: newStatus });
        setMentees(prev => prev.map(m => m.id === id ? { ...m, status: newStatus } : m));
      }
    } catch (e) {
      console.warn('Failed to update mentorship status');
    }
  };

  const openReviewModal = (project) => {
    setSelectedProject(project);
    const existingReview = project.feedbacks?.find(f => f.professorId === user.id);
    if (existingReview) {
      setRating(existingReview.rating);
      setFeedback(existingReview.text);
    } else {
      setRating(0);
      setFeedback('');
    }
    setIsFeatured(project.featured || false);
    setReviewModalOpen(true);
  };

  const handleSaveReview = async () => {
    if (!selectedProject) return;

    const newFeedback = {
      id: Date.now(),
      professorId: user.id,
      professorName: user.name,
      rating,
      text: feedback,
      date: new Date().toLocaleDateString()
    };

    const existingFeedbacks = selectedProject.feedbacks || [];
    const filteredFeedbacks = existingFeedbacks.filter(f => f.professorId !== user.id);
    const updatedFeedbacks = [...filteredFeedbacks, newFeedback];

    const updatedData = {
      feedbacks: updatedFeedbacks,
      featured: isFeatured
    };

    try {
      if (window.DB && window.DB.updateProject && typeof selectedProject.id === 'string') {
        await window.DB.updateProject(selectedProject.id, updatedData);
      }
    } catch (e) {
      console.log('Failed to update in DB, using fallback');
    }

    const updatedList = projects.map(p => 
      p.id === selectedProject.id ? { ...p, ...updatedData } : p
    );
    
    setProjects(updatedList);
    if (window.MOCK_DATA) {
      window.MOCK_DATA.projects = updatedList;
      if (window.saveMockData) window.saveMockData();
    }

    setReviewModalOpen(false);
    setSelectedProject(null);
  };

  const activeMenteeNames = mentees.filter(m => m.status === 'active').map(m => m.name);
  
  const pendingReviews = projects.filter(p => 
    !p.feedbacks?.some(f => f.professorId === user?.id) && 
    activeMenteeNames.includes(p.author)
  );
  
  const completedReviews = projects.filter(p => 
    p.feedbacks?.some(f => f.professorId === user?.id)
  );

  return (
    <div className="p-6 h-full overflow-y-auto" data-name="alumni-dashboard" data-file="components/AlumniDashboard.js">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-2xl font-bold text-[var(--secondary-color)]">Welcome, {user?.name || 'Alumni'}!</h2>
          <p className="text-[var(--text-muted)]">Give back to the community by mentoring students and posting opportunities.</p>
        </div>
        <div className="flex gap-3">
          <button className="btn btn-secondary" onClick={() => setActiveTab('internships')}>
            <span className="icon-plus mr-2"></span> Post Internship
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column */}
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-card p-5">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold flex items-center gap-2">
                <span className="icon-briefcase text-[var(--primary-color)]"></span> My Posted Internships
              </h3>
              <button className="text-sm text-[var(--primary-color)] hover:underline" onClick={() => setActiveTab('internships')}>View All</button>
            </div>
            
            <div className="space-y-4">
              {internships.length === 0 ? (
                <div className="text-center py-6 text-gray-500 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                  <p>You haven't posted any internships yet.</p>
                  <button className="btn btn-primary mt-3 text-sm" onClick={() => setActiveTab('internships')}>Post an Opportunity</button>
                </div>
              ) : (
                internships.map(i => (
                  <div key={i.id} className="border border-gray-100 p-4 rounded-lg flex justify-between items-center hover:bg-gray-50 transition-colors">
                    <div>
                      <h4 className="font-bold text-gray-900">{i.role}</h4>
                      <p className="text-sm text-gray-500">{i.company} • {i.location}</p>
                    </div>
                    <span className="bg-green-50 text-green-700 text-xs font-bold px-2 py-1 rounded">Active</span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="glass-card p-0 overflow-hidden">
            <div className="p-5 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <h3 className="text-lg font-bold flex items-center gap-2">
                <span className="icon-book-check text-[var(--primary-color)]"></span> Mentees' Projects
              </h3>
              <span className="bg-indigo-100 text-indigo-700 text-xs font-bold px-2.5 py-1 rounded-full">
                {pendingReviews.length} Pending
              </span>
            </div>
            
            <div className="divide-y divide-gray-100">
              {pendingReviews.length === 0 ? (
                <div className="p-8 text-center text-gray-500 flex flex-col items-center gap-2">
                  <span className="icon-folder-search text-3xl text-gray-300"></span>
                  {activeMenteeNames.length === 0 
                    ? "You don't have any active mentees yet. Accept mentorship requests to review their projects." 
                    : "No pending projects from your mentees right now."}
                </div>
              ) : (
                pendingReviews.map(p => (
                  <div key={p.id} className="p-5 hover:bg-gray-50 transition-colors">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <h4 className="font-bold text-lg text-gray-900">{p.title}</h4>
                        <p className="text-sm text-gray-500 mb-2">By {p.author}</p>
                      </div>
                      <button className="btn btn-secondary text-sm shrink-0" onClick={() => openReviewModal(p)}>
                        Evaluate
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {p.skills?.map((s, i) => (
                        <span key={i} className="text-xs bg-gray-200 text-gray-700 px-2 py-1 rounded-md">{s}</span>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="glass-card p-0 overflow-hidden">
            <div className="p-5 border-b border-gray-100 bg-gray-50/50">
              <h3 className="text-lg font-bold flex items-center gap-2">
                <span className="icon-star text-amber-500"></span> Recently Evaluated
              </h3>
            </div>
            <div className="divide-y divide-gray-100">
              {completedReviews.slice(0, 3).map(p => (
                <div key={p.id} className="p-5 flex justify-between items-center hover:bg-gray-50 transition-colors cursor-pointer" onClick={() => openReviewModal(p)}>
                  <div>
                    <h4 className="font-bold text-gray-900 flex items-center gap-2">
                      {p.title}
                      {p.featured && <span className="icon-award text-amber-500 text-lg" title="Featured Project"></span>}
                    </h4>
                    <p className="text-sm text-gray-500">Reviewed on {p.feedbacks?.find(f => f.professorId === user.id)?.date}</p>
                  </div>
                  <div className="flex items-center text-amber-500">
                    <span className="font-bold mr-1">{p.feedbacks?.find(f => f.professorId === user.id)?.rating}</span>
                    <span className="icon-star text-sm fill-current"></span>
                  </div>
                </div>
              ))}
              {completedReviews.length === 0 && (
                <div className="p-6 text-center text-sm text-gray-500">
                  No evaluated projects yet.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          <div className="glass-card p-5 bg-gradient-to-br from-slate-800 to-slate-900 text-white border-none">
            <h3 className="font-bold mb-4">Your Impact</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white/10 p-3 rounded-lg backdrop-blur-sm">
                <div className="text-2xl font-bold mb-1">{completedReviews.length}</div>
                <div className="text-xs text-slate-300">Evaluations</div>
              </div>
              <div className="bg-white/10 p-3 rounded-lg backdrop-blur-sm">
                <div className="text-2xl font-bold mb-1">{internships.length}</div>
                <div className="text-xs text-slate-300">Opportunities</div>
              </div>
            </div>
          </div>

          <div className="glass-card p-5">
            <h3 className="font-bold mb-4 border-b border-gray-100 pb-2 flex items-center justify-between">
              <span className="flex items-center gap-2"><span className="icon-users text-[var(--primary-color)]"></span> Mentorship</span>
              <span className="text-xs bg-gray-100 px-2 py-1 rounded text-gray-600">{mentees.filter(m => m.status === 'active').length} Active</span>
            </h3>
            <div className="space-y-4 max-h-80 overflow-y-auto pr-1">
              {mentees.filter(m => m.status !== 'rejected').map(m => (
                <div key={m.id} className={`flex flex-col gap-2 p-3 rounded-lg border ${m.status === 'pending' ? 'bg-orange-50/50 border-orange-100' : 'bg-gray-50 border-gray-100'}`}>
                  <div className="flex gap-3 items-center group">
                    <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0 font-bold uppercase">
                      {m.name.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h5 className="text-sm font-bold truncate flex items-center gap-2">
                        {m.name}
                        {m.status === 'pending' && <span className="w-2 h-2 rounded-full bg-orange-500"></span>}
                      </h5>
                      <p className="text-xs text-gray-500 truncate">{m.status === 'active' ? 'Active Mentee' : 'Mentorship Request'}</p>
                    </div>
                    {m.status === 'active' && (
                      <button className="text-gray-400 hover:text-[var(--primary-color)] p-1" onClick={() => setActiveTab('messages')}>
                        <span className="icon-message-square text-lg"></span>
                      </button>
                    )}
                  </div>
                  
                  {m.status === 'pending' && (
                    <div className="flex gap-2 mt-1 ml-12">
                      <button 
                        onClick={() => handleUpdateMentorship(m.id, 'active')}
                        className="text-xs bg-green-50 text-green-700 border border-green-200 px-3 py-1.5 rounded-md font-bold hover:bg-green-100 transition-colors flex-1"
                      >
                        Accept
                      </button>
                      <button 
                        onClick={() => handleUpdateMentorship(m.id, 'rejected')}
                        className="text-xs bg-white text-red-600 border border-red-200 px-3 py-1.5 rounded-md font-bold hover:bg-red-50 transition-colors flex-1"
                      >
                        Decline
                      </button>
                    </div>
                  )}
                </div>
              ))}
              {mentees.length === 0 && (
                <div className="text-center text-sm text-gray-500 py-4">No mentorship requests yet.</div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Review Modal */}
      {reviewModalOpen && selectedProject && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
              <h3 className="text-lg font-bold">Evaluate: {selectedProject.title}</h3>
              <button onClick={() => setReviewModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <span className="icon-x text-xl"></span>
              </button>
            </div>
            <div className="p-6 space-y-5">
              <div>
                <label className="block text-sm font-medium mb-2">Rating (1-5)</label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map(star => (
                    <button 
                      key={star} 
                      className={`text-2xl transition-colors ${rating >= star ? 'text-amber-500' : 'text-gray-200'}`}
                      onClick={() => setRating(star)}
                    >
                      <span className={`icon-star ${rating >= star ? 'fill-current' : ''}`}></span>
                    </button>
                  ))}
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1">Structured Feedback</label>
                <textarea 
                  rows="4" 
                  value={feedback} 
                  onChange={e => setFeedback(e.target.value)} 
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--primary-color)]" 
                  placeholder="Provide constructive feedback on technical choices, scope, and implementation..."
                ></textarea>
              </div>
            </div>
            
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex justify-end gap-3">
              <button className="btn btn-secondary" onClick={() => setReviewModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSaveReview} disabled={!rating || !feedback.trim()}>
                Submit Evaluation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}