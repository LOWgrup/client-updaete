; LOW CLIENT: eigene Farben und Texte im Windows-Installer (Türkçe + English).
; Wird von electron-builder über "nsis.include" eingebunden.
; electron-builder/MUI setzen einige Werte schon vor diesem Makro. Vorher aufheben,
; sonst bricht makensis mit „already defined“ ab.

!macro customHeader
  !ifdef MUI_BGCOLOR
    !undef MUI_BGCOLOR
  !endif
  !ifdef MUI_TEXTCOLOR
    !undef MUI_TEXTCOLOR
  !endif
  !define MUI_BGCOLOR "0B0B0B"
  !define MUI_TEXTCOLOR "F5C400"

  ; Karşılama sayfası
  !ifdef MUI_WELCOMEPAGE_TITLE
    !undef MUI_WELCOMEPAGE_TITLE
  !endif
  !ifdef MUI_WELCOMEPAGE_TEXT
    !undef MUI_WELCOMEPAGE_TEXT
  !endif
  !define MUI_WELCOMEPAGE_TITLE "LOW CLIENT'e hoş geldin$\r$\nWelcome to LOW CLIENT"
  !define MUI_WELCOMEPAGE_TEXT "Hızlı, sade ve PvP odaklı Minecraft launcher'ı birkaç adımda kurulacak.$\r$\n$\r$\nSetup will install the fast PvP-focused Minecraft launcher in a few steps.$\r$\n$\r$\nDevam etmek için İleri / Next'e tıkla."

  ; Bitiş sayfası
  !ifdef MUI_FINISHPAGE_TITLE
    !undef MUI_FINISHPAGE_TITLE
  !endif
  !ifdef MUI_FINISHPAGE_TEXT
    !undef MUI_FINISHPAGE_TEXT
  !endif
  !define MUI_FINISHPAGE_TITLE "Kurulum tamamlandı / Setup complete"
  !define MUI_FINISHPAGE_TEXT "LOW CLIENT bilgisayarına kuruldu. İyi oyunlar!$\r$\nLOW CLIENT is ready. Have fun!"

  BrandingText "LOW CLIENT • Kurulum / Setup"
!macroend
