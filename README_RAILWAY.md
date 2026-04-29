# Railway Deployment Guide: Ancestry Bureau CRM

Deploying this project to Railway is straightforward because it uses the existing root `Dockerfile` to manage both the Frontend and Backend.

## 🚀 Step-by-Step Deployment

### 1. Create a New Project
1. Log in to [Railway.app](https://railway.app/).
2. Click **+ New Project** -> **Deploy from GitHub repo**.
3. Select your repository.

### 2. Add a Database
1. Once the project is created, click **+ Add** (or the "New" button).
2. Select **Database** -> **Add PostgreSQL**.
3. Railway will provision the database and automatically create a `DATABASE_URL` environment variable for your app.

### 3. Configure Environment Variables
Go to the **Variables** tab of your service and add the following:

| Variable | Value / Description |
| :--- | :--- |
| `DJANGO_SECRET_KEY` | Generate a long random string. |
| `DJANGO_DEBUG` | `False` |
| `ALLOWED_HOSTS` | `${{RAILWAY_PUBLIC_DOMAIN}}` (Railway automatically fills this). |
| `CORS_ALLOWED_ORIGINS` | `https://${{RAILWAY_PUBLIC_DOMAIN}}` |
| `CSRF_TRUSTED_ORIGINS` | `https://${{RAILWAY_PUBLIC_DOMAIN}}` |
| `VITE_API_URL` | `/api` |
| `PORT` | `8000` (Ensure this matches the port gunicorn is binding to) |

> **Note:** Railway provides the `DATABASE_URL` automatically if you linked the PostgreSQL service.

### 4. Add Redis (Optional but Recommended)
For WebSockets and Real-time notifications:
1. Click **+ Add** -> **Database** -> **Add Redis**.
2. Railway will automatically provide `REDIS_HOST` and `REDIS_PORT`.

### 5. Domain & Networking
1. Go to the **Settings** tab of your service.
2. Under **Networking**, click **Generate Domain** (if you don't have one) or add your custom domain.
3. Ensure the **Root Directory** is set to `/` and Railway is using the `Dockerfile`.

### 5. Create Admin User (Superuser)
Once the deployment is finished:
1. Click on your service in the Railway dashboard.
2. Go to the **View Logs** or **Console** tab.
3. Click the **Terminal** or **Execute** button (or use the Railway CLI locally: `railway run python manage.py createsuperuser`).
4. Run:
   ```bash
   python manage.py createsuperuser
   ```

---

## 🛠️ Why Railway?
- **Simplicity**: No need for complex config files like `app.yaml`.
- **Automatic DB Linking**: Adding a database automatically injects the connection string into your app.
- **Cost Effective**: Great for scaling up from hobby projects.
