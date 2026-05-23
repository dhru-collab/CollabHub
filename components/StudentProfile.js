function StudentProfile({ viewingUser, setActiveTab }) {
  const [user, setUser] = React.useState(null);
  const fileInputRef = React.useRef(null);
  const currentUser = window.DB?.getCurrentUser();
  const isOwnProfile = !viewingUser || (currentUser && viewingUser.email === currentUser.email) || (currentUser && viewingUser.name === currentUser.name);

  React.useEffect(() => {
    if (viewingUser) {
      setUser(viewingUser);
    } else if (currentUser) {
      setUser(currentUser);
    }
  }, [viewingUser]);

  const [showPicMenu, setShowPicMenu] = React.useState(false);
  const [showGallery, setShowGallery] = React.useState(false);
  const [resumeFile, setResumeFile] = React.useState(null);
  const resumeInputRef = React.useRef(null);

  if (!user) return null;

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setUser({ ...user, avatar: reader.result });
      };
      reader.readAsDataURL(file);
    }
  };
  const galleryAvatars = [
    'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150&q=80',
    'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&h=150&q=80',
    'https://images.unsplash.com/photo-1527980965255-d3b416303d12?auto=format&fit=crop&w=150&h=150&q=80',
    'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=150&h=150&q=80',
    'https://images.unsplash.com/photo-1633332755192-727a05c4013d?auto=format&fit=crop&w=150&h=150&q=80',
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&h=150&q=80'
  ];

  const handleRemovePhoto = () => {
    setUser({ ...user, avatar: null });
    setShowPicMenu(false);
  };

  const handleGallerySelect = (url) => {
    setUser({ ...user, avatar: url });
    setShowGallery(false);
  };

  const handleSave = async () => {
    if (window.DB && window.DB.updateUser) {
      await window.DB.updateUser(user.id, user);
    }
    alert('Profile saved successfully!');
    // Reload page to reflect new avatar globally
    window.location.reload();
  };

  return (
    <div className="p-6 h-full overflow-y-auto" data-name="student-profile" data-file="components/StudentProfile.js">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-[var(--secondary-color)]">
          {isOwnProfile ? 'Your Profile' : `${user.name}'s Profile`}
        </h2>
        {!isOwnProfile && (
          <button 
            className="btn btn-primary" 
            onClick={() => setActiveTab && setActiveTab('messages')}
          >
            <span className="icon-message-square mr-2"></span> Message {user.name.split(' ')[0]}
          </button>
        )}
      </div>
      
      <div className="max-w-3xl glass-card p-8">
        <div className="flex items-center gap-6 mb-8">
          <div className="w-24 h-24 rounded-full bg-indigo-100 flex items-center justify-center text-4xl text-[var(--primary-color)] font-bold uppercase overflow-hidden relative">
            {user.avatar ? (
              <img src={user.avatar} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              user.name ? user.name.charAt(0) : 'U'
            )}
          </div>
          <div>
            <h3 className="text-2xl font-bold">{user.name}</h3>
            <p className="text-[var(--text-muted)] capitalize">{user.role} - {user.university}</p>
            {isOwnProfile && (
              <div className="relative mt-2">
                <input type="file" accept="image/*" ref={fileInputRef} className="hidden" onChange={(e) => { handleImageChange(e); setShowPicMenu(false); }} />
                <button type="button" className="btn btn-secondary text-sm flex items-center gap-2" onClick={() => setShowPicMenu(!showPicMenu)}>
                  Edit Picture <span className="icon-chevron-down text-xs"></span>
                </button>
                {showPicMenu && (
                  <div className="absolute top-full left-0 mt-1 w-56 bg-white border border-gray-100 rounded-lg shadow-lg py-1 z-10">
                    <button type="button" className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 flex items-center gap-3" onClick={() => fileInputRef.current.click()}>
                      <span className="icon-upload text-gray-400 text-lg"></span> Upload Photo
                    </button>
                    <button type="button" className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 flex items-center gap-3" onClick={() => { setShowGallery(true); setShowPicMenu(false); }}>
                      <span className="icon-image text-gray-400 text-lg"></span> Choose from Gallery
                    </button>
                    {user.avatar && (
                      <button type="button" className="w-full text-left px-4 py-2 text-sm hover:bg-red-50 text-red-600 flex items-center gap-3 border-t border-gray-50 mt-1 pt-2" onClick={handleRemovePhoto}>
                        <span className="icon-trash text-red-400 text-lg"></span> Remove Photo
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {showGallery && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
                <h3 className="text-lg font-bold">Choose from Gallery</h3>
                <button onClick={() => setShowGallery(false)} className="text-gray-400 hover:text-gray-600">
                  <span className="icon-x text-xl"></span>
                </button>
              </div>
              <div className="p-6 grid grid-cols-3 gap-4">
                {galleryAvatars.map((url, idx) => (
                  <div key={idx} className="aspect-square rounded-full overflow-hidden border-2 border-transparent hover:border-[var(--primary-color)] cursor-pointer transition-all" onClick={() => handleGallerySelect(url)}>
                    <img src={url} alt={`Gallery Avatar ${idx + 1}`} className="w-full h-full object-cover" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        <form className="space-y-6">
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium mb-1">Full Name</label>
              <input type="text" defaultValue={user.name} className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2" disabled={!isOwnProfile} />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Email</label>
              <input type="email" defaultValue={user.email || 'hidden@example.com'} className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2" disabled />
            </div>
          </div>
          
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium mb-1">University</label>
              <input type="text" defaultValue={user.university} className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2" disabled={!isOwnProfile} />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Major / Dept</label>
              <input type="text" defaultValue={user.major} className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2" disabled={!isOwnProfile} />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Skills (comma separated)</label>
            <input type="text" defaultValue="React, Node.js, Python" className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2" disabled={!isOwnProfile} />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Experience / Bio</label>
            <textarea rows="4" className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2" defaultValue={isOwnProfile ? "Passionate student looking for exciting projects and internships." : `${user.name} is looking for collaboration.`} disabled={!isOwnProfile}></textarea>
          </div>

          {isOwnProfile && (
            <div>
              <label className="block text-sm font-medium mb-1">Resume</label>
              <div 
                className="border-2 border-dashed border-gray-200 rounded-lg p-6 text-center bg-gray-50 cursor-pointer hover:bg-gray-100 transition-colors"
                onClick={() => resumeInputRef.current?.click()}
              >
                <input 
                  type="file" 
                  accept=".pdf" 
                  className="hidden" 
                  ref={resumeInputRef}
                  onChange={(e) => setResumeFile(e.target.files[0])}
                />
                {resumeFile ? (
                  <div className="flex flex-col items-center">
                    <span className="icon-file-text text-3xl text-[var(--primary-color)] mb-2"></span>
                    <p className="text-sm font-medium text-gray-700">{resumeFile.name}</p>
                    <p className="text-xs text-gray-500 mt-1">Click to change file</p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center">
                    <span className="icon-cloud-upload text-3xl text-gray-400 mb-2"></span>
                    <p className="text-sm text-gray-500">Drag and drop your resume here, or click to upload</p>
                    <button type="button" className="btn btn-secondary mt-4 pointer-events-none">Upload PDF</button>
                  </div>
                )}
              </div>
            </div>
          )}

          {isOwnProfile && (
            <div className="flex justify-end pt-4 border-t border-gray-100">
              <button type="button" className="btn btn-primary" onClick={handleSave}>Save Profile</button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}