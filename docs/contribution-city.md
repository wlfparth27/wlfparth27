# Contribution City

A small custom SVG renderer turns the last seven days of your GitHub contribution calendar into an isometric city. Each day's building height reflects that day's contribution count; the footer also shows the rolling-year total.

## One-time setup

1. Create a GitHub personal access token (classic) with only the `read:user` scope for public contribution data.
2. In this repository, open **Settings → Secrets and variables → Actions → New repository secret**.
3. Name the secret `PAT_TOKEN` and paste the token value there. Never commit the token or send it in chat.
4. Open **Actions → Generate Contribution City → Run workflow**.

The token is used only to query GitHub's contribution calendar. The workflow uses its built-in `GITHUB_TOKEN` with `contents: write` permission to commit the generated SVG.

The city refreshes once per day at 18:00 UTC and can also be run manually. It uses actual contribution data and fails rather than drawing fake sample data if the API request fails. Private contribution counts are included only when GitHub settings and token access allow them.

## Implementation

The renderer is maintained in `generate-city.js`. The initial placeholder image is replaced after the first successful workflow run.
