# Deploy Pixelsnove on Namecheap cPanel

The ZIP contains the compiled website, the Express API, and the Node.js startup file. The same Node.js app serves the website and `/api`. This guide proposes `pixelsnove-app` as the application root and `pixelsnove` as the Atlas database name.

## 1. Prepare MongoDB Atlas

1. Create or select an Atlas cluster. Under **Database Access**, create a database user with `readWrite` access to the `pixelsnove` database.
2. Ask Namecheap support for the outbound IP address or addresses used by your hosting account to reach Atlas over TCP port 27017. Add those addresses to Atlas under **Network Access**. [Namecheap external MongoDB support](https://www.namecheap.com/support/knowledgebase/article.aspx/10544/22/do-you-support-mongodb/)
3. In Atlas, open **Connect → Drivers**. Copy the `mongodb+srv://` URI and fill in the database username and password. Percent-encode any reserved characters in the password. [Atlas driver connection instructions](https://www.mongodb.com/docs/atlas/driver-connection/)

## 2. Create the cPanel application

1. Open **cPanel → Setup Node.js App → Create Application**. Select Node.js 22 or 24 and **Production** mode.
2. Set **Application root** to `pixelsnove-app`, outside `public_html`. Set **Application URL** to your HTTPS domain, with an empty path for the root. Set **Application startup file** to `app.js`.
3. In **File Manager**, open the application root, upload the ZIP, and extract it there. When updating an existing app, replace the app files in its configured root and keep its `.env`. The ZIP contains an example configuration. Confirm `app.js`, `package.json`, `client/dist/index.html`, and `server/src/index.js` sit at the paths shown, relative to the application root. [Namecheap Setup Node.js App](https://www.namecheap.com/support/knowledgebase/article/10047/2182/how-to-work-with-the-setup-nodejs-app-plugin/)

## 3. Set environment variables

Use the application’s **Environment variables** section or copy `.env.example` to a file named `.env` in the application root. In File Manager, turn on **Show Hidden Files** to see dotfiles. Values configured through cPanel take precedence over the file. cPanel assigns `PORT` automatically.

| Variable | Value |
| --- | --- |
| `DATABASE_ENABLED` | `true` |
| `MONGODB_URI` | The full Atlas Drivers URI |
| `MONGODB_DB` | `pixelsnove`, or the Atlas database you granted access to |
| `JWT_SECRET` | A unique random secret of at least 32 characters. You can generate one in a terminal with `openssl rand -hex 48`. |
| `ADMIN_EMAIL` | `support@pixelsnove.com` |
| `ADMIN_PASSWORD` | A fresh, unique production password |
| `CLIENT_ORIGIN` | Your exact public HTTPS origin, for example `https://pixelsnove.com` |

The first startup creates the configured admin if that email is new to the database. After signing in successfully, you can remove `ADMIN_PASSWORD` from the configuration and restart. The account remains in Atlas. Changing `ADMIN_PASSWORD` later has no effect on an existing account. A fresh Atlas database starts without local users or Points balances.

### Support and account email

Add these values for the cPanel mailbox in **Setup Node.js App → Environment variables** or in `.env`. Enter the mailbox password privately in cPanel. `CLIENT_ORIGIN` supplies the trusted HTTPS address in password reset links.

| Variable | Value |
| --- | --- |
| `SMTP_HOST` | `pixelsnove.com`, as shown in the mailbox client settings |
| `SMTP_PORT` | `465` |
| `SMTP_USER` | `support@pixelsnove.com` |
| `SMTP_PASSWORD` | The password for the cPanel mailbox |

Click **Run NPM Install** after uploading the update, then **Restart**. Submit a test contact message and check both the admin inbox and the mailbox. Register a test player with an email address you control, check for the welcome email, then request a reset from **Forgot your password?** on the login page. If delivery fails, see `stderr.log` for the SMTP error code. A support message is saved to the admin inbox before its email notification is attempted. [cPanel mail client settings](https://docs.cpanel.net/cpanel/email/set-up-mail-client/)

## 4. Install, start, and verify

1. In **Setup Node.js App**, click **Run NPM Install**, then **Restart**. [Namecheap Node.js deployment guide](https://www.namecheap.com/support/knowledgebase/article/10853/27/how-to-host-a-nodejs-app-on-shared-hosting-cpanel/)
2. Open `https://your-domain/api/health`. Confirm the response includes `"status":"ok"` and `"storage":"mongodb"`.
3. Open the homepage and a game from the library. Sign in with the configured admin, then open the admin panel to manage player Points.
4. If `/api/health` reports `configuration-error`, correct the setting named in the response and restart. If it reports `mongodb-unavailable`, check the Atlas database user, the Atlas IP access list, and outbound connectivity from Namecheap. If you see a plain Service Unavailable page, open `stderr.log` in the application root and inspect the latest startup error. [Atlas connection troubleshooting](https://www.mongodb.com/docs/atlas/troubleshoot-connection/) · [Namecheap Node.js startup troubleshooting](https://www.namecheap.com/support/knowledgebase/article/10853/27/how-to-host-a-nodejs-app-on-shared-hosting-cpanel/)

The app stores its records as a single versioned MongoDB document. It is subject to MongoDB’s 16 MiB BSON document limit. Checkout remains simulated. [MongoDB document limits](https://www.mongodb.com/docs/manual/reference/limits/#bson-documents)
