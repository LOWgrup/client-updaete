package gg.viento.hud.mixin;

import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.Drawable;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.Screen;
import net.minecraft.client.gui.screen.TitleScreen;
import net.minecraft.client.gui.screen.world.SelectWorldScreen;
import net.minecraft.client.gui.widget.ButtonWidget;
import net.minecraft.item.ItemStack;
import net.minecraft.item.Items;
import net.minecraft.text.Text;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/** LOW CLIENT title-screen play banner. The vanilla menu remains intact. */
@Mixin(TitleScreen.class)
public abstract class TitleScreenMixin extends Screen {
    protected TitleScreenMixin(Text title) { super(title); }

    @Inject(method = "init", at = @At("TAIL"))
    private void low$addPlayBanner(CallbackInfo ci) {
        final int panelWidth = Math.min(560, this.width - 24);
        final int panelHeight = 66;
        final int panelX = (this.width - panelWidth) / 2;
        final int panelY = Math.max(8, this.height - 94);

        // Add the artwork before the clickable widget so the button is always drawn on top.
        this.addDrawable((DrawContext g, int mouseX, int mouseY, float delta) -> {
            int gold = 0xFFFFD447;
            g.fill(panelX, panelY, panelX + panelWidth, panelY + panelHeight, 0xE60A111B);
            g.fill(panelX, panelY, panelX + panelWidth, panelY + 2, gold);
            g.fill(panelX, panelY + panelHeight - 2, panelX + panelWidth, panelY + panelHeight, 0xCCFFD447);
            g.fill(panelX, panelY + 2, panelX + 1, panelY + panelHeight - 2, 0x88FFD447);
            g.fill(panelX + panelWidth - 1, panelY + 2, panelX + panelWidth, panelY + panelHeight - 2, 0x88FFD447);

            g.drawText(this.textRenderer, Text.literal("LOW CLIENT"), panelX + 16, panelY + 15, gold, false);
            g.drawText(this.textRenderer, Text.literal("READY TO PLAY"), panelX + 16, panelY + 31, 0xFFB8C3D1, false);

            // Minecraft item renders give the banner the floating-item look of the reference.
            int itemY = panelY + 25;
            g.drawItem(new ItemStack(Items.GRASS_BLOCK), panelX + 150, itemY);
            g.drawItem(new ItemStack(Items.DIAMOND_SWORD), panelX + 178, itemY);
            g.drawItem(new ItemStack(Items.NETHER_STAR), panelX + panelWidth - 178, itemY);
            g.drawItem(new ItemStack(Items.CREEPER_HEAD), panelX + panelWidth - 150, itemY);
        });

        this.addDrawableChild(ButtonWidget.builder(Text.literal("OYNA"), button ->
                MinecraftClient.getInstance().setScreen(new SelectWorldScreen((Screen) (Object) this)))
            .dimensions(this.width / 2 - 56, panelY + 36, 112, 22)
            .build());
    }
}
