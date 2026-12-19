import {Client, DeathLinkManager, ItemsManager, JSONRecord, NetworkPlayer} from "archipelago.js";
import {addDebug, addMessage} from "./doc";
import {giveGameItem} from "./item_handler";
import {terra} from "@project-selene/api";
import {loadPackages, savePackages} from "./datapackage";
import {Sound, SoundSettings} from "@project-selene/api/terra";
import {fetchSave, fetchSlot} from "./utils";
import {loc_id_game_name} from "./location_gamename_id";

// Increased when breaking changes or new features are added that require an AP World update
export let client_version = 1;

// Create a new instance of the Client class.
export const client = new Client({autoFetchDataPackage: false});
export const items_manager = new ItemsManager(client);
export const death_link_manager = new DeathLinkManager(client);

// TODO location check packets with printJSON: show message + remove from stashed locations
// TODO refactor: extend Client, and add a connect/disconnect method

// Add callbacks to the websocket client
export function init_client() {
    // TODO Connect when save loaded
    // TODO Datapackage
    // TODO Slot data
    // Handle received items
    items_manager.on("itemsReceived", () => {
        client_data.giveStashedItems();
    });

    death_link_manager.on("deathReceived", (source, time, cause) => {
        addDebug("Received DeathLink packet")
        if (cause) {
            addMessage(cause);
        }
        else {
            addMessage(`${source} died`)
        }
        terra.g_scene.loadCheckpoint(true);  // Reload last save
    });

    client.socket.on("roomInfo", (packet) => {
        loadPackages(packet.datapackage_checksums).then((dataPackage) => {
                client.package.importPackage(dataPackage)
                addDebug("Imported cached DataPackage")
                client.package.fetchPackage().then(dataPackage => {
                    savePackages(dataPackage);
                })
            }
        )
        client_data.multiworld_seed = packet.seed_name;
    });

    client.socket.on("connected", (packet) => {
        client_data.slot_id = packet.slot;
        for (let player of packet.players) {
            client_data.player_map.set(player.slot, player);
        }
        if (client_data.player_map.get(client_data.slot_id)?.alias) {
            // @ts-ignore
            client_data.alias = client_data.player_map.get(client_data.slot_id).alias;
        }
        else {
            client_data.alias = client_data.slot_name;
        }
    });

    // Warn when lost connection.
    client.socket.on("disconnected", () => {
        addMessage("Lost connection to the AP server");
    });

    client.socket.on("connectionRefused", (packet) => {
        if (packet.errors) {
            addMessage(`Connection refused: ${packet.errors.join(", ")}`);
        }
        else {
            addMessage("Connection refused");
        }
    });

    // Show sent items
    client.socket.on("printJSON", (packet) => {
        if (packet.type == "ItemSend" || packet.type == "ItemCheat") {
            // Only display if the item is not a local item, and comes from this game
            if (packet.receiving != client_data.slot_id && packet.item.player == client_data.slot_id) {
                let game = client.players.slots[packet.receiving].game;
                let item_name = client.package.lookupItemName(game, packet.item.item);
                let player = client_data.player_map.get(packet.receiving);
                addMessage(`Sent ${item_name} to ${player?.alias}`);
            }
        }
        else if (packet.type == "Hint") {
            // Only display if the item is in this game, and not found yet.
            if ((packet.item.player == client_data.slot_id || packet.receiving == client_data.slot_id) && !packet.found) {
                // Get item data
                let item_game = client.players.slots[packet.receiving].game;
                let item_name = client.package.lookupItemName(item_game, packet.item.item);
                let player_item = client_data.player_map.get(packet.receiving);

                // Get location data
                let loc_game = client.players.slots[packet.item.player].game;
                let loc_name = client.package.lookupLocationName(loc_game, packet.item.location);
                let player_loc = client_data.player_map.get(packet.item.player);

                // Process text for the player names, depending on which one is the player
                let text_player_item = packet.receiving == client_data.slot_id ? "Your" : `${player_item?.alias}'s`;
                let text_player_loc = packet.item.player == client_data.slot_id ? "" : ` (in ${player_loc?.alias}'s world)`;

                addMessage(`${text_player_item} ${item_name} is at ${loc_name}${text_player_loc}`);
                new Sound("media/audio/sfx/menu/cooking-lvl-up.wav", new SoundSettings({ volume: 0.8 })).play();
            }
        }
        // TODO handle other messages, and use helpers to facilitate getting game, item_name...
    });
}

// TODO Probably move this to another file
interface GoalPlot {
    plot: string;
    state: string;
    name: string;
}

let goal_data: GoalPlot[] = [
    {plot: "ap_nest_valley", state: "weaved", name: "Koro Valley Nest"},
    {plot: "ap_nest_plains", state: "weaved", name: "Aurum Plains Nest"},
    {plot: "subDungeonMesa", state: "nestCleared", name: "Eternal Spring Nest"},
    {plot: "ap_spire_aether", state: "weaved", name: "Trial of Aether Spire"},
    {plot: "swamp", state: "bossDefeated", name: "Trial of Cryo Spire"},
    {plot: "hubInn", state: "nestCleared", name: "Ronan's Inn Nest"},
]


class ClientData {
    url: string;
    slot_name: string;
    password: string;

    saved_seed: string;
    multiworld_seed: string;

    alias: string;
    slot_id: number;
    player_map: Map<number, NetworkPlayer>;

    last_item_index: number;  // Last item index received by the player. The index is reset to last_saved_index on death
    last_saved_index: number;  // Last item index that got saved (always equal or lower than last_item_index)
    is_loaded: boolean;
    is_save_valid: boolean;

    checked_locations: number[];

    scouted_locations: Map<string, number>;

    deathLinkDeath: boolean;

    constructor() {
        this.url = "ws://localhost:38281";
        this.slot_name = "Player1";
        this.password = "";

        this.saved_seed = "";
        this.multiworld_seed = "";

        this.alias = "Player1";
        this.slot_id = 0;
        this.player_map = new Map()
        this.last_item_index = 0;
        this.last_saved_index = 0;
        // Flag, true when the game is loaded in a running state: items can be safely received.
        this.is_loaded = false;
        // Flag, true if the opened save file contains valid AP data
        this.is_save_valid = false;
        // Contains locations checked, but not yet validated by the server
        this.checked_locations = [];
        this.scouted_locations = new Map();

        // Flag, set to True when the death is caused by a death link and not the player
        this.deathLinkDeath = false;
    }

    // Connect to the multiworld with the given connection info (optional, otherwise use the ones from the instance).
    connect(url: string | null = null, name: string | null = null, password : string | null = null) {
        // TODO Connect when save loaded
        // TODO Datapackage
        // TODO last item index: save and load it on the save file
        // TODO Slot data

        let connUrl = url == null ? this.url : url;
        let connName = name == null ? this.slot_name : name;
        let connPassword = password == null ? this.password : password;

        client.login(connUrl, connName, "Alabaster Dawn", {password: connPassword, slotData: true})
            .then((slotData) => {
                addMessage(`Connected to Archipelago as ${connName}`);
                this.url = connUrl;
                this.slot_name = connName;
                this.password = connPassword;
                if (terra.g_options.get("death_link")) {
                    addDebug("Enabled DeathLink");
                    death_link_manager.enableDeathLink();
                }
                slot_data.import(slotData);
            })
            // TODO show error message
            .catch(() => addMessage(`Connection failed (url: ${connUrl}, Slot name: ${connName})`));
    }

    scoutLocations() {
        let scout_locations: number[] = client.room.checkedLocations.concat(client.room.missingLocations);
        client.scout(scout_locations).then((items) => {
            for (let item of items) {
                let loc_name = loc_id_game_name.get(item.locationId)
                if (loc_name != undefined) {
                    client_data.scouted_locations.set(loc_name, item.flags);
                }
            }
        })
    }

    giveStashedItems() {
        addDebug("Give items");
        if (!client.authenticated || !this.is_loaded) {
            return;
        }
        let items = items_manager.received.slice(this.last_item_index);
        let sound_number = -1  // Sound to play (one for the array of items). High numbers have higher priority.
        // Stays at -1 if no item given, otherwise gives sound of most important item

        for (let item of items) {
            giveGameItem(item);
            this.last_item_index += 1;
            if (item.progression && item.useful) {
                sound_number = 4
            }
            else if (item.progression) {
                sound_number = Math.max(sound_number, 3);
            }
            else if (item.useful) {
                sound_number = Math.max(sound_number, 2);
            }
            else if (item.trap) {
                sound_number = Math.max(sound_number, 1);
            }
            else {
                sound_number = Math.max(sound_number, 0);
            }
        }

        // Play one sound effect for the most important item
        let sound_path = soundMap.get(sound_number)
        if (sound_path) {
            new Sound(sound_path, new SoundSettings({ volume: 0.6 })).play();
        }
    }

    checkLocation(id: number) {
        this.checked_locations.push(id);
        if (!client.authenticated || !this.is_loaded) {
            return;
        }
        this.sendStashedLocations();
    }

    sendStashedLocations() {
        let new_locs: number[] = []
        for (const location of this.checked_locations) {
            if (client.room.missingLocations.includes(location)) {
                client.check(location);
                if (!new_locs.includes(location)) {
                    new_locs.push(location);
                }
            }
        }
        this.checked_locations = new_locs;
    }

    // Export data as an Object, to store it in the save file
    exportState(): Object {
        this.last_saved_index = this.last_item_index;
        return {
            url: this.url,
            slot_name: this.slot_name,
            password: this.password,
            seed: this.saved_seed,
            last_item_index: this.last_item_index,
            checked_locations: this.checked_locations,
            // scouted_locations is a Map, so convert it to an array so it works with JSON
            scouted_locations: Array.from(this.scouted_locations.entries()),
        }
    }

    // Import the client state from the save file data
    importState(data: any) {
        this.url = fetchSave(data.url, "localhost:38281", "url");
        this.slot_name = fetchSave(data.slot_name, "Player 1", "slot_name");
        this.password = fetchSave(data.password, "", "password");
        this.saved_seed = fetchSave(data.seed, "", "seed");
        this.last_item_index = fetchSave(data.last_item_index, 0, "last_item_index");
        this.checked_locations = fetchSave(data.checked_locations, [], "checked_locations");
        this.scouted_locations = fetchSave(new Map(data.scouted_locations), new Map(), "scouted_locations");
    }

    resetState() {
        // Reset some client variables, called when going to the menu
        this.saved_seed = "";
        this.last_item_index = 0;
        this.last_saved_index = 0;
        this.is_loaded = false;
        this.checked_locations = [];
        this.is_save_valid = false;
        this.scouted_locations = new Map();
        this.deathLinkDeath = false;
    }

    onDeath() {
        this.last_item_index = this.last_saved_index;
        if (this.deathLinkDeath) {
            this.deathLinkDeath = false;
            return;
        }
        if (death_link_manager.enabled) {
            addMessage("You died. Sending a Death Link.")
            death_link_manager.sendDeathLink(this.alias);
        }

    }

    checkGoal() {
        // Called when advancing a goal, check that all conditions are met to send the goal.
        let missing: string[] = [];
        for (let goal of goal_data) {
            if (!terra.g_plot.checkPlotStateC(goal.plot, goal.state)) {
                missing.push(goal.name);
            }
        }
        let weaved_amount = goal_data.length - missing.length;
        if (weaved_amount < slot_data.weave_goal) {
            addMessage(`Nest or Spire weaved ! (${weaved_amount}/${slot_data.weave_goal})`);
            addMessage("Missing:");
            for (let text of missing) {
                addMessage(`- ${text}`);
            }
        }
        else {
            client.goal();
            addMessage("Goal completed ! Congratulations !");
        }
        terra.g_bgm.resumeDefault();  // Usually, music is stopped after weaving a nest or spire
    }
}

export const client_data = new ClientData();

// Sound effect played when receiving an item
let soundMap = new Map([
    [0, "media/audio/sfx/item/item-collect-common.wav"],
    //[1, ""],  // TODO trap sound effect
    [2, "media/audio/sfx/item/item-collect-rare.wav"],
    [3, "media/audio/sfx/item/item-collect-exotic.wav"],
    [4, "media/audio/sfx/item/item-collect-legendary.wav"]
]);

// Class to track if a location check is due to receiving an AP item
class ItemFlags {
    elemID: number;
    weaponKey: string;
    received_sync_level: boolean;
    is_init: boolean;  // Used when initializing, to skip the item/location patches
    constructor() {
        this.elemID = 0;
        this.weaponKey = "";
        this.is_init = false;
        this.received_sync_level = false;
    }
    gaveElem(value: number) {
        // Received an element (with value its ID) through an AP item
        this.elemID = value;
    }
    checkedElem(value: number): boolean {
        // Called in the ElementTracker hook when detecting a new element,
        // return false if the change is caused by receiving an item.
        if (value == this.elemID) {
            this.elemID = 0;
            return false;
        }
        return true;
    }
    gaveWeapon(value: string) {
        // Received a weapon (with value its key) through an AP item
        this.weaponKey = value;
    }
    checkedWeapon(value: string): boolean {
        // Called in the WeaponTracker hook when detecting a new weapon,
        // return false if the change is caused by receiving an item.
        if (value == this.weaponKey) {
            this.weaponKey = "";
            return false;
        }
        return true;
    }
    gaveSync() {
        // Received a sync level through an AP item
        this.received_sync_level = true;
    }
    checkedSync(): boolean {
        // Called in the WeaponTracker hook when detecting a new weapon,
        // return false if the change is caused by receiving an item.
        if (this.received_sync_level) {
            this.received_sync_level = false;
            return false;
        }
        return true;
    }
}

export const item_flags = new ItemFlags();


// The slot data contains ints depending on teh option chosen, convert them to string for readability
let progressive_areas_values = ["false", "split", "combine"]
let chest_hints_values = ["never", "seen", "always"]

class SlotData {
    // Which type is used for area unlocks. The unlocks themselves work regardless of this value, but the signpost
    // trackers use this.
    // global: progressive unlocks. split: overworld and dungeon unlocks. separate: one item for each area.
    progressive_areas: "combine" | "split" | "false";
    // Amount of nests/spires to goal
    weave_goal: number;
    // One key is enough to unlock every door of the dungeon
    master_keys: boolean;
    // Determines when chest hints are shown
    chest_hints: "never" | "seen" | "always";
    // Give relics on new game (and equip a few of them)
    spawn_relics: boolean;

    constructor() {
        this.progressive_areas = "combine";
        this.weave_goal = 5
        this.master_keys = false;
        this.chest_hints = "seen";
        this.spawn_relics = false;
    }

    import(data: JSONRecord) {
        let ap_version: number = fetchSlot(data.ap_version, -1, "ap_version");
        if (ap_version < client_version) {
            addMessage("The AP World used for generation is outdated, so you will likely encounter issues.\n" +
                "Please generate the multiworld with an updated AP World, or downgrade the client");
        }
        else if (ap_version > client_version) {
            addMessage("The client is outdated, you should update it before playing.");
        }

        try {
            // @ts-ignore
            this.progressive_areas = fetchSlot(progressive_areas_values[data.progressive_areas], "combine", "progressive_areas");
            this.weave_goal = fetchSlot(data.weave_goal, 5, "weave_goal");
            this.master_keys = fetchSlot(data.master_keys, false, "master_keys");
            // @ts-ignore
            this.chest_hints = fetchSlot(chest_hints_values[data.chest_hints], "seen", "chest_hints");
            this.spawn_relics = fetchSlot(data.spawn_relics, false, "spawn_relics");
        }
        catch (error) {
            addMessage(`The slot data is invalid. Error:\n${error}`);
        }
    }
}

export const slot_data = new SlotData();
