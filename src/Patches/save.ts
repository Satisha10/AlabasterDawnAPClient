import {Injectable, terra} from "@project-selene/api"
import {
    Analytics,
    BUT_DATA_KEYS,
    Dialogs,
    Game,
    GAME_STATE,
    LoadMenu,
    SaveFile,
    SceneManager,
    SUB_MENU,
    SubMenuManager,
    TitleMenu
} from "@project-selene/api/terra"
import {client, client_data} from "../client";
import {addDebug, addMessage} from "../doc";
import {initializeFile} from "../file_init";
import {connect_menu} from "../connect_menu";
import {ap_vars} from "../ap_vars";
import {cache_map_load} from "../item_handler";
import {fetchSave} from "../utils";

// If non-zero, count the number of times the loaded occurs, and only call initializeFile at a specific time
let is_new_game = 0;

// Flag to only load the AP data when needed (i.e. when opening a save file)
let should_load_data = false;


export class SaveAPData extends Injectable(SaveFile) {
    saveData(...args: unknown[]) {
        if (this.id != -1000) {  // System data: don't save there
            this.data["ap_data"] = client_data.exportState();
            this.data["ap_vars"] = ap_vars.exportState();
            this.data["ap_cached"] = cache_map_load.exportState();
        }
        return super.saveData(...args);
    }
    // TODO maybe use continue button hook,
    //  load save using g_storage.getLastSave + g_storage.load(id)
    //  and try to connect before loading the game (else abort with a message)
    //  Use ModalButtonDialog to make the messages with more config than Dialogs
}


export class LoadTracker extends Injectable(Game) {
    // Just before map is loaded
    loadMap(...args: unknown[]) {
        if (this.state != GAME_STATE.MAP_BUILDING) {  // Map will get loaded
            for (let plot of cache_map_load.plots) {
                terra.g_plot.progressPlotToStateC(plot.plot, plot.state);
                addDebug(`Progressed CL ${plot.plot}.${plot.state}`);
            }
            cache_map_load.resetPlots();
        }
        return super.loadMap(...args);
    }
    // After map is loaded
    onLoadingComplete(...args: unknown[]) {
        let result = super.onLoadingComplete(...args);
        let save_id = terra.g_storage.getLastSave();
        if (terra.g_storage.files[save_id]?.data?.ap_data && should_load_data) {
            try {
                client_data.importState(fetchSave(terra.g_storage.files[save_id].data.ap_data, {}, "ap_data"));
                ap_vars.importState(fetchSave(terra.g_storage.files[save_id].data.ap_vars, {}, "ap_vars"));
                cache_map_load.importState(fetchSave(terra.g_storage.files[save_id].data.ap_cached, {}, "ap_cached"));
                should_load_data = false;
                client_data.is_save_valid = true;
            }
            catch(err) {
                addMessage(`Failed to load the AP save data: ${err}`);
            }
        }
        else {
            addDebug("AP data not found");
        }

        connect_menu.hide();  // Hide the connect menu immediately, don't wait until the game is fully loaded
        if (is_new_game != 0) {
            if (is_new_game != 3) {  // New game requires a few loads before behaving well with applying rando changes
                is_new_game += 1;
                return result;
            }
            client_data.saved_seed = client_data.multiworld_seed;
            client_data.is_save_valid = true;
            initializeFile();
            is_new_game = 0
        }
        if (this.state == GAME_STATE.RUNNING) {
            // Force a loadout switch: the weapons can start unequipped before that if you just opened the game, likely
            // due to how starting weapons are given.
            let curr = terra.g_player.combat.currentLoadout;
            if (curr == 0) {
                terra.g_player.combat.setLoadout(1);
            }
            else {
                terra.g_player.combat.setLoadout(0);
            }
            terra.g_player.combat.setLoadout(curr);
            if (!client_data.is_save_valid) {
                addMessage("The save that you loaded is either invalid or a vanilla save.");
                addMessage("Load a valid AP save or make a new one to receive items and send locations.");
                client_data.is_loaded = false;
            } else if (client_data.saved_seed != client_data.multiworld_seed) {  // TODO Also check slot name ?
                addMessage("The save that you loaded seems to belong to a different multiworld.");
                addMessage("Load the right save or make a new one to receive items and send locations.");
                addDebug(`Saved seed: ${client_data.saved_seed} != Multiworld seed: ${client_data.multiworld_seed}`);
                client_data.is_loaded = false;
            }
            else {
                client_data.is_loaded = true;
                client_data.giveStashedItems();
                client_data.sendStashedLocations();
                addDebug("Loading completed");
            }
        }
        else {
            client_data.is_loaded = false;
        }

        return result;
    }
}

export class MenuButtons extends Injectable(TitleMenu) {
    onLayoutClick(button: any, ...args: unknown[]) {
        if (!button)
            return;
        const key = button.getData(BUT_DATA_KEYS.KEY);
        if (key == "START") {
            if (!client.authenticated) {
                // @ts-ignore
                Dialogs.showInfo("You cannot start a new game without being connected to a multiworld !")
            }
            else {
                is_new_game = 1;
                return super.onLayoutClick(button, ...args);
            }
        }
        else if (key == "CONTINUE") {
            if (!client.authenticated) {
                // TODO read file
                // @ts-ignore
                Dialogs.showInfo("You (currently) cannot load a game without being connected to a multiworld !")  // TODO: connect, show info, callback cancel
            }
            else {
                should_load_data = true;
                return super.onLayoutClick(button, ...args);
            }
        }
        else if (key == "OPTIONS") {  // The connect menu hides some parts of the options
            connect_menu.hide();
            return super.onLayoutClick(button, ...args);
        }
        else {
            return super.onLayoutClick(button, ...args);
        }
    }
}


export class OptionsExit extends Injectable(SubMenuManager) {
    exit(...args: unknown[]) {
        if (this.startMenu == SUB_MENU.OPTIONS) {
            connect_menu.show();
        }
        return super.exit(...args);

    }
}


export class LoadFile extends Injectable(LoadMenu) {
    onLayoutClick(...args: unknown[]) {
        if (!client.authenticated) {
            // @ts-ignore
            Dialogs.showInfo("You (currently) cannot load a game without being connected to a multiworld !")  // TODO: connect, show info, callback cancel
        }
        else {
            should_load_data = true;
            return super.onLayoutClick(...args);
        }
    }
}


export class RemoveAnalytics extends Injectable(Analytics) {
    isTrackingAllowed(...args: unknown[]) {
        return false;
    }
}

export class ReturnMenu extends Injectable(SceneManager) {
    goToTitle(...args: unknown[]) {
        connect_menu.show();
        client_data.resetState();
        ap_vars.resetState();
        cache_map_load.resetPlots();
        // TODO disconnect from multiworld
        return super.goToTitle(...args);
    }
}

export class OnDeath extends Injectable(SceneManager) {
    loadCheckpoint(onDeath: boolean, ...args: unknown[]) {
        if (onDeath) {
            addDebug("Player died")
            client_data.onDeath();
        }
        return super.loadCheckpoint(onDeath, ...args);
    }
}
