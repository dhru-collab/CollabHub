function ProfessorDashboard({ user, setActiveTab }) {
  const [projects, setProjects] = React.useState([]);
  const [reviewModalOpen, setReviewModalOpen] = React.useState(false);
  const [selectedProject, setSelectedProject] = React.useState(null);
  
  // Review Form State
  const [rating, setRating] = React.useState(0);
  const [feedback, setFeedback] = React.useState('');
  const [isFeatured, setIsFeatured] = React.useState(false);

  React.useEffect(() => {
    const loadProjects = async () => {
      try {
        let dbProjects = [];
        if (window.DB && window.DB.fetchProjects) {
          dbProjects = await window.DB.fetchProjects();
        }
        
        // Map and merge with mock data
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
        console.warn('Silent catch in ProfessorDashboard loadProjects:', error);
      }
    };
    loadProjects();
  }, []);

  const openReviewModal = (project) => {
    setSelectedProject(project);
    // Find if this professor already reviewed it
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

  const [mentees, setMentees] = React.useState([]);

  const loadMentorships = async () => {
    try {
      if (window.DB && window.DB.fetchMentorships) {
        let allMentorships = await window.DB.fetchMentorships();
        
        if (!allMentorships || allMentorships.length === 0) {
          allMentorships = [
            { id: 101, professorId: user?.id, studentId: 'mock-s1', studentName: 'Demo Student', status: 'active', message: 'Hello' },
            { id: 102, professorId: user?.id, studentId: 'mock-s2', studentName: 'Sarah Lee', status: 'pending', message: 'Mentorship request' }
          ];
        }

        const myMentorships = allMentorships.filter(m => m.professorId === user?.id);
        
        const formattedMentees = myMentorships.map(m => ({
          id: m.id,
          studentId: m.studentId,
          name: m.studentName,
          status: m.status, // 'pending', 'active', 'rejected'
          message: m.message,
          nextMeeting: m.status === 'active' ? 'Unscheduled' : '-'
        }));
        setMentees(formattedMentees);
      }
    } catch (error) {
      console.warn('Silent catch loading mentorships:', error);
    }
  };

  React.useEffect(() => {
    if (user?.id) {
      loadMentorships();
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

  const activeMenteeNames = mentees.filter(m => m.status === 'active').map(m => m.name);

  const isMenteeProject = (project) => {
    const authorName = (project.author || project.authorName || '').trim();
    const teamNames = (project.team || []).map(member => member.name?.trim()).filter(Boolean);

    return activeMenteeNames.includes(authorName) || teamNames.some(name => activeMenteeNames.includes(name));
  };

  const getProjectMentees = (project) => {
    const authorName = (project.author || project.authorName || '').trim();
    const teamNames = (project.team || []).map(member => member.name?.trim()).filter(Boolean);
    const menteeSet = new Set();

    if (activeMenteeNames.includes(authorName)) {
      menteeSet.add(authorName);
    }
    teamNames.forEach(name => {
      if (activeMenteeNames.includes(name)) {
        menteeSet.add(name);
      }
    });

    return Array.from(menteeSet);
  };

  const pendingReviews = projects.filter(p => 
    !p.feedbacks?.some(f => f.professorId === user?.id) && 
    isMenteeProject(p)
  );
  
  const completedReviews = projects.filter(p => 
    p.feedbacks?.some(f => f.professorId === user?.id)
  );

  return (
    <div className="p-6 h-full overflow-y-auto" data-name="professor-dashboard" data-file="components/ProfessorDashboard.js">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-2xl font-bold text-[var(--secondary-color)]">Welcome {user?.name || 'Professor'}!</h2>
          <p className="text-[var(--text-muted)]">Evaluate student projects and manage your mentorships.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Projects */}
        <div className="lg:col-span-2 space-y-6">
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
                        <p className="text-sm text-gray-500 mb-2">By {p.author || p.authorName}</p>
                        {getProjectMentees(p).length > 0 && (
                          <p className="text-sm text-gray-500">Mentee(s): {getProjectMentees(p).join(', ')}</p>
                        )}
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
                <div key={p.id} className="p-5 flex justify-between items-center">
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
            </div>
          </div>
        </div>

        {/* Right Column: Mentorship */}
        <div className="space-y-6">
          <div className="glass-card p-5 bg-gradient-to-br from-[var(--primary-color)] to-indigo-800 text-white border-none">
            <h3 className="font-bold mb-4">Your Impact</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white/10 p-3 rounded-lg backdrop-blur-sm">
                <div className="text-2xl font-bold mb-1">{completedReviews.length}</div>
                <div className="text-xs text-indigo-100">Evaluations</div>
              </div>
              <div className="bg-white/10 p-3 rounded-lg backdrop-blur-sm">
                <div className="text-2xl font-bold mb-1">2</div>
                <div className="text-xs text-indigo-100">Active Mentees</div>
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
                      <p className="text-xs text-gray-500 truncate">{m.status === 'active' ? `Next: ${m.nextMeeting}` : 'Mentorship Request'}</p>
                    </div>
                    {m.status === 'active' && (
                      <button className="text-gray-400 hover:text-[var(--primary-color)] p-1"><span className="icon-message-square text-lg"></span></button>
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

              <div className="flex items-center gap-3 p-3 bg-amber-50 border border-amber-100 rounded-lg cursor-pointer" onClick={() => setIsFeatured(!isFeatured)}>
                <div className={`w-5 h-5 rounded flex items-center justify-center ${isFeatured ? 'bg-amber-500 text-white' : 'bg-white border border-amber-200'}`}>
                  {isFeatured && <span className="icon-check text-sm"></span>}
                </div>
                <div>
                  <div className="font-bold text-sm text-amber-900">Mark as Recommended / Featured</div>
                  <div className="text-xs text-amber-700">This will highlight the project on the student dashboard.</div>
                </div>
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