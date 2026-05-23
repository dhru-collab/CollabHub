function InternshipsView({ onViewProfile }) {
  const [internshipsList, setInternshipsList] = React.useState(window.MOCK_DATA.internships || []);
  const [appliedInternships, setAppliedInternships] = React.useState(new Set());
  const [showModal, setShowModal] = React.useState(false);
  const [showApplicationModal, setShowApplicationModal] = React.useState(false);
  const [showEvaluationModal, setShowEvaluationModal] = React.useState(false);
  const [selectedInternship, setSelectedInternship] = React.useState(null);
  const [selectedApplication, setSelectedApplication] = React.useState(null);
  const currentUser = window.DB?.getCurrentUser() || { name: 'Demo User', role: 'student' };
  
  const [newInternship, setNewInternship] = React.useState({
    role: '', company: '', domain: 'web', location: 'remote', stipend: '', description: '', skills: ''
  });

  const [applicationData, setApplicationData] = React.useState({
    workFromHome: 'yes',
    startImmediately: 'yes',
    type: 'full-time',
    expectedStipend: ''
  });

  const [evaluationForm, setEvaluationForm] = React.useState({
    rating: 5,
    feedback: '',
    strengths: '',
    improvements: ''
  });

  const [searchTerm, setSearchTerm] = React.useState('');
  const [domainFilter, setDomainFilter] = React.useState('');
  const [locationFilter, setLocationFilter] = React.useState('');

  React.useEffect(() => {
    const loadInternships = async () => {
      try {
        if (window.DB && window.DB.fetchInternships) {
          const dbInternships = await window.DB.fetchInternships();
          if (dbInternships && dbInternships.length > 0) {
            setInternshipsList(dbInternships);
          }
        }
      } catch (error) {
        console.warn('Silent catch in InternshipsView loadInternships:', error);
      }
    };
    loadInternships();
  }, []);

  const handleApply = (internship) => {
    setSelectedInternship(internship);
    setApplicationData({
      workFromHome: internship.location === 'remote' ? 'yes' : 'no',
      startImmediately: 'yes',
      type: 'full-time',
      expectedStipend: internship.stipend.replace(/[^0-9]/g, '') || ''
    });
    setShowApplicationModal(true);
  };

  const handleSubmitApplication = async () => {
    const application = {
      studentName: currentUser.name,
      studentId: currentUser.id,
      status: 'Applied',
      preferences: applicationData,
      appliedAt: new Date().toISOString()
    };

    const currentInternship = internshipsList.find(i => i.id === selectedInternship.id);
    const updatedApplications = [...(currentInternship?.applications || []), application];

    try {
      if (window.DB && window.DB.updateInternship) {
        await window.DB.updateInternship(selectedInternship.id, { applications: updatedApplications });
      }
    } catch (e) {
      console.log("Failed to save application to DB, using fallback");
    }

    const updatedList = internshipsList.map(i => {
      if (i.id === selectedInternship.id) {
        return {
          ...i,
          applications: updatedApplications
        };
      }
      return i;
    });
    setInternshipsList(updatedList);
    window.MOCK_DATA.internships = updatedList;
    if (window.saveMockData) window.saveMockData();

    setAppliedInternships(prev => new Set(prev).add(selectedInternship.id));
    setShowApplicationModal(false);
    setSelectedInternship(null);
    setApplicationData({
      workFromHome: 'yes',
      startImmediately: 'yes',
      type: 'full-time',
      expectedStipend: ''
    });
  };

  const handlePostInternship = async (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (!newInternship.role || !newInternship.company) return;
    
    const internshipEntry = {
      role: newInternship.role,
      company: newInternship.company,
      domain: newInternship.domain,
      location: newInternship.location,
      stipend: newInternship.stipend || 'Unpaid',
      description: newInternship.description,
      skills: newInternship.skills.split(',').map(s => s.trim()).filter(Boolean),
      poster: `${currentUser.name} (${currentUser.role})`,
      applications: []
    };

    try {
      if (window.DB && window.DB.createInternship) {
        await window.DB.createInternship(internshipEntry);
      }
    } catch (e) {
      console.log("Failed to save internship to DB, using fallback");
    }

    const localEntry = { ...internshipEntry, id: Date.now() };
    const updatedList = [localEntry, ...internshipsList];
    setInternshipsList(updatedList);
    window.MOCK_DATA.internships = updatedList;
    if (window.saveMockData) window.saveMockData();
    
    setNewInternship({ role: '', company: '', domain: 'web', location: 'remote', stipend: '', description: '', skills: '' });
    setShowModal(false);
    // Stay on current view after posting
  };

  const handleEvaluateApplication = (internship, application) => {
    setSelectedInternship(internship);
    setSelectedApplication(application);
    setEvaluationForm({
      rating: 5,
      feedback: '',
      strengths: '',
      improvements: ''
    });
    setShowEvaluationModal(true);
  };

  const handleSubmitEvaluation = async () => {
    if (!selectedApplication) return;

    const evaluation = {
      professorId: currentUser.id,
      professorName: currentUser.name,
      rating: evaluationForm.rating,
      feedback: evaluationForm.feedback,
      strengths: evaluationForm.strengths,
      improvements: evaluationForm.improvements,
      evaluatedAt: new Date().toISOString()
    };

    const updatedApplications = selectedInternship.applications.map(app => {
      if (app.studentName === selectedApplication.studentName) {
        return {
          ...app,
          feedbacks: [...(app.feedbacks || []), evaluation]
        };
      }
      return app;
    });

    try {
      if (window.DB && window.DB.updateInternship) {
        await window.DB.updateInternship(selectedInternship.id, { applications: updatedApplications });
      }
    } catch (e) {
      console.log("Failed to save evaluation to DB, using fallback");
    }

    const updatedList = internshipsList.map(i => {
      if (i.id === selectedInternship.id) {
        return {
          ...i,
          applications: updatedApplications
        };
      }
      return i;
    });
    setInternshipsList(updatedList);
    window.MOCK_DATA.internships = updatedList;
    if (window.saveMockData) window.saveMockData();

    setShowEvaluationModal(false);
    setSelectedInternship(null);
    setSelectedApplication(null);
  };

  // Filter logic
  const filteredInternships = internshipsList.filter(i => {
    const matchesSearch = (i.role.toLowerCase().includes(searchTerm.toLowerCase()) || i.company.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesDomain = domainFilter ? i.domain === domainFilter : true;
    const matchesLocation = locationFilter ? i.location === locationFilter : true;
    return matchesSearch && matchesDomain && matchesLocation;
  });

  return (
    <div className="p-6 h-full flex flex-col" data-name="internships-view" data-file="components/InternshipsView.js">
      <div className="flex justify-between items-center mb-6 shrink-0">
        <div>
          <h2 className="text-2xl font-bold text-[var(--secondary-color)]">Internships</h2>
          <p className="text-[var(--text-muted)]">Find opportunities posted by alumni and partners.</p>
        </div>
        {(currentUser.role === 'professor' || currentUser.role === 'alumni') && (
          <button type="button" className="btn btn-primary" onClick={(e) => { e.preventDefault(); e.stopPropagation(); setShowModal(true); }}>
            <span className="icon-plus mr-2"></span> Post Internship
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-4 mb-6 shrink-0">
        <div className="flex-1 min-w-[200px] relative">
          <span className="icon-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"></span>
          <input 
            type="text" 
            placeholder="Search role or company..." 
            className="w-full bg-white border border-gray-200 rounded-lg pl-10 pr-4 py-2 outline-none focus:border-[var(--primary-color)]" 
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>
        <select 
          className="bg-white border border-gray-200 rounded-lg px-4 py-2 min-w-[150px] outline-none"
          value={domainFilter}
          onChange={e => setDomainFilter(e.target.value)}
        >
          <option value="">All Domains</option>
          <option value="web">Web Dev</option>
          <option value="data">Data Science</option>
          <option value="design">UI/UX</option>
        </select>
        <select 
          className="bg-white border border-gray-200 rounded-lg px-4 py-2 min-w-[150px] outline-none"
          value={locationFilter}
          onChange={e => setLocationFilter(e.target.value)}
        >
          <option value="">All Locations</option>
          <option value="remote">Remote</option>
          <option value="onsite">On-site</option>
        </select>
      </div>

      <div className="flex-1 overflow-y-auto space-y-4">
        {filteredInternships.length > 0 ? filteredInternships.map(i => (
          <div key={i.id} className="glass-card p-6 flex flex-col md:flex-row gap-6 justify-between items-start md:items-center hover:shadow-md transition-shadow">
            <div className="flex gap-4 items-center">
              <div className="w-14 h-14 rounded-xl bg-gray-100 flex items-center justify-center shrink-0">
                <span className="icon-building-2 text-2xl text-gray-400"></span>
              </div>
              <div>
                <h4 className="font-bold text-xl mb-1">{i.role}</h4>
                <div className="flex flex-wrap items-center gap-3 text-sm text-gray-500">
                  <span className="font-medium text-gray-900">{i.company}</span>
                  <span className="w-1 h-1 rounded-full bg-gray-300"></span>
                  <span className="flex items-center gap-1"><span className="icon-map-pin"></span> <span className="capitalize">{i.location}</span></span>
                  <span className="w-1 h-1 rounded-full bg-gray-300"></span>
                  <span className="flex items-center gap-1 text-green-600 font-medium"><span className="icon-banknote"></span> {i.stipend}</span>
                </div>
                <div className="mt-2 text-xs bg-indigo-50 text-[var(--primary-color)] inline-flex px-2 py-1 rounded-md">
                  Posted by {i.poster}
                </div>
              </div>
            </div>
            {currentUser.role === 'student' && (() => {
              const application = i.applications?.find(app => app.studentName === currentUser.name);
              const isApplied = application || appliedInternships.has(i.id);
              
              if (application?.status === 'Accepted' || application?.status === 'On going') {
                return (
                  <span className="w-full md:w-auto bg-blue-50 text-blue-700 border border-blue-200 text-sm px-4 py-2 rounded-lg font-medium flex items-center justify-center gap-1">
                    <span className="icon-play"></span> On going
                  </span>
                );
              }
              if (application?.status === 'Rejected') {
                return (
                  <span className="w-full md:w-auto bg-red-50 text-red-700 border border-red-200 text-sm px-4 py-2 rounded-lg font-medium flex items-center justify-center gap-1">
                    <span className="icon-x"></span> Rejected
                  </span>
                );
              }
              if (isApplied) {
                return (
                  <button className="btn w-full md:w-auto bg-green-50 text-green-700 border border-green-200 cursor-default" disabled>
                    <span className="icon-check mr-2"></span> Applied
                  </button>
                );
              }

              return (
                <button className="btn btn-primary w-full md:w-auto" onClick={() => handleApply(i)}>
                  Apply Now
                </button>
              );
            })()}
            {(currentUser.role === 'professor' || currentUser.role === 'alumni') && i.applications && i.applications.length > 0 && (
              <div className="w-full md:w-auto flex flex-col gap-2">
                <div className="text-sm text-gray-600">
                  {i.applications.length} application{i.applications.length !== 1 ? 's' : ''}
                </div>
                <button 
                  className="btn btn-outline w-full md:w-auto text-sm"
                  onClick={() => {
                    // For now, just show the first application that needs evaluation
                    const appToEvaluate = i.applications.find(app => !app.feedbacks?.some(f => f.professorId === currentUser.id));
                    if (appToEvaluate) {
                      handleEvaluateApplication(i, appToEvaluate);
                    }
                  }}
                >
                  Review Applications
                </button>
              </div>
            )}
          </div>
        )) : (
          <div className="text-center py-12 text-gray-500">
            <span className="icon-search-x text-4xl mb-3 block text-gray-300"></span>
            <p>No internships found matching your search criteria.</p>
          </div>
        )}
      </div>
      {showApplicationModal && selectedInternship && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl overflow-hidden max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
              <h3 className="text-lg font-bold">Apply for {selectedInternship.role}</h3>
              <button onClick={() => { setShowApplicationModal(false); setSelectedInternship(null); }} className="text-gray-400 hover:text-gray-600">
                <span className="icon-x text-xl"></span>
              </button>
            </div>
            <div className="p-6 space-y-6">
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-bold text-lg mb-2">{selectedInternship.role}</h4>
                <p className="text-sm text-gray-600 mb-2">{selectedInternship.company} • {selectedInternship.location} • {selectedInternship.stipend}</p>
                <p className="text-sm text-gray-500">Application Deadline: Within 7 days</p>
              </div>
              
              <div>
                <h5 className="font-medium mb-3">Description</h5>
                <p className="text-sm text-gray-700">{selectedInternship.description || 'No description provided.'}</p>
              </div>
              
              <div>
                <h5 className="font-medium mb-3">Required Skills</h5>
                <div className="flex flex-wrap gap-2">
                  {(() => {
                    const skills = Array.isArray(selectedInternship.skills) ? selectedInternship.skills : (selectedInternship.skills ? selectedInternship.skills.split(',').map(s => s.trim()) : []);
                    return skills.length > 0 ? skills.map((skill, i) => (
                      <span key={i} className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-md">{skill}</span>
                    )) : <span className="text-sm text-gray-500">No specific skills listed</span>;
                  })()}
                </div>
              </div>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Work from Home</label>
                  <div className="flex gap-4">
                    <label className="flex items-center">
                      <input type="radio" name="workFromHome" value="yes" checked={applicationData.workFromHome === 'yes'} onChange={e => setApplicationData({...applicationData, workFromHome: e.target.value})} className="mr-2" />
                      Yes
                    </label>
                    <label className="flex items-center">
                      <input type="radio" name="workFromHome" value="no" checked={applicationData.workFromHome === 'no'} onChange={e => setApplicationData({...applicationData, workFromHome: e.target.value})} className="mr-2" />
                      No
                    </label>
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-2">Start Immediately</label>
                  <div className="flex gap-4">
                    <label className="flex items-center">
                      <input type="radio" name="startImmediately" value="yes" checked={applicationData.startImmediately === 'yes'} onChange={e => setApplicationData({...applicationData, startImmediately: e.target.value})} className="mr-2" />
                      Yes
                    </label>
                    <label className="flex items-center">
                      <input type="radio" name="startImmediately" value="no" checked={applicationData.startImmediately === 'no'} onChange={e => setApplicationData({...applicationData, startImmediately: e.target.value})} className="mr-2" />
                      No
                    </label>
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-2">Employment Type</label>
                  <select value={applicationData.type} onChange={e => setApplicationData({...applicationData, type: e.target.value})} className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2">
                    <option value="full-time">Full Time</option>
                    <option value="part-time">Part Time</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-2">Expected Monthly Stipend ($)</label>
                  <input type="number" value={applicationData.expectedStipend} onChange={e => setApplicationData({...applicationData, expectedStipend: e.target.value})} className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2" placeholder="Enter expected amount" />
                </div>
              </div>
              
              <div className="flex gap-3 pt-4">
                <button type="button" onClick={() => { setShowApplicationModal(false); setSelectedInternship(null); setApplicationData({ workFromHome: 'yes', startImmediately: 'yes', type: 'full-time', expectedStipend: '' }); }} className="btn btn-secondary flex-1">Cancel</button>
                <button type="button" onClick={handleSubmitApplication} className="btn btn-primary flex-1">Apply Now</button>
              </div>
            </div>
          </div>
        </div>
      )}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
              <h3 className="text-lg font-bold">Post a New Internship</h3>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600">
                <span className="icon-x text-xl"></span>
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Role / Title</label>
                <input type="text" value={newInternship.role} onChange={e => setNewInternship({...newInternship, role: e.target.value})} className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2" placeholder="E.g., Software Engineering Intern" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Company</label>
                <input type="text" value={newInternship.company} onChange={e => setNewInternship({...newInternship, company: e.target.value})} className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2" placeholder="E.g., TechCorp" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Domain</label>
                  <select value={newInternship.domain} onChange={e => setNewInternship({...newInternship, domain: e.target.value})} className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2">
                    <option value="web">Web Dev</option>
                    <option value="data">Data Science</option>
                    <option value="design">UI/UX</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Location Type</label>
                  <select value={newInternship.location} onChange={e => setNewInternship({...newInternship, location: e.target.value})} className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2">
                    <option value="remote">Remote</option>
                    <option value="onsite">On-site</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Stipend / Salary</label>
                <input type="text" value={newInternship.stipend} onChange={e => setNewInternship({...newInternship, stipend: e.target.value})} className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2" placeholder="E.g., $1500/mo or Unpaid" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Description</label>
                <textarea value={newInternship.description} onChange={e => setNewInternship({...newInternship, description: e.target.value})} className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 h-20 resize-none" placeholder="Describe the internship role and responsibilities..." />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Required Skills</label>
                <input type="text" value={newInternship.skills} onChange={e => setNewInternship({...newInternship, skills: e.target.value})} className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2" placeholder="E.g., React, Node.js, Python (comma separated)" />
              </div>
            </div>
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex justify-end gap-3">
              <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button type="button" className="btn btn-primary" onClick={handlePostInternship}>Post Internship</button>
            </div>
          </div>
        </div>
      )}

      {/* Evaluation Modal */}
      {showEvaluationModal && selectedApplication && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-xl font-bold">Evaluate Application</h3>
              <p className="text-gray-600 mt-1">Review {selectedApplication.studentName}'s application for {selectedInternship?.role}</p>
            </div>
            
            <div className="p-6 space-y-4">
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-medium mb-2">Application Details</h4>
                <div className="text-sm text-gray-600 space-y-1">
                  <p><strong>Applicant:</strong> {selectedApplication.studentName}</p>
                  <p><strong>Position:</strong> {selectedInternship?.role} at {selectedInternship?.company}</p>
                  <p><strong>Applied:</strong> {new Date(selectedApplication.appliedAt).toLocaleDateString()}</p>
                  <p><strong>Preferences:</strong> {selectedApplication.preferences?.type || 'Not specified'}, {selectedApplication.preferences?.workFromHome === 'yes' ? 'Wants WFH' : 'Prefers office'}</p>
                </div>
              </div>
              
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
                  placeholder="Share your overall assessment of the application..."
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1">Strengths</label>
                <textarea 
                  rows="2" 
                  value={evaluationForm.strengths} 
                  onChange={e => setEvaluationForm({...evaluationForm, strengths: e.target.value})}
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2" 
                  placeholder="What are the applicant's strong points?"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1">Areas for Improvement</label>
                <textarea 
                  rows="2" 
                  value={evaluationForm.improvements} 
                  onChange={e => setEvaluationForm({...evaluationForm, improvements: e.target.value})}
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2" 
                  placeholder="What could the applicant improve or develop further?"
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
