function MentorshipView({ user, setActiveTab }) {
  const [mentees, setMentees] = React.useState([]);
  const [selectedMentee, setSelectedMentee] = React.useState(null);
  const [menteeProjects, setMenteeProjects] = React.useState([]);
  const [allStudentProjects, setAllStudentProjects] = React.useState([]);
  const [allInternshipApplications, setAllInternshipApplications] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [activeSection, setActiveSection] = React.useState('overview');

  const getMenteeProjectCount = (studentName) => {
    return allStudentProjects.filter(p => p.authorName === studentName).length;
  };

  const getMenteeApplicationCount = (studentName) => {
    return allInternshipApplications.filter(a => a.studentName === studentName).length;
  };

  const getMenteeRecentActivity = (studentName) => {
    const projects = allStudentProjects.filter(p => p.authorName === studentName);
    const apps = allInternshipApplications.filter(a => a.studentName === studentName);
    const labels = [];
    if (projects.length > 0) labels.push(`${projects.length} project${projects.length === 1 ? '' : 's'}`);
    if (apps.length > 0) labels.push(`${apps.length} application${apps.length === 1 ? '' : 's'}`);
    return labels.join(' and ');
  };

  React.useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        
        // Load Mentorships
        if (window.DB && window.DB.fetchMentorships) {
          const allMentorships = await window.DB.fetchMentorships();
          const myMentees = allMentorships.filter(m => m.professorId === user?.id && m.status === 'active');
          setMentees(myMentees);
          if (myMentees.length > 0 && !selectedMentee) {
            setSelectedMentee(myMentees[0]);
          }
        }

        // Load all student projects for evaluation
        let dbProjects = [];
        if (window.DB && window.DB.fetchProjects) {
          dbProjects = await window.DB.fetchProjects();
        }
        
        const mockProjects = window.MOCK_DATA?.projects || [];
        const combinedProjects = [...dbProjects, ...mockProjects];
        const uniqueProjects = Array.from(new Map(combinedProjects.map(p => [p.id || p.title, p])).values());
        
        // Filter for student projects (not posted by professors/alumni)
        const studentProjects = uniqueProjects.filter(p => {
          const authorRole = p.authorRole || 'student'; // Assume student if not specified
          return authorRole === 'student' && p.author !== user.name; // Exclude own projects
        });
        
        setAllStudentProjects(studentProjects.map(p => ({
          ...p,
          feedbacks: p.feedbacks || [],
          featured: p.featured || false,
          needsEvaluation: !p.feedbacks?.some(f => f.professorId === user.id)
        })));

        // Load all internship applications
        let dbInternships = [];
        if (window.DB && window.DB.fetchInternships) {
          dbInternships = await window.DB.fetchInternships();
        }
        
        const mockInternships = window.MOCK_DATA?.internships || [];
        const combinedInternships = [...dbInternships, ...mockInternships];
        const uniqueInternships = Array.from(new Map(combinedInternships.map(i => [i.id, i])).values());
        
        // Get all applications that need evaluation
        const applications = [];
        uniqueInternships.forEach(internship => {
          if (internship.applications && Array.isArray(internship.applications)) {
            internship.applications.forEach(app => {
              applications.push({
                ...app,
                internshipId: internship.id,
                internshipTitle: internship.role,
                company: internship.company,
                domain: internship.domain,
                stipend: internship.stipend,
                description: internship.description,
                skills: internship.skills,
                appliedDate: app.appliedDate || new Date().toISOString(),
                status: app.status || 'Applied',
                needsEvaluation: !app.feedbacks?.some(f => f.professorId === user.id)
              });
            });
          }
        });
        
        setAllInternshipApplications(applications);
        
      } catch (error) {
        console.warn('Failed to load data', error);
      } finally {
        setLoading(false);
      }
    };
    if (user?.id) {
      loadData();
    }
  }, [user?.id]);

  React.useEffect(() => {
    const loadMenteeProjects = async () => {
      if (!selectedMentee) return;
      try {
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
        
        const filtered = uniqueProjects.filter(p => p.authorName === selectedMentee.studentName);
        setMenteeProjects(filtered);
      } catch (error) {
        console.warn('Failed to load mentee projects', error);
      }
    };
    loadMenteeProjects();
  }, [selectedMentee]);

  if (loading) {
    return <div className="h-full flex items-center justify-center"><div className="icon-loader animate-spin text-4xl text-[var(--primary-color)]"></div></div>;
  }

  return (
    <div className="flex h-full bg-white m-6 rounded-xl shadow-sm border border-gray-200 overflow-hidden" data-name="mentorship-view" data-file="components/MentorshipView.js">
      {/* Left Sidebar: Navigation */}
      <div className="w-80 border-r border-gray-200 flex flex-col bg-gray-50 shrink-0">
        <div className="p-4 border-b border-gray-200 bg-white">
          <h2 className="text-xl font-bold">Mentorship Hub</h2>
          <p className="text-xs text-gray-500 mt-1">Evaluate student progress</p>
        </div>
        <div className="flex-1 overflow-y-auto">
          <div className="p-2 space-y-1">
            <div 
              onClick={() => setActiveSection('overview')}
              className={`p-3 rounded-lg cursor-pointer transition-colors ${activeSection === 'overview' ? 'bg-[var(--primary-color)] text-white' : 'hover:bg-gray-100'}`}
            >
              <div className="flex items-center gap-3">
                <span className="icon-house text-lg"></span>
                <div>
                  <div className="font-medium text-sm">Overview</div>
                  <div className="text-xs opacity-75">My mentees & stats</div>
                </div>
              </div>
            </div>
            <div 
              onClick={() => setActiveSection('projects')}
              className={`p-3 rounded-lg cursor-pointer transition-colors ${activeSection === 'projects' ? 'bg-[var(--primary-color)] text-white' : 'hover:bg-gray-100'}`}
            >
              <div className="flex items-center gap-3">
                <span className="icon-folder-kanban text-lg"></span>
                <div>
                  <div className="font-medium text-sm">Student Projects</div>
                  <div className="text-xs opacity-75">{allStudentProjects.filter(p => p.needsEvaluation).length} need review</div>
                </div>
              </div>
            </div>
            <div 
              onClick={() => setActiveSection('internships')}
              className={`p-3 rounded-lg cursor-pointer transition-colors ${activeSection === 'internships' ? 'bg-[var(--primary-color)] text-white' : 'hover:bg-gray-100'}`}
            >
              <div className="flex items-center gap-3">
                <span className="icon-briefcase text-lg"></span>
                <div>
                  <div className="font-medium text-sm">Internship Apps</div>
                  <div className="text-xs opacity-75">{allInternshipApplications.filter(a => a.needsEvaluation).length} need review</div>
                </div>
              </div>
            </div>
            <div 
              onClick={() => setActiveSection('mentees')}
              className={`p-3 rounded-lg cursor-pointer transition-colors ${activeSection === 'mentees' ? 'bg-[var(--primary-color)] text-white' : 'hover:bg-gray-100'}`}
            >
              <div className="flex items-center gap-3">
                <span className="icon-users text-lg"></span>
                <div>
                  <div className="font-medium text-sm">My Mentees</div>
                  <div className="text-xs opacity-75">{mentees.length} active</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto bg-gray-50">
        {activeSection === 'overview' && (
          <div className="p-8 max-w-4xl mx-auto w-full space-y-8">
            <div className="text-center">
              <h2 className="text-3xl font-bold text-gray-900">Mentorship Overview</h2>
              <p className="text-gray-500 mt-2">Track and evaluate student progress across projects and internships</p>
            </div>

            {/* Stats Overview */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm text-center">
                <div className="w-12 h-12 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center text-xl mx-auto mb-2">
                  <span className="icon-users"></span>
                </div>
                <div className="text-2xl font-bold">{mentees.length}</div>
                <div className="text-xs text-gray-500">Active Mentees</div>
              </div>
              <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm text-center">
                <div className="w-12 h-12 rounded-lg bg-green-50 text-green-600 flex items-center justify-center text-xl mx-auto mb-2">
                  <span className="icon-folder-kanban"></span>
                </div>
                <div className="text-2xl font-bold">{allStudentProjects.filter(p => p.needsEvaluation).length}</div>
                <div className="text-xs text-gray-500">Projects to Review</div>
              </div>
              <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm text-center">
                <div className="w-12 h-12 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center text-xl mx-auto mb-2">
                  <span className="icon-briefcase"></span>
                </div>
                <div className="text-2xl font-bold">{allInternshipApplications.filter(a => a.needsEvaluation).length}</div>
                <div className="text-xs text-gray-500">Apps to Review</div>
              </div>
              <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm text-center">
                <div className="w-12 h-12 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center text-xl mx-auto mb-2">
                  <span className="icon-star"></span>
                </div>
                <div className="text-2xl font-bold">{allStudentProjects.filter(p => p.feedbacks?.length > 0).length + allInternshipApplications.filter(a => a.feedbacks?.length > 0).length}</div>
                <div className="text-xs text-gray-500">Evaluations Given</div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
              <h3 className="text-lg font-bold mb-4">Quick Actions</h3>
              <div className="grid md:grid-cols-2 gap-4">
                <button 
                  onClick={() => setActiveSection('projects')}
                  className="p-4 border border-gray-200 rounded-lg hover:border-[var(--primary-color)] transition-colors text-left"
                >
                  <div className="flex items-center gap-3">
                    <span className="icon-folder-kanban text-[var(--primary-color)] text-xl"></span>
                    <div>
                      <div className="font-medium">Review Student Projects</div>
                      <div className="text-sm text-gray-500">Evaluate project proposals and progress</div>
                    </div>
                  </div>
                </button>
                <button 
                  onClick={() => setActiveSection('internships')}
                  className="p-4 border border-gray-200 rounded-lg hover:border-[var(--primary-color)] transition-colors text-left"
                >
                  <div className="flex items-center gap-3">
                    <span className="icon-briefcase text-[var(--primary-color)] text-xl"></span>
                    <div>
                      <div className="font-medium">Review Applications</div>
                      <div className="text-sm text-gray-500">Assess internship applications</div>
                    </div>
                  </div>
                </button>
              </div>
            </div>
          </div>
        )}

        {activeSection === 'projects' && (
          <div className="p-8 max-w-6xl mx-auto w-full">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Student Projects for Evaluation</h2>
              <p className="text-gray-500 mt-1">Review and provide feedback on student project submissions</p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {allStudentProjects.length === 0 ? (
                <div className="col-span-full py-12 text-center text-gray-500">
                  <span className="icon-folder-kanban text-4xl mb-3 block text-gray-300"></span>
                  <p>No student projects available for review.</p>
                </div>
              ) : (
                allStudentProjects.map(project => (
                  <div key={project.id} className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex justify-between items-start mb-3">
                      <h3 className="font-bold text-lg text-gray-900 leading-tight">{project.title}</h3>
                      {project.needsEvaluation ? (
                        <span className="bg-orange-50 text-orange-700 text-xs px-2 py-1 rounded-full font-medium">Needs Review</span>
                      ) : (
                        <span className="bg-green-50 text-green-700 text-xs px-2 py-1 rounded-full font-medium">Reviewed</span>
                      )}
                    </div>
                    
                    <div className="text-sm text-gray-600 mb-3">
                      <p><strong>By:</strong> {project.author}</p>
                      <p><strong>Team Size:</strong> {project.teamSize || 'Not specified'}</p>
                    </div>

                    <div className="mb-4">
                      <p className="text-sm text-gray-700 line-clamp-3">{project.description}</p>
                    </div>

                    <div className="flex flex-wrap gap-1 mb-4">
                      {project.skills?.slice(0, 3).map((skill, i) => (
                        <span key={i} className="text-xs bg-blue-50 text-blue-700 px-2 py-1 rounded-full">
                          {skill}
                        </span>
                      ))}
                    </div>

                    <div className="flex gap-2">
                      <button 
                        className="flex-1 btn btn-primary text-sm"
                        onClick={() => setActiveTab('projects')}
                      >
                        View Details
                      </button>
                      {project.needsEvaluation && (
                        <button className="btn btn-outline text-sm">
                          Evaluate
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeSection === 'internships' && (
          <div className="p-8 max-w-6xl mx-auto w-full">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Internship Applications for Review</h2>
              <p className="text-gray-500 mt-1">Evaluate student internship applications and provide guidance</p>
            </div>

            <div className="space-y-4">
              {allInternshipApplications.length === 0 ? (
                <div className="py-12 text-center text-gray-500">
                  <span className="icon-briefcase text-4xl mb-3 block text-gray-300"></span>
                  <p>No internship applications available for review.</p>
                </div>
              ) : (
                allInternshipApplications.map(application => (
                  <div key={`${application.internshipId}-${application.studentName}`} className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="font-bold text-lg text-gray-900">{application.internshipTitle}</h3>
                        <p className="text-gray-600">{application.company} • {application.stipend}</p>
                      </div>
                      <div className="text-right">
                        {application.needsEvaluation ? (
                          <span className="bg-orange-50 text-orange-700 text-xs px-2 py-1 rounded-full font-medium">Needs Review</span>
                        ) : (
                          <span className="bg-green-50 text-green-700 text-xs px-2 py-1 rounded-full font-medium">Reviewed</span>
                        )}
                        <p className="text-xs text-gray-500 mt-1">Applied: {new Date(application.appliedDate).toLocaleDateString()}</p>
                      </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-6 mb-4">
                      <div>
                        <h4 className="font-medium text-gray-900 mb-2">Applicant Details</h4>
                        <p className="text-sm text-gray-600"><strong>Name:</strong> {application.studentName}</p>
                        <p className="text-sm text-gray-600"><strong>Status:</strong> {application.status}</p>
                        {application.coverLetter && (
                          <p className="text-sm text-gray-600 mt-2"><strong>Cover Letter:</strong> {application.coverLetter}</p>
                        )}
                      </div>
                      
                      <div>
                        <h4 className="font-medium text-gray-900 mb-2">Job Requirements</h4>
                        <p className="text-sm text-gray-600 mb-2">{application.description}</p>
                        <div className="flex flex-wrap gap-1">
                          {application.skills?.map((skill, i) => (
                            <span key={i} className="text-xs bg-blue-50 text-blue-700 px-2 py-1 rounded-full">
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <button 
                        className="flex-1 btn btn-primary text-sm"
                        onClick={() => setActiveTab('internships')}
                      >
                        View Full Application
                      </button>
                      {application.needsEvaluation && (
                        <button className="btn btn-outline text-sm">
                          Provide Feedback
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeSection === 'mentees' && (
          <div className="p-8 max-w-7xl mx-auto w-full">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-gray-900">My Mentees</h2>
              <p className="text-gray-500 mt-1">Select a mentee to view their project and internship activity.</p>
            </div>

            {mentees.length === 0 ? (
              <div className="bg-white p-8 rounded-xl border border-gray-200 shadow-sm text-center text-gray-500">
                <span className="icon-users text-4xl mb-3 block text-gray-300"></span>
                <p>You have no active mentees. Check your dashboard for pending mentorship requests.</p>
              </div>
            ) : (
              <div className="grid lg:grid-cols-[320px_1fr] gap-6">
                <aside className="space-y-4">
                  {mentees.map(mentee => (
                    <button
                      key={mentee.id}
                      type="button"
                      onClick={() => setSelectedMentee(mentee)}
                      className={`w-full text-left p-4 rounded-xl border transition ${selectedMentee?.id === mentee.id ? 'border-[var(--primary-color)] bg-[var(--primary-color)]/10 shadow-sm' : 'border-gray-200 bg-white hover:border-gray-300'} `}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-full bg-indigo-100 text-[var(--primary-color)] flex items-center justify-center text-lg font-bold uppercase">
                          {mentee.studentName.charAt(0)}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-sm text-gray-900">{mentee.studentName}</p>
                          <p className="text-xs text-gray-500">Active Mentee</p>
                        </div>
                      </div>
                      <div className="mt-3 text-xs text-gray-600 space-y-1">
                        <p><strong className="text-gray-800">Projects:</strong> {getMenteeProjectCount(mentee.studentName)}</p>
                        <p><strong className="text-gray-800">Applications:</strong> {getMenteeApplicationCount(mentee.studentName)}</p>
                        {getMenteeRecentActivity(mentee.studentName) && (
                          <p>Recent: {getMenteeRecentActivity(mentee.studentName)}</p>
                        )}
                      </div>
                    </button>
                  ))}
                </aside>

                <main className="space-y-8">
                  {selectedMentee ? (
                    <div className="space-y-6">
                      <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
                        <div className="flex items-center gap-5">
                          <div className="w-20 h-20 rounded-full bg-indigo-100 text-[var(--primary-color)] flex items-center justify-center text-3xl font-bold uppercase shadow-inner">
                            {selectedMentee.studentName.charAt(0)}
                          </div>
                          <div>
                            <h3 className="text-3xl font-bold text-gray-900">{selectedMentee.studentName}</h3>
                            <p className="text-gray-500 mt-1">Mentor progress and activity summary</p>
                          </div>
                        </div>
                        <button 
                          type="button"
                          className="btn btn-primary"
                          onClick={() => setActiveTab('messages')}
                        >
                          <span className="icon-message-square mr-2"></span> Message Student
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                          <p className="text-xs uppercase tracking-[0.2em] font-bold text-blue-700 bg-blue-50 px-2 py-1 rounded mb-2 inline-block">Projects</p>
                          <p className="text-3xl font-bold text-gray-900">{getMenteeProjectCount(selectedMentee.studentName)}</p>
                          <p className="text-sm text-gray-500 mt-2">Posted by this mentee</p>
                        </div>
                        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                          <p className="text-xs uppercase tracking-[0.2em] font-bold text-green-700 bg-green-50 px-2 py-1 rounded mb-2 inline-block">Applications</p>
                          <p className="text-3xl font-bold text-gray-900">{getMenteeApplicationCount(selectedMentee.studentName)}</p>
                          <p className="text-sm text-gray-500 mt-2">Internship apps tracked</p>
                        </div>
                        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                          <p className="text-xs uppercase tracking-[0.2em] font-bold text-purple-700 bg-purple-50 px-2 py-1 rounded mb-2 inline-block">Activity</p>
                          <p className="text-3xl font-bold text-gray-900">{getMenteeRecentActivity(selectedMentee.studentName) || 'None'}</p>
                          <p className="text-sm text-gray-500 mt-2">Recent project or internship activity</p>
                        </div>
                      </div>

                      <div className="grid md:grid-cols-2 gap-6">
                        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                          <h4 className="text-lg font-bold text-gray-900 mb-3 pb-3 border-b-4 border-blue-500">📁 Posted Projects</h4>
                          {getMenteeProjectCount(selectedMentee.studentName) === 0 ? (
                            <p className="text-sm text-gray-500">No projects posted yet.</p>
                          ) : (
                            menteeProjects.map(p => {
                              const hasReview = p.feedbacks?.some(f => f.professorId === user.id);
                              return (
                                <div key={p.id} className="mb-4 last:mb-0">
                                  <div className="flex items-center justify-between gap-3">
                                    <p className="font-medium text-sm text-gray-900">{p.title}</p>
                                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold uppercase ${hasReview ? 'bg-green-50 text-green-700' : 'bg-orange-50 text-orange-700'}`}>
                                      {hasReview ? 'Reviewed' : 'Needs review'}
                                    </span>
                                  </div>
                                  <p className="text-xs text-gray-500 mt-1">{p.skills?.slice(0, 4).join(', ') || 'No skills listed'}</p>
                                </div>
                              );
                            })
                          )}
                        </div>

                        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                          <h4 className="text-lg font-bold text-gray-900 mb-3 pb-3 border-b-4 border-green-500">💼 Internship Applications</h4>
                          {getMenteeApplicationCount(selectedMentee.studentName) === 0 ? (
                            <p className="text-sm text-gray-500">No internships applied for yet.</p>
                          ) : (
                            allInternshipApplications
                              .filter(a => a.studentName === selectedMentee.studentName)
                              .map(app => (
                                <div key={`${app.internshipId}-${app.studentName}`} className="mb-4 last:mb-0">
                                  <div className="flex items-center justify-between gap-3">
                                    <p className="font-medium text-sm text-gray-900">{app.internshipTitle}</p>
                                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold uppercase ${app.status === 'Applied' ? 'bg-blue-50 text-blue-700' : app.status === 'Interviewing' ? 'bg-purple-50 text-purple-700' : 'bg-gray-100 text-gray-600'}`}>
                                      {app.status}
                                    </span>
                                  </div>
                                  <p className="text-xs text-gray-500 mt-1">{app.company} • Applied {new Date(app.appliedDate).toLocaleDateString()}</p>
                                </div>
                              ))
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-white p-8 rounded-xl border border-gray-200 shadow-sm text-center text-gray-500">
                      <p>Select a mentee from the list to view their progress and activity.</p>
                    </div>
                  )}
                </main>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}