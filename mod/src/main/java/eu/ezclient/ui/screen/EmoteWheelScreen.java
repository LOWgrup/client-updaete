package eu.ezclient.ui.screen;

import com.mojang.blaze3d.platform.InputConstants;
import eu.ezclient.cosmetics.Emotes;
import eu.ezclient.module.Modules;
import eu.ezclient.compat.Mc;
import eu.ezclient.ui.Draw;
import eu.ezclient.ui.Theme;
import java.util.List;
import java.util.Map;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.network.chat.Component;

/** B tuşuyla açılan, sahip olunan emote'ların hızlı seçim menüsü. */
public final class EmoteWheelScreen extends EzScreen {
    private static final Map<String, String> LABELS = Map.of(
        "emote_wave", "El sallama", "emote_dance", "Dans", "emote_clap", "Alkış",
        "emote_zombie", "Zombi", "emote_salute", "Selam", "emote_headbang", "Kafa sallama");
    private static final Map<String, String> ICONS = Map.of(
        "emote_wave", "👋", "emote_dance", "🕺", "emote_clap", "👏",
        "emote_zombie", "🧟", "emote_salute", "🫡", "emote_headbang", "🤘");
    private final List<String> choices;
    private float panelX, panelY, panelW, panelH;

    public EmoteWheelScreen() {
        super(Component.literal("LOW CLIENT Emote"));
        choices = Modules.PLAN.emoteChoices();
    }

    @Override
    protected void init() {
        panelW = Math.min(390, width - 28);
        int cols = width < 430 ? 2 : 3;
        int rows = (choices.size() + cols - 1) / cols;
        panelH = Math.min(height - 28, 74 + rows * 66);
        panelX = (width - panelW) / 2f;
        panelY = (height - panelH) / 2f;
    }

    @Override
    protected void draw(GuiGraphicsExtractor g, int mouseX, int mouseY, float delta) {
        Draw.rect(g, panelX, panelY, panelW, panelH, 12, Theme.PANEL);
        Draw.outline(g, panelX, panelY, panelW, panelH, 12, 1, Theme.BORDER);
        Draw.text(g, Draw.bold("LOW CLIENT"), panelX + 18, panelY + 14, 1.1f, Theme.TEXT);
        Draw.text(g, Draw.ui("Emote seç · B veya ESC ile kapat"), panelX + 18, panelY + 34, Theme.MUTED);
        int cols = width < 430 ? 2 : 3;
        float gap = 8;
        float top = panelY + 62;
        float cardW = (panelW - 36 - (cols - 1) * gap) / cols;
        for (int i = 0; i < choices.size(); i++) {
            String id = choices.get(i);
            int col = i % cols, row = i / cols;
            float x = panelX + 18 + col * (cardW + gap);
            float y = top + row * 58;
            boolean hover = mouseX >= x && mouseX < x + cardW && mouseY >= y && mouseY < y + 50;
            Draw.rect(g, x, y, cardW, 50, 8, hover ? Theme.CARD_HOVER : Theme.CARD);
            Draw.outline(g, x, y, cardW, 50, 8, 1, hover ? Theme.ACCENT : Theme.BORDER);
            Draw.centered(g, Draw.ui(ICONS.getOrDefault(id, "✨")), x + cardW / 2, y + 7, 1.35f, Theme.TEXT);
            Draw.centeredFit(g, Draw.ui(LABELS.getOrDefault(id, id)), x + cardW / 2, y + 31, cardW - 12, 0.9f, Theme.TEXT);
        }
    }

    @Override
    protected boolean onMouseClicked(double x, double y, int button) {
        if (button != 0) return false;
        int cols = width < 430 ? 2 : 3;
        float gap = 8;
        float top = panelY + 62;
        float cardW = (panelW - 36 - (cols - 1) * gap) / cols;
        for (int i = 0; i < choices.size(); i++) {
            int col = i % cols, row = i / cols;
            float cx = panelX + 18 + col * (cardW + gap);
            float cy = top + row * 58;
            if (x >= cx && x < cx + cardW && y >= cy && y < cy + 50) {
                Emotes.play(choices.get(i));
                onClose();
                return true;
            }
        }
        if (x < panelX || x > panelX + panelW || y < panelY || y > panelY + panelH) onClose();
        return true;
    }

    @Override
    protected boolean onKeyPressed(int key, int scancode) {
        if (key == InputConstants.KEY_B) { onClose(); return true; }
        return false;
    }

    @Override
    public void onClose() { Mc.setScreen(null); }
}
