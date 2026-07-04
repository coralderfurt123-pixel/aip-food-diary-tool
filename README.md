# AIP Food Diary Tool — GitHub + Netlify setup (functions actually work this way)

**Important:** plain drag-and-drop deploys to Netlify do NOT activate serverless
functions — Netlify only runs the step that turns function files into real
API endpoints when the site is connected to a Git repository (or deployed via
their command-line tool). Drag-and-drop uploads function files as inert static
files, which is why auto-identify and HEIC conversion never worked no matter
how many times the folder was re-dragged.

The fix: connect this site to a free GitHub repository instead. GitHub's
website has its own drag-and-drop file upload, so the day-to-day experience
of updating the tool barely changes — no terminal, no git commands typed
anywhere.

## One-time setup

### 1. Create a free GitHub account
Go to https://github.com/signup and create an account (just an email + password).

### 2. Create a new repository
1. Once logged in, click the **+** icon top-right → **New repository**
2. Name it something like `aip-food-diary-tool`
3. Leave it **Public** (or Private if you prefer — both work fine with Netlify)
4. Don't check any of the "initialize with README" boxes
5. Click **Create repository**

### 3. Upload the tool's files to GitHub
1. On the new (empty) repository page, click **uploading an existing file**
2. Drag in every file and folder from this download — the whole `index.html`,
   the `netlify.toml`, and the entire `netlify` folder (drag the folder itself,
   GitHub will preserve the structure inside it)
3. Scroll down, click **Commit changes**

### 4. Connect Netlify to this GitHub repo
1. Go to https://app.netlify.com → **Add new project** → **Import an existing project**
2. Choose **GitHub**, authorize Netlify to access your account if prompted
3. Select the `aip-food-diary-tool` repository
4. Build settings: leave **Build command** blank, set **Publish directory**
   to `.` (just a single period)
5. Click **Deploy**

### 5. Get a free Gemini API key
- Go to https://aistudio.google.com/app/apikey
- Sign in with a Google account, click **Create API key** — no card needed
- Copy the key

### 6. Add the API key to this new site
1. In your new Netlify site: **Site configuration → Environment variables**
2. **Add a variable** → Key: `GEMINI_API_KEY`, Value: the key you just copied
3. Go to **Deploys → Trigger deploy → Deploy site** to pick up the variable

### 7. Test it
Visit your new Netlify URL, upload a HEIC photo, try "✨ Try auto-identify" and
"📝 What did you eat?" — these should now actually work.

You can also sanity-check the function directly by visiting:
`https://your-site.netlify.app/.netlify/functions/convert-heic`
— you should see the text `Method Not Allowed` (that's correct — it means the
function exists and is just waiting for a POST request, unlike the "Page not
found" you'd see if it hadn't deployed properly).

## Updating the tool later
1. Ask Claude to make the change and give you the updated file(s)
2. Go to your GitHub repository, navigate to the file that changed
3. Click the pencil (edit) icon, or delete + re-upload it via **Add file → Upload files**
4. Commit the change
5. Netlify automatically redeploys within about a minute — no dragging a whole
   folder onto anything

## If something's still not working
Check **Site → Logs & metrics → Functions → convert-heic** in the Netlify
dashboard for the actual server-side error — that's far more informative than
whatever the browser shows.

## Files in this folder
- `index.html` — the tool itself
- `netlify/functions/generate-captions.js` — calls Gemini for auto-identify
  and "What did you eat?"
- `netlify/functions/convert-heic.js` — converts HEIC/HEIF photos to JPEG
  server-side using `heic-convert`, which handles Portrait-mode/HDR photos
  that browser-side decoders commonly fail on
- `netlify/functions/node_modules/` — bundled dependencies (no `npm install`
  needed even with a GitHub-connected build, since Netlify's build step
  doesn't run a custom install command here — these are already present)
- `netlify.toml` — tells Netlify to use the `zisi` bundler (not `esbuild`),
  which is required for the HEIC conversion's WASM file to be included correctly
