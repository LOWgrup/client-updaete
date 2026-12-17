; LOW CLIENT: eigene Farben und Texte im Windows-Installer.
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
  !define MUI_BGCOLOR "0F1115"
  !define MUI_TEXTCOLOR "FFFFFF"
  BrandingText "LOW CLIENT Kurulum"
!macroend
