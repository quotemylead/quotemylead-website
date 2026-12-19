/* Where the website's forms send to. A form's own data-api wins; otherwise this.
   On localhost the v1 back office runs on port 3200, so forms work end to end in local testing.
   Anywhere else it stays empty until you set it, and forms run in preview mode (nothing is sent).
   For production set it to the back office origin, e.g. 'https://app.quotemylead.com',
   and add this site's origin to PUBLIC_SITE_ORIGINS on the server. */
window.QML_API = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'http://localhost:3200' : '';
