# Hosting impactstrides.com on Hostinger

Checked against Hostinger's help articles on 22 December 2026. Items marked **(check)** were not confirmed there. These steps have not been run on a live account.

## Quick start: interactive script

From the repository folder on macOS or Linux:

```bash
bash deploy.sh
```

It asks for what it needs at each step, then tests the live site. You still do the hPanel clicks yourself. It never asks for or stores your password; with the SSH option, `ssh` prompts for it. To repeat only the tests:

```bash
bash deploy.sh verify
```

## Best way: Git deployment from GitHub

Hostinger pulls the site from GitHub into `public_html` and redeploys on every push. There is no manual uploading.

## What you need

- A Hostinger **web or cloud hosting plan**. Owning or parking the domain is not enough.
- Access to the GitHub repository (`pushkarpushp02/impact-strides`). Authorising Hostinger may need the repository owner.
- The `launch-fixes` branch merged into `main`.

## Before you start

1. In hPanel, open **Domains → Manage → DNS / Nameservers** and take a screenshot of every DNS record.
2. Note the email record: `MX`, priority `1`, `smtp.google.com`, and the `TXT` record `v=spf1 include:_spf.google.com ~all`.
3. If GitHub Pages has the custom domain set, remove it there.

## Step 1: Add the website

1. hPanel → **Websites** → your hosting plan → **Create site**.
2. Choose **Custom PHP/HTML website**. Do not choose the AI Builder, which does not support Git.
3. Enter `impactstrides.com`.
4. Choose **Start empty**, then **Continue**.

## Step 2: Check DNS

1. Return to the DNS records.
2. The `MX` record must still be `smtp.google.com`. **Do not add** `mx1.hostinger.com` or `mx2.hostinger.com`; those are for Hostinger's own email.
3. The `@` record should now point to your hosting plan, not the parking address `2.57.91.91` **(check)**. If it has not changed, use the IP address shown in the website's dashboard.
4. `www` currently has no record. If none was created, add `CNAME`, name `www`, value `impactstrides.com` **(check)**.

Changes can take up to 24 hours.

## Step 3: Connect GitHub

**This replaces what is in `public_html`.** Files with the same name are overwritten and files that are not in the repository are deleted. Back up anything already there.

1. **Websites → Manage site → Advanced → Git**.
2. **Connect with GitHub** and authorise.
3. Select `impact-strides`, then **Next**.
4. Set:

| Field | Value |
|---|---|
| Branch | `main` |
| Source directory | `./` |
| Root directory | `public_html` |

5. Click **Deploy**.

## Step 4: SSL and HTTPS

The free SSL certificate installs automatically once the domain points to Hostinger, and HTTPS is then forced by default.

If it does not appear: **Websites → Manage site → Security → SSL → Install SSL**.

## Step 5: 404 page and hidden files

The `.htaccess` file in the repository shows `404.html` for missing pages and hides the guides and scripts. It is deployed with the site, so do not edit it in File Manager. Its behaviour on your plan is untested **(check)**.

## Step 6: Test

- [ ] `https://impactstrides.com` loads with a padlock.
- [ ] `https://www.impactstrides.com` loads.
- [ ] All pages, images and videos load, on a phone too.
- [ ] A made-up address shows "Page not found".
- [ ] `/DEPLOYMENT.md` shows "Page not found".
- [ ] A test enquiry from the contact form arrives.
- [ ] Send and receive a test email on the company address.

## Updating the site

Push or merge to `main`. Hostinger redeploys automatically. Under **Advanced → Git** you can also **Redeploy**, see **All deployments**, or turn **Auto-deployment** off.

Edit files in GitHub only. Changes made in File Manager can be lost at the next deployment.

## Without Git: upload a zip

1. In the repository folder:

```bash
git archive --format=zip -o ../impact-strides.zip HEAD
```

2. **File Manager → `public_html` → Upload → Upload files**.
3. Right-click the zip, **Extract here**, then delete the zip.
4. Check that `index.html` is directly inside `public_html`.

Repeat this for every change.

## Problems

| Symptom | What to check |
|---|---|
| Parking page still shows | DNS has not updated, or `@` still points to `2.57.91.91` |
| No padlock | The domain must point to Hostinger before SSL can install |
| Site shows a folder listing or "403" | `index.html` is not directly in `public_html` |
| Email stopped | Restore the `MX` record to `smtp.google.com`, priority `1` |
| Push does not update the site | **Advanced → Git**: check the branch and that auto-deployment is on |
