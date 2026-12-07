@echo off
cd /d "%~dp0"
"godot\Godot.exe" --path . --script tools/validate.gd -- --noai
pause
