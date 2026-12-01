# Stad Amsterdam Atlantic Crossing Tracker

This project publishes an unlisted (not password-protected) family webpage using GitHub Pages. It retrieves Stad Amsterdam (MMSI 246494000 / IMO 9185554) from the Wingo Marine API.

## Important AIS and credit information

The website code is free/open source. AIS data is supplied by Wingo Marine; the AIS data itself is not open-source.

The automatic update script uses the standard vessel-details endpoint **without** the `verify=true` parameter. This avoids requesting an on-demand satellite verification during each scheduled update. Your successful PowerShell test used this same standard endpoint.

The workflow runs once daily at 12:15 UTC. The standard lookup is expected to use the normal vessel-detail lookup credit charge; check Wingo's current dashboard and API terms for the actual charge and remaining balance. This project does not guarantee that AIS data will be fresh or available offshore. A satellite verification can be considered separately if Wingo offers it and you decide the extra cost is worthwhile.

## What you need

- A GitHub account.
- A Wingo Marine account and API key.
- A computer/browser to create the repository and configure the secret.

## Setup

1. Create a free account at https://github.com/.
2. Create a Wingo Marine account at https://wingo-marine.com/ and create an API key under Developer → API. Keep the key private.
3. On GitHub, create a **new public repository** named `stad-amsterdam-tracker`. GitHub Pages on the free plan is simplest with a public repository.
4. Upload all files and folders from this project to the repository, preserving the `.github/workflows` folder.
5. In the repository, open **Settings → Secrets and variables → Actions → New repository secret**.
   - Name: `WINGO_API_KEY`
   - Secret: paste your Wingo API key.
6. Open **Settings → Pages** and set **Build and deployment → Source** to **GitHub Actions**.
7. Open the **Actions** tab. If prompted, enable workflows.
8. Select **Update Stad Amsterdam tracker** and choose **Run workflow**. Wait for both jobs to complete successfully.
9. Your webpage URL will be:
   `https://YOUR-GITHUB-USERNAME.github.io/stad-amsterdam-tracker/`
   Replace `YOUR-GITHUB-USERNAME` with your GitHub username.
10. Open the page and check that it shows a position and report timestamp. If no AIS position is returned, it will say so rather than inventing one.

## Sharing

Send the GitHub Pages URL to family. The page includes `noindex,nofollow` to discourage search-engine indexing, but it is **not private**: anyone with the URL can view it, and the URL can be forwarded.

## Updating frequency

The included workflow checks once daily at 12:15 UTC using the standard vessel lookup. You can also run it manually from the GitHub Actions tab. Do not increase the schedule until you have checked Wingo's current credit charges and balance.

## Technical notes

- Map tiles use OpenStreetMap; Leaflet is loaded from a public CDN.
- The API key is stored only as a GitHub Actions secret and is never sent to visitors' browsers.
- Position history is built from distinct AIS report timestamps returned by the API.
- Distance sailed is the sum of straight-line distances between recorded AIS reports.
- Distance remaining is the direct great-circle distance to St Maarten; neither number is a navigational calculation.
- AIS positions can be delayed or absent, particularly offshore. The map is informational only and must not be used for navigation or safety decisions.
