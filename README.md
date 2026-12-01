# Alabaster Dawn Client for Archipelago randomizer

The implementation is still early in development. You might encounter minor issues, but it appears to be quite stable. Please report any issue that you encounter ! (on Discord or in this repository)

If you have any questions, ideas or bug reports, feel free to ask in the [implementation thread](https://discord.com/channels/731205301247803413/1487693744177152030) of the AP Discord server.

The latest release includes the content from the 0.2.0-X versions of the game.

This project doesn't use AI and I will reject contributions that use it. You can find the full [AI usage disclosure](https://discord.com/channels/731205301247803413/1487693744177152030/1550234114236620801) on the Discord thread.

## Setup

### Release files

The [releases](https://github.com/Satisha10/AlabasterDawnAPClient/releases/latest) contain these files:

- `client+modloader.zip`: AP client + the modloader. Download this one if you **don't** have the Project Selene modloader installed.
- `APClient.mod.zip`: AP client mod, **if you already have the modloader installed**. Put it directly in your `mods` folder (without extracting it).
- `alabaster_dawn.apworld`: AP World (optional, if you want to generate the game or for Universal Tracker to work).
- `alabaster_dawn.yaml`: Yaml template (optional).

### First installation (if you don't have the modloader)

Download the `client+modloader.zip` file in the [releases](https://github.com/Satisha10/AlabasterDawnAPClient/releases/latest). Extract it, and copy its content in your Steam game files (see left image to find this folder). It should override the `package.json` file, allow to replace it. After this, the game directory should look like the image on the right (the new files are highlighted).

<img src="images_readme/steam_files.png" height="250" alt="Opening the game folder from steam"> <img src="images_readme/install_directory.png" height="250" alt="Game directory after installing the modloader">

Launch the game as usual, which should open the Project Selene modloader with the AP Client mod already installed. Press `Play` to start the game, connect using the menu on the top-right, and start a new game.

### Updating the mod (or if you already have the modloader)

Download the `APClient.mod.zip` file from the [releases](https://github.com/Satisha10/AlabasterDawnAPClient/releases/latest) and copy it **without extracting it** in the `mods` folder located in the game files.

## Effects of the randomizer

All of this is subject to changes as the development of this implementation (and of the base game) continues.

The **goal** is currently to **weave a specific amount of Nyx Nests and Spires**, which can be configured with the `weave_goal` option.

### Global changes

- The main plot of the game is skipped (aside from main quests and dungeons)
- All areas start regrown
- The level of enemies scales depending on how late the area is in vanilla (this might change, and there is currently no combat logic)

### Locations

- Chests
- Nyx Nests and Spires
- Quests (main and side quests)
- Weapons and aspects

### Items

- Weapons and aspects
- Community levels
- Areas unlock (Progressive Area unlocks or separated items for each area)
- Party members
- Gems (major gems, and constructs for minor gems)
- Divine arts
- Essences and ingredients
- Dish recipes

### Notes

- Yaml-less Universal Tracker is supported.
- The game mod adds option to change some game behaviors or enable DeathLink.
- If you want to play the vanilla game, remove the `package.json` file, and rename `package-vanilla.json` to `package.json`. Removing mods from the `mods` folder will also work.
- The AP World source code is on [another repository](https://github.com/Satisha10/Archipelago_wotw/tree/alabaster-dawn/worlds/alabaster_dawn).

## Planned features (in no particular order)

- Automatically connect when loading a save file
- Collect locations already checked in the server
- Options to add locations for cooking dishes, crafting gems, gathering ingredients
- Randomize quest rewards and offerings (and scout the rewards)
- Combat balancing
- Random spawn
- Show the archipelago messages using the game UI
- Add a text client
- In-game logic tracker (maybe, and not anytime soon)
