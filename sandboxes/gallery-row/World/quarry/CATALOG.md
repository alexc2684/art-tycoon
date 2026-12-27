# Alder Cove content

## Source and scope

The private Character drafts worksheet supplies the player, Bob, Stella, Ethan, Andy, Julia and Sam. The local snapshot comes from the first tab of the December 25, 2026 workbook. It has no artists and only six non-player characters. To fill the brief, the game draws Nia Brooks, Teo Cruz, Ruby O’Connell, May Lin, Inés Mercado and Kit Doyle from the same workbook’s Original cast tab, rows 7, 14, 125, 115, 117 and 118. The artists work in temporary spaces around Alder Cove. No travel is required.

The first tab leaves the dialogue rows blank. The new writing, current schedules, meeting places, prices beyond the original three, relationship links and numeric balance values are game design additions. The inherited voices, interests and histories inform those decisions. There are 113 topics and 80 buyer reactions. Follow-up questions on days 3, 5 and 8 require a prior exchange, a sale or earned trust. The source’s long-term ideas for fishing, driving a boat, travel to art fairs and expanding to other cities remain story background beyond this MVP. The player and all NPCs use local dialogue.

## Refresh the first tab

From the Gallery Row project root, pass a local workbook to the importer. The first command below assumes the private workbook is in the local design folder. A fresh download can use any local path.

```sh
python3 QA/import-cast.py ../../design/Art-Tycoon-Characters.xlsm --out /tmp/check-cast.json
diff -u World/quarry/cast.json /tmp/check-cast.json
python3 QA/import-cast.py ../../design/Art-Tycoon-Characters.xlsm
node QA/catalog.mjs
node QA/quarry.cjs
```

The importer reads the first worksheet in workbook order from an XLSX or XLSM file. It uses Python’s standard library, reads cell values and does not execute macros. One character occupies a column from D onward. Rows 6 to 18 map to name, role, history, voice, ambition, taste, boundaries, relationships, arc, seed, conflict, vulnerability and callback. The importer preserves source wording and trims outer whitespace. It turns a name into a lowercase ID, replacing runs of punctuation or spaces with a hyphen. An empty or duplicate ID stops import. Keep IDs stable when updating a saved game.

The result is a JSON object keyed by character ID. To author without a workbook, edit the same fields in [cast.json](cast.json). The next import will replace that file. [content.js](content.js) reads the name, role, history, goal and any supplied greeting and callback. Voice, taste descriptions and boundaries guide the authored profiles. Review those by hand after an import. Avoid printing raw background fields as journal entries. They include facts the player must discover.

## Add or change a person

1. Add the character to the source and to the appropriate ID list in [content.js](content.js). The player has a separate record. Sam is both a neighbor and a potential buyer.
2. Set the job, short traits and interests, goal, greeting, return greeting and schedule. Each schedule row is a 24-hour start time followed by a location ID. An explicit null ends a shift. The latest matching row wins. Choose an existing location from [rules.js](rules.js). Check space in [town.js](town.js) and choose the character model in [walkers.js](walkers.js).
3. For a buyer, set preferred styles, subjects, disliked subjects, media, colors and tones as pipe-separated strings passed to the taste helper. Use the same names as the artwork data. The budget is a pair of dollar amounts. The lower bound begins price sensitivity and the upper bound caps purchases. Set the motivation, need and preferred presentation, then sensitivity, openness, impulsiveness, reliance on artist reputation and reliance on the dealer from 0 to 1.
4. For an artist, set the meeting place in the existing `studio` field and add it to the schedule. Set the medium, style, themes, stage, affiliations, goal and preferred approach. Ratings from 0 to 100 describe technique, originality, consistency, ambition, productivity, market and critical recognition, financial need, reliability, creative freedom, commercial ambition, confidence, loyalty, sensitivity and risk tolerance. The live simulation owns subsequent recognition, income, satisfaction, representation and production.
5. Add undirected social links as two IDs, relationship type and strength from 0 to 1. Include both an artist and a collector for each buyer so they can introduce an artist and refer a friend. Give each new buyer a test purchase in [catalog.mjs](../../QA/catalog.mjs).
6. In [lines.js](lines.js), add each question as a stable ID, player prompt, spoken answer, journal reveal, trust change, affinity change and optional conditions. Conditions are cumulative. The keys are node, trust, affinity, day, hour, until, sale and event. Hours use the local 24-hour clock, with until exclusive. The need and budget IDs have gameplay effects. Each topic is consumed once per character. Add distinct buyer replies in RESPONSES, keeping one {price} token in the counteroffer.

## Artwork schema

[works.js](works.js) builds a lookup table of 32 one-off originals. Its helper takes the following fields in order.

| Field | Meaning |
| --- | --- |
| id, title, artist | Permanent key, unique public title and artist ID |
| visual | Image key without an extension, or a number for a w-prefixed asset |
| price | Starting asking price in whole dollars |
| release | −1 for inheritance, 0 for the three starting works, or the artist’s production sequence starting at 1 |
| size | Small, Medium or Large |
| style | Style or movement name |
| subject | Pipe-separated subjects, strongest first |
| palette | Pipe-separated dominant colors |
| tone | Emotional tone |
| abstraction, complexity | Two independent descriptors from 0 to 1 |
| keywords | Pipe-separated themes and contexts |
| description | A visible detail and its story |

Medium defaults to the artist’s established practice. The helper assigns a year by cohort, a direct acquisition cost of 54% for small and medium works or 58% for large works rounded to $5, and descending subject weights. Inherited work costs nothing. The live record separately owns price changes, provenance, display slot, status, reservation, commission, release dates and exhibition and sales history. The default split and career balance live in [rules.js](rules.js). A later signed edition has its own ID and clearly marked title.

The three inherited wall pieces keep the original Gallery Row art. A Night Crossing starts in storage. The other 29 images come from the existing Art Tycoon catalog. The 301–304 pixel source images retain their original pixel dimensions. WebP encoding keeps the standalone game within its bundle budget. To add another, copy a corresponding original into the asset directory using the same convention. For example, this command reproduces the first additional image.

```sh
cwebp -q 86 -m 6 ../../../art-tycoon/Content/Gallery/art/w0.jpg -o Content/Gallery/art/w0.webp
```

Give the new work a unique ID and image. Use the next consecutive release number after the three starting works. Run the catalog test, rebuild and check the image in both the inspection view and a wall frame. The test verifies the file containers and distinct bytes. Visual review and actual browser decoding are separate checks.
