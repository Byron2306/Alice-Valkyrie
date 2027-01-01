# Reading a level at two scales

R9C.1 design notes for Alice • Valkyrie Star

## What the full maps show

I reviewed the [archive](https://www.commander-keen.com/level-maps.php) as contact sheets. The 53 images include overworlds, scores and other small scenes. Numbers here follow the archive order, starting at 1. These are observations about spatial design. All Alice routes and assets are original to the project.

| Set | Maps worth comparing | What to try in Alice |
| --- | --- | --- |
| [Keen 4](https://www.commander-keen.com/level-maps-4.php) · 19 images | 2 and 3 stretch and compress the same forest terrain into a long rolling traverse and a deep central well. In 11–14 the triangular envelope narrows the available routes near the summit. | Sketch the outer silhouette and largest void first. A mill wheel needs a tall wheel pit, an intake upstream and a tailrace that lets the player out below. |
| [Keen 5](https://www.commander-keen.com/level-maps-5.php) · 15 images | Compare the thin horizontal courses in 3, 5 and 7 with the folded rooms of 4 and 10, then the vertical run in 13. Even the direction of travel changes between maps. | Give a foundry a long ore run and a compact return through cooling chambers. Let the player see the furnace twice at different heights. |
| [Keen 6](https://www.commander-keen.com/level-maps-6.php) · 19 images | The raised structure in 3 and enclosing dome in 4 give the paths a reason to turn. Compare the open approach in 9 with the compressed interior in 10. | Let the exterior predict the interior. Show a bell tower over the roofs before entering it, then climb past the same windows from inside. |

## What the camera needs to show

- [Yacht Club Games on stage design](https://www.yachtclubgames.com/blog/specter-of-torment-level-design-deep-dive-4-5/) describes using scenery to explain motion and drops. Pause above a shaft. Can you distinguish a safe descent from a pit before stepping off? Rootfall uses a timber lip, a continuous chain and pickups leading onto the side ledge.
- [Sandro Maglione on pixel platformers](https://www.sandromaglione.com/articles/pixel-art-platformer-level-design-full-guide) discusses contrast and tile edges. Give the brightest trim to walkable surfaces. A buried face should continue the wall. Keep the cut between exterior and interior behind solid terrain or a deck and inspect it while scrolling.
- At the return well, check both directions. The deep chain leads back to the exit. Turning west under the hanging roots now leads to the orchard lift. A low branch gives a reward above the enemy patrol.

## R9D · Shapes of Midgard

[Compare the sixteen silhouettes](r9d-atlas.svg). Run `node tools/atlas.cjs` from the project root to regenerate the plate from initial gameplay geometry. Each panel preserves aspect ratio and scales independently. The plate omits off-map barriers, scenery and separate interiors. Moving platforms appear in their starting positions.

Sunspire, the forge and the ice approach now drop at columns 14, 8 and 10. The tideway spreads below the landing. The bellows pull the route down a shaft. Winter steps back up through the ossuary. The three dives use the same swimming bounds but partition them with broken decks, hanging pipes and ribs. On land, follow the side passages to find 21 named branches. Look for the return chain before taking a chest.

Run `node tests/routes.cjs --geometry` and `node tests/routes.cjs` for the scripted main routes. Run `node tests/contours.cjs` for the branches, repeat visits and swimmer clearance. The underwater check measures connectivity. Play the dives to judge current strength and air timing.

## R9E · A World That Holds Together

[Compare R9D on the left with R9E on the right](r9e-comparison.jpg). The four rows show Mossbell Village, Cinderrail Mines, Hall of Names and The Drowned Choir. Each pair uses the same camera position and staged player position.

The walls, roots and archways sit behind the playable edges. Their placement follows the final terrain after the wells, wings and slopes have been cut. Walk under a gabled balcony to reveal the interior. The roofline and posts stay in place. Enter still opens a separate playable house at a marked door. Dark arches and gables are scenery.

Run `node tests/structure.cjs` to check the support plan for stationary decks, moving rails and regional structures. Use the route and contour tests above for collision and traversal.

## R9F · Behind Closed Doors

[See the mill, the bellfounder and the forest](r9f-doors.jpg). These replace the proximity cutaways described in R9E. A passing character no longer changes a wall or landmark. Stand by the double doors and press Enter or tap the door. A single door still marks a shortcut operated with Up.

The 43 new street rooms have a return door, a loft and an owner's note. Climb the far ladder to read the note. The first visit to each loft earns three gold. The existing three-way houses still connect different parts of the level.

Run `node tests/doors.cjs` to enter each new room, walk to the ladder, climb to the note, return to the street and repeat. Run `node tests/reforged.cjs` for the older multi-exit houses. These tests start Alice at each entrance.

The renderer selects regional walls from the original façade sheet and two new sheets. Root and soil materials use their own sheet. Neighbouring trunks on a row avoid the previous three bark choices. The renderer samples soil in world coordinates so a slope follows the same roots as the adjacent bank.
