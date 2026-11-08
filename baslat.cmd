@echo off
rem Expo sunucusunu baslatir. Kayitli EXPO_TOKEN'i (setx ile kaydedilen) her seferinde okur,
rem boylece terminal yeni acilmis olsa bile "npx expo login" hatasi alinmaz.
rem Kullanim: baslat.cmd        (normal)
rem           baslat.cmd -c     (onbellegi temizleyerek)
cd /d "%~dp0"
for /f "tokens=2,*" %%a in ('reg query HKCU\Environment /v EXPO_TOKEN 2^>nul ^| find "EXPO_TOKEN"') do set "EXPO_TOKEN=%%b"
if not defined EXPO_TOKEN (
  echo EXPO_TOKEN kayitli degil. Once su komutu calistir:  setx EXPO_TOKEN "TOKENIN"
  exit /b 1
)
npx expo start %*
