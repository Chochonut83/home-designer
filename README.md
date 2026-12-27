# DesignHouse Studio

A 3D design tool for houses, basements, barndominiums and single rooms that runs in the browser on a phone,
iPad or computer. There is no build step: it is plain HTML, CSS and JavaScript, plus three.js in `vendor/`.

## Hosting

**GitHub Pages:** Settings > Pages > Deploy from a branch > `main` and `/ (root)`.
On iPad, open the address in Safari and use Share > Add to Home Screen.

**Firebase Hosting:** `firebase.json` is ready. With the Firebase CLI: `firebase deploy`.

## Saving online with Firebase

Without Firebase, projects are kept in that browser on that device only.

1. In the Firebase console, create a project and add a **Web app**.
2. **Authentication > Sign-in method**: turn on **Google**.
3. **Authentication > Settings > Authorized domains**: add the address the site is hosted at, such as `yourname.github.io`.
4. **Firestore Database**: create a database, then publish `firestore.rules` in its **Rules** tab.
   The rules let each signed-in person reach only their own projects and files.
5. Copy the values from **Project settings > Your apps** into `js/firebase-config.js`.
   They identify the project and are meant to be public. The rules protect the data.
6. Open the site, tap the project name at the top left, and choose **Sign in with Google**.

Uploaded furniture and photos are stored in Firestore as text pieces, so the free plan is enough. Firestore's
free plan holds 1 GB in total.

## Files

| File | What it does |
| --- | --- |
| `js/model.js` | Wall framing, units, and turning walls into rooms |
| `js/shapes.js` | Starting shapes, floors, bump-outs, and updating older projects |
| `js/roof.js` | Roofs for any outline |
| `js/materials.js` | Every finish, colour and pattern |
| `js/fixtures.js` | Cabinets, appliances, bathroom, lights, mirrors |
| `js/furniture.js` | Furniture and decor |
| `js/structure.js` | Steel, framing inside foundation walls, mechanical, ceilings, measuring and exact placement |
| `js/stairs.js` | Straight, L and U-shaped stairs: 3D shape, plan symbol, openings and railings |
| `js/stairbuild.js` | Stairs built in sections: runs of risers, landings and turns |
| `js/extras.js` | Home gym, storage and corner shelves, art and decor |
| `js/decor.js` | Accent walls, knick-knacks, wall murals and ready-made decorating looks |
| `js/files.js` | Your own 3D models, photos and finishes |
| `js/build3d.js` | 3D geometry, quantities and framing |
| `js/lights.js` | Walk-through lighting: ceiling fixtures, window daylight, bounce and shadows |
| `js/switches.js` | Light switches, dimmers, lamp colours and which light belongs to which circuit |
| `js/view3d.js` | Camera, light, touch and the high-quality render |
| `js/plan.js` | The floor plan editor |
| `js/smart.js` | Pieces that move together, layout checks, furniture search, walking on stairs, plan pictures and PDF |
| `js/store.js` | Saving on the device and in Firebase |
| `js/samples.js` | The sample house |
| `js/app.js` | Panels, buttons and undo |

When you change a file in `js/` or `css/`, raise the `?v=` number in `index.html` so browsers load the new copy.
