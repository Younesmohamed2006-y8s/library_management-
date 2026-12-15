@echo off
rem Serves the static frontend on http://127.0.0.1:5500
java "%~dp0StaticServer.java" "%~dp0..\frontend"
