# Security Policy

## Reporting a vulnerability
Please report vulnerabilities privately through GitHub's **private vulnerability
reporting** on this repository (Security tab → "Report a vulnerability").
Do not open a public issue for a security problem, and do not include real
product/customer data in a report.

## Scope notes
- This is a demo catalog template. The Apps Script endpoint is public and
  read-only by design and returns only seven whitelisted product fields.
- Product images are hotlinked `https://` URLs from the sheet; their hosts
  can see visitor IP addresses.
- Only the latest `main` is supported.
