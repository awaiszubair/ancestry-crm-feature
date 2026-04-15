# Ancestry Bureau CRM

Custom, open-source CRM with APIs and AI Agents for waterfall data enrichment and outreach.

## Features

- **Property Management**: Comprehensive property tracking with detailed information
- **Data Enrichment**: Integration with multiple APIs (ATTOM, RE API, Doxpop, Enformion)
- **User Management**: Role-based access control (Admin/Member)
- **Change Logging**: Track all changes made to properties
- **Notes System**: Add, edit, and delete notes with time-limited editing
- **Filtering & Sorting**: Advanced filtering and sorting capabilities
- **Google OAuth**: Secure authentication with Google Sign-In

## Tech Stack

### Backend
- Django 5.0.1
- Django REST Framework
- PostgreSQL (production) / SQLite (development)
- Gunicorn (production server)

### Frontend
- React 19
- Vite
- Tailwind CSS
- shadcn/ui components
- React Router

## Development Setup

### Prerequisites
- Python 3.13+
- Node.js 20+
- PostgreSQL (for production)

### Backend Setup

1. Navigate to the backend directory:
```bash
cd backend
```

2. Create a virtual environment:
```bash
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

3. Install dependencies:
```bash
pip install -r requirements.txt
```

4. Run migrations:
```bash
python manage.py migrate
```

5. Create a superuser:
```bash
python manage.py createsuperuser
```

6. Run the development server:
```bash
# For WebSocket support, use daphne (ASGI server):
daphne -b 0.0.0.0 -p 8000 ancestary.asgi:application

# Or use Django's runserver (WebSocket support may be limited):
python manage.py runserver
```

The backend will be available at `http://localhost:8000`

**Note:** For full WebSocket support in development, use `daphne` instead of `runserver`.

### Frontend Setup

1. Navigate to the frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env.local` file:
```env
VITE_API_URL=http://localhost:8000/api
```

4. Run the development server:
```bash
npm run dev
```

The frontend will be available at `http://localhost:3000`

## Production Deployment

This application is configured for deployment on DigitalOcean App Platform. See [DEPLOYMENT.md](DEPLOYMENT.md) for detailed deployment instructions.

### Quick Deployment Steps

1. Push code to GitHub repository
2. Connect repository to DigitalOcean App Platform
3. Configure environment variables (see DEPLOYMENT.md)
4. Deploy!

## Environment Variables

### Backend

- `DJANGO_SECRET_KEY`: Django secret key (required in production)
- `DJANGO_DEBUG`: Set to `False` in production
- `DATABASE_URL`: PostgreSQL connection string
- `ALLOWED_HOSTS`: Comma-separated list of allowed hosts
- `CORS_ALLOWED_ORIGINS`: Comma-separated list of CORS origins
- `CSRF_TRUSTED_ORIGINS`: Comma-separated list of CSRF trusted origins
- `SESSION_COOKIE_SECURE`: Set to `True` in production (HTTPS)

### Frontend

- `VITE_API_URL`: Backend API URL (must be set at build time)

## Google OAuth Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new OAuth 2.0 Client ID
3. Add authorized JavaScript origins:
   - `http://localhost:3000` (development)
   - Your production domain (production)
4. Add authorized redirect URIs:
   - `http://localhost:3000` (development)
   - Your production domain (production)

See [GOOGLE_OAUTH_SETUP.md](GOOGLE_OAUTH_SETUP.md) for more details.

## Project Structure

```
ancestary/
├── backend/              # Django backend
│   ├── ancestary/       # Django project settings
│   ├── properties/       # Properties app
│   ├── manage.py
│   └── requirements.txt
├── frontend/            # React frontend
│   ├── src/
│   │   ├── components/  # React components
│   │   ├── pages/       # Page components
│   │   └── config.js    # Configuration
│   ├── package.json
│   └── vite.config.js
├── .do/                 # DigitalOcean configuration
│   └── app.yaml
├── DEPLOYMENT.md        # Deployment guide
└── README.md
```

## License

This project is open-source.

## Support

For deployment issues, see [DEPLOYMENT.md](DEPLOYMENT.md).
For application issues, check the logs in your deployment platform.
