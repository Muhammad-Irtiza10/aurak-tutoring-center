# aurak-tutoring-center
Web application for AURAK’s tutoring center — built with Django and PostgreSQL. Students can search tutors, filter by course, language, and gender, and book sessions with live availability.
## Recent Updates

### Manager Approval Workflow (Latest)
- Tutors can now request changes to their profile, courses, bio, and availability
- All tutor changes require manager approval before taking effect
- Manager dashboard at `/manager/login` for reviewing and approving/rejecting requests
- Manager credentials: `manager@aurak.ac.ae` with the password from the `MANAGER_PASSWORD` environment variable
- See [MANAGER_APPROVAL_TESTING_GUIDE.md](MANAGER_APPROVAL_TESTING_GUIDE.md) for full details

### Password Reset Feature
- Students and tutors can reset forgotten passwords via email
- Email service configured with Gmail SMTP
- Reset link expires after 1 hour for security

## Documentation
- [Testing Strategies Report](TESTING_STRATEGIES_REPORT.md)
- [Manager Approval Testing Guide](MANAGER_APPROVAL_TESTING_GUIDE.md)
- [API Endpoints](API_ENDPOINTS.md)
- [Quick Start Guide](QUICK_START.md)
