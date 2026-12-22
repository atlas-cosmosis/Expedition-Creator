# Atlas Cosmosis Expedition Creator

[Open the Expedition Creator](https://atlas-cosmosis.github.io/Expedition-Creator/)

Choose a subject, AI provider and creation mode. The site prepares a starting
message and selects the matching development kit. Attach the kit and paste the
message in your chosen AI. Install the finished expedition ZIP through Supply
Station in Atlas Cosmosis.

The form runs in the browser. It makes no AI or external API calls.

## Publishing updates

GitHub Pages serves the root of main. Configure this once in Settings → Pages
by choosing Deploy from a branch, main, and / (root). Subsequent commits
publish automatically. Check Actions for deployment status.

Use relative paths so the site works under /Expedition-Creator/. When replacing
a kit, update its filename in app.js in the same commit. Verify all six
provider and mode combinations before publishing.

Revision 3 adds a teaching sequence and game contract, unique game scenes,
required action gameplay, and a matching Starter download. The site extracts
the Starter from the verified Universal kit locally in the browser.
