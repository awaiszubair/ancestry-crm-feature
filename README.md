# Ancestry Bureau CRM

Custom, open-source CRM with APIs and AI Agents for waterfall data enrichment and outreach.

## 🚀 Quick Start: DigitalOcean Deployment

This project is optimized for the **DigitalOcean App Platform**. The entire application (Frontend + Backend) runs as a single service, making deployment simple and cost-effective.

### Prerequisites
- A DigitalOcean account.
- A GitHub repository containing this code.
- Domain name (optional, but recommended for production).

### Step 1: Create a Database
1. Log in to DigitalOcean and go to **Databases**.
2. Create a new **PostgreSQL** database cluster.
3. Once created, go to the "Users & Databases" tab and create a new database named `ancestry`.
4. Keep the **Connection Details** (Host, User, Password, Port) handy.

### Step 2: Deploy to App Platform
1. Go to **Apps** in DigitalOcean and click **Create App**.
2. Select **GitHub** as the source and choose your repository.
3. DigitalOcean will automatically detect the `.do/app.yaml` file.
4. **Resources**: The app is pre-configured to use a `basic-xxs` instance (the most affordable option).
5. **Environment Variables**: Click on "Edit" for the `backend` service and fill in the following:

| Variable | Description |
| :--- | :--- |
| `DJANGO_SECRET_KEY` | A long, random string for security. |
| `DATABASE_URL` | Your PostgreSQL connection string (format: `postgres://user:pass@host:port/db`). |
| `ALLOWED_HOSTS` | Your app domain (e.g., `your-app-name.ondigitalocean.app`). |
| `CORS_ALLOWED_ORIGINS` | `https://your-app-name.ondigitalocean.app` |
| `CSRF_TRUSTED_ORIGINS` | `https://your-app-name.ondigitalocean.app` |
| `DJANGO_DEBUG` | Set to `False`. |
| `VITE_API_URL` | Set to `/api` (This is used during the build process). |

6. **Review and Launch**: Click **Next** through the remaining steps and then **Create Resources**.

### Step 3: Post-Deployment Setup
Once the app is "Live", you need to create an admin user:
1. In your App Dashboard, go to the **Console** tab for the `backend` component.
2. Run the following command:
   ```bash
   python manage.py createsuperuser
   ```
3. Follow the prompts to set your email and password.

### Step 4: Google OAuth Configuration (Optional)
If you are using Google Login, you must update your Google Cloud Console settings:
1. Go to the [Google Cloud Console](https://console.cloud.google.com/).
2. Add your production domain to the **Authorized JavaScript Origins**: `https://your-app-name.ondigitalocean.app`
3. Add the callback URI to **Authorized Redirect URIs**: `https://your-app-name.ondigitalocean.app/api/auth/google/callback/` (or as configured in your settings).

---

## 🛠️ Tech Stack

- **Backend**: Django 6.0, REST Framework, PostgreSQL.
- **Frontend**: React 19, Vite, Tailwind CSS, shadcn/ui.
- **Serving**: serving via Gunicorn & WhiteNoise (Frontend is served by Django).

---

## 💻 Local Development

### Backend Setup
1. `cd backend`
2. `python -m venv venv`
3. `source venv/bin/activate` (or `venv\Scripts\activate` on Windows)
4. `pip install -r requirements.txt`
5. `python manage.py migrate`
6. `python manage.py runserver`

### Frontend Setup
1. `cd frontend`
2. `npm install`
3. `npm run dev`

Access the app at `http://localhost:3000`.

---

## 🔑 Key Features
- **Property Tracking**: Detailed management for real estate assets.
- **Data Enrichment**: Integrated with ATTOM, RE API, and more.
- **AI Agents**: Automated outreach and data processing.
- **Google OAuth**: One-click secure login.

## 📄 License
Open-source software licensed under the MIT License.
