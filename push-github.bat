@echo off
setlocal

:: ============================================================
::  COLOQUE SEU USUARIO DO GITHUB AQUI
:: ============================================================
set GITHUB_USER=pedropmeira
:: ============================================================

set REPO_NAME=clipboard-history
set REMOTE_URL=https://github.com/%GITHUB_USER%/%REPO_NAME%.git

echo.
echo ============================================================
echo  Clipboard History - Push para GitHub
echo ============================================================
echo.
echo Usuario: %GITHUB_USER%
echo Repositorio: %REMOTE_URL%
echo.

cd /d "%~dp0"

:: Verifica se git esta instalado
git --version >nul 2>&1
if errorlevel 1 (
    echo [ERRO] Git nao encontrado. Instale em https://git-scm.com
    pause
    exit /b 1
)

:: Remove remote antigo se existir
git remote remove origin >nul 2>&1

:: Adiciona o remote correto
git remote add origin %REMOTE_URL%
echo [OK] Remote configurado: %REMOTE_URL%

:: Renomeia branch para main
git branch -M main
echo [OK] Branch renomeada para main

:: Push do codigo
echo.
echo Enviando codigo para o GitHub...
echo (Sera solicitado seu usuario e senha/token do GitHub)
echo.
git push -u origin main

if errorlevel 1 (
    echo.
    echo [ERRO] Push falhou. Verifique:
    echo  1. Seu usuario esta correto no script
    echo  2. O repositorio foi criado no GitHub
    echo  3. Use um token de acesso como senha:
    echo     github.com/settings/tokens - gere um "classic token"
    pause
    exit /b 1
)

echo.
echo ============================================================
echo  Codigo enviado com sucesso!
echo  https://github.com/%GITHUB_USER%/%REPO_NAME%
echo ============================================================
echo.

:: Agora faz o upload dos executaveis como Release via GitHub CLI
:: Se tiver o gh instalado, descomente as linhas abaixo:
:: gh release create v1.0.0 "dist\Clipboard History Setup 1.0.0.exe" "dist\Clipboard History 1.0.0.exe" --title "v1.0.0 - Clipboard History" --notes "Primeira versao do Clipboard History para Windows."

echo Proximo passo: subir os executaveis como Release no GitHub.
echo Acesse: https://github.com/%GITHUB_USER%/%REPO_NAME%/releases/new
echo.
echo Faca o upload manual dos arquivos:
echo   - dist\Clipboard History Setup 1.0.0.exe  (instalador)
echo   - dist\Clipboard History 1.0.0.exe         (portatil)
echo.
pause
