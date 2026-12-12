package gg.viento.hud.mixin;

import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.gui.screens.TitleScreen;
import net.minecraft.client.gui.screens.worldselection.SelectWorldScreen;
import net.minecraft.network.chat.Component;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.client.gui.components.Renderable;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/** LOW CLIENT title-screen play banner. The vanilla menu remains intact. */
@Mixin(TitleScreen.class)
public abstract class TitleScreenMixin extends Screen {
    protected TitleScreenMixin(Component title) { super(title); }

    @Inject(method = "init", at = @At("TAIL"))
    private void low$addPlayBanner(CallbackInfo ci) {
        final int panelWidth = Math.min(560, this.width - 24);
        final int panelHeight = 66;
        final int panelX = (this.width - panelWidth) / 2;
        final int panelY = Math.max(8, this.height - 94);

        // Artwork is registered before the button, keeping the button clickable and visible.
        this.addRenderableOnly((GuiGraphics g, int mouseX, int mouseY, float delta) -> {
            int gold = 0xFFFFD447;
            g.fill(panelX, panelY, panelX + panelWidth, panelY + panelHeight, 0xE60A111B);
            g.fill(panelX, panelY, panelX + panelWidth, panelY + 2, gold);
            g.fill(panelX, panelY + panelHeight - 2, panelX + panelWidth, panelY + panelHeight, 0xCCFFD447);
            g.fill(panelX, panelY + 2, panelX + 1, panelY + panelHeight - 2, 0x88FFD447);
            g.fill(panelX + panelWidth - 1, panelY + 2, panelX + panelWidth, panelY + panelHeight - 2, 0x88FFD447);

            g.drawString(this.font, Component.literal("LOW CLIENT"), panelX + 16, panelY + 15, gold, false);
            g.drawString(this.font, Component.literal("READY TO PLAY"), panelX + 16, panelY + 31, 0xFFB8C3D1, false);

            int itemY = panelY + 25;
            g.renderItem(new ItemStack(Items.GRASS_BLOCK), panelX + 150, itemY);
            g.renderItem(new ItemStack(Items.DIAMOND_SWORD), panelX + 178, itemY);
            g.renderItem(new ItemStack(Items.NETHER_STAR), panelX + panelWidth - 178, itemY);
            g.renderItem(new ItemStack(Items.CREEPER_HEAD), panelX + panelWidth - 150, itemY);
        });

        this.addRenderableWidget(Button.builder(Component.literal("OYNA"), button ->
                Minecraft.getInstance().setScreen(new SelectWorldScreen((Screen) (Object) this)))
            .bounds(this.width / 2 - 56, panelY + 36, 112, 22)
            .build());
    }
}
