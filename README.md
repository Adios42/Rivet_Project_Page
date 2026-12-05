# Rivet: project page

Project page for **Rigging Verified Rigid Units via Latent Motion-Grounded Kinematics for Single-Image Articulated
Object Generation**.

Live page: https://adios42.github.io/Rivet_Project_Page/

## Preview locally

    python3 -m http.server 8000      # in this folder, then open http://localhost:8000

The 3D viewer needs the page to be served over http(s); opening `index.html` from disk shows everything else.

## Layout

    index.html                       text and section order
    static/css/style.css             styles
    static/js/main.js                clip lists, video players, 3D viewer, lightbox
    static/js/models-data.js         3D viewer models: camera framing and which part plays which joint
    static/js/model-viewer.min.js    Google <model-viewer> 3.5.0 (Apache-2.0), loaded when the 3D section is reached
    static/videos, static/images, static/models

The site is static (no build step). `.nojekyll` keeps GitHub Pages from processing it.
