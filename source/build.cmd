@echo off
rem Builds CinderVigilEnglish.exe with the compiler that comes with Windows.
cd /d "%~dp0"
"%WINDIR%\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /codepage:65001 /optimize /platform:x64 /target:winexe /r:System.Web.Extensions.dll /r:System.Windows.Forms.dll /r:System.Drawing.dll /out:..\CinderVigilEnglish.exe CinderVigilEnglish.cs Setup.cs
