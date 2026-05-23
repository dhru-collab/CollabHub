function ProjectsView({ onViewProfile }) {
  const [activeTab, setActiveTab] = React.useState('explore');
  const [showModal, setShowModal] = React.useState(false);
  const [requestedProjects, setRequestedProjects] = React.useState(new Set());
  const [projectsList, setProjectsList] = React.useState([]);
  const [showEvaluationModal, setShowEvaluationModal] = React.useState(false);
  const [selectedProjectForEvaluation, setSelectedProjectForEvaluation] = React.useState(null);
  const [evaluationForm, setEvaluationForm] = React.useState({
    rating: 5,
    feedback: '',
    strengths: '',
    improvements: ''
  });
  const currentUser = window.DB?.getCurrentUser() || { name: 'Demo Student', role: 'student' };
  
  React.useEffect(() => {
    const loadProjects = async () => {
      try {
        if (window.DB && window.DB.fetchProjects) {
          const dbProjects = await window.DB.fetchProjects();
          if (dbProjects && dbProjects.length > 0) {
            // Map DB schema to component schema format
            const mappedProjects = dbProjects.map(p => ({
              id: p.id,
              title: p.title,
              description: p.description,
              skills: p.skills || [],
              teamSize: p.teamSize,
              author: p.authorName,
              role: 'Student', // Or derive from another field if stored
              team: p.team || [{ name: p.authorName, role: 'Student' }],
              requests: p.requests || []
            }));
            const pendingIds = new Set();
            mappedProjects.forEach(p => {
              if (p.requests?.some(req => req.userId === currentUser.id || req.id === currentUser.id || req.name === currentUser.name)) {
                pendingIds.add(p.id);
              }
            });
            setRequestedProjects(pendingIds);
            setProjectsList(mappedProjects);
          } else {
            setProjectsList([]);
          }
        } else {
          setProjectsList([]);
        }
      } catch (error) {
        console.warn('Silent catch in ProjectsView loadProjects:', error);
        setProjectsList([]);
      }
    };
    loadProjects();
  }, [currentUser.id, currentUser.name]);
  
  const [newProject, setNewProject] = React.useState({
    title: '', description: '', skills: '', teamSize: '1-2 members'
  });

  const handleRequestJoin = async (event, id) => {
    event.preventDefault();
    event.stopPropagation();

    if (requestedProjects.has(id)) return;

    const project = projectsList.find(p => p.id === id);
    if (!project) return;

    const alreadyRequested = project.requests?.some(req => req.userId === currentUser.id || req.id === currentUser.id || req.name === currentUser.name);
    if (alreadyRequested) {
      setRequestedProjects(prev => new Set(prev).add(id));
      return;
    }

    setRequestedProjects(prev => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });

    const newRequest = { id: Date.now(), userId: currentUser.id, name: currentUser.name, role: currentUser.role };
    const updatedRequests = [...(project.requests || []), newRequest];

    try {
      if (window.DB && window.DB.updateProject && typeof id === 'string') {
        await window.DB.updateProject(id, { requests: updatedRequests });
      }
    } catch (e) {
      // Handled silently
    }
    
    const updatedList = projectsList.map(p => p.id === id ? { ...p, requests: updatedRequests } : p);
    setProjectsList(updatedList);
  };

  const handlePostProject = async (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (!newProject.title) return;
    
    const skillsArray = newProject.skills.split(',').map(s => s.trim()).filter(Boolean);
    
    const dbProjectData = {
      title: newProject.title,
      description: newProject.description,
      skills: skillsArray,
      teamSize: newProject.teamSize,
      authorName: currentUser.name,
      requests: [],
      team: [{ name: currentUser.name, role: currentUser.role }]
    };
    
    try {
      if (window.DB && window.DB.createProject) {
        await window.DB.createProject(dbProjectData);
      }
    } catch (e) {
      console.log("Failed to save to DB, using fallback");
    }
    
    const projectEntry = {
      id: Date.now(),
      title: newProject.title,
      skills: skillsArray,
      teamSize: newProject.teamSize,
      author: currentUser.name,
      role: currentUser.role,
      team: [{ name: currentUser.name, role: currentUser.role }],
      requests: []
    };

    const updatedList = [projectEntry, ...projectsList];
    setProjectsList(updatedList);
    
    setNewProject({ title: '', description: '', skills: '', teamSize: '1-2 members' });
    setShowModal(false);
    // Stay on current tab after posting
  };

  const handleAcceptRequest = async (projectId, reqId) => {
    const project = projectsList.find(p => p.id === projectId);
    if (!project) return;

    const requestToAccept = project.requests.find(r => r.id === reqId);
    const newRequests = project.requests.filter(r => r.id !== reqId);
    const newTeam = [...(project.team || []), requestToAccept];

    try {
      if (window.DB && window.DB.updateProject && typeof projectId === 'string') {
        await window.DB.updateProject(projectId, { requests: newRequests, team: newTeam });
      }

      if (window.DB && window.DB.sendMessage && requestToAccept) {
        await window.DB.sendMessage({
          senderId: currentUser.id || currentUser.name,
          receiverId: requestToAccept.userId || requestToAccept.id,
          text: `Your request to join '${project.title}' has been accepted. Welcome to the team!`,
          timestamp: new Date().toISOString()
        });
      }
    } catch (e) {
      console.log("Failed to accept request in DB, using fallback");
    }

    const updatedList = projectsList.map(p => p.id === projectId ? { ...p, requests: newRequests, team: newTeam } : p);
    setProjectsList(updatedList);
  };

  const handleRejectRequest = async (projectId, reqId) => {
    const project = projectsList.find(p => p.id === projectId);
    if (!project) return;

    const requestToReject = project.requests.find(r => r.id === reqId);
    const newRequests = project.requests.filter(r => r.id !== reqId);
    const newRejected = [...(project.rejected || []), requestToReject];

    try {
      if (window.DB && window.DB.updateProject && typeof projectId === 'string') {
        await window.DB.updateProject(projectId, { requests: newRequests, rejected: newRejected });
      }

      if (window.DB && window.DB.sendMessage && requestToReject) {
        await window.DB.sendMessage({
          senderId: currentUser.id || currentUser.name,
          receiverId: requestToReject.userId || requestToReject.id,
          text: `Your request to join '${project.title}' was declined. Feel free to explore other projects.`,
          timestamp: new Date().toISOString()
        });
      }
    } catch (e) {
      console.log('Failed to reject request in DB, using fallback');
    }

    const updatedList = projectsList.map(p => p.id === projectId ? { ...p, requests: newRequests, rejected: newRejected } : p);
    setProjectsList(updatedList);
  };

  const handleEvaluateProject = (project) => {
    setSelectedProjectForEvaluation(project);
    setEvaluationForm({
      rating: 5,
      feedback: '',
      strengths: '',
      improvements: ''
    });
    setShowEvaluationModal(true);
  };

  const handleSubmitEvaluation = async () => {
    if (!selectedProjectForEvaluation) return;

    const evaluation = {
      professorId: currentUser.id,
      professorName: currentUser.name,
      rating: evaluationForm.rating,
      feedback: evaluationForm.feedback,
      strengths: evaluationForm.strengths,
      improvements: evaluationForm.improvements,
      evaluatedAt: new Date().toISOString()
    };

    const project = projectsList.find(p => p.id === selectedProjectForEvaluation.id);
    if (!project) return;

    const updatedFeedbacks = [...(project.feedbacks || []), evaluation];

    try {
      if (window.DB && window.DB.updateProject && typeof selectedProjectForEvaluation.id === 'string') {
        await window.DB.updateProject(selectedProjectForEvaluation.id, { feedbacks: updatedFeedbacks });
      }
    } catch (e) {
      console.log("Failed to save evaluation to DB, using fallback");
    }

    const updatedList = projectsList.map(p => 
      p.id === selectedProjectForEvaluation.id 
        ? { ...p, feedbacks: updatedFeedbacks } 
        : p
    );
    setProjectsList(updatedList);
    
    setShowEvaluationModal(false);
    setSelectedProjectForEvaluation(null);
  };

  // Identify user's projects
  const myProjects = projectsList.filter(p => p.author === currentUser.name);
  const studentProjects = projectsList.filter(p => {
    const authorRole = p.authorRole || 'student';
    return authorRole === 'student' && p.author !== currentUser.name;
  });

  const displayedProjects = activeTab === 'explore' 
    ? projectsList.filter(p => p.author !== currentUser.name) 
    : activeTab === 'mine'
    ? myProjects
    : activeTab === 'evaluate'
    ? studentProjects
    : projectsList.filter(p => p.author !== currentUser.name);
      
  const totalPendingRequests = myProjects.reduce((acc, p) => acc + (p.requests ? p.requests.length : 0), 0);

  return (
    <div className="p-6 h-full flex flex-col" data-name="projects-view" data-file="components/ProjectsView.js">
      <div className="flex justify-between items-center mb-6 shrink-0">
        <div>
          <h2 className="text-2xl font-bold text-[var(--secondary-color)]">Projects</h2>
          <p className="text-[var(--text-muted)]">Discover, join, or post new project ideas.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={(e) => { e.preventDefault(); e.stopPropagation(); setShowModal(true); }}>
          <span className="icon-plus mr-2"></span> Post Project
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-4 border-b border-gray-200 mb-6 shrink-0">
        <button 
          onClick={() => setActiveTab('explore')}
          className={`px-4 py-2 border-b-2 font-medium ${activeTab === 'explore' ? 'border-[var(--primary-color)] text-[var(--primary-color)]' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
          Explore
        </button>
        <button 
          onClick={() => setActiveTab('mine')}
          className={`px-4 py-2 border-b-2 font-medium flex items-center gap-2 ${activeTab === 'mine' ? 'border-[var(--primary-color)] text-[var(--primary-color)]' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
          My Projects
          {totalPendingRequests > 0 && (
            <span className="bg-red-500 text-white text-[10px] px-2 py-0.5 rounded-full font-bold">
              {totalPendingRequests} New
            </span>
          )}
        </button>
        {(currentUser.role === 'professor' || currentUser.role === 'alumni') && (
          <button 
            onClick={() => setActiveTab('evaluate')}
            className={`px-4 py-2 border-b-2 font-medium flex items-center gap-2 ${activeTab === 'evaluate' ? 'border-[var(--primary-color)] text-[var(--primary-color)]' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
            Evaluate
            {studentProjects.filter(p => !p.feedbacks?.some(f => f.professorId === currentUser.id)).length > 0 && (
              <span className="bg-orange-500 text-white text-[10px] px-2 py-0.5 rounded-full font-bold">
                {studentProjects.filter(p => !p.feedbacks?.some(f => f.professorId === currentUser.id)).length}
              </span>
            )}
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {displayedProjects.length === 0 && activeTab === 'mine' && (
            <div className="col-span-full py-12 text-center text-gray-500 flex flex-col items-center">
              <span className="icon-folder-open text-4xl mb-3 text-gray-300"></span>
              <p>You haven't posted any projects yet.</p>
              <button className="btn btn-secondary mt-4" onClick={() => setShowModal(true)}>Post your first project</button>
            </div>
          )}
          {displayedProjects.length === 0 && activeTab === 'explore' && (
            <div className="col-span-full py-12 text-center text-gray-500 flex flex-col items-center">
              <span className="icon-search text-4xl mb-3 text-gray-300"></span>
              <p>No projects available from other users right now.</p>
            </div>
          )}
          {displayedProjects.map(p => (
            <div key={p.id} className="glass-card p-5 flex flex-col">
              <div className="flex justify-between items-start mb-3">
                <h4 className="font-bold text-lg">{p.title}</h4>
                <span className="text-xs font-medium bg-blue-50 text-blue-600 px-2 py-1 rounded-full">{p.teamSize}</span>
              </div>
              <p className="text-sm text-gray-500 mb-4 flex-1">A collaborative project looking for passionate students to build something amazing together.</p>
              <div className="flex flex-wrap gap-2 mb-4">
                {p.skills && p.skills.length > 0 ? p.skills.map((s, i) => (
                  <span key={i} className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-md">{s}</span>
                )) : <span className="text-xs text-gray-400">No specific skills listed</span>}
              </div>
              
              <div className="flex items-center justify-between mt-auto pt-4 border-t border-gray-100">
                <div className="flex items-center gap-2 cursor-pointer hover:bg-gray-50 p-1 -ml-1 rounded-lg transition-colors" onClick={() => onViewProfile && onViewProfile(p.author)}>
                  <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-xs font-bold uppercase text-[var(--primary-color)]">{p.author[0]}</div>
                  <span className="text-sm font-medium hover:text-[var(--primary-color)] transition-colors">{p.author}</span>
                </div>
                {activeTab !== 'mine' && currentUser.role === 'student' && (() => {
                  const isTeamMember = p.team?.some(member => member.name === currentUser.name);
                  const isPending = p.requests?.some(req => req.name === currentUser.name) || requestedProjects.has(p.id);
                  const isRejected = p.rejected?.some(req => req.name === currentUser.name);
                  
                  if (isTeamMember) {
                    return (
                      <span className="bg-blue-50 text-blue-700 border border-blue-200 text-sm px-3 py-1.5 rounded-lg font-medium flex items-center gap-1">
                        <span className="icon-play"></span> On going
                      </span>
                    );
                  }
                  if (isRejected) {
                    return (
                      <span className="bg-red-50 text-red-700 border border-red-200 text-sm px-3 py-1.5 rounded-lg font-medium flex items-center gap-1">
                        <span className="icon-x"></span> Rejected
                      </span>
                    );
                  }
                  if (isPending) {
                    return (
                      <button type="button" className="btn text-sm bg-green-50 text-green-700 border border-green-200 cursor-not-allowed" disabled>
                        <span className="icon-check mr-1"></span> Requested
                      </button>
                    );
                  }
                  
                  return (
                    <button type="button" className="btn btn-secondary text-sm" onClick={(e) => handleRequestJoin(e, p.id)}>
                      Request Join
                    </button>
                  );
                })()}
                {activeTab === 'evaluate' && (currentUser.role === 'professor' || currentUser.role === 'alumni') && (() => {
                  const hasEvaluated = p.feedbacks?.some(f => f.professorId === currentUser.id);
                  
                  if (hasEvaluated) {
                    return (
                      <span className="bg-green-50 text-green-700 border border-green-200 text-sm px-3 py-1.5 rounded-lg font-medium flex items-center gap-1">
                        <span className="icon-check"></span> Evaluated
                      </span>
                    );
                  }
                  
                  return (
                    <button className="btn btn-primary text-sm" onClick={() => handleEvaluateProject(p)}>
                      Evaluate
                    </button>
                  );
                })()}
              </div>

              {/* My Projects specific view - Manage Requests */}
              {activeTab === 'mine' && (
                <div className="mt-4 pt-4 border-t border-gray-100 space-y-4">
                  {/* Current Team */}
                  <div>
                    <h5 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Team Members ({p.team?.length || 1})</h5>
                    <div className="flex flex-wrap gap-2">
                      {p.team?.map((member, i) => (
                        <div key={i} className="flex items-center gap-1 bg-gray-50 border border-gray-100 rounded-full px-2 py-1">
                          <div className="w-4 h-4 rounded-full bg-indigo-100 flex items-center justify-center text-[10px] font-bold text-indigo-700">{member.name[0]}</div>
                          <span className="text-xs text-gray-700">{member.name}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Pending Requests */}
                  {p.requests && p.requests.length > 0 && (
                    <div className="bg-orange-50/50 p-3 rounded-lg border border-orange-100">
                      <h5 className="text-xs font-bold text-orange-600 uppercase tracking-wider mb-3 flex items-center gap-1">
                        <span className="icon-bell text-sm"></span> Pending Requests ({p.requests.length})
                      </h5>
                      <div className="space-y-2">
                        {p.requests.map((req) => (
                          <div key={req.id} className="flex items-center justify-between bg-white rounded-lg p-2.5 border border-orange-200 shadow-sm">
                            <div className="flex items-center gap-2">
                              <div className="w-6 h-6 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center text-xs font-bold">{req.name[0]}</div>
                              <span className="text-sm font-medium text-gray-800">{req.name}</span>
                            </div>
                            <div className="flex gap-2">
                              <button onClick={() => handleAcceptRequest(p.id, req.id)} className="flex items-center gap-1 px-2 py-1 rounded bg-green-100 text-green-700 hover:bg-green-200 transition-colors text-xs font-bold" title="Accept">
                                <span className="icon-check text-sm"></span> Accept
                              </button>
                              <button onClick={() => handleRejectRequest(p.id, req.id)} className="flex items-center gap-1 px-2 py-1 rounded bg-red-50 text-red-600 hover:bg-red-100 transition-colors text-xs font-bold" title="Decline">
                                <span className="icon-x text-sm"></span> Reject
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {(!p.requests || p.requests.length === 0) && (
                    <div className="text-xs text-gray-400 italic">No pending requests at the moment.</div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Post Project Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
              <h3 className="text-lg font-bold">Post a New Project Idea</h3>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600">
                <span className="icon-x text-xl"></span>
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Project Title</label>
                <input type="text" value={newProject.title} onChange={e => setNewProject({...newProject, title: e.target.value})} className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2" placeholder="E.g., Smart Campus Map" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Description</label>
                <textarea rows="3" value={newProject.description} onChange={e => setNewProject({...newProject, description: e.target.value})} className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2" placeholder="What is the project about?"></textarea>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Required Skills (comma separated)</label>
                <input type="text" value={newProject.skills} onChange={e => setNewProject({...newProject, skills: e.target.value})} className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2" placeholder="E.g., React, Python, UI/UX" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Team Size Needed</label>
                <select value={newProject.teamSize} onChange={e => setNewProject({...newProject, teamSize: e.target.value})} className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2">
                  <option>1-2 members</option>
                  <option>3-4 members</option>
                  <option>5+ members</option>
                </select>
              </div>
            </div>
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex justify-end gap-3">
              <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button type="button" className="btn btn-primary" onClick={handlePostProject}>Post Idea</button>
            </div>
          </div>
        </div>
      )}

      {/* Evaluation Modal */}
      {showEvaluationModal && selectedProjectForEvaluation && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-xl font-bold">Evaluate Project</h3>
              <p className="text-gray-600 mt-1">Provide feedback for "{selectedProjectForEvaluation.title}"</p>
            </div>
            
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Overall Rating</label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map(rating => (
                    <button
                      key={rating}
                      onClick={() => setEvaluationForm({...evaluationForm, rating})}
                      className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold transition-colors ${
                        evaluationForm.rating >= rating 
                          ? 'bg-yellow-400 text-white' 
                          : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
                      }`}
                    >
                      ★
                    </button>
                  ))}
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1">Overall Feedback</label>
                <textarea 
                  rows="3" 
                  value={evaluationForm.feedback} 
                  onChange={e => setEvaluationForm({...evaluationForm, feedback: e.target.value})}
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2" 
                  placeholder="Share your overall assessment of the project..."
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1">Strengths</label>
                <textarea 
                  rows="2" 
                  value={evaluationForm.strengths} 
                  onChange={e => setEvaluationForm({...evaluationForm, strengths: e.target.value})}
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2" 
                  placeholder="What are the project's strong points?"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1">Areas for Improvement</label>
                <textarea 
                  rows="2" 
                  value={evaluationForm.improvements} 
                  onChange={e => setEvaluationForm({...evaluationForm, improvements: e.target.value})}
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2" 
                  placeholder="What could be improved or developed further?"
                />
              </div>
            </div>
            
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex justify-end gap-3">
              <button type="button" className="btn btn-secondary" onClick={() => setShowEvaluationModal(false)}>Cancel</button>
              <button type="button" className="btn btn-primary" onClick={handleSubmitEvaluation}>Submit Evaluation</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}