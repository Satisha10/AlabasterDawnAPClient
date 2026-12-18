import {terra} from "@project-selene/api";
import {client_data, item_flags, slot_data} from "./client";
import {addDebug} from "./doc";

// TODO Fix main quests skipped and bridges repaired
export function initializeFile() {
    addDebug("Initializing file");

    client_data.scoutLocations();

    item_flags.is_init = true;

    terra.g_player.setCore(0, true);
    terra.g_player.setCore(1, true);
    terra.g_player.setCore(2, true);
    terra.g_player.setCore(3, true);
    terra.g_player.setCore(4, true);
    //terra.g_player.setCore(5, true); // Charge 2, 3
    //terra.g_player.setCore(6, true);
    //terra.g_player.setCore(7, true); // Money
    terra.g_player.setCore(8, true);
    terra.g_player.setCore(9, true);
    terra.g_player.setCore(10, true);
    terra.g_player.setCore(11, true);
    terra.g_player.setCore(12, true);
    terra.g_player.setCore(13, true);
    // 14-17: elements
    terra.g_player.setCore(18, true);
    terra.g_player.setCore(19, true);
    terra.g_player.setCore(20, true);
    terra.g_player.setCore(21, true);
    terra.g_player.setCore(22, true);
    terra.g_player.setCore(23, true);
    terra.g_player.setCore(24, true);
    terra.g_player.setCore(25, true);
    //terra.g_player.setCore(26, true);
    //terra.g_player.setCore(27, true);
    terra.g_player.setCore(28, true);

    // Quality of life relics
    if (slot_data.spawn_relics) {
        terra.g_player.inventory.addItem("speed-run");
        terra.g_player.inventory.addItem("loadout-ext-1");
        terra.g_player.inventory.addItem("loadout-ext-2");
        terra.g_player.inventory.addItem("attractor");
        terra.g_player.inventory.addItem("eggscalibur");
        terra.g_player.inventory.addItem("anti-fall-device");
        terra.g_player.inventory.toggleRelic("speed-run");
        terra.g_player.inventory.toggleRelic("attractor");
    }
    terra.g_player.inventory.addItem("chest-detector");
    terra.g_player.inventory.toggleRelic("chest-detector");

    terra.g_player.inventory.addItem("ration-basic");
    terra.g_player.inventory.addItem("ration", 10);

    terra.g_player.inventory.addItem("bp-mel-str");
    terra.g_player.inventory.addItem("bp-rng-str");
    terra.g_player.inventory.addItem("bp-up-maj-l-def");
    terra.g_player.inventory.addItem("bp-mid-maj-l-off");
    terra.g_player.inventory.addItem("bp-low-maj-l-def");
    terra.g_player.inventory.addItem("bp-mel-crit");
    terra.g_player.inventory.addItem("bp-rng-crit");
    terra.g_player.inventory.addItem("bp-up-maj-l-off");
    terra.g_player.inventory.addItem("bp-mid-maj-l-def");
    terra.g_player.inventory.addItem("bp-low-maj-l-off");

    client_data.giveStashedItems();

    terra.g_player.combat.setLoadout(0);

    terra.g_plot.progressPlotToStateC("filia-dmg", "full");
    terra.g_plot.progressPlotToStateC("somu", "outsideComment");
    terra.g_plot.progressPlotToStateC("swamp", "wayIsBlocked");

    terra.g_world.unlockLandmark("start-village-center")

    item_flags.is_init = false;
}
