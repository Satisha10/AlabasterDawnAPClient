# Patches done

## Map files

### General condition changes
- Condition for `CL1` in Lyhamn and Koro Valley is changed to the `ap_lyhamn.cl1` plot.
- Most conditions on main quests in Koro valley (ex: Branching Out, rice fields quest) are changed to the quest instead of rebuilding Lyhamn.
- Make Valley bridges and lower water level linked to an item (that is currently enabled by default).
- Weapons are changed to having the plot state instead of being exactly at the state, and they are activable only if the location isn't checked. The cutscenes where Juno equips and tries the weapon are removed.
- Sometimes tags involve a custom temporary variable (`tmp.<NAME>`). This is to avoid some tags changing while on the map, which causes enemies that rely on this tag to spawn as defeated and thus can skip fights.

### Usual changes
- Add locks between areas, which consist of a barrier, blocking the transition, and adding a signpost to indicate how to access the area. This uses a custom variable system (see `src/ap_vars`) to fetch this data dynamically.
- Add signposts to hint the reward of some bosses that unlock only one or a few locations.
- Add back the main bosses (ex: nest or dungeon bosses) by changing their spawn condition to a separate plot.
- The end of the weaving cutscenes are usually removed.

### `start` (Koro Valley + Lyhamn + Aether dng)
- `center.center-06`: remove the crumbling platforms, require finishing the fights to end the Branching Out quest, and expect finishing the quest for CL1 and the bridges. Remove cutscene 
- `dng.f2.room-05`: remove sequence where Filia learns to weave the aether orbs.
- `north.north-01`: reduce superboss to level 20.
- `peak.peak-03`: remove most of the cutscene.
- `south.south-01-bamboo`: disassociate the bridges from the `BRD` tag (finishing the quest) and use the new `BRI` tag instead.
- `south.south-02-nest`: require CL1 to start and do the Quick Quickwood Query quest.

### `hub` (Aurum Plains + Sundalan)
- `north.north-04-nyx-nest`: Remove the hypermode sequence at the end of the Mollis fight.
- `west.west-01-training-hall`: Remove the end of story dialog box.

### `swamp` (Scala Moor + Cryo dng)
- `center.senter-01-entrance`: remove starting gameplay preview dialog box.
- `center.center-05-training`: fix the landmark not being added (since the cutscene where you get it doesn't trigger).
- `center.center-08`: open the shortcut by default to open the area.

### Misc
- `meta/game-start`: Skip intro cutscene and teleport directly to Lyhamn.

## Database files

### `plots.json`
The main plot progress is set to the end by the client on initialization.
- Add a plot for Lyhamn community level `ap_lyhamn`.
- Add plots to track defeating story boss and weaving nests/spires: `ap_boss_valley`, `ap_boss_aether`, `ap_boss_plains`, `ap_boss_mosscow`, `ap_nest_valley`, `ap_nest_plains`, `ap_spire_aether`.
- Remove conditions for starting and progressing main chapters on quests, to prevent these quests to be done immediately.
- Remove conditions on some main quest progress and dungeon plots, to prevent auto opening chests.
- Split the Aether Dungeon plot from the main plot and use multiple parts, so progressing on the second part doesn't skip the first one, and opening key doors don't do that either.
- Do the same for the Cryo Dungeon: it is split in a new part before each door.
- Change the combat level of all areas.
- Remove the teleporter restrictions after getting a weapon or during some quest sequences.

### `chests.json`
Fix `start.north-01-3` overlapping with another chest on the map.

### `font-system.json`
- Add the Archipelago icon for the option menu.

### `items.json`
- Add items for dungeon separated keys.

### `options.json`
- Add options to change some game or multiworld behaviors. These are put in an `"ARCHIPELAGO"` tab, which is defined in `lang/gui.json` and in a code patch.

### `worldmap.json`
- Add map icons for chests.
- Add the tag condition modifications from the map files.
- Change the conditions for drawing bridges, buildings on the map.

## Enemy patches
- `start/aether-turret`: remove the condition for weaving orbs on having done the sequence where Filia learns to weave them.