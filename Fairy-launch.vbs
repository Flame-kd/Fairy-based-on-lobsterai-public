' Fairy launcher (windowless).
'
' The desktop shortcut points here. Running this file opens no console window:
' wscript.exe has no console of its own, and the batch file is started with window
' style 0 so it stays hidden too.
'
' Why not run LobsterAI-Dev.bat directly:
'   The batch file needs a console and must stay alive (it watches for Fairy to exit,
'   then stops Vite). Running it directly leaves two black windows on the desktop and
'   in the taskbar. This starts the same command hidden instead.
'
' A failed start is still visible: the batch file calls show-error.vbs, which opens a
' message box, so hiding the window does not hide problems.
'
' Keep this file ASCII-only. cscript reads .vbs as ANSI unless it has a BOM, so UTF-8
' Chinese text here breaks parsing with "statement expected".

Option Explicit

Dim shell, fso, launcher, command, here

Set shell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")

' Resolve the launcher next to this file so the repo works from any clone path.
here = fso.GetParentFolderName(WScript.ScriptFullName)
launcher = fso.BuildPath(here, "LobsterAI-Dev.bat")

If Not fso.FileExists(launcher) Then
  MsgBox "Launcher not found:" & vbCrLf & launcher, vbCritical + vbOKOnly, "Fairy"
  WScript.Quit 1
End If

' 0 = hidden window, False = do not wait, so the batch keeps watching in the background.
' No extra quoting: the path has no spaces, and wrapping it in doubled quotes makes
' cmd /c fail with exit code 255.
command = "cmd /c " & launcher
shell.Run command, 0, False
