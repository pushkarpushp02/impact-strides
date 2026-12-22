# Deploying the Impact Strides website

Checked against provider documentation on 22 December 2026. Prices, limits and console labels change, so confirm them before relying on them. Items marked **(check)** were not confirmed from the provider's documentation.

## The site

- Plain HTML, CSS and JavaScript. No build step, no server code, no environment variables.
- Entry page is `index.html` in the repository root. Custom error page is `404.html`.
- About 10 MB, mostly photos and two videos.
- Domain: `impactstrides.com`, DNS at Hostinger, email through Google.

## Which host

| Host | Cost for this site | Deploys from Git | DNS can stay at Hostinger | Notes |
|---|---|---|---|---|
| **GitHub Pages** (recommended) | Free | Yes | Yes | Already live. See the usage rule below |
| Cloudflare Workers | Free for static files | Yes | No | Nameservers must move to Cloudflare |
| Netlify | Free, credit-limited | Yes | Yes | Also allows drag and drop |
| Vercel | Paid (Pro) | Yes | Yes | The free plan is for non-commercial use only |
| Hostinger | Paid hosting plan | Optional **(check)** | Yes | Simplest if a plan is already paid for |
| AWS Amplify Hosting | Usage-based | Yes | Only with ALIAS/ANAME support **(see below)** | |
| Own server (Nginx) | Server cost | No, unless scripted | Yes | You maintain the server |

## Before any deployment

1. Fill in the names in `about.html`, the footer social links (`href="#"`), and review the blog articles.
2. Set `FORM_ENDPOINT` at the top of `js/main.js`. Without it the contact form only opens the visitor's email app.
3. The share images, sitemap, `robots.txt` and `404.html` assume the site is served from the root of `https://impactstrides.com`.
4. Preview locally, then open <http://localhost:8000>:

```bash
python3 -m http.server 8000
```

## DNS rules that apply to every host

- **Do not change the `MX` or `TXT` records.** They run the company email.
- Remove the old `A` record for `@` (`2.57.91.91`, the parking page) and any `AAAA` record for `@` before adding new ones.
- Add the domain in the host's dashboard first, then edit DNS.
- Point the domain at one host only.
- Changes can take up to 48 hours to spread.

---

## Option 1: GitHub Pages

The repository is already published from the `main` branch.

1. **Verify the domain (recommended).** In your GitHub profile (not the repository): **Settings → Pages → Add a domain**. Add the `TXT` record it shows (`_github-pages-challenge-<username>`), then click **Verify**. Keep the record.
2. In the repository: **Settings → Pages**. Confirm the source is branch `main`, folder `/ (root)`.
3. Under **Custom domain**, enter `impactstrides.com` and save. This needs admin access. GitHub commits a `CNAME` file to `main`, so run `git pull` afterwards.
4. At Hostinger, add:

| Type | Name | Value |
|---|---|---|
| A | @ | `185.199.108.153` |
| A | @ | `185.199.109.153` |
| A | @ | `185.199.110.153` |
| A | @ | `185.199.111.153` |
| CNAME | www | `pushkarpushp02.github.io` |

Optional IPv6, as `AAAA` records on `@`: `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153`.

5. When the DNS check passes, tick **Enforce HTTPS**. It can take up to 24 hours to become available.

**Update:** push or merge to `main`.

**Limits:** 1 GB site, 100 GB bandwidth a month (soft).

**Usage rule:** GitHub says Pages is not intended to be a free host for running an online business, or for commercial transactions or SaaS. A brochure site is not clearly covered either way. If that risk matters, use Cloudflare or Netlify.

## Option 2: Cloudflare Workers (static assets)

Cloudflare now recommends Workers, not Pages, for new static sites.

1. Add `impactstrides.com` to Cloudflare as a zone. Check that the imported records include the Google `MX` and `TXT` records, then change the nameservers at Hostinger to the two Cloudflare gives you.
2. Add `wrangler.jsonc` to the repository root:

```jsonc
{
  "name": "impact-strides",
  "compatibility_date": "2026-12-22",
  "assets": {
    "directory": ".",
    "not_found_handling": "404-page"
  }
}
```

3. Add `.assetsignore` to the root so repository files are not published **(check)**:

```text
.git
.assetsignore
wrangler.jsonc
README.md
DEPLOYMENT.md
```

4. In Cloudflare: **Workers & Pages → Create application**, connect GitHub, pick the repository, then **Save and Deploy**. Leave the build command empty **(check)**. The Worker name must match `name` above.
5. In the Worker's settings, add `impactstrides.com` as a custom domain. It cannot be added while the hostname has a `CNAME` record.
6. For `www`, add a proxied `AAAA` record with value `100::`, then a redirect rule from `www.impactstrides.com` to `https://impactstrides.com`.

**Update:** push to `main`.

**Note:** by default, addresses ending `.html` are served without the extension.

## Option 3: Netlify

**From Git**

1. In Netlify, add a new project from GitHub and pick the repository.
2. Production branch `main`, build command empty, publish directory `.` **(check the labels)**.
3. Deploy, then add `impactstrides.com` under domain management.

**Without Git:** drag the site folder onto <https://app.netlify.com/drop>. Use a clean copy without the `.git` folder (see "Making a clean zip").

**DNS at Hostinger**

| Type | Name | Value |
|---|---|---|
| A | @ | `75.2.60.5` |
| CNAME | www | `<your-site-name>.netlify.app` |

Netlify suggests making `www` the primary domain when DNS is external.

**Cost:** the free plan has 300 credits. A production deploy costs 15 and bandwidth costs 20 per GB, so frequent deploys or heavy video traffic can use it up. Check the terms for commercial use **(check)**.

**Forms:** Netlify Forms can replace Formspree, but `contact.html` and `js/main.js` would need changes.

## Option 4: Vercel

Vercel's terms limit the free Hobby plan to personal, non-commercial use. A company site needs **Pro** ($20 per developer seat a month).

1. **Add New → Project**, import the repository.
2. Framework preset **Other**, no build command, output directory the root **(check the labels)**.
3. Deploy, then **Settings → Domains**, add `impactstrides.com` and `www`.
4. At Hostinger, add the `A` record (`@`) and `CNAME` (`www`) using the exact values Vercel shows.

## Option 5: Hostinger hosting

The domain being registered or parked at Hostinger does not by itself include hosting. You need a web hosting plan.

1. Make a clean zip (below).
2. In hPanel, add the website for `impactstrides.com` and open **File Manager → `public_html`**.
3. **Upload → Upload files**, choose the zip, then right-click it and **Extract here**. `index.html` must sit directly in `public_html`.
4. Delete the zip and any default placeholder page.
5. Turn on the free SSL certificate and force HTTPS **(check the menu location)**.
6. For the 404 page, create `public_html/.htaccess` with this line **(check)**:

```apache
ErrorDocument 404 /404.html
```

Alternatively, hPanel has an **Error Pages** screen under the website's dashboard where you can paste the page's HTML.

**Update:** upload changed files again, or use Git deployment so pushes redeploy automatically. Git deployment deletes files that are not in the repository, so commit `.htaccess` to the repository. See [deployment_histnger.md](deployment_histnger.md).

## Option 6: AWS Amplify Hosting

AWS now recommends a newer Amplify product for new apps. The steps below are for Amplify Hosting, which suits a plain static site.

**Without Git**

1. Make a clean zip (below). The files must be at the top level of the zip, not inside a folder.
2. Amplify console: **Create new app → Deploy without Git → Next**.
3. Enter an app name and branch name, choose **Drag and drop**, add the zip, then **Save and deploy**.

**From Git:** **Create new app**, choose GitHub, pick the repository and `main`, leave the build command empty and publish the root **(check)**.

**Domain:** **Hosting → Custom domains → Add domain → Manual configuration**, then **Actions → View DNS records**. Add the records exactly as shown: a certificate validation `CNAME` (never delete it), a `CNAME` for `www`, and an `ALIAS`/`ANAME` for `@`. If your DNS provider cannot do `ALIAS`/`ANAME` at the root, AWS recommends moving DNS to Route 53. Check what Hostinger offers **(check)**.

**404:** under **Rewrites and redirects**, add a rule of type 404 that targets `/404.html` **(check)**.

## Option 7: Your own server (Ubuntu and Nginx)

General Nginx setup, not checked against current documentation.

1. Install:

```bash
sudo apt update && sudo apt install -y nginx certbot python3-certbot-nginx rsync
```

2. Copy the site from your computer (the target folder must be writable by your user):

```bash
rsync -av --delete --exclude='.git' --exclude='*.md' ./ user@SERVER_IP:/var/www/impactstrides/
```

3. Create `/etc/nginx/sites-available/impactstrides`:

```nginx
server {
    listen 80;
    listen [::]:80;
    server_name impactstrides.com www.impactstrides.com;
    root /var/www/impactstrides;
    index index.html;
    error_page 404 /404.html;
    location / { try_files $uri $uri/ =404; }
}
```

4. Point `A` records for `@` and `www` at the server's IP.
5. Enable the site and get a certificate:

```bash
sudo ln -s /etc/nginx/sites-available/impactstrides /etc/nginx/sites-enabled/ && sudo nginx -t && sudo systemctl reload nginx
```

```bash
sudo certbot --nginx -d impactstrides.com -d www.impactstrides.com --redirect
```

---

## Making a clean zip

From the repository folder. This includes only committed files, with `index.html` at the top level:

```bash
git archive --format=zip -o ../impact-strides.zip HEAD
```

## After deploying

- [ ] `https://impactstrides.com` and `https://www.impactstrides.com` both load with a padlock.
- [ ] All six pages, the images and both videos load, on a phone as well.
- [ ] A made-up address shows the "Page not found" page.
- [ ] `/sitemap.xml` and `/robots.txt` open.
- [ ] A test enquiry from the contact form arrives.
- [ ] Email to and from the domain still works.
- [ ] A shared link shows a preview image.
- [ ] The sitemap is submitted in Google Search Console.

## Rolling back

- **Bad change:** `git revert <commit>` and push. Netlify, Vercel and Cloudflare can also restore an earlier deployment from their dashboards.
- **Bad DNS change:** restore the previous records. Note them down before editing.
