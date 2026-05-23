function MentorsView({ onViewProfile }) {
  const currentUser = window.DB?.getCurrentUser() || { id: 'test-1', name: 'Student' };
  const [professors, setProfessors] = React.useState([]);
  const [myRequests, setMyRequests] = React.useState([]);
  const [searchTerm, setSearchTerm] = React.useState('');

  React.useEffect(() => {
    const loadMentorsData = async () => {
      try {
        if (window.DB && window.DB.fetchUsers) {
          const dbUsers = await window.DB.fetchUsers();
          const profs = dbUsers.filter(u => 
            (u.role === 'professor' || u.role === 'alumni') && 
            u.availableForMentorship === true &&
            !u.email?.includes('example.com') // Exclude demo users
          );
          const uniqueProfs = Array.from(new Map(profs.map(p => [p.email || p.name, p])).values());
          setProfessors(uniqueProfs);
        }
        if (window.DB && window.DB.fetchMentorships) {
          const mentorships = await window.DB.fetchMentorships();
          const mine = mentorships.filter(m => m.studentId === currentUser.id);
          setMyRequests(mine);
        }
      } catch (error) {
        console.warn('Failed to load mentors', error);
      }
    };
    loadMentorsData();
  }, [currentUser.id]);

  const handleRequestMentorship = async (prof) => {
    if (!window.DB || !window.DB.createMentorship) return;
    
    const newRequest = {
      studentId: currentUser.id,
      studentName: currentUser.name,
      professorId: prof.id,
      professorName: prof.name,
      status: 'pending',
      message: 'I would love to be your mentee.'
    };
    
    try {
      const created = await window.DB.createMentorship(newRequest);
      setMyRequests(prev => [...prev, created]);
    } catch (e) {
      console.warn('Failed to create mentorship request');
    }
  };

  const getRequestStatus = (profId) => {
    const req = myRequests.find(m => m.professorId === profId);
    return req ? req.status : null;
  };

  const filteredProfessors = professors.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    (p.major && p.major.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="p-6 h-full flex flex-col" data-name="mentors-view" data-file="components/MentorsView.js">
      <div className="flex justify-between items-center mb-6 shrink-0">
        <div>
          <h2 className="text-2xl font-bold text-[var(--secondary-color)]">Find a Mentor</h2>
          <p className="text-[var(--text-muted)]">Connect with professors and alumni for guidance and expertise.</p>
        </div>
      </div>

      <div className="mb-6 relative shrink-0">
        <span className="icon-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"></span>
        <input 
          type="text" 
          placeholder="Search by name, department, or field of expertise..." 
          className="w-full bg-white border border-gray-200 rounded-lg pl-10 pr-4 py-3 outline-none focus:border-[var(--primary-color)] shadow-sm" 
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProfessors.length > 0 ? filteredProfessors.map(prof => {
            const status = getRequestStatus(prof.id);
            return (
              <div key={prof.id} className="glass-card p-6 flex flex-col hover:shadow-md transition-shadow relative">
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-16 h-16 rounded-full bg-indigo-100 flex items-center justify-center text-xl text-[var(--primary-color)] font-bold uppercase shrink-0">
                    {prof.name.charAt(0)}
                  </div>
                  <div>
                    <h4 className="font-bold text-lg text-gray-900 leading-tight">{prof.name}</h4>
                    <p className="text-sm text-gray-500">{prof.university}</p>
                    <p className="text-xs text-[var(--primary-color)] font-medium mt-1">{prof.major || 'Computer Science'}</p>
                  </div>
                </div>
                
                <p className="text-sm text-gray-600 mb-6 flex-1">
                  {prof.role === 'alumni' 
                    ? 'Experienced alumni ready to provide industry insights and career guidance.' 
                    : 'Experienced professor eager to guide students in technical projects and academic research.'}
                </p>

                <div className="flex items-center justify-between border-t border-gray-100 pt-4 mt-auto">
                  <button 
                    className="text-sm font-medium text-gray-500 hover:text-[var(--primary-color)] flex items-center gap-1"
                    onClick={() => onViewProfile && onViewProfile(prof.name)}
                  >
                    View Profile
                  </button>
                  
                  {status === 'active' ? (
                    <span className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-50 text-blue-700 rounded-lg text-sm font-medium">
                      <span className="icon-play"></span> On going
                    </span>
                  ) : status === 'pending' ? (
                    <button className="btn text-sm bg-green-50 text-green-700 border border-green-200 cursor-default px-4 py-1.5" disabled>
                      <span className="icon-check mr-1"></span> Applied
                    </button>
                  ) : status === 'rejected' ? (
                    <span className="inline-flex items-center gap-1 px-3 py-1.5 bg-red-50 text-red-700 rounded-lg text-sm font-medium">
                      <span className="icon-x"></span> Rejected
                    </span>
                  ) : (
                    <button 
                      className="btn btn-primary text-sm px-4 py-1.5"
                      onClick={() => handleRequestMentorship(prof)}
                      title="Request this mentor"
                    >
                      Request Mentorship
                    </button>
                  )}
                </div>
              </div>
            );
          }) : (
            <div className="col-span-full py-12 text-center text-gray-500">
              <span className="icon-users-round text-4xl mb-3 block text-gray-300"></span>
              <p>No mentors found matching your search.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}