# Complete Deployment Guide - AURAK Tutoring Center

## ✅ PART 1: CODE PREPARATION (COMPLETED!)

All necessary code changes have been made:
- ✅ Django settings updated for production
- ✅ Database URL support added
- ✅ Static files configuration added
- ✅ CORS and ALLOWED_HOSTS now use environment variables
- ✅ Production dependencies added to requirements.txt
- ✅ Build script created (build.sh)
- ✅ Environment example file created

---

## 📤 PART 2: PUSH TO GITHUB

**Step 1:** Add all changes to git
```bash
git add .
```

**Step 2:** Commit the changes
```bash
git commit -m "Prepare for production deployment on Render"
```

**Step 3:** Push to GitHub
```bash
git push origin main
```

**✅ Checkpoint:** Visit https://github.com/Muhammad-Irtiza10/aurak-tutoring-center and confirm your changes are there.

---

## 🚀 PART 3: DEPLOY BACKEND ON RENDER

### Step 1: Create Render Account

1. Go to https://render.com
2. Click **"Get Started for Free"**
3. Sign up with your **GitHub account** (click "Sign in with GitHub")
4. Authorize Render to access your GitHub repositories

### Step 2: Create PostgreSQL Database

1. From Render Dashboard, click **"New +"** (top right)
2. Select **"PostgreSQL"**
3. Fill in the form:
   - **Name:** `aurak-tutoring-db`
   - **Database:** `aurak_tutoring`
   - **User:** Leave default (will auto-generate)
   - **Region:** Choose closest to UAE (e.g., "Singapore" or "Frankfurt")
   - **Plan:** Select **"Free"** (Starter - $0/month)
4. Click **"Create Database"**
5. Wait 2-3 minutes for database to be created
6. **IMPORTANT:** Copy the **"Internal Database URL"** (it looks like: `postgresql://user:password@host/database`)
   - You'll need this in the next step!

### Step 3: Deploy Django Backend

1. From Render Dashboard, click **"New +"** again
2. Select **"Web Service"**
3. Click **"Connect a repository"**
4. Find and select **"aurak-tutoring-center"**
5. Click **"Connect"**

### Step 4: Configure Backend Service

Fill in the configuration form:

**Basic Settings:**
- **Name:** `aurak-tutoring-backend` (or any name you prefer)
- **Region:** Same as database (e.g., Singapore/Frankfurt)
- **Branch:** `main`
- **Root Directory:** Leave empty (blank)
- **Runtime:** Select **"Python 3"**
- **Build Command:** `./build.sh`
- **Start Command:** `gunicorn config.wsgi:application`

**Plan:**
- Select **"Free"** ($0/month)

### Step 5: Add Environment Variables

Scroll down to **"Environment Variables"** section and click **"Add Environment Variable"**.

Add these variables one by one (click "Add Environment Variable" for each):

| Key | Value |
|-----|-------|
| `DATABASE_URL` | Paste the Internal Database URL you copied in Step 2 |
| `SECRET_KEY` | Generate a random string (use: `python -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"`) |
| `DEBUG` | `False` |
| `ALLOWED_HOSTS` | `aurak-tutoring-backend.onrender.com` (replace with your actual service name) |
| `CORS_ALLOWED_ORIGINS` | `https://aurak-tutoring-frontend.onrender.com` (we'll update this after frontend is deployed) |
| `EMAIL_BACKEND` | `django.core.mail.backends.smtp.EmailBackend` |
| `EMAIL_HOST` | `smtp.gmail.com` |
| `EMAIL_PORT` | `587` |
| `EMAIL_USE_TLS` | `True` |
| `EMAIL_HOST_USER` | `auraktutoring.noreply@gmail.com` |
| `EMAIL_HOST_PASSWORD` | Your Gmail app password (never commit it) |
| `MAILJET_API_KEY` / `MAILJET_SECRET_KEY` | Mailjet API key pair - Render's free tier blocks SMTP, so email must go through an HTTPS API |
| `BREVO_API_KEY` | Alternative to Mailjet (used only if the Mailjet keys are not set) |
| `DEFAULT_FROM_EMAIL` | `AURAK Tutoring Center <auraktutoring.noreply@gmail.com>` (must be a sender verified with your email provider) |
| `DJANGO_SUPERUSER_PASSWORD` | A strong admin password |
| `MANAGER_PASSWORD` | A strong manager password |
| `CRON_SECRET` | Long random value; cron-job.org sends it as the `X-Cron-Secret` header to `POST /api/scheduling/run-reminders/` every 5 minutes |
| `TIME_ZONE` | `Asia/Dubai` |

### Step 6: Deploy!

1. Click **"Create Web Service"** at the bottom
2. Render will now:
   - Clone your repository
   - Install dependencies
   - Run migrations
   - Start your Django server
3. **Wait 5-10 minutes** for the build to complete
4. You'll see logs scrolling - this is normal!
5. Look for: **"Your service is live 🎉"**

### Step 7: Copy Backend URL

1. Once deployed, you'll see your backend URL at the top (e.g., `https://aurak-tutoring-backend.onrender.com`)
2. **Copy this URL** - you'll need it for the frontend!
3. Test it by visiting: `https://your-backend.onrender.com/api/accounts/login/`
   - You should see: `{"detail":"Method \"GET\" not allowed."}` (this is good! It means the API is working)

---

## 🎨 PART 4: DEPLOY FRONTEND ON RENDER

### Step 1: Create Frontend Service

1. From Render Dashboard, click **"New +"**
2. Select **"Static Site"**
3. Connect the same repository: **"aurak-tutoring-center"**
4. Click **"Connect"**

### Step 2: Configure Frontend Service

Fill in the configuration form:

**Basic Settings:**
- **Name:** `aurak-tutoring-frontend`
- **Branch:** `main`
- **Root Directory:** `frontend`
- **Build Command:** `npm install && npm run build`
- **Publish Directory:** `dist`

### Step 3: Add Frontend Environment Variable

Click **"Advanced"** → **"Add Environment Variable"**

| Key | Value |
|-----|-------|
| `VITE_API_BASE_URL` | Paste your backend URL from Part 3, Step 7 (e.g., `https://aurak-tutoring-backend.onrender.com`) |

### Step 4: Deploy Frontend

1. Click **"Create Static Site"**
2. Wait 3-5 minutes for build to complete
3. Look for: **"Your site is live 🎉"**
4. You'll see your frontend URL (e.g., `https://aurak-tutoring-frontend.onrender.com`)

---

## 🔄 PART 5: UPDATE BACKEND CORS (IMPORTANT!)

Now that you have your frontend URL, you need to add it to backend's CORS settings:

### Step 1: Update Backend Environment Variable

1. Go to your **backend service** on Render dashboard
2. Click **"Environment"** (left sidebar)
3. Find the **`CORS_ALLOWED_ORIGINS`** variable
4. Update its value to include your frontend URL:
   ```
   https://aurak-tutoring-frontend.onrender.com
   ```
   (Replace with your actual frontend URL)
5. Click **"Save Changes"**
6. Render will automatically redeploy your backend (takes 2-3 minutes)

---

## 🎉 PART 6: TEST YOUR APPLICATION

### Step 1: Visit Your Frontend

Open your frontend URL: `https://aurak-tutoring-frontend.onrender.com`

### Step 2: Test Registration

1. Click **"Register"**
2. Create a student account
3. Check if registration works

### Step 3: Test Login

1. Login with the account you just created
2. Browse tutors
3. Try booking a session

### Step 4: Share the Link!

Your app is now live and accessible from:
- ✅ Any phone (Android/iPhone)
- ✅ Any tablet
- ✅ Any laptop/desktop
- ✅ Any web browser

Just share the link: `https://aurak-tutoring-frontend.onrender.com`

---

## 📱 ACCESS FROM PHONE

**On Android/iPhone:**
1. Open any browser (Chrome, Safari, Firefox)
2. Type your frontend URL: `https://aurak-tutoring-frontend.onrender.com`
3. Bookmark it for easy access!

**Add to Home Screen (Optional):**
- **iPhone:** Safari → Share → Add to Home Screen
- **Android:** Chrome → Menu (3 dots) → Add to Home Screen

---

## ⚠️ IMPORTANT NOTES

### Free Tier Limitations:

1. **Backend & Database sleep after 15 minutes of inactivity**
   - First request after sleep takes 30-60 seconds to "wake up"
   - Subsequent requests are fast
   - Solution: Visit your site regularly, or upgrade to paid plan ($7/month)

2. **Database has 1 GB storage limit**
   - More than enough for your project
   - Monitor usage in Render dashboard

3. **Free tier has 750 hours/month**
   - Your app is available 24/7 within this limit

### Security Reminders:

- ✅ DEBUG is set to False in production
- ✅ SECRET_KEY is different from development
- ✅ HTTPS is automatic (Render provides SSL certificates)
- ✅ CORS is restricted to your frontend URL only

---

## 🐛 TROUBLESHOOTING

### Issue: "Build Failed"
**Solution:** Check the build logs on Render dashboard. Common issues:
- Missing dependencies in requirements.txt
- Syntax errors in Python code
- Database connection issues

### Issue: "502 Bad Gateway" or "503 Service Unavailable"
**Solution:** 
- Backend is waking up from sleep (wait 60 seconds)
- Check if backend deployment was successful
- Check logs for errors

### Issue: "CORS Error" in Browser Console
**Solution:**
- Make sure you updated CORS_ALLOWED_ORIGINS in backend
- Make sure frontend URL is correct (no trailing slash)
- Redeploy backend after CORS changes

### Issue: Can't Login or Register
**Solution:**
- Check backend logs for errors
- Verify DATABASE_URL is correctly set
- Make sure migrations ran successfully (check build logs)

### Issue: Frontend Shows "Network Error"
**Solution:**
- Check if VITE_API_BASE_URL is correctly set in frontend
- Make sure backend URL is correct (no trailing slash)
- Check if backend is running (visit backend URL directly)

---

## 🔄 UPDATING YOUR APP AFTER DEPLOYMENT

Whenever you make changes to your code:

1. **Make changes locally**
2. **Test locally** (run servers on localhost)
3. **Commit and push to GitHub:**
   ```bash
   git add .
   git commit -m "Description of changes"
   git push origin main
   ```
4. **Render auto-deploys!** (takes 3-5 minutes)
   - Backend and frontend will automatically rebuild
   - No need to do anything manually!

---

## 📊 MONITORING YOUR APP

### Check Deployment Status:
1. Go to Render Dashboard
2. Click on your service (backend or frontend)
3. View **"Events"** tab to see deployment history
4. View **"Logs"** tab to see real-time logs

### Check Database:
1. Click on your database in Render Dashboard
2. View **"Info"** tab to see connection details
3. Use **"Connect"** tab to connect via command line (if needed)

---

## 💰 UPGRADE OPTIONS (OPTIONAL)

If you need better performance:

**Starter Plan ($7/month per service):**
- No sleep time (always on)
- Better performance
- More resources

**Database Plan ($7/month):**
- No sleep time
- 10 GB storage
- Better performance

---

## ✅ FINAL CHECKLIST

Before sharing with users:

- [ ] Backend deployed successfully
- [ ] Frontend deployed successfully
- [ ] Database created and connected
- [ ] CORS updated with frontend URL
- [ ] Tested registration
- [ ] Tested login
- [ ] Tested booking flow
- [ ] Tested on mobile phone
- [ ] Tested on desktop browser
- [ ] All features working correctly

---

## 🎓 YOUR DEPLOYMENT URLS

**Backend API:** `https://aurak-tutoring-backend.onrender.com`
**Frontend App:** `https://aurak-tutoring-frontend.onrender.com`
**Database:** (Internal connection only)

**Share this link with users:** `https://aurak-tutoring-frontend.onrender.com`

---

## 🆘 NEED HELP?

If you get stuck:
1. Check Render's logs (click "Logs" tab)
2. Check browser console (F12) for frontend errors
3. Check the troubleshooting section above
4. Contact me for assistance!

---

**Congratulations! Your app is now live and accessible worldwide! 🎉🚀**
