function MessagesView() {
  const currentUser = window.DB?.getCurrentUser();
  const [contacts, setContacts] = React.useState([]);
  const [activeContact, setActiveContact] = React.useState(null);
  const [chats, setChats] = React.useState({});
  
  const [inputValue, setInputValue] = React.useState('');

  const loadMessagesAndContacts = async () => {
    try {
      if (!currentUser) return;
      
      let loadedContacts = [];
      let dbUsers = [];
      let dbMessages = [];
      
      if (window.DB) {
        if (window.DB.fetchUsers) dbUsers = await window.DB.fetchUsers();
        if (window.DB.fetchMessages) dbMessages = await window.DB.fetchMessages();
      }
      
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

      const isDemoUser = (u) => u.email?.includes('example.com') || u.name?.trim().toLowerCase().startsWith('demo');

      const otherUsers = dbUsers.filter(u => {
        if (u.id === currentUser.id || u.email === currentUser.email) return false;
        if (isDemoUser(u)) return false;
        const normalized = u.name?.trim().toLowerCase();
        return allowedContactIds.has(u.id) || (normalized && allowedContactNames.has(normalized));
      });

      loadedContacts = otherUsers.map(u => ({
        id: u.id,
        sender: u.name,
        avatar: u.avatar || null,
        preview: `Connect with ${u.name} (${u.role})`,
        time: 'New',
        online: true
      }));
    
    // Group messages by contact
    const groupedChats = {};
    const myMessages = dbMessages.filter(m => m.senderId === currentUser.id || m.receiverId === currentUser.id);
    
    // Sort messages chronologically
    myMessages.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
    
    myMessages.forEach(msg => {
      const isMe = msg.senderId === currentUser.id;
      const contactId = isMe ? msg.receiverId : msg.senderId;
      
      if (!groupedChats[contactId]) {
        groupedChats[contactId] = [];
      }
      
      const contactUser = dbUsers.find(u => u.id === contactId);
      const senderName = isMe ? currentUser.name : (contactUser ? contactUser.name : 'Unknown');
      
      groupedChats[contactId].push({
        id: msg.id,
        sender: senderName,
        avatar: isMe ? currentUser.avatar : (contactUser ? contactUser.avatar : null),
        text: msg.text,
        time: new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isMe: isMe
      });
    });
    
      setContacts(loadedContacts);
      setChats(groupedChats);
      
      if (!activeContact && loadedContacts.length > 0) {
        setActiveContact(loadedContacts[0]);
      }
    } catch (error) {
      console.warn('Silent catch in MessagesView loadMessagesAndContacts:', error);
    }
  };

  React.useEffect(() => {
    loadMessagesAndContacts();
    const interval = setInterval(loadMessagesAndContacts, 3000); // Poll every 3 seconds for new messages
    return () => clearInterval(interval);
  }, [currentUser]);
  const chatContainerRef = React.useRef(null);

  const scrollToBottom = () => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  };

  React.useEffect(() => {
    scrollToBottom();
  }, [chats, activeContact]);

  // Initialize chat when a new contact is clicked
  const handleContactClick = (contact) => {
    setActiveContact(contact);
    if (!chats[contact.id]) {
      setChats(prev => ({
        ...prev,
        [contact.id]: []
      }));
    }
  };

  const handleSend = async () => {
    if (!inputValue.trim() || !activeContact || !currentUser) return;
    
    const msgText = inputValue;
    setInputValue('');
    
    // Optimistic UI update
    const optimisticMsg = {
      id: Date.now().toString(),
      sender: currentUser.name,
      avatar: currentUser.avatar,
      text: msgText,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isMe: true
    };
    
    setChats(prev => ({
      ...prev,
      [activeContact.id]: [...(prev[activeContact.id] || []), optimisticMsg]
    }));
    
    if (window.DB && window.DB.sendMessage) {
      try {
        await window.DB.sendMessage({
          senderId: currentUser.id,
          receiverId: activeContact.id,
          text: msgText,
          timestamp: new Date().toISOString()
        });
      } catch (error) {
        // Silently handled by local optimistic update
      }
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const activeChatHistory = chats[activeContact?.id] || [];

  return (
    <div className="flex h-full bg-white rounded-xl overflow-hidden shadow-sm border border-gray-200 m-6" data-name="messages-view" data-file="components/MessagesView.js">
      {/* Sidebar / Contact List */}
      <div className="w-80 border-r border-gray-200 flex flex-col bg-gray-50 shrink-0">
        <div className="p-4 border-b border-gray-200 bg-white">
          <h2 className="text-xl font-bold mb-4">Messages</h2>
          <div className="relative">
            <span className="icon-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"></span>
            <input type="text" placeholder="Search chats..." className="w-full bg-gray-100 border-none rounded-lg pl-10 pr-4 py-2 text-sm focus:ring-2 focus:ring-[var(--primary-color)] outline-none" />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">
          {contacts.length === 0 && (
            <div className="p-6 text-center text-gray-500 text-sm flex flex-col items-center">
              <span className="icon-users text-3xl mb-2 text-gray-300"></span>
              <p>{(currentUser?.role === 'professor' || currentUser?.role === 'alumni') ? 'You can only message your active mentees.' : 'No contacts available to message.'}</p>
            </div>
          )}
          {contacts.map((m) => (
            <div 
              key={m.id} 
              onClick={() => handleContactClick(m)}
              className={`p-4 border-b border-gray-100 flex gap-3 cursor-pointer hover:bg-gray-100 transition-colors ${activeContact?.id === m.id ? 'bg-white border-l-4 border-l-[var(--primary-color)]' : 'border-l-4 border-l-transparent'}`}
            >
              <div className="w-12 h-12 rounded-full bg-indigo-100 text-[var(--primary-color)] flex items-center justify-center font-bold shrink-0 uppercase relative overflow-visible">
                {m.avatar ? (
                  <img src={m.avatar} alt={m.sender} className="w-full h-full rounded-full object-cover" />
                ) : (
                  (m.sender || '?').charAt(0).toUpperCase()
                )}
                {m.online && <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full z-10"></div>}
              </div>
              <div className="flex-1 overflow-hidden">
                <div className="flex justify-between items-center mb-1">
                  <h4 className="font-bold text-sm truncate">{m.sender}</h4>
                  <span className="text-xs text-gray-400">{m.time}</span>
                </div>
                <p className="text-xs text-gray-500 truncate">
                  {chats[m.id] && chats[m.id].length > 0 
                    ? chats[m.id][chats[m.id].length - 1].text 
                    : m.preview}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col bg-white min-w-0">
        {activeContact ? (
          <>
            <div className="h-16 border-b border-gray-200 flex items-center justify-between px-6 bg-white shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-indigo-100 text-[var(--primary-color)] flex items-center justify-center font-bold uppercase relative overflow-visible">
                  {activeContact.avatar ? (
                    <img src={activeContact.avatar} alt={activeContact.sender} className="w-full h-full rounded-full object-cover" />
                  ) : (
                    (activeContact.sender || '?').charAt(0).toUpperCase()
                  )}
                  {activeContact.online && <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 border-2 border-white rounded-full z-10"></div>}
                </div>
                <div>
                  <h3 className="font-bold">{activeContact.sender}</h3>
                  <p className={`text-xs ${activeContact.online ? 'text-green-500' : 'text-gray-400'}`}>
                    {activeContact.online ? 'Online' : 'Offline'}
                  </p>
                </div>
              </div>
              <button className="text-gray-400 hover:text-gray-600"><span className="icon-more-vertical text-xl"></span></button>
            </div>
            
            <div className="flex-1 p-6 overflow-y-auto bg-gray-50 space-y-4" ref={chatContainerRef}>
              {activeChatHistory.length > 0 ? (
                <div className="flex justify-center mb-6">
                  <span className="text-xs text-gray-400 bg-gray-200 px-3 py-1 rounded-full">Today</span>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-gray-400">
                  <div className="icon-message-circle text-4xl mb-2 text-gray-300"></div>
                  <p className="text-sm">No messages yet. Say hello!</p>
                </div>
              )}
              
              {activeChatHistory.map((msg) => (
                <div key={msg.id} className={`flex gap-3 ${msg.isMe ? 'flex-row-reverse' : ''}`}>
                  <div className={`w-8 h-8 rounded-full ${msg.isMe ? 'bg-[var(--primary-color)] text-white' : 'bg-indigo-100 text-[var(--primary-color)]'} flex items-center justify-center font-bold shrink-0 text-sm uppercase overflow-hidden`}>
                    {msg.avatar ? (
                      <img src={msg.avatar} alt={msg.sender} className="w-full h-full object-cover" />
                    ) : (
                      (msg.sender || '?').charAt(0).toUpperCase()
                    )}
                  </div>
                  <div className={`${msg.isMe ? 'bg-[var(--primary-color)] text-white rounded-tr-none' : 'bg-white border border-gray-200 rounded-tl-none'} rounded-2xl p-3 max-w-[70%]`}>
                    <p className="text-sm break-words">{msg.text}</p>
                    <span className={`text-[10px] ${msg.isMe ? 'text-indigo-200 text-right' : 'text-gray-400'} block mt-1`}>
                      {msg.time}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="p-4 bg-white border-t border-gray-200 shrink-0">
              <div className="flex items-end gap-2 bg-gray-50 border border-gray-200 rounded-xl p-2 focus-within:ring-2 focus-within:ring-[var(--primary-color)] focus-within:border-transparent transition-all">
                <button className="p-2 text-gray-400 hover:text-gray-600"><span className="icon-paperclip"></span></button>
                <textarea 
                  rows="1" 
                  className="flex-1 bg-transparent border-none focus:outline-none resize-none py-2 text-sm" 
                  placeholder="Type a message..."
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={handleKeyDown}
                ></textarea>
                <button 
                  className="p-2 bg-[var(--primary-color)] text-white rounded-lg hover:bg-[var(--primary-hover)] transition-colors"
                  onClick={handleSend}
                >
                  <span className="icon-send text-sm"></span>
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-gray-400">
            <span className="icon-message-square text-6xl mb-4 text-gray-200"></span>
            <p>Select a conversation to start chatting</p>
          </div>
        )}
      </div>
    </div>
  );
}