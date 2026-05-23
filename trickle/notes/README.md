# Internship & Collaboration Hub

A full-stack (simulated via Frontend Mockup) web platform designed for students, professors, and alumni.

## Architecture & Structure (MPA)
- `index.html` & `app.js`: Main Landing Page outlining features.
- `dashboard.html` & `dashboard-app.js`: Application Shell (Sidebar, Topbar).
- `components/StudentDashboard.js`: The primary student view showing AI-recommended projects, internships, and recent messages.

## Features Built
- Multi-page application structure.
- Role simulator (Student, Professor, Alumni) in the dashboard sidebar.
- Integrated Trickle Database interactions for seamless mock and dynamic data overlap.
- **Student Capabilities:** Profile creation, Post/Join Projects, Internships board, finding mentors and direct Messaging.
- **Professor Capabilities:** Reviewing active mentees' projects and managing incoming mentorship requests.
- **Alumni Capabilities:** Posting internships, reviewing student projects, acting as mentors, and guiding mentees via messages. All managed within the unified dashboard.
- UI elements utilizing TailwindCSS and Lucide Icons.

## Next Steps
- Refactor `projects` and `internships` into standalone views if needed.
- Refactor `projects` and `internships` into standalone views.
- Fully connect inner dashboards to load and persist actual Trickle Database data.