# Moments Fashion — Ishita Priya

Interactive fashion portfolio for Ishita Priya, built with HTML, CSS, JavaScript and a dependency-free Node.js server.

The editorial homepage pairs warm off-white, charcoal and restrained taupe with the original six-model lavender collection image in a full-width composition. The portfolio preserves **25 designs across six collections: 19 womenswear and six kidswear designs**.

Visitors can search, filter and sort designs, save favourites in their browser, share a design link, and explore front/back views with zoom and keyboard navigation. The [selected portfolio PDF](public/moments-fashion-selected-work.pdf) contains the original artwork sheets and omits the student-ID cover. Enquiries link to the supplied [Behance profile](https://www.behance.net/ishitapriya3).

## Run locally

Requires **Node.js 22 or newer**. No API keys or npm packages are needed.

```sh
npm run dev
```

Open [localhost:4173](http://localhost:4173). To build and preview the production version:

```sh
npm run build
npm start
```

The server uses `dist/` when present. Rebuild after source changes when previewing an existing build. Set `PORT` to use another port.

## Artwork and provenance

The catalog contains **51 design views**: 25 fronts, 25 backs and one technical view. Eighteen fronts have AI-refined studio backgrounds, 18 backs are AI-generated concepts, and 15 views retain original artwork or photographs. Original collection boards remain accessible.

Generated reverse views are visual proposals; their garment construction has not been independently verified. Generative refinement can change fine details. Product names are descriptive portfolio labels.

- [Current backgrounds and exact prompts](BACKGROUND_ASSETS.md)
- [Image provenance and front/back source records](GENERATED_ASSETS.md)
- [Catalog data](public/assets/catalog.json)

Local Italiana and DM Sans fonts are included with their [Italiana](public/assets/fonts/Italiana-OFL.txt) and [DM Sans](public/assets/fonts/DM-Sans-OFL.txt) SIL Open Font License notices.

## Google Cloud deployment

**GCP deployment is not complete.** The [Dockerfile](Dockerfile) and [deployment script](scripts/deploy-gcp.sh) are prepared for Cloud Run. Deployment requires the Google Cloud CLI, an authenticated account, an explicit project ID, active billing and suitable project permissions.

```sh
gcloud auth login
PROJECT_ID=your-project-id ./scripts/deploy-gcp.sh
```

The script validates project access and billing, builds the site, deploys to Mumbai (`asia-south1`) and checks the returned public URL. It scales to zero when idle and caps the service at two instances. No live GCP endpoint has been verified.
