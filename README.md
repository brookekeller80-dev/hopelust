# Hopelust

A static, responsive positive-news aggregator. No WordPress or database required.

## Local preview
Open this folder in VS Code. In its terminal run:
```
python -m pip install -r requirements.txt
python refresh.py
python -m http.server 8000
```
Open http://localhost:8000. The initial JSON is intentionally empty: no fabricated news. Internet access is required to populate it.

## Daily updates and hosting
Create a GitHub repository and upload all files, including the hidden `.github` directory. Enable Actions and allow the refresh workflow to write repository contents. Run **Refresh stories** manually once from the Actions tab. It is scheduled daily at 11:17 UTC. For GitHub Pages, enable Pages using the main branch and root folder. Note: commits made with the default GITHUB_TOKEN may not trigger a branch-based Pages rebuild. To deploy reliably, use a separate hosting service that builds on repository pushes (verify bot push behavior), or configure the optional Pages workflow below. Custom domain setup is separate.

## Optional AI
Add an Actions repository secret named OPENAI_API_KEY. The refresh script uses it to create short original summaries and classify stories. Without a key, it uses simple keyword categories and displays linked headlines only. API usage may cost money. Set OPENAI_MODEL locally to override the default. Never put keys in frontend files.

## Editorial and rights
Review each feed's terms before public use. RSS access does not automatically authorize republication, including headlines or summaries. Remove sources that disallow your intended use. No publisher photos or full articles are copied. AI summaries require factual review; automatic publishing is not human fact-checking. Edit feeds.json to change sources. The script retains up to 300 stories, deduplicates by normalized URL and exact title, and preserves existing data when all feeds fail. Feed URLs and live API calls have not been verified in the build environment.

## GitHub Pages deployment
The included workflow `pages.yml` runs after a successful refresh or manual invocation. In repository Settings > Pages, choose GitHub Actions as the source. Run Refresh stories first, then check deployment. The public website contains only HTML, CSS, JS and JSON.

## Hero photograph
Place your approved, licensed photograph in `images/compassion.jpg`. It appears automatically when present. The exact photograph from the earlier chat preview was not available as a source file, so no replacement is bundled.

The supplied compassion photograph is now included as images/compassion.jpg. Its original source and public-use license remain unverified; confirm permission before publishing.
