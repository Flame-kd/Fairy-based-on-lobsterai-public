' Show a blocking message box.
'
' The dev launcher runs without a console, so a failed start would otherwise be
' completely silent. The batch file calls this with the reason.
'
' Usage: cscript //nologo //B show-error.vbs "<title>" "<message>"
'
' Keep this file ASCII-only: cscript reads .vbs as ANSI unless it has a BOM, so UTF-8
' text here breaks parsing.

Option Explicit

Dim title, message
title = "Fairy"
message = "Startup failed. See _vite-run.log for details."

If WScript.Arguments.Count >= 1 Then title = WScript.Arguments(0)
If WScript.Arguments.Count >= 2 Then message = WScript.Arguments(1)

MsgBox message, vbCritical + vbOKOnly, title
