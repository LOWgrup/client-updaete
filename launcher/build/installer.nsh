; LOW CLIENT: eigene Farben und Texte im Windows-Installer.
; Wird von electron-builder über "nsis.include" eingebunden.

!macro customHeader
  ; Dunkler Hintergrund passend zum Launcher
  !define MUI_BGCOLOR "0F1115"
  !define MUI_TEXTCOLOR "FFFFFF"
  BrandingText "LOW CLIENT Kurulum"
!macroend

!macro customInit
  ; Vorgeschlagener Installationsordner: %LOCALAPPDATA%\Programs\LOW CLIENT
!macroend
